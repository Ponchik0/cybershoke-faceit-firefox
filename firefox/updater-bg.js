/**
 * Firefox / Zen background auto-update manager for CYBERSHOKE Enhancer.
 *
 * - Reads the Gecko add-on ID and `update_url` directly from manifest.json.
 * - Cross-checks `updates.json` and GitHub Releases API (`releases/latest`)
 *   so CDN cache lag never hides the newest version across multi-version jumps.
 * - Schedules periodic background checks every 6 hours and exposes clean messages
 *   for the popup and options UI.
 */
(() => {
  const api = globalThis.browser?.runtime?.id ? globalThis.browser : globalThis.chrome;
  if (!api?.runtime?.getManifest) return;

  const DEFAULT_REPO = "Ponchik0/cybershoke-faceit-firefox";
  const STORAGE_KEY = "ff:update-state";
  const ALARM_NAME = "ff:update-check";
  const CHECK_INTERVAL_MINUTES = 360;
  const STALE_MS = 10 * 60 * 1000;
  const REQUEST_TIMEOUT_MS = 10000;
  const VERSION_RE = /^\d{1,5}(\.\d{1,5}){0,3}$/;

  let inFlightCheck = null;

  function getManifestInfo() {
    const manifest = api.runtime.getManifest();
    const gecko = manifest.browser_specific_settings?.gecko ?? {};
    const updateUrl = String(
      gecko.update_url || `https://raw.githubusercontent.com/${DEFAULT_REPO}/main/updates.json`
    );
    const ghMatch = updateUrl.match(
      /^https:\/\/raw\.githubusercontent\.com\/([^/]+\/[^/]+)\/([^/]+)\//
    );
    const repo = ghMatch ? ghMatch[1] : DEFAULT_REPO;
    const branch = ghMatch ? ghMatch[2] : "main";
    const repoUrl = `https://github.com/${repo}`;
    return {
      currentVersion: String(manifest.version || "0.0.0"),
      addonId: String(gecko.id || "cybershoke-unofficial@ponchik0.github.io"),
      updateUrl,
      stateUrl: `https://raw.githubusercontent.com/${repo}/${branch}/cws-state.json`,
      apiLatestUrl: `https://api.github.com/repos/${repo}/releases/latest`,
      repoUrl,
      releasesUrl: `${repoUrl}/releases`
    };
  }

  /** Compare two dotted numeric versions: returns -1, 0, or 1. */
  function compareVersions(a, b) {
    if (!VERSION_RE.test(String(a)) || !VERSION_RE.test(String(b))) return 0;
    const pa = String(a).split(".").map(Number);
    const pb = String(b).split(".").map(Number);
    const len = Math.max(pa.length, pb.length);
    for (let i = 0; i < len; i += 1) {
      const va = pa[i] ?? 0;
      const vb = pb[i] ?? 0;
      if (va !== vb) return va < vb ? -1 : 1;
    }
    return 0;
  }

  function isTrustedExternalUrl(rawUrl) {
    try {
      const url = new URL(rawUrl);
      if (url.protocol !== "https:") return false;
      return (
        url.hostname === "github.com" ||
        url.hostname === "raw.githubusercontent.com" ||
        url.hostname === "objects.githubusercontent.com" ||
        url.hostname.endsWith(".githubusercontent.com")
      );
    } catch {
      return false;
    }
  }

  async function fetchJson(url, { bustCache = false } = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const target = bustCache ? `${url}${url.includes("?") ? "&" : "?"}_=${Date.now()}` : url;
      const res = await fetch(target, {
        cache: "no-store",
        credentials: "omit",
        signal: controller.signal
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }

  function deriveReleaseUrl(updateLink, version, releasesUrl) {
    if (typeof updateLink === "string" && updateLink.includes("/releases/download/")) {
      const match = updateLink.match(
        /^(https:\/\/github\.com\/[^/]+\/[^/]+\/releases)\/download\/([^/]+)\//
      );
      if (match) return `${match[1]}/tag/${match[2]}`;
    }
    return version ? `${releasesUrl}/tag/v${version}` : releasesUrl;
  }

  async function readStoredState() {
    try {
      const res = await api.storage.local.get(STORAGE_KEY);
      return res?.[STORAGE_KEY] && typeof res[STORAGE_KEY] === "object" ? res[STORAGE_KEY] : null;
    } catch {
      return null;
    }
  }

  async function saveStoredState(state) {
    try {
      await api.storage.local.set({ [STORAGE_KEY]: state });
    } catch {
      // Ignore transient storage errors.
    }
  }

  function buildDefaultState() {
    const { currentVersion, repoUrl, releasesUrl } = getManifestInfo();
    return {
      status: "idle",
      currentVersion,
      latestVersion: currentVersion,
      upstreamVersion: null,
      signed: null,
      checkedAt: 0,
      updateLink: null,
      zipLink: null,
      releaseUrl: releasesUrl,
      repoUrl,
      error: null
    };
  }

  function selectLatestEntry(updatesJson, addonId) {
    const entries = updatesJson?.addons?.[addonId]?.updates;
    if (!Array.isArray(entries) || entries.length === 0) return null;
    let best = null;
    for (const item of entries) {
      if (!item || typeof item.version !== "string" || !VERSION_RE.test(item.version)) continue;
      if (!best || compareVersions(best.version, item.version) < 0) {
        best = item;
      }
    }
    return best;
  }

  function parseGithubRelease(releaseJson) {
    if (!releaseJson || typeof releaseJson.tag_name !== "string") return null;
    const version = releaseJson.tag_name.replace(/^v/i, "").trim();
    if (!VERSION_RE.test(version)) return null;

    const assets = Array.isArray(releaseJson.assets) ? releaseJson.assets : [];
    const xpiAsset = assets.find((a) => typeof a?.name === "string" && a.name.endsWith(".xpi"));
    const zipAsset = assets.find((a) => typeof a?.name === "string" && a.name.endsWith(".zip"));
    const body = typeof releaseJson.body === "string" ? releaseJson.body : "";
    const signedFromBody = body.includes("Подписанный `.xpi`")
      ? true
      : body.includes("не подписана Mozilla AMO")
        ? false
        : null;

    return {
      version,
      releaseUrl: isTrustedExternalUrl(releaseJson.html_url) ? releaseJson.html_url : null,
      xpiLink: isTrustedExternalUrl(xpiAsset?.browser_download_url)
        ? xpiAsset.browser_download_url
        : null,
      zipLink: isTrustedExternalUrl(zipAsset?.browser_download_url)
        ? zipAsset.browser_download_url
        : null,
      signed: signedFromBody
    };
  }

  async function runUpdateCheck() {
    const { currentVersion, addonId, updateUrl, stateUrl, apiLatestUrl, repoUrl, releasesUrl } =
      getManifestInfo();
    const prev = await readStoredState();
    const now = Date.now();

    try {
      const [updatesRes, stateRes, ghRes] = await Promise.allSettled([
        fetchJson(updateUrl, { bustCache: true }),
        fetchJson(stateUrl, { bustCache: true }),
        fetchJson(apiLatestUrl, { bustCache: false })
      ]);

      const updatesJson = updatesRes.status === "fulfilled" ? updatesRes.value : null;
      const stateJson = stateRes.status === "fulfilled" ? stateRes.value : null;
      const ghRelease =
        ghRes.status === "fulfilled" ? parseGithubRelease(ghRes.value) : null;

      if (!updatesJson && !ghRelease) {
        throw updatesRes.reason || ghRes.reason || new Error("network_error");
      }

      const manifestLatest = selectLatestEntry(updatesJson, addonId);
      let latestVersion = manifestLatest?.version || currentVersion;
      let updateLink =
        manifestLatest?.update_link && isTrustedExternalUrl(manifestLatest.update_link)
          ? manifestLatest.update_link
          : null;
      let zipLink = updateLink ? updateLink.replace(/\.xpi$/i, ".zip") : null;
      let releaseUrl = releasesUrl;
      let signed =
        typeof stateJson?.signed === "boolean" ? stateJson.signed : prev?.signed ?? null;

      // Prefer whichever source reports the strictly newest version (avoids raw CDN 5-min lag).
      if (ghRelease && compareVersions(latestVersion, ghRelease.version) <= 0) {
        latestVersion = ghRelease.version;
        if (ghRelease.xpiLink) updateLink = ghRelease.xpiLink;
        if (ghRelease.zipLink) zipLink = ghRelease.zipLink;
        if (ghRelease.releaseUrl) releaseUrl = ghRelease.releaseUrl;
        if (ghRelease.signed !== null) signed = ghRelease.signed;
      }

      const hasUpdate = compareVersions(currentVersion, latestVersion) < 0;
      if (hasUpdate && releaseUrl === releasesUrl) {
        releaseUrl = deriveReleaseUrl(updateLink, latestVersion, releasesUrl);
      }

      const nextState = {
        status: hasUpdate ? "update_available" : "up_to_date",
        currentVersion,
        latestVersion,
        upstreamVersion:
          typeof stateJson?.upstreamVersion === "string"
            ? stateJson.upstreamVersion
            : prev?.upstreamVersion ?? null,
        signed,
        checkedAt: now,
        updateLink,
        zipLink,
        releaseUrl,
        repoUrl,
        error: null
      };

      await saveStoredState(nextState);
      return nextState;
    } catch (err) {
      const errorState = {
        ...(prev || buildDefaultState()),
        currentVersion,
        status: "error",
        checkedAt: now,
        repoUrl,
        error: err instanceof Error ? err.message : "network_error"
      };
      await saveStoredState(errorState);
      return errorState;
    }
  }

  async function checkForUpdates({ force = false } = {}) {
    if (!force) {
      const existing = await readStoredState();
      const { currentVersion } = getManifestInfo();
      if (
        existing &&
        existing.currentVersion === currentVersion &&
        existing.status !== "error" &&
        Date.now() - Number(existing.checkedAt || 0) < STALE_MS
      ) {
        return existing;
      }
    }

    if (!inFlightCheck) {
      inFlightCheck = runUpdateCheck().finally(() => {
        inFlightCheck = null;
      });
    }
    return inFlightCheck;
  }

  async function ensureAlarm() {
    try {
      const existing = await api.alarms.get(ALARM_NAME);
      if (existing?.periodInMinutes !== CHECK_INTERVAL_MINUTES) {
        await api.alarms.create(ALARM_NAME, { periodInMinutes: CHECK_INTERVAL_MINUTES });
      }
    } catch {
      // Ignore alarm registration failures.
    }
  }

  api.runtime.onInstalled?.addListener(() => {
    void ensureAlarm();
    void checkForUpdates({ force: true });
  });

  api.runtime.onStartup?.addListener(() => {
    void ensureAlarm();
    void checkForUpdates({ force: false });
  });

  api.alarms?.onAlarm?.addListener((alarm) => {
    if (alarm?.name === ALARM_NAME) {
      void checkForUpdates({ force: true });
    }
  });

  api.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (!message || typeof message !== "object" || sender?.id !== api.runtime.id) return false;

    if (message.type === "ff-update-get") {
      (async () => {
        const { currentVersion } = getManifestInfo();
        const stored = await readStoredState();
        if (!stored || stored.currentVersion !== currentVersion) {
          return await checkForUpdates({ force: true });
        }
        if (Date.now() - Number(stored.checkedAt || 0) >= STALE_MS) {
          return await checkForUpdates({ force: false });
        }
        return stored;
      })()
        .then((data) => sendResponse({ ok: true, data }))
        .catch((err) => sendResponse({ ok: false, error: err?.message || "check_failed" }));
      return true;
    }

    if (message.type === "ff-update-check") {
      checkForUpdates({ force: true })
        .then((data) => sendResponse({ ok: true, data }))
        .catch((err) => sendResponse({ ok: false, error: err?.message || "check_failed" }));
      return true;
    }

    if (message.type === "ff-update-open") {
      const { releasesUrl } = getManifestInfo();
      const target = message.payload?.url;
      const safeUrl =
        typeof target === "string" && isTrustedExternalUrl(target) ? target : releasesUrl;
      api.tabs
        .create({ url: safeUrl })
        .then(() => sendResponse({ ok: true, data: { url: safeUrl } }))
        .catch((err) => sendResponse({ ok: false, error: err?.message || "open_failed" }));
      return true;
    }

    return false;
  });
})();
