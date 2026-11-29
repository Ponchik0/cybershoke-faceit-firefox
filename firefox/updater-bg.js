/**
 * Firefox / Zen background auto-update manager for CYBERSHOKE Enhancer.
 *
 * - Reads the Gecko add-on ID and `update_url` directly from manifest.json.
 * - Exposes `ff-update-get`, `ff-update-check`, and `ff-update-open` messages
 *   for our popup and options UI without interfering with upstream background.js.
 * - Schedules periodic background checks against GitHub `updates.json`.
 */
(() => {
  const api = globalThis.browser?.runtime?.id ? globalThis.browser : globalThis.chrome;
  if (!api?.runtime?.getManifest) return;

  const REPO_URL = "https://github.com/bdiduk-dot/cybershoke-faceit-firefox";
  const RELEASES_URL = `${REPO_URL}/releases`;
  const STATE_URL =
    "https://raw.githubusercontent.com/bdiduk-dot/cybershoke-faceit-firefox/main/cws-state.json";
  const STORAGE_KEY = "ff:update-state";
  const ALARM_NAME = "ff:update-check";
  const CHECK_INTERVAL_MINUTES = 360;
  const STALE_MS = 6 * 60 * 60 * 1000;
  const REQUEST_TIMEOUT_MS = 10000;
  const VERSION_RE = /^\d{1,5}(\.\d{1,5}){0,3}$/;

  let inFlightCheck = null;

  function getManifestInfo() {
    const manifest = api.runtime.getManifest();
    const gecko = manifest.browser_specific_settings?.gecko ?? {};
    return {
      currentVersion: String(manifest.version || "0.0.0"),
      addonId: String(gecko.id || "cybershoke-unofficial@bdiduk-dot.github.io"),
      updateUrl: String(
        gecko.update_url ||
          "https://raw.githubusercontent.com/bdiduk-dot/cybershoke-faceit-firefox/main/updates.json"
      )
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

  async function fetchJson(url) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const sep = url.includes("?") ? "&" : "?";
      const res = await fetch(`${url}${sep}_=${Date.now()}`, {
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

  function deriveReleaseUrl(updateLink, version) {
    if (typeof updateLink === "string" && updateLink.includes("/releases/download/")) {
      const match = updateLink.match(/^(https:\/\/github\.com\/[^/]+\/[^/]+\/releases)\/download\/([^/]+)\//);
      if (match) return `${match[1]}/tag/${match[2]}`;
    }
    return version ? `${RELEASES_URL}/tag/v${version}` : RELEASES_URL;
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
    const { currentVersion } = getManifestInfo();
    return {
      status: "idle",
      currentVersion,
      latestVersion: currentVersion,
      upstreamVersion: null,
      signed: null,
      checkedAt: 0,
      updateLink: null,
      releaseUrl: RELEASES_URL,
      repoUrl: REPO_URL,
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

  async function runUpdateCheck() {
    const { currentVersion, addonId, updateUrl } = getManifestInfo();
    const prev = await readStoredState();
    const now = Date.now();

    try {
      const [updatesJson, stateJson] = await Promise.all([
        fetchJson(updateUrl),
        fetchJson(STATE_URL).catch(() => null)
      ]);

      const latest = selectLatestEntry(updatesJson, addonId);
      const latestVersion = latest?.version || currentVersion;
      const hasUpdate = compareVersions(currentVersion, latestVersion) < 0;
      const updateLink =
        latest?.update_link && isTrustedExternalUrl(latest.update_link) ? latest.update_link : null;
      const releaseUrl = hasUpdate
        ? deriveReleaseUrl(updateLink, latestVersion)
        : RELEASES_URL;

      const nextState = {
        status: hasUpdate ? "update_available" : "up_to_date",
        currentVersion,
        latestVersion,
        upstreamVersion:
          typeof stateJson?.upstreamVersion === "string"
            ? stateJson.upstreamVersion
            : prev?.upstreamVersion ?? null,
        signed: typeof stateJson?.signed === "boolean" ? stateJson.signed : prev?.signed ?? null,
        checkedAt: now,
        updateLink,
        releaseUrl,
        repoUrl: REPO_URL,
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
        repoUrl: REPO_URL,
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
          void checkForUpdates({ force: false });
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
      const target = message.payload?.url;
      const safeUrl = typeof target === "string" && isTrustedExternalUrl(target) ? target : RELEASES_URL;
      api.tabs
        .create({ url: safeUrl })
        .then(() => sendResponse({ ok: true, data: { url: safeUrl } }))
        .catch((err) => sendResponse({ ok: false, error: err?.message || "open_failed" }));
      return true;
    }

    return false;
  });
})();
