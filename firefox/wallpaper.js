/**
 * CYBERSHOKE Wallpaper Studio & Open Workshop UI controller.
 */
(() => {
  const api = globalThis.browser?.runtime?.id ? globalThis.browser : globalThis.chrome;
  if (!api?.runtime?.sendMessage || !api?.storage?.local) return;

  const DEFAULT_OPTS = {
    panel: 0.62,
    dim: 0.22,
    blur: 0,
    speed: 1,
    pause: true
  };

  const CATEGORIES = [
    { id: "all", q: "", categories: "110", ru: "Все", uk: "Усі", en: "All" },
    { id: "cs2", q: "counter strike", categories: "100", ru: "CS2", uk: "CS2", en: "CS2" },
    { id: "gaming", q: "esports gaming", categories: "100", ru: "Игры", uk: "Ігри", en: "Gaming" },
    { id: "anime", q: "", categories: "010", ru: "Аниме", uk: "Аніме", en: "Anime" },
    { id: "cyber", q: "cyberpunk neon", categories: "110", ru: "Киберпанк", uk: "Кіберпанк", en: "Cyberpunk" },
    { id: "space", q: "dark space nebula", categories: "100", ru: "Космос", uk: "Космос", en: "Space" },
    { id: "abstract", q: "abstract dark", categories: "100", ru: "Абстракция", uk: "Абстракція", en: "Abstract" },
    { id: "minimal", q: "minimalist dark", categories: "100", ru: "Минимал", uk: "Мінімал", en: "Minimal" }
  ];

  const PRESET_LABELS = [
    { id: "", ru: "Оригинал", uk: "Оригінал", en: "Original" },
    { id: "cobalt", ru: "Cobalt", uk: "Cobalt", en: "Cobalt" },
    { id: "cyber", ru: "Cyberpunk", uk: "Cyberpunk", en: "Cyberpunk" },
    { id: "neon", ru: "Neon", uk: "Neon", en: "Neon" },
    { id: "sunset", ru: "Sunset", uk: "Sunset", en: "Sunset" },
    { id: "mono", ru: "Mono", uk: "Mono", en: "Mono" }
  ];

  const SHADER_THUMBS = {
    "shader:cobalt": "linear-gradient(135deg, #0b101d 0%, #1c2c5b 50%, #6080ff 100%)",
    "shader:cyber": "linear-gradient(135deg, #12091c 0%, #5c196d 50%, #2ad4ff 100%)",
    "shader:ember": "linear-gradient(135deg, #160c0a 0%, #6e240c 50%, #fdb510 100%)",
    "shader:aurora": "linear-gradient(135deg, #091518 0%, #114c48 50%, #6080ff 100%)",
    "shader:matrix": "linear-gradient(135deg, #050d08 0%, #0f3a1f 55%, #4ade80 100%)",
    "shader:starfield": "linear-gradient(135deg, #060913 0%, #172554 55%, #8fa5ff 100%)",
    "shader:synthwave": "linear-gradient(135deg, #12071e 0%, #5b21b6 55%, #ff2e97 100%)",
    "shader:plasma": "linear-gradient(135deg, #0b1120 0%, #1d4ed8 55%, #38bdf8 100%)"
  };

  const I18N = {
    ru: {
      tabWorkshop: "Мастерская",
      tabLibrary: "Мои обои",
      tabFx: "Вид и FX",
      onFaceit: "На FACEIT",
      searchPlaceholder: "Поиск в Wallhaven (cs2, mirage, anime, neon)...",
      searchBtn: "Найти",
      curatedTitle: "Живые шейдеры и подборка",
      curatedSub: "Мгновенная установка в 1 клик",
      liveTitle: "Каталог Wallhaven",
      loadMore: "Загрузить ещё",
      dropTitle: "Загрузить свои обои с ПК",
      dropSub: "Перетащи файл или нажми · MP4, WebM, GIF, PNG, JPG, WebP",
      urlLabel: "Или установить по прямой HTTPS-ссылке",
      importBtn: "Импорт",
      libTitle: "Сохранённые обои",
      rotLabel: "Автосмена:",
      clearBtn: "Очистить",
      clearSure: "Точно?",
      emptyLib: "Пока нет сохранённых обоев — выбери в Мастерской или загрузи с компьютера.",
      install: "Поставить",
      active: "Активно",
      loading: "Загрузка...",
      liveTag: "LIVE",
      videoTag: "VIDEO",
      gifTag: "GIF",
      noneSelected: "Не выбрано",
      savedMsg: "Обои сохранены и включены на FACEIT",
      permText: "Для живого поиска в Wallhaven нужно разрешение на wallhaven.cc",
      permBtn: "Разрешить",
      removeBtn: "Снять обои",
      fxFaceit: "Поведение на FACEIT",
      fxFilters: "Цветокоррекция и фильтры",
      fxReset: "Сбросить",
      lblPanel: "Прозрачность панелей",
      lblDim: "Затемнение фона",
      lblBlur: "Размытие",
      lblSpeed: "Скорость видео",
      lblPause: "Пауза видео, когда вкладка не в фокусе",
      lblBr: "Яркость",
      lblCt: "Контраст",
      lblSat: "Насыщенность",
      lblWarm: "Температура",
      lblVig: "Виньетка",
      lblLoop: "Плавный переход при повторе видео",
      prevLabel: "Live-превью на FACEIT",
      quickTitle: "Быстрая настройка",
      quickPanel: "Прозрачность",
      quickDim: "Затемнение",
      sortToplist: "Топ",
      sortFavorites: "Избранное",
      sortDate: "Новые",
      sortRandom: "Случайные"
    },
    uk: {
      tabWorkshop: "Майстерня",
      tabLibrary: "Мої шпалери",
      tabFx: "Вигляд та FX",
      onFaceit: "На FACEIT",
      searchPlaceholder: "Пошук у Wallhaven (cs2, mirage, anime, neon)...",
      searchBtn: "Знайти",
      curatedTitle: "Живі шейдери та добірка",
      curatedSub: "Миттєве встановлення в 1 клік",
      liveTitle: "Каталог Wallhaven",
      loadMore: "Завантажити ще",
      dropTitle: "Завантажити свої шпалери з ПК",
      dropSub: "Перетягни файл або натисни · MP4, WebM, GIF, PNG, JPG, WebP",
      urlLabel: "Або встановити за прямим HTTPS-посиланням",
      importBtn: "Імпорт",
      libTitle: "Збережені шпалери",
      rotLabel: "Автозміна:",
      clearBtn: "Очистити",
      clearSure: "Точно?",
      emptyLib: "Поки немає збережених шпалер — обери в Майстерні або завантаж з комп'ютера.",
      install: "Поставити",
      active: "Активно",
      loading: "Завантаження...",
      liveTag: "LIVE",
      videoTag: "VIDEO",
      gifTag: "GIF",
      noneSelected: "Не вибрано",
      savedMsg: "Шпалери збережено та увімкнено на FACEIT",
      permText: "Для живого пошуку в Wallhaven потрібен дозвіл на wallhaven.cc",
      permBtn: "Дозволити",
      removeBtn: "Зняти шпалери",
      fxFaceit: "Поведінка на FACEIT",
      fxFilters: "Корекція кольору та фільтри",
      fxReset: "Скинути",
      lblPanel: "Прозорість панелей",
      lblDim: "Затемнення фону",
      lblBlur: "Розмиття",
      lblSpeed: "Швидкість відео",
      lblPause: "Пауза відео, коли вкладка не у фокусі",
      lblBr: "Яскравість",
      lblCt: "Контраст",
      lblSat: "Насиченість",
      lblWarm: "Температура",
      lblVig: "Віньєтка",
      lblLoop: "Плавний перехід при повторі відео",
      prevLabel: "Live-прев'ю на FACEIT",
      quickTitle: "Швидке налаштування",
      quickPanel: "Прозорість",
      quickDim: "Затемнення",
      sortToplist: "Топ",
      sortFavorites: "Обране",
      sortDate: "Нові",
      sortRandom: "Випадкові"
    },
    en: {
      tabWorkshop: "Workshop",
      tabLibrary: "My Wallpapers",
      tabFx: "Appearance & FX",
      onFaceit: "On FACEIT",
      searchPlaceholder: "Search Wallhaven (cs2, mirage, anime, neon)...",
      searchBtn: "Search",
      curatedTitle: "Live Shaders & Curated Picks",
      curatedSub: "One-click instant install",
      liveTitle: "Wallhaven Catalog",
      loadMore: "Load more",
      dropTitle: "Upload from your computer",
      dropSub: "Drop file or click · MP4, WebM, GIF, PNG, JPG, WebP",
      urlLabel: "Or import via direct HTTPS link",
      importBtn: "Import",
      libTitle: "Saved Wallpapers",
      rotLabel: "Auto-rotate:",
      clearBtn: "Clear all",
      clearSure: "Sure?",
      emptyLib: "No saved wallpapers yet — pick one from the Workshop or upload your own.",
      install: "Apply",
      active: "Active",
      loading: "Loading...",
      liveTag: "LIVE",
      videoTag: "VIDEO",
      gifTag: "GIF",
      noneSelected: "None",
      savedMsg: "Wallpaper saved and enabled on FACEIT",
      permText: "Wallhaven live search requires permission for wallhaven.cc",
      permBtn: "Grant access",
      removeBtn: "Disable",
      fxFaceit: "FACEIT Appearance",
      fxFilters: "Color & Effects",
      fxReset: "Reset",
      lblPanel: "Panel transparency",
      lblDim: "Background dim",
      lblBlur: "Blur",
      lblSpeed: "Video speed",
      lblPause: "Pause video when tab is unfocused",
      lblBr: "Brightness",
      lblCt: "Contrast",
      lblSat: "Saturation",
      lblWarm: "Warmth",
      lblVig: "Vignette",
      lblLoop: "Smooth crossfade video loop",
      prevLabel: "FACEIT Live Preview",
      quickTitle: "Quick Tuning",
      quickPanel: "Transparency",
      quickDim: "Dim",
      sortToplist: "Top",
      sortFavorites: "Favorites",
      sortDate: "Newest",
      sortRandom: "Random"
    }
  };

  let locale = "ru";
  let opts = { ...DEFAULT_OPTS };
  let fxMap = {};
  let activeMeta = null;
  let activeThumb = "";
  let enabled = false;
  let activeCat = "all";
  let activeSort = "toplist";
  let searchQuery = "";
  let wsPage = 1;
  let wsLastPage = 1;
  let wsLoading = false;
  const downloading = new Set();
  let stageMediaEl = null;
  let stageObjUrl = null;
  let stageRenderedKey = null;
  let stageShaderCancel = null;

  const $ = (id) => document.getElementById(id);

  function t(key) {
    return I18N[locale]?.[key] || I18N.en[key] || key;
  }

  function resolveLocale(raw) {
    const code = String(raw || api.i18n?.getUILanguage?.() || "en").toLowerCase().slice(0, 2);
    return I18N[code] ? code : "en";
  }

  function sendMsg(type, payload = null) {
    return new Promise((resolve, reject) => {
      try {
        const res = api.runtime.sendMessage({ type, payload });
        if (res && typeof res.then === "function") {
          res.then(
            (r) => (r?.ok ? resolve(r.data) : reject(new Error(r?.error || "error"))),
            reject
          );
          return;
        }
      } catch (err) {
        reject(err);
        return;
      }
      api.runtime.sendMessage({ type, payload }, (r) => {
        const err = api.runtime.lastError;
        if (err) reject(new Error(err.message));
        else if (r?.ok) resolve(r.data);
        else reject(new Error(r?.error || "error"));
      });
    });
  }

  function applyStaticStrings() {
    document.documentElement.lang = locale;
    $("tab-workshop").textContent = t("tabWorkshop");
    $("tab-library").textContent = t("tabLibrary");
    $("tab-fx").textContent = t("tabFx");
    $("wp-enable-label").textContent = t("onFaceit");
    $("ws-search").placeholder = t("searchPlaceholder");
    $("ws-search-btn").textContent = t("searchBtn");
    $("ws-curated-title").textContent = t("curatedTitle");
    $("ws-curated-sub").textContent = t("curatedSub");
    $("ws-live-title").textContent = t("liveTitle");
    $("ws-more").textContent = t("loadMore");
    $("lib-drop-title").textContent = t("dropTitle");
    $("lib-drop-sub").textContent = t("dropSub");
    $("lib-url-label").textContent = t("urlLabel");
    $("lib-url-btn").textContent = t("importBtn");
    $("lib-title").textContent = t("libTitle");
    $("lib-rot-label").textContent = t("rotLabel");
    $("lib-clear").textContent = t("clearBtn");
    $("lib-empty").textContent = t("emptyLib");
    $("ws-perm-text").textContent = t("permText");
    $("ws-perm-btn").textContent = t("permBtn");
    $("quick-disable").textContent = t("removeBtn");
    $("fx-faceit-title").textContent = t("fxFaceit");
    $("fx-filters-title").textContent = t("fxFilters");
    $("fx-reset").textContent = t("fxReset");
    $("lbl-panel").textContent = t("lblPanel");
    $("lbl-dim").textContent = t("lblDim");
    $("lbl-blur").textContent = t("lblBlur");
    $("lbl-speed").textContent = t("lblSpeed");
    $("lbl-pause").textContent = t("lblPause");
    $("lbl-br").textContent = t("lblBr");
    $("lbl-ct").textContent = t("lblCt");
    $("lbl-sat").textContent = t("lblSat");
    $("lbl-warm").textContent = t("lblWarm");
    $("lbl-vig").textContent = t("lblVig");
    $("lbl-loop").textContent = t("lblLoop");
    $("prev-label").textContent = t("prevLabel");
    $("quick-title").textContent = t("quickTitle");
    $("quick-lbl-panel").textContent = t("quickPanel");
    $("quick-lbl-dim").textContent = t("quickDim");
    $("sort-toplist").textContent = t("sortToplist");
    $("sort-favorites").textContent = t("sortFavorites");
    $("sort-date").textContent = t("sortDate");
    $("sort-random").textContent = t("sortRandom");
  }

  function syncStageVisuals() {
    document.documentElement.style.setProperty("--csx-panel-alpha", String(opts.panel));
    document.documentElement.style.setProperty("--csx-dim", String(opts.dim));
    $("stage-shade").style.background = `rgba(6, 8, 13, ${opts.dim})`;

    const fxKey = activeMeta?.id || activeMeta?.src || "default";
    const fx = fxMap[fxKey];
    const blurCss = opts.blur > 0 ? `blur(${opts.blur}px)` : "";

    if (stageMediaEl) {
      if (globalThis.CsxWpFx) {
        globalThis.CsxWpFx.apply(stageMediaEl, $("stage-media"), fx, blurCss);
      } else {
        stageMediaEl.style.filter = blurCss;
      }
      stageMediaEl.style.transform =
        opts.blur > 0 ? `scale(${(1 + opts.blur / 180 + 0.02).toFixed(3)})` : "";
      if (stageMediaEl.tagName === "VIDEO") {
        stageMediaEl.playbackRate = Math.min(1, Math.max(0.5, opts.speed || 1));
      }
    }

    $("prev-active-name").textContent = activeMeta?.title || activeMeta?.id || t("noneSelected");
    $("quick-disable").hidden = !(enabled && activeMeta);
  }

  function clearStage() {
    if (stageShaderCancel) {
      stageShaderCancel();
      stageShaderCancel = null;
    }
    if (stageMediaEl) {
      stageMediaEl.remove();
      stageMediaEl = null;
    }
    if (stageObjUrl) {
      URL.revokeObjectURL(stageObjUrl);
      stageObjUrl = null;
    }
    $("stage-media")
      .querySelectorAll(".csx-fx-warm, .csx-fx-tint, .csx-fx-vig, .csx-fx-hold")
      .forEach((n) => n.remove());
  }

  function renderStageShader(shaderId) {
    const canvas = document.createElement("canvas");
    $("stage-media").prepend(canvas);
    stageMediaEl = canvas;

    const ctx = canvas.getContext("2d");
    const palettes = {
      "shader:cobalt": ["#0b101d", "#18264c", "#6080ff", "#3149a6"],
      "shader:cyber": ["#12091c", "#2e1240", "#ff3d9a", "#2ad4ff"],
      "shader:ember": ["#160c0a", "#32150c", "#ff5500", "#fdb510"],
      "shader:aurora": ["#091518", "#0f2c32", "#34d399", "#6080ff"],
      "shader:matrix": ["#050d08", "#0b1e12", "#22c55e", "#4ade80"],
      "shader:starfield": ["#060913", "#111936", "#8fa5ff", "#e2e8f0"],
      "shader:synthwave": ["#12071e", "#2b1046", "#ff2e97", "#7c3aed"],
      "shader:plasma": ["#0b1120", "#1b284e", "#38bdf8", "#818cf8"]
    };
    const [bg0, bg1, c1, c2] = palettes[shaderId] || palettes["shader:cobalt"];
    const particles = Array.from({ length: 32 }, (_, idx) => ({
      x: (idx * 0.6180339) % 1,
      y: (idx * 0.381966) % 1,
      r: 0.16 + ((idx % 6) * 0.045),
      vx: ((idx % 2 === 0 ? 1 : -1) * (0.012 + (idx % 5) * 0.004)),
      vy: ((idx % 3 === 0 ? 1 : -1) * (0.01 + (idx % 4) * 0.003)),
      color: idx % 2 === 0 ? c1 : c2
    }));

    const start = performance.now();
    let rafId = 0;

    function resize() {
      canvas.width = Math.max(480, Math.round(window.innerWidth * 0.5));
      canvas.height = Math.max(270, Math.round(window.innerHeight * 0.5));
    }

    function draw(now) {
      const tSec = ((now - start) / 1000) * Math.min(1, Math.max(0.5, opts.speed || 1));
      const g = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      g.addColorStop(0, bg0);
      g.addColorStop(1, bg1);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.globalCompositeOperation = "screen";
      for (const p of particles) {
        const px = (((p.x + p.vx * tSec) % 1 + 1) % 1) * canvas.width;
        const py = (((p.y + p.vy * tSec) % 1 + 1) % 1) * canvas.height;
        const rad = Math.max(canvas.width, canvas.height) * p.r;
        const rg = ctx.createRadialGradient(px, py, 0, px, py, rad);
        rg.addColorStop(0, p.color);
        rg.addColorStop(1, "transparent");
        ctx.globalAlpha = 0.25;
        ctx.fillStyle = rg;
        ctx.fillRect(px - rad, py - rad, rad * 2, rad * 2);
      }
      rafId = requestAnimationFrame(draw);
    }

    resize();
    window.addEventListener("resize", resize);
    rafId = requestAnimationFrame(draw);
    stageShaderCancel = () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }

  async function renderStage() {
    const key = enabled && activeMeta ? `${activeMeta.id}:${activeMeta.ver}` : null;
    if (key === stageRenderedKey) {
      syncStageVisuals();
      return;
    }

    stageRenderedKey = key;
    clearStage();

    if (!key) {
      syncStageVisuals();
      return;
    }

    if (activeMeta.kind === "shader" && activeMeta.shaderId) {
      renderStageShader(activeMeta.shaderId);
      syncStageVisuals();
      return;
    }

    const blob = await globalThis.CsxWpDb.get(activeMeta.id).catch(() => null);
    if (!blob || key !== stageRenderedKey) return;

    stageObjUrl = URL.createObjectURL(blob);
    stageMediaEl = document.createElement(activeMeta.kind === "video" ? "video" : "img");
    if (activeMeta.kind === "video") {
      Object.assign(stageMediaEl, { muted: true, loop: true, autoplay: true, playsInline: true });
    } else {
      stageMediaEl.alt = "";
    }
    stageMediaEl.src = stageObjUrl;
    $("stage-media").prepend(stageMediaEl);
    syncStageVisuals();
  }

  async function getLibrary() {
    const res = await api.storage.local.get("csxWpLib").catch(() => ({}));
    return Array.isArray(res.csxWpLib) ? res.csxWpLib : [];
  }

  async function activateItem(item) {
    const meta = {
      id: item.id,
      src: item.src || item.id,
      kind: item.kind || "image",
      shaderId: item.shaderId || null,
      mime: item.mime || "image/jpeg",
      w: item.w || 1920,
      h: item.h || 1080,
      bytes: item.bytes || 0,
      dur: item.dur || 0,
      title: item.title || item.id,
      ver: Date.now()
    };
    activeMeta = meta;
    activeThumb = item.thumb || "";
    enabled = true;
    $("wp-enabled").checked = true;

    await api.storage.local.set({
      csxWpEnabled: true,
      csxWpMeta: meta,
      csxWpThumb: item.thumb || "",
      csxWpRotAt: Date.now()
    });

    syncCardStates();
    syncFxControls();
    void renderStage();
  }

  async function saveBlobToLibrary({ id, src, kind, mime, w, h, bytes, dur, thumb, title, blob, shaderId }) {
    const lib = (await getLibrary()).filter((x) => x.id !== id);
    const entry = {
      id,
      src: src || id,
      kind,
      shaderId: shaderId || null,
      mime,
      w,
      h,
      bytes,
      dur: dur || 0,
      thumb: thumb || "",
      title: title || id,
      added: Date.now()
    };
    if (blob) {
      await globalThis.CsxWpDb.put(id, blob);
    }
    lib.unshift(entry);
    await api.storage.local.set({ csxWpLib: lib });
    await activateItem(entry);
    await renderLibrary();
  }

  function createThumbnailFromImageOrVideo(blob, kind) {
    return new Promise((resolve) => {
      const url = URL.createObjectURL(blob);
      const canvas = document.createElement("canvas");
      canvas.width = 384;
      canvas.height = 216;
      const ctx = canvas.getContext("2d");

      const finish = (srcEl, sw, sh) => {
        try {
          const scale = Math.max(384 / (sw || 1), 216 / (sh || 1));
          const dw = sw * scale;
          const dh = sh * scale;
          ctx.drawImage(srcEl, (384 - dw) / 2, (216 - dh) / 2, dw, dh);
          URL.revokeObjectURL(url);
          resolve({ thumb: canvas.toDataURL("image/jpeg", 0.8), w: sw || 1920, h: sh || 1080 });
        } catch {
          URL.revokeObjectURL(url);
          resolve({ thumb: "", w: sw || 1920, h: sh || 1080 });
        }
      };

      if (kind === "video") {
        const v = document.createElement("video");
        v.muted = true;
        v.playsInline = true;
        v.preload = "auto";
        v.onloadeddata = () => {
          v.currentTime = Math.min(0.5, (v.duration || 1) / 2);
        };
        v.onseeked = () => finish(v, v.videoWidth, v.videoHeight);
        v.onerror = () => {
          URL.revokeObjectURL(url);
          resolve({ thumb: "", w: 1920, h: 1080, dur: 0 });
        };
        v.src = url;
      } else {
        const img = new Image();
        img.onload = () => finish(img, img.naturalWidth, img.naturalHeight);
        img.onerror = () => {
          URL.revokeObjectURL(url);
          resolve({ thumb: "", w: 1920, h: 1080 });
        };
        img.src = url;
      }
    });
  }

  async function fetchBlobSmart(url, allowAnyHttps = false) {
    try {
      const direct = await fetch(url, { mode: "cors", credentials: "omit" });
      if (direct.ok) {
        return await direct.blob();
      }
    } catch {
      // Fallback to background fetch proxy when CORS blocks direct fetch.
    }
    const res = await sendMsg("csx-wp-fetch-media", { url, allowAnyHttps });
    const bin = atob(res.base64);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: res.mime });
  }

  function detectKindFromMimeOrUrl(mime, nameOrUrl) {
    const m = String(mime || "").toLowerCase();
    const u = String(nameOrUrl || "").toLowerCase().split("?")[0];
    if (m === "image/gif" || u.endsWith(".gif")) return "gif";
    if (m.startsWith("video/") || /\.(mp4|webm|mov|m4v)$/.test(u)) return "video";
    if (m.startsWith("image/") || /\.(png|jpe?g|webp|avif)$/.test(u)) return "image";
    return null;
  }

  async function installFromCatalogItem(item, cardEl) {
    if (downloading.has(item.id)) return;
    if (item.kind === "shader") {
      await saveBlobToLibrary({
        id: item.id,
        src: item.id,
        kind: "shader",
        shaderId: item.shaderId,
        mime: "text/plain",
        w: 3840,
        h: 2160,
        bytes: 0,
        thumb: "",
        title: typeof item.title === "object" ? item.title[locale] || item.title.en : item.title
      });
      return;
    }

    const existing = (await getLibrary()).find((x) => x.id === item.id);
    if (existing) {
      await activateItem(existing);
      return;
    }

    downloading.add(item.id);
    const pill = cardEl.querySelector(".csx-wp-card-pill");
    const bar = cardEl.querySelector(".csx-wp-card-bar");
    if (pill) pill.textContent = t("loading");
    if (bar) bar.style.width = "40%";

    try {
      const blob = await fetchBlobSmart(item.url, false);
      if (bar) bar.style.width = "85%";
      const kind = item.kind || detectKindFromMimeOrUrl(blob.type, item.url) || "image";
      const meta = await createThumbnailFromImageOrVideo(blob, kind);
      const title =
        typeof item.title === "object"
          ? item.title[locale] || item.title.en
          : item.title || item.id;

      await saveBlobToLibrary({
        id: item.id,
        src: item.id,
        kind,
        mime: item.mime || blob.type || "image/jpeg",
        w: item.w || meta.w,
        h: item.h || meta.h,
        bytes: blob.size,
        thumb: meta.thumb || item.thumb || "",
        title,
        blob
      });
    } catch (err) {
      setLibMessage(err?.message || "Download error", "err");
    } finally {
      downloading.delete(item.id);
      if (bar) bar.style.width = "0";
      syncCardStates();
    }
  }

  function buildCatalogCard(item, { isLibrary = false } = {}) {
    const card = document.createElement("div");
    card.className = "csx-wp-card";
    card.dataset.wpId = item.id;
    card.tabIndex = 0;
    card.setAttribute("role", "button");

    const isOn = activeMeta?.id === item.id && enabled;
    card.classList.toggle("is-on", isOn);

    if (item.kind === "shader" && SHADER_THUMBS[item.shaderId || item.id]) {
      const grad = document.createElement("div");
      grad.className = "csx-wp-shader-thumb";
      grad.style.background = SHADER_THUMBS[item.shaderId || item.id];
      card.appendChild(grad);
    } else if (item.thumb) {
      const img = document.createElement("img");
      img.className = "csx-wp-card-thumb";
      img.loading = "lazy";
      img.decoding = "async";
      img.alt = "";
      img.src = item.thumb;
      card.appendChild(img);
    }

    if (item.kind === "shader") {
      const tag = document.createElement("span");
      tag.className = "csx-wp-card-kind";
      tag.textContent = t("liveTag");
      card.appendChild(tag);
    } else if (item.kind === "video" || item.kind === "gif") {
      const tag = document.createElement("span");
      tag.className = "csx-wp-card-kind";
      tag.textContent = t(item.kind === "video" ? "videoTag" : "gifTag");
      card.appendChild(tag);
    }

    if (isLibrary) {
      const del = document.createElement("button");
      del.type = "button";
      del.className = "csx-wp-card-del";
      del.textContent = "×";
      del.addEventListener("click", async (e) => {
        e.stopPropagation();
        if (!del.dataset.sure) {
          del.dataset.sure = "1";
          del.classList.add("sure");
          del.textContent = t("clearSure");
          setTimeout(() => {
            delete del.dataset.sure;
            del.classList.remove("sure");
            del.textContent = "×";
          }, 2600);
          return;
        }
        await deleteLibraryItem(item.id);
      });
      card.appendChild(del);
    }

    const meta = document.createElement("div");
    meta.className = "csx-wp-card-meta";

    const info = document.createElement("div");
    info.className = "csx-wp-card-info";

    const title = document.createElement("div");
    title.className = "csx-wp-card-title";
    title.textContent =
      typeof item.title === "object" ? item.title[locale] || item.title.en : item.title || item.id;

    const sub = document.createElement("div");
    sub.className = "csx-wp-card-sub";
    if (item.sub) {
      sub.textContent = item.sub;
    } else {
      const mb = item.bytes > 0 ? ` · ${(item.bytes / (1024 * 1024)).toFixed(1)} MB` : "";
      sub.textContent = `${item.w || 1920}×${item.h || 1080}${mb}`;
    }

    info.append(title, sub);

    const pill = document.createElement("span");
    pill.className = "csx-wp-card-pill";
    pill.textContent = isOn ? t("active") : t("install");

    const bar = document.createElement("div");
    bar.className = "csx-wp-card-bar";

    meta.append(info, pill);
    card.append(meta, bar);

    const onTrigger = () => {
      if (isLibrary) void activateItem(item);
      else void installFromCatalogItem(item, card);
    };
    card.addEventListener("click", onTrigger);
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onTrigger();
      }
    });

    return card;
  }

  function syncCardStates() {
    document.querySelectorAll(".csx-wp-card[data-wp-id]").forEach((card) => {
      const id = card.dataset.wpId;
      const isOn = activeMeta?.id === id && enabled;
      card.classList.toggle("is-on", isOn);
      const pill = card.querySelector(".csx-wp-card-pill");
      if (pill && !downloading.has(id)) {
        pill.textContent = isOn ? t("active") : t("install");
      }
    });
  }

  async function deleteLibraryItem(id) {
    const lib = (await getLibrary()).filter((item) => item.id !== id);
    await api.storage.local.set({ csxWpLib: lib });
    await globalThis.CsxWpDb.del(id).catch(() => {});
    if (activeMeta?.id === id) {
      activeMeta = null;
      await api.storage.local.remove(["csxWpMeta", "csxWpThumb"]);
      void renderStage();
    }
    await renderLibrary();
    syncCardStates();
  }

  async function renderLibrary() {
    const lib = await getLibrary();
    const grid = $("lib-grid");
    grid.replaceChildren();
    $("lib-empty").hidden = lib.length > 0;
    $("lib-clear").hidden = lib.length === 0;
    for (const item of lib) {
      grid.appendChild(buildCatalogCard(item, { isLibrary: true }));
    }
  }

  async function loadCurated() {
    const grid = $("ws-curated-grid");
    try {
      const data = await sendMsg("csx-wp-curated");
      const items = Array.isArray(data?.items) ? data.items : [];
      grid.replaceChildren();
      for (const item of items) {
        grid.appendChild(buildCatalogCard(item));
      }
    } catch {
      grid.replaceChildren();
    }
  }

  async function checkWallhavenPermission() {
    try {
      const has = await api.permissions.contains({
        origins: ["https://wallhaven.cc/*"]
      });
      $("ws-perm-banner").hidden = has;
      return has;
    } catch {
      $("ws-perm-banner").hidden = true;
      return true;
    }
  }

  async function loadWallhaven(append = false) {
    if (wsLoading) return;
    wsLoading = true;

    const grid = $("ws-grid");
    const status = $("ws-live-status");
    const empty = $("ws-empty");
    const moreBtn = $("ws-more");

    if (!append) {
      wsPage = 1;
      grid.replaceChildren();
    }
    status.textContent = t("loading");
    empty.hidden = true;
    moreBtn.hidden = true;

    const cat = CATEGORIES.find((c) => c.id === activeCat) || CATEGORIES[0];
    const query = [cat.q, searchQuery].filter(Boolean).join(" ").trim();

    try {
      const res = await sendMsg("csx-wp-wallhaven", {
        q: query,
        categories: cat.categories,
        sorting: activeSort,
        topRange: "1M",
        atleast: "1920x1080",
        page: wsPage
      });

      const items = Array.isArray(res?.items) ? res.items : [];
      wsLastPage = Number(res?.meta?.lastPage) || wsPage;

      for (const it of items) {
        grid.appendChild(
          buildCatalogCard({
            id: `wh:${it.id}`,
            kind: "image",
            title: `${it.resolution} · ${it.category}`,
            sub: `${(it.bytes / (1024 * 1024)).toFixed(1)} MB · ${it.mime.replace("image/", "").toUpperCase()}`,
            w: it.w,
            h: it.h,
            bytes: it.bytes,
            mime: it.mime,
            url: it.url,
            thumb: it.thumb
          })
        );
      }

      status.textContent = res?.meta?.total ? `${res.meta.total} обоев` : "";
      empty.hidden = grid.children.length > 0;
      empty.textContent = "Ничего не найдено по этому запросу.";
      moreBtn.hidden = wsPage >= wsLastPage;
    } catch (err) {
      status.textContent = "";
      empty.hidden = grid.children.length > 0;
      empty.textContent = err?.message || "Не удалось загрузить каталог Wallhaven";
      await checkWallhavenPermission();
    } finally {
      wsLoading = false;
    }
  }

  function setLibMessage(msg, kind = "") {
    const el = $("lib-msg");
    el.textContent = msg || "";
    el.className = kind ? `csx-wp-msg ${kind}` : "csx-wp-msg";
  }

  async function importLocalFile(file) {
    if (!file) return;
    const kind = detectKindFromMimeOrUrl(file.type, file.name);
    if (!kind) {
      setLibMessage("Поддерживаются MP4, WebM, GIF, PNG, JPG, WebP", "err");
      return;
    }
    if (file.size > 150 * 1024 * 1024) {
      setLibMessage("Файл слишком большой (макс. 150 МБ)", "err");
      return;
    }
    setLibMessage(t("loading"));
    try {
      const meta = await createThumbnailFromImageOrVideo(file, kind);
      const id = `local:${Date.now().toString(36)}`;
      const title = file.name.replace(/\.[^.]+$/, "").slice(0, 42) || "Custom";
      await saveBlobToLibrary({
        id,
        src: id,
        kind,
        mime: file.type || (kind === "video" ? "video/mp4" : "image/png"),
        w: meta.w,
        h: meta.h,
        bytes: file.size,
        thumb: meta.thumb,
        title,
        blob: file
      });
      setLibMessage(t("savedMsg"), "ok");
    } catch {
      setLibMessage("Не удалось прочитать файл", "err");
    }
  }

  async function importDirectUrl(rawUrl) {
    const trimmed = String(rawUrl || "").trim();
    if (!/^https:\/\/.+/.test(trimmed)) {
      setLibMessage("Нужна корректная HTTPS-ссылка", "err");
      return;
    }
    $("lib-url-btn").disabled = true;
    setLibMessage(t("loading"));
    try {
      const blob = await fetchBlobSmart(trimmed, true);
      const kind = detectKindFromMimeOrUrl(blob.type, trimmed);
      if (!kind) throw new Error("Неподдерживаемый формат файла");
      const meta = await createThumbnailFromImageOrVideo(blob, kind);
      const fileName = trimmed.split("/").pop()?.split("?")[0]?.slice(0, 38) || "URL Wallpaper";
      const id = `url:${Date.now().toString(36)}`;
      await saveBlobToLibrary({
        id,
        src: id,
        kind,
        mime: blob.type,
        w: meta.w,
        h: meta.h,
        bytes: blob.size,
        thumb: meta.thumb,
        title: fileName,
        blob
      });
      $("lib-url").value = "";
      setLibMessage(t("savedMsg"), "ok");
    } catch (err) {
      setLibMessage(err?.message || "Ошибка загрузки по ссылке", "err");
    } finally {
      $("lib-url-btn").disabled = false;
    }
  }

  function renderCategoryChips() {
    const wrap = $("ws-cats");
    wrap.replaceChildren();
    for (const cat of CATEGORIES) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `csx-wp-chip${activeCat === cat.id ? " is-on" : ""}`;
      btn.textContent = cat[locale] || cat.en;
      btn.addEventListener("click", () => {
        activeCat = cat.id;
        renderCategoryChips();
        void loadWallhaven(false);
      });
      wrap.appendChild(btn);
    }
  }

  function syncRangeFill(el) {
    if (!el) return;
    const min = Number(el.min || 0);
    const max = Number(el.max || 100);
    const val = Number(el.value || 0);
    const pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
    el.style.setProperty("--pct", `${Math.max(0, Math.min(100, pct)).toFixed(1)}%`);
  }

  function renderPresetButtons() {
    const wrap = $("fx-presets");
    wrap.replaceChildren();
    const fxKey = activeMeta?.id || activeMeta?.src || "default";
    const cur = globalThis.CsxWpFx.norm(fxMap[fxKey]);
    const fallbackBg =
      SHADER_THUMBS[activeMeta?.shaderId || activeMeta?.id] ||
      "linear-gradient(135deg, #161b25 0%, #24345c 50%, #6080ff 100%)";

    for (const preset of PRESET_LABELS) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `csx-wp-preset-btn${cur.fx === preset.id ? " is-on" : ""}`;

      const preview = document.createElement("div");
      preview.className = "csx-wp-preset-preview";
      if (activeThumb) {
        preview.style.backgroundImage = `url("${activeThumb}")`;
      } else {
        preview.style.background = fallbackBg;
      }

      const fxSpec = { ...cur, fx: preset.id };
      preview.style.filter = globalThis.CsxWpFx.filter(fxSpec);
      globalThis.CsxWpFx.apply(null, preview, fxSpec);

      const label = document.createElement("span");
      label.className = "csx-wp-preset-label";
      label.textContent = preset[locale] || preset.en;

      btn.append(preview, label);
      btn.addEventListener("click", () => {
        updateCurrentFx({ fx: preset.id });
      });
      wrap.appendChild(btn);
    }
  }

  let saveOptsTimer = 0;
  function saveOptsSoon() {
    clearTimeout(saveOptsTimer);
    saveOptsTimer = setTimeout(() => {
      api.storage.local.set({ csxWpOpts: { ...opts } }).catch(() => {});
    }, 80);
  }

  let saveFxTimer = 0;
  function saveFxSoon() {
    clearTimeout(saveFxTimer);
    saveFxTimer = setTimeout(() => {
      api.storage.local.set({ csxWpFx: { ...fxMap } }).catch(() => {});
    }, 120);
  }

  function syncOptControls() {
    const panelPct = Math.round((1 - opts.panel) * 100);
    const dimPct = Math.round(opts.dim * 100);
    const speedPct = Math.round((opts.speed || 1) * 100);

    $("opt-panel").value = String(panelPct);
    $("val-panel").textContent = `${panelPct}%`;
    $("quick-panel").value = String(panelPct);
    $("quick-val-panel").textContent = `${panelPct}%`;

    $("opt-dim").value = String(dimPct);
    $("val-dim").textContent = `${dimPct}%`;
    $("quick-dim").value = String(dimPct);
    $("quick-val-dim").textContent = `${dimPct}%`;

    $("opt-blur").value = String(opts.blur);
    $("val-blur").textContent = `${opts.blur}px`;
    $("opt-speed").value = String(speedPct);
    $("val-speed").textContent = `${speedPct}%`;
    $("opt-pause").checked = opts.pause !== false;

    for (const id of ["opt-panel", "quick-panel", "opt-dim", "quick-dim", "opt-blur", "opt-speed"]) {
      syncRangeFill($(id));
    }
  }

  function syncFxControls() {
    const fxKey = activeMeta?.id || activeMeta?.src || "default";
    const fx = globalThis.CsxWpFx.norm(fxMap[fxKey]);
    $("fx-br").value = String(fx.br);
    $("val-br").textContent = `${fx.br}%`;
    $("fx-ct").value = String(fx.ct);
    $("val-ct").textContent = `${fx.ct}%`;
    $("fx-sat").value = String(fx.sat);
    $("val-sat").textContent = `${fx.sat}%`;
    $("fx-warm").value = String(fx.warm);
    $("val-warm").textContent = fx.warm > 0 ? `+${fx.warm}` : String(fx.warm);
    $("fx-vig").value = String(fx.vig);
    $("val-vig").textContent = `${fx.vig}%`;
    $("fx-loop").checked = fx.loop === true;
    $("fx-loop-row").hidden = activeMeta?.kind !== "video";

    for (const id of ["fx-br", "fx-ct", "fx-sat", "fx-warm", "fx-vig"]) {
      syncRangeFill($(id));
    }
    renderPresetButtons();
  }

  function updateCurrentFx(patch) {
    const fxKey = activeMeta?.id || activeMeta?.src || "default";
    const next = globalThis.CsxWpFx.norm({ ...(fxMap[fxKey] || {}), ...patch });
    if (globalThis.CsxWpFx.isDefault(next)) {
      delete fxMap[fxKey];
    } else {
      fxMap[fxKey] = next;
    }
    syncFxControls();
    syncStageVisuals();
    saveFxSoon();
  }

  function switchTab(tabId) {
    document.querySelectorAll(".csx-wp-tab").forEach((btn) => {
      const active = btn.dataset.tab === tabId;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    document.querySelectorAll(".csx-wp-pane").forEach((pane) => {
      pane.hidden = pane.dataset.pane !== tabId;
    });
  }

  function bindEvents() {
    document.querySelectorAll(".csx-wp-tab").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    $("wp-enabled").addEventListener("change", (e) => {
      enabled = e.target.checked;
      api.storage.local.set({ csxWpEnabled: enabled }).catch(() => {});
      syncCardStates();
      void renderStage();
    });

    $("quick-disable").addEventListener("click", () => {
      enabled = false;
      $("wp-enabled").checked = false;
      api.storage.local.set({ csxWpEnabled: false }).catch(() => {});
      syncCardStates();
      void renderStage();
    });

    $("wp-open-faceit").addEventListener("click", () => {
      api.tabs.create({ url: "https://www.faceit.com/" }).catch(() => {});
    });

    $("ws-search-btn").addEventListener("click", () => {
      searchQuery = $("ws-search").value.trim();
      void loadWallhaven(false);
    });
    $("ws-search").addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        searchQuery = $("ws-search").value.trim();
        void loadWallhaven(false);
      }
    });

    document.querySelectorAll("#ws-sort .csx-wp-seg").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeSort = btn.dataset.sort;
        document.querySelectorAll("#ws-sort .csx-wp-seg").forEach((b) =>
          b.classList.toggle("is-active", b === btn)
        );
        void loadWallhaven(false);
      });
    });

    $("ws-more").addEventListener("click", () => {
      wsPage += 1;
      void loadWallhaven(true);
    });

    $("ws-perm-btn").addEventListener("click", async () => {
      try {
        const granted = await api.permissions.request({
          origins: ["https://wallhaven.cc/*", "https://*.wallhaven.cc/*"]
        });
        if (granted) {
          $("ws-perm-banner").hidden = true;
          void loadWallhaven(false);
          return;
        }
      } catch {
        // Fallback below if browser denies or prompt is unavailable.
      }
      $("ws-perm-text").textContent =
        "Откройте about:addons → CYBERSHOKE → Разрешения и включите доступ к wallhaven.cc";
    });

    $("lib-file").addEventListener("change", (e) => {
      void importLocalFile(e.target.files?.[0]);
      e.target.value = "";
    });
    const drop = $("lib-drop");
    ["dragenter", "dragover"].forEach((ev) =>
      drop.addEventListener(ev, (e) => {
        e.preventDefault();
        drop.classList.add("over");
      })
    );
    ["dragleave", "drop"].forEach((ev) =>
      drop.addEventListener(ev, (e) => {
        e.preventDefault();
        drop.classList.remove("over");
      })
    );
    drop.addEventListener("drop", (e) => void importLocalFile(e.dataTransfer?.files?.[0]));

    $("lib-url-btn").addEventListener("click", () => void importDirectUrl($("lib-url").value));

    $("lib-rot").addEventListener("change", (e) => {
      const every = Number(e.target.value) || 0;
      api.storage.local.set({ csxWpRot: { every }, csxWpRotAt: Date.now() }).catch(() => {});
    });

    $("lib-clear").addEventListener("click", async () => {
      const btn = $("lib-clear");
      if (!btn.dataset.sure) {
        btn.dataset.sure = "1";
        btn.textContent = t("clearSure");
        setTimeout(() => {
          delete btn.dataset.sure;
          btn.textContent = t("clearBtn");
        }, 2600);
        return;
      }
      delete btn.dataset.sure;
      btn.textContent = t("clearBtn");
      await globalThis.CsxWpDb.clear().catch(() => {});
      activeMeta = null;
      await api.storage.local.remove(["csxWpLib", "csxWpMeta", "csxWpThumb"]);
      await renderLibrary();
      syncCardStates();
      void renderStage();
    });

    const onPanelInput = (val) => {
      opts.panel = Number((1 - val / 100).toFixed(2));
      syncOptControls();
      syncStageVisuals();
      saveOptsSoon();
    };
    const onDimInput = (val) => {
      opts.dim = Number((val / 100).toFixed(2));
      syncOptControls();
      syncStageVisuals();
      saveOptsSoon();
    };
    $("opt-panel").addEventListener("input", (e) => onPanelInput(Number(e.target.value)));
    $("quick-panel").addEventListener("input", (e) => onPanelInput(Number(e.target.value)));
    $("opt-dim").addEventListener("input", (e) => onDimInput(Number(e.target.value)));
    $("quick-dim").addEventListener("input", (e) => onDimInput(Number(e.target.value)));

    $("opt-blur").addEventListener("input", (e) => {
      opts.blur = Number(e.target.value);
      syncOptControls();
      syncStageVisuals();
      saveOptsSoon();
    });
    $("opt-speed").addEventListener("input", (e) => {
      opts.speed = Number(e.target.value) / 100;
      syncOptControls();
      syncStageVisuals();
      saveOptsSoon();
    });
    $("opt-pause").addEventListener("change", (e) => {
      opts.pause = e.target.checked;
      saveOptsSoon();
    });

    for (const key of ["br", "ct", "sat", "warm", "vig"]) {
      const slider = $(`fx-${key}`);
      slider.addEventListener("input", (e) => updateCurrentFx({ [key]: Number(e.target.value) }));
      slider.addEventListener("dblclick", () =>
        updateCurrentFx({ [key]: globalThis.CsxWpFx.DEF[key] })
      );
    }
    $("fx-loop").addEventListener("change", (e) => updateCurrentFx({ loop: e.target.checked }));
    $("fx-reset").addEventListener("click", () => {
      const fxKey = activeMeta?.id || activeMeta?.src || "default";
      delete fxMap[fxKey];
      syncFxControls();
      syncStageVisuals();
      saveFxSoon();
    });
  }

  async function init() {
    const [syncData, localData] = await Promise.all([
      api.storage.sync.get("settings").catch(() => ({})),
      api.storage.local
        .get(["csxWpEnabled", "csxWpMeta", "csxWpThumb", "csxWpOpts", "csxWpFx", "csxWpRot"])
        .catch(() => ({}))
    ]);

    const rawLang = syncData?.settings?.values?.language;
    locale = resolveLocale(rawLang && rawLang !== "auto" ? rawLang : "");
    enabled = localData.csxWpEnabled === true;
    activeMeta = localData.csxWpMeta || null;
    activeThumb = typeof localData.csxWpThumb === "string" ? localData.csxWpThumb : "";
    opts = { ...DEFAULT_OPTS, ...(localData.csxWpOpts || {}) };
    fxMap = localData.csxWpFx || {};

    $("wp-enabled").checked = enabled;
    $("lib-rot").value = String(Number(localData.csxWpRot?.every || 0));

    applyStaticStrings();
    renderCategoryChips();
    syncOptControls();
    syncFxControls();
    bindEvents();

    await Promise.all([renderLibrary(), loadCurated(), checkWallhavenPermission()]);
    void renderStage();
    void loadWallhaven(false);
  }

  void init();
})();
