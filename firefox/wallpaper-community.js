/**
 * Community Wallpapers API client (Supabase RPC + Storage) with resilient local fallback.
 */
(() => {
  const api = globalThis.browser?.runtime?.id ? globalThis.browser : globalThis.chrome;
  const SB_URL = "https://efxuspzrbziqdwkxbuam.supabase.co";
  const SB_KEY = "sb_publishable_fU67-a_MxeLigpf3Y0fl6w_2NHyAqzo";
  const SECRET_KEY = "csxWpAuthorSecret";
  const AUTHOR_KEY = "csxWpAuthorName";
  const LIKED_KEY = "csxWpLikedIds";

  const STARTER_SHOWCASE = [
    {
      id: "seed-ponchik1",
      short_code: "ponchik1",
      title: "Cobalt Cyber Grid",
      author_name: "Ponchik",
      media_url: "shader:cobalt",
      thumb_url: "",
      media_type: "shader",
      category: "cyber",
      visibility: "public",
      installs: 42,
      likes: 18,
      isSeed: true
    },
    {
      id: "seed-ponchik2",
      short_code: "ponchik2",
      title: "Synthwave Horizon",
      author_name: "Ponchik",
      media_url: "shader:synthwave",
      thumb_url: "",
      media_type: "shader",
      category: "cyber",
      visibility: "public",
      installs: 37,
      likes: 15,
      isSeed: true
    },
    {
      id: "seed-ponchik3",
      short_code: "ponchik3",
      title: "Matrix Digital Rain",
      author_name: "Ponchik",
      media_url: "shader:matrix",
      thumb_url: "",
      media_type: "shader",
      category: "abstract",
      visibility: "public",
      installs: 31,
      likes: 14,
      isSeed: true
    },
    {
      id: "seed-ponchik4",
      short_code: "ponchik4",
      title: "Starfield Warp",
      author_name: "Ponchik",
      media_url: "shader:starfield",
      thumb_url: "",
      media_type: "shader",
      category: "space",
      visibility: "public",
      installs: 29,
      likes: 12,
      isSeed: true
    },
    {
      id: "seed-ponchik5",
      short_code: "ponchik5",
      title: "CS2 Amber Glow",
      author_name: "Ponchik",
      media_url: "shader:ember",
      thumb_url: "",
      media_type: "shader",
      category: "cs2",
      visibility: "public",
      installs: 25,
      likes: 11,
      isSeed: true
    }
  ];

  function randomHex(len = 24) {
    const bytes = new Uint8Array(Math.ceil(len / 2));
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("").slice(0, len);
  }

  async function getAuthorSecret() {
    const data = await api.storage.local.get(SECRET_KEY).catch(() => ({}));
    if (typeof data[SECRET_KEY] === "string" && data[SECRET_KEY].length >= 12) {
      return data[SECRET_KEY];
    }
    const next = `csx-${randomHex(24)}`;
    await api.storage.local.set({ [SECRET_KEY]: next }).catch(() => {});
    return next;
  }

  async function getAuthorName() {
    const data = await api.storage.local.get(AUTHOR_KEY).catch(() => ({}));
    return typeof data[AUTHOR_KEY] === "string" ? data[AUTHOR_KEY] : "";
  }

  async function setAuthorName(name) {
    const clean = String(name || "").trim().slice(0, 28);
    await api.storage.local.set({ [AUTHOR_KEY]: clean }).catch(() => {});
    return clean;
  }

  async function getLikedIds() {
    const data = await api.storage.local.get(LIKED_KEY).catch(() => ({}));
    return new Set(Array.isArray(data[LIKED_KEY]) ? data[LIKED_KEY] : []);
  }

  async function markLiked(id) {
    const liked = await getLikedIds();
    liked.add(id);
    await api.storage.local.set({ [LIKED_KEY]: Array.from(liked).slice(-300) }).catch(() => {});
  }

  async function rpc(fn, body = {}) {
    const res = await fetch(`${SB_URL}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: {
        apikey: SB_KEY,
        Authorization: `Bearer ${SB_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body)
    });
    if (!res.ok) {
      let msg = `HTTP ${res.status}`;
      try {
        const err = await res.json();
        if (err?.message) msg = err.message;
      } catch {}
      const error = new Error(msg);
      error.status = res.status;
      throw error;
    }
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  }

  async function uploadFile(file) {
    if (!file) throw new Error("No file selected");
    if (file.size > 15 * 1024 * 1024) {
      throw new Error("File is larger than 15 MB");
    }
    const ext = (file.name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "");
    const objectPath = `${Date.now()}-${randomHex(10)}.${ext}`;
    const res = await fetch(`${SB_URL}/storage/v1/object/wallpapers/${objectPath}`, {
      method: "POST",
      headers: {
        apikey: SB_KEY,
        Authorization: `Bearer ${SB_KEY}`,
        "Content-Type": file.type || "application/octet-stream",
        "x-upsert": "false"
      },
      body: file
    });
    if (!res.ok) {
      let msg = `Upload failed (${res.status})`;
      try {
        const err = await res.json();
        if (err?.message || err?.error) msg = err.message || err.error;
      } catch {}
      throw new Error(msg);
    }
    return `${SB_URL}/storage/v1/object/public/wallpapers/${objectPath}`;
  }

  function filterFallback({ category = "all", search = "", sort = "popular" } = {}) {
    const q = String(search || "").trim().toLowerCase();
    let list = STARTER_SHOWCASE.filter((item) => {
      if (category !== "all" && item.category !== category) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.author_name.toLowerCase().includes(q) ||
        item.short_code.toLowerCase().includes(q)
      );
    });
    if (sort === "random") {
      list = [...list].sort(() => Math.random() - 0.5);
    } else if (sort === "likes") {
      list = [...list].sort((a, b) => b.likes - a.likes);
    }
    return list;
  }

  async function listPublic({ category = "all", search = "", sort = "popular", limit = 24, offset = 0 } = {}) {
    try {
      const items = await rpc("list_community_wallpapers", {
        p_category: category,
        p_search: search,
        p_sort: sort,
        p_limit: limit,
        p_offset: offset
      });
      return { items: Array.isArray(items) ? items : [], fallback: false };
    } catch {
      return {
        items: offset === 0 ? filterFallback({ category, search, sort }) : [],
        fallback: true
      };
    }
  }

  async function listMine() {
    const secret = await getAuthorSecret();
    const items = await rpc("list_my_wallpapers", { p_author_secret: secret });
    return Array.isArray(items) ? items : [];
  }

  async function getByCode(code) {
    const items = await rpc("get_wallpaper_by_code", { p_code: String(code || "").trim() });
    return Array.isArray(items) && items[0] ? items[0] : null;
  }

  async function publish({ title, authorName, mediaUrl, thumbUrl = "", mediaType = "image", category = "cs2", visibility = "public" }) {
    const secret = await getAuthorSecret();
    await setAuthorName(authorName);
    return rpc("publish_wallpaper", {
      p_title: title,
      p_author_name: authorName || "Anonymous",
      p_author_secret: secret,
      p_media_url: mediaUrl,
      p_thumb_url: thumbUrl || "",
      p_media_type: mediaType,
      p_category: category,
      p_visibility: visibility
    });
  }

  async function updateVisibility(id, visibility) {
    const secret = await getAuthorSecret();
    return rpc("update_wallpaper_visibility", {
      p_id: id,
      p_author_secret: secret,
      p_visibility: visibility
    });
  }

  async function remove(id) {
    const secret = await getAuthorSecret();
    return rpc("delete_my_wallpaper", {
      p_id: id,
      p_author_secret: secret
    });
  }

  async function incStat(id, stat) {
    if (!id || String(id).startsWith("seed-")) return;
    await rpc("increment_wallpaper_stat", { p_id: id, p_stat: stat }).catch(() => {});
  }

  globalThis.CsxWpCommunity = {
    getAuthorName,
    setAuthorName,
    getLikedIds,
    markLiked,
    uploadFile,
    listPublic,
    listMine,
    getByCode,
    publish,
    updateVisibility,
    remove,
    incStat
  };
})();
