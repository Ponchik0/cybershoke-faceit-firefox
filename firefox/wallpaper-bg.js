/**
 * Background worker for CYBERSHOKE Wallpaper Studio & Open Workshop.
 * Proxies Wallhaven public API searches and media fetches (bypassing page CORS),
 * and handles periodic local wallpaper rotation.
 */
(() => {
  const api = globalThis.browser?.runtime?.id ? globalThis.browser : globalThis.chrome;
  if (!api?.runtime?.onMessage) return;

  const ROTATE_ALARM = "csx:wp-rotate";
  const REPO_RAW_BASE =
    "https://raw.githubusercontent.com/Ponchik0/cybershoke-faceit-firefox/main";

  function isAllowedWorkshopUrl(rawUrl) {
    try {
      const u = new URL(rawUrl);
      if (u.protocol !== "https:") return false;
      return (
        u.hostname === "wallhaven.cc" ||
        u.hostname.endsWith(".wallhaven.cc") ||
        u.hostname === "raw.githubusercontent.com" ||
        u.hostname === "github.com" ||
        u.hostname.endsWith(".githubusercontent.com")
      );
    } catch {
      return false;
    }
  }

  function isDirectMediaUrl(rawUrl) {
    try {
      const u = new URL(rawUrl);
      return u.protocol === "https:";
    } catch {
      return false;
    }
  }

  async function searchWallhaven(params = {}) {
    const q = String(params.q || "").trim().slice(0, 80);
    const categories = /^[01]{3}$/.test(String(params.categories || "")) ? params.categories : "110";
    const sorting = ["toplist", "views", "date_added", "favorites", "random"].includes(params.sorting)
      ? params.sorting
      : "toplist";
    const topRange = ["1d", "3d", "1w", "1M", "3M", "6M", "1y"].includes(params.topRange)
      ? params.topRange
      : "1M";
    const atleast = /^\d{3,4}x\d{3,4}$/.test(String(params.atleast || ""))
      ? params.atleast
      : "1920x1080";
    const page = Math.max(1, Math.min(50, Math.floor(Number(params.page) || 1)));

    const search = new URLSearchParams({
      categories,
      purity: "100",
      sorting,
      order: "desc",
      atleast,
      ratios: "16x9,16x10,21x9",
      page: String(page)
    });
    if (q) search.set("q", q);
    if (sorting === "toplist") search.set("topRange", topRange);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch(`https://wallhaven.cc/api/v1/search?${search.toString()}`, {
        headers: { Accept: "application/json" },
        credentials: "omit",
        cache: "no-store",
        signal: controller.signal
      });
      if (!res.ok) throw new Error(`Wallhaven HTTP ${res.status}`);
      const json = await res.json();
      const items = Array.isArray(json?.data) ? json.data : [];
      return {
        items: items.map((item) => ({
          id: String(item.id || ""),
          url: String(item.path || ""),
          thumb: String(item.thumbs?.large || item.thumbs?.original || item.thumbs?.small || ""),
          resolution: String(item.resolution || ""),
          w: Number(item.dimension_x) || 1920,
          h: Number(item.dimension_y) || 1080,
          bytes: Number(item.file_size) || 0,
          mime: String(item.file_type || "image/jpeg"),
          category: String(item.category || "general"),
          sourceUrl: String(item.url || "")
        })),
        meta: {
          currentPage: Number(json?.meta?.current_page) || page,
          lastPage: Number(json?.meta?.last_page) || page,
          total: Number(json?.meta?.total) || items.length
        }
      };
    } finally {
      clearTimeout(timer);
    }
  }

  async function fetchCuratedCatalog() {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const localUrl = api.runtime.getURL("wallpapers.json");
      const [remoteRes, localRes] = await Promise.allSettled([
        fetch(`${REPO_RAW_BASE}/wallpapers.json?_=${Date.now()}`, {
          cache: "no-store",
          credentials: "omit",
          signal: controller.signal
        }),
        fetch(localUrl)
      ]);

      if (remoteRes.status === "fulfilled" && remoteRes.value.ok) {
        return await remoteRes.value.json();
      }
      if (localRes.status === "fulfilled" && localRes.value.ok) {
        return await localRes.value.json();
      }
      return { items: [] };
    } finally {
      clearTimeout(timer);
    }
  }

  async function fetchMediaAsBase64(url, allowAnyHttps = false) {
    if (typeof url !== "string") throw new Error("URL is required");
    const allowed = allowAnyHttps ? isDirectMediaUrl(url) : isAllowedWorkshopUrl(url);
    if (!allowed) throw new Error("URL protocol or host is not allowed");

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25000);
    try {
      const res = await fetch(url, { credentials: "omit", signal: controller.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const contentType = res.headers.get("content-type") || "application/octet-stream";
      const buf = await res.arrayBuffer();
      if (buf.byteLength > 60 * 1024 * 1024) {
        throw new Error("File exceeds 60 MB limit");
      }
      const bytes = new Uint8Array(buf);
      let binary = "";
      const chunk = 0x8000;
      for (let i = 0; i < bytes.length; i += chunk) {
        binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
      }
      return {
        mime: contentType,
        size: buf.byteLength,
        base64: btoa(binary)
      };
    } finally {
      clearTimeout(timer);
    }
  }

  async function performRotation({ isVisit = false } = {}) {
    const data = await api.storage.local
      .get(["csxWpLib", "csxWpMeta", "csxWpRot", "csxWpRotAt"])
      .catch(() => ({}));
    const lib = Array.isArray(data.csxWpLib) ? data.csxWpLib : [];
    const every = Number(data.csxWpRot?.every || 0);
    if (lib.length < 2 || every === 0) return false;

    const lastAt = Number(data.csxWpRotAt || 0);
    if (every === -1 && !isVisit) return false;
    if (every > 0 && Date.now() - lastAt < every * 3600 * 1000) return false;

    const currentId = data.csxWpMeta?.id;
    const pool = lib.filter((item) => item?.id && item.id !== currentId);
    if (pool.length === 0) return false;

    const next = pool[Math.floor(Math.random() * pool.length)];
    const nextMeta = {
      id: next.id,
      src: next.src || next.id,
      kind: next.kind || "image",
      shaderId: next.shaderId || null,
      mime: next.mime || "image/jpeg",
      w: next.w || 1920,
      h: next.h || 1080,
      bytes: next.bytes || 0,
      dur: next.dur || 0,
      ver: Date.now()
    };

    await api.storage.local.set({
      csxWpMeta: nextMeta,
      csxWpThumb: next.thumb || "",
      csxWpRotAt: Date.now()
    });
    return true;
  }

  async function ensureRotationAlarm() {
    try {
      const existing = await api.alarms.get(ROTATE_ALARM);
      if (existing?.periodInMinutes !== 30) {
        await api.alarms.create(ROTATE_ALARM, { periodInMinutes: 30 });
      }
    } catch {
      // Ignore alarm registration failures.
    }
  }

  api.runtime.onInstalled?.addListener(() => void ensureRotationAlarm());
  api.runtime.onStartup?.addListener(() => {
    void ensureRotationAlarm();
    void performRotation({ isVisit: false });
  });
  api.alarms?.onAlarm?.addListener((alarm) => {
    if (alarm?.name === ROTATE_ALARM) {
      void performRotation({ isVisit: false });
    }
  });

  api.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (!msg || typeof msg !== "object" || sender?.id !== api.runtime.id) return false;

    if (msg.type === "csx-wp-open-studio") {
      const url = api.runtime.getURL("firefox/wallpaper.html");
      api.tabs
        .query({ url })
        .then((tabs) => {
          if (Array.isArray(tabs) && tabs.length > 0 && tabs[0].id !== undefined) {
            return api.tabs.update(tabs[0].id, { active: true });
          }
          return api.tabs.create({ url });
        })
        .then(() => sendResponse({ ok: true, data: { url } }))
        .catch((err) => sendResponse({ ok: false, error: err?.message || "open_failed" }));
      return true;
    }

    if (msg.type === "csx-wp-wallhaven") {
      searchWallhaven(msg.payload)
        .then((data) => sendResponse({ ok: true, data }))
        .catch((err) => sendResponse({ ok: false, error: err?.message || "wallhaven_failed" }));
      return true;
    }

    if (msg.type === "csx-wp-curated") {
      fetchCuratedCatalog()
        .then((data) => sendResponse({ ok: true, data }))
        .catch((err) => sendResponse({ ok: false, error: err?.message || "catalog_failed" }));
      return true;
    }

    if (msg.type === "csx-wp-fetch-media") {
      fetchMediaAsBase64(msg.payload?.url, Boolean(msg.payload?.allowAnyHttps))
        .then((data) => sendResponse({ ok: true, data }))
        .catch((err) => sendResponse({ ok: false, error: err?.message || "fetch_failed" }));
      return true;
    }

    if (msg.type === "csx-wp-visit") {
      performRotation({ isVisit: true })
        .then((rotated) => sendResponse({ ok: true, data: { rotated } }))
        .catch(() => sendResponse({ ok: true, data: { rotated: false } }));
      return true;
    }

    return false;
  });
})();
