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

  const LEVEL_PRESETS = {
    classic: {
      label: { ru: "FACEIT Classic", uk: "FACEIT Classic", en: "FACEIT Classic" },
      colors: {
        1: "#eeeeee", 2: "#1ce400", 3: "#1ce400", 4: "#ffc800", 5: "#ffc800",
        6: "#ffc800", 7: "#ffc800", 8: "#ff6309", 9: "#ff6309", 10: "#fe1f00",
        11: "#ff2e63", 12: "#ff2e63", 13: "#ec4899", 14: "#d946ef", 15: "#d946ef",
        16: "#c084fc", 17: "#a855f7", 18: "#8b5cf6", 19: "#38bdf8", 20: "#00e5ff"
      }
    },
    cyberpunk: {
      label: { ru: "Cyberpunk", uk: "Cyberpunk", en: "Cyberpunk" },
      colors: {
        1: "#94a3b8", 2: "#60a5fa", 3: "#38bdf8", 4: "#22d3ee", 5: "#06b6d4",
        6: "#6080ff", 7: "#6366f1", 8: "#818cf8", 9: "#a855f7", 10: "#c084fc",
        11: "#d946ef", 12: "#e879f9", 13: "#f472b6", 14: "#fb7185", 15: "#f43f5e",
        16: "#ff2e97", 17: "#ff1f8f", 18: "#ff4d6d", 19: "#00f5d4", 20: "#00e5ff"
      }
    },
    toxic: {
      label: { ru: "Toxic Matrix", uk: "Toxic Matrix", en: "Toxic Matrix" },
      colors: {
        1: "#cbd5e1", 2: "#a7f3d0", 3: "#6ee7b7", 4: "#34d399", 5: "#10b981",
        6: "#059669", 7: "#22c55e", 8: "#4ade80", 9: "#84cc16", 10: "#a3e635",
        11: "#bef264", 12: "#d9f99d", 13: "#65a30d", 14: "#4d7c0f", 15: "#16a34a",
        16: "#00ff9d", 17: "#00ff7f", 18: "#39ff14", 19: "#76ff03", 20: "#00ff66"
      }
    },
    bloodmoon: {
      label: { ru: "Blood Moon", uk: "Blood Moon", en: "Blood Moon" },
      colors: {
        1: "#d4d4d8", 2: "#fde047", 3: "#facc15", 4: "#fbbf24", 5: "#f59e0b",
        6: "#fb923c", 7: "#f97316", 8: "#ea580c", 9: "#ef4444", 10: "#dc2626",
        11: "#b91c1c", 12: "#e11d48", 13: "#be123c", 14: "#f43f5e", 15: "#ff2a55",
        16: "#ff1a4b", 17: "#ff003c", 18: "#ff3366", 19: "#ff5c8a", 20: "#ff0040"
      }
    },
    frostbite: {
      label: { ru: "Frostbite", uk: "Frostbite", en: "Frostbite" },
      colors: {
        1: "#f8fafc", 2: "#e0f2fe", 3: "#bae6fd", 4: "#7dd3fc", 5: "#38bdf8",
        6: "#0ea5e9", 7: "#0284c7", 8: "#3b82f6", 9: "#2563eb", 10: "#6080ff",
        11: "#4f46e5", 12: "#6366f1", 13: "#818cf8", 14: "#a5b4fc", 15: "#67e8f9",
        16: "#22d3ee", 17: "#06b6d4", 18: "#00e5ff", 19: "#7df9ff", 20: "#b8ffff"
      }
    },
    royalgold: {
      label: { ru: "Royal Gold", uk: "Royal Gold", en: "Royal Gold" },
      colors: {
        1: "#d6d3d1", 2: "#b45309", 3: "#cd7f32", 4: "#d97706", 5: "#f59e0b",
        6: "#fbbf24", 7: "#fcd34d", 8: "#fde047", 9: "#fef08a", 10: "#ffd700",
        11: "#ffcf33", 12: "#ffc400", 13: "#ffb700", 14: "#ffa600", 15: "#ffe066",
        16: "#ffea85", 17: "#fff3b0", 18: "#ffd166", 19: "#ffca3a", 20: "#ffe66d"
      }
    },
    synthwave: {
      label: { ru: "Synthwave", uk: "Synthwave", en: "Synthwave" },
      colors: {
        1: "#e9d5ff", 2: "#d8b4fe", 3: "#c084fc", 4: "#a855f7", 5: "#9333ea",
        6: "#7e22ce", 7: "#e879f9", 8: "#d946ef", 9: "#ec4899", 10: "#ff2e97",
        11: "#ff4d8d", 12: "#ff6b6b", 13: "#ff8e53", 14: "#ffa94d", 15: "#ffd43b",
        16: "#ff70a6", 17: "#ff9770", 18: "#ffd670", 19: "#e0aaff", 20: "#ff00cc"
      }
    },
    obsidian: {
      label: { ru: "Obsidian Ice", uk: "Obsidian Ice", en: "Obsidian Ice" },
      colors: {
        1: "#475569", 2: "#64748b", 3: "#78859b", 4: "#94a3b8", 5: "#a8b5c8",
        6: "#cbd5e1", 7: "#dbe4ef", 8: "#e2e8f0", 9: "#f1f5f9", 10: "#ffffff",
        11: "#e2e8f0", 12: "#cbd5e1", 13: "#94a3b8", 14: "#7dd3fc", 15: "#93c5fd",
        16: "#bfdbfe", 17: "#dbeafe", 18: "#eff6ff", 19: "#f8fafc", 20: "#ffffff"
      }
    }
  };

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
      tabCommunity: "Сообщество",
      tabWorkshop: "Мастерская",
      tabLibrary: "Мои обои",
      tabFx: "Вид и FX",
      cmTitle: "Обои от сообщества",
      cmPublishBtn: "+ Опубликовать",
      cmMore: "Загрузить ещё",
      cmEmpty: "По этому запросу обоев пока нет — станьте первым, кто опубликует!",
      cmSearchPlaceholder: "Поиск обоев сообщества или 8-значный код...",
      myPubTitle: "Мои публикации",
      myPubEmpty: "Вы ещё не публиковали свои обои.",
      visPublic: "Публичные",
      visUnlisted: "По коду",
      visPrivate: "Приватные",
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
      tabCommunity: "Спільнота",
      tabWorkshop: "Майстерня",
      tabLibrary: "Мої шпалери",
      tabFx: "Вигляд та FX",
      cmTitle: "Шпалери від спільноти",
      cmPublishBtn: "+ Опублікувати",
      cmMore: "Завантажити ще",
      cmEmpty: "За цим запитом шпалер поки немає — станьте першим, хто опублікує!",
      cmSearchPlaceholder: "Пошук шпалер спільноти або 8-значний код...",
      myPubTitle: "Мої публікації",
      myPubEmpty: "Ви ще не публікували свої шпалери.",
      visPublic: "Публічні",
      visUnlisted: "За кодом",
      visPrivate: "Приватні",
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
      tabCommunity: "Community",
      tabWorkshop: "Workshop",
      tabLibrary: "My Wallpapers",
      tabFx: "Appearance & FX",
      cmTitle: "Community Wallpapers",
      cmPublishBtn: "+ Publish",
      cmMore: "Load more",
      cmEmpty: "No community wallpapers found yet — be the first to publish!",
      cmSearchPlaceholder: "Search community wallpapers or 8-char code...",
      myPubTitle: "My Publications",
      myPubEmpty: "You haven't published any wallpapers yet.",
      visPublic: "Public",
      visUnlisted: "Unlisted (code)",
      visPrivate: "Private",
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
  let cmCat = "all";
  let cmSort = "popular";
  let cmQuery = "";
  let cmOffset = 0;
  let cmLoading = false;
  let pubFile = null;
  let likedIds = new Set();
  let levelColors = {
    enabled: false,
    preset: "classic",
    colors: { ...LEVEL_PRESETS.classic.colors }
  };
  let saveLvlTimer = 0;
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
    $("tab-community").textContent = t("tabCommunity");
    $("tab-workshop").textContent = t("tabWorkshop");
    $("tab-library").textContent = t("tabLibrary");
    $("tab-fx").textContent = t("tabFx");
    $("cm-title").textContent = t("cmTitle");
    $("cm-open-publish").textContent = t("cmPublishBtn");
    $("cm-more").textContent = t("cmMore");
    $("cm-search").placeholder = t("cmSearchPlaceholder");
    $("cm-search-btn").textContent = t("searchBtn");
    $("my-pub-title").textContent = t("myPubTitle");
    $("my-pub-empty").textContent = t("myPubEmpty");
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

  function buildCatalogCard(item, { isLibrary = false, onTriggerOverride = null } = {}) {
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
    } else if (item.kind === "video") {
      const grad = document.createElement("div");
      grad.className = "csx-wp-shader-thumb";
      grad.style.background = "linear-gradient(135deg, #101624 0%, #1d2842 60%, #344a7d 100%)";
      card.appendChild(grad);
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

    const onTrigger = (e) => {
      if (onTriggerOverride) {
        onTriggerOverride(e, card);
        return;
      }
      if (isLibrary) void activateItem(item);
      else void installFromCatalogItem(item, card);
    };
    card.addEventListener("click", onTrigger);
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onTrigger(e);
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

  function renderCommunityCategories() {
    const wrap = $("cm-cats");
    if (!wrap) return;
    wrap.textContent = "";
    for (const cat of CATEGORIES) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "csx-wp-chip";
      btn.classList.toggle("is-active", cat.id === cmCat);
      btn.textContent = cat[locale] || cat.en;
      btn.addEventListener("click", () => {
        cmCat = cat.id;
        renderCommunityCategories();
        void loadCommunity(false);
      });
      wrap.appendChild(btn);
    }
  }

  function setPubMsg(text, type = "") {
    const el = $("pub-msg");
    if (!el) return;
    el.textContent = text || "";
    el.className = `csx-wp-msg ${type}`.trim();
  }

  function communityRowToCatalogItem(row) {
    const isShader = row.media_type === "shader" || String(row.media_url).startsWith("shader:");
    return {
      id: isShader ? row.media_url : `cm_${row.id}`,
      kind: isShader ? "shader" : row.media_type || "image",
      shaderId: isShader ? row.media_url : undefined,
      url: row.media_url,
      thumb: isShader
        ? ""
        : row.thumb_url || (row.media_type !== "video" ? row.media_url : ""),
      title: row.title,
      sub: `by ${row.author_name || "Anonymous"} · ↓${row.installs || 0}`
    };
  }

  function buildCommunityCard(row, { isMine = false } = {}) {
    const item = communityRowToCatalogItem(row);
    const card = buildCatalogCard(item, {
      isLibrary: false,
      onTriggerOverride: (e, targetCard) => {
        if (e?.target?.closest?.("button, select, option")) return;
        void installFromCatalogItem(item, targetCard).then(() => {
          if (!row.isSeed) void globalThis.CsxWpCommunity?.incStat(row.id, "installs");
        });
      }
    });

    const topActions = document.createElement("div");
    topActions.className = "csx-wp-card-actions-top";

    const likeBtn = document.createElement("button");
    likeBtn.type = "button";
    likeBtn.className = "csx-wp-like-btn";
    let likes = Number(row.likes || 0);
    const isLiked = likedIds.has(row.id);
    if (isLiked) likeBtn.classList.add("is-liked");
    likeBtn.textContent = `♥ ${likes}`;
    likeBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      if (likedIds.has(row.id)) return;
      likedIds.add(row.id);
      likes += 1;
      likeBtn.classList.add("is-liked");
      likeBtn.textContent = `♥ ${likes}`;
      await globalThis.CsxWpCommunity?.markLiked(row.id);
      if (!row.isSeed) void globalThis.CsxWpCommunity?.incStat(row.id, "likes");
    });
    topActions.appendChild(likeBtn);

    if (isMine) {
      const del = document.createElement("button");
      del.type = "button";
      del.className = "csx-wp-card-del";
      del.style.position = "static";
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
        try {
          await globalThis.CsxWpCommunity.remove(row.id);
          await Promise.all([loadMyPublications(), loadCommunity(false)]);
        } catch {}
      });
      topActions.appendChild(del);
    }
    card.appendChild(topActions);

    if (isMine) {
      const controls = document.createElement("div");
      controls.className = "csx-wp-pub-controls";

      const sel = document.createElement("select");
      sel.className = "csx-wp-vis-select";
      for (const [val, labelKey] of [
        ["public", "visPublic"],
        ["unlisted", "visUnlisted"],
        ["private", "visPrivate"]
      ]) {
        const opt = document.createElement("option");
        opt.value = val;
        opt.textContent = t(labelKey);
        opt.selected = row.visibility === val;
        sel.appendChild(opt);
      }
      sel.addEventListener("change", async (e) => {
        e.stopPropagation();
        try {
          await globalThis.CsxWpCommunity.updateVisibility(row.id, sel.value);
          void loadCommunity(false);
        } catch {}
      });

      const codeBtn = document.createElement("button");
      codeBtn.type = "button";
      codeBtn.className = "csx-wp-code-btn";
      codeBtn.textContent = `#${row.short_code}`;
      codeBtn.title = "Скопировать код";
      codeBtn.addEventListener("click", async (e) => {
        e.stopPropagation();
        try {
          await navigator.clipboard.writeText(row.short_code);
          const old = codeBtn.textContent;
          codeBtn.textContent = "✓";
          setTimeout(() => (codeBtn.textContent = old), 1200);
        } catch {}
      });

      controls.append(sel, codeBtn);
      card.appendChild(controls);
    }

    return card;
  }

  async function loadCommunity(append = false) {
    if (cmLoading || !globalThis.CsxWpCommunity) return;
    cmLoading = true;
    if (!append) cmOffset = 0;

    const grid = $("cm-grid");
    const empty = $("cm-empty");
    const status = $("cm-status");
    const more = $("cm-more");
    if (!append) grid.textContent = "";
    status.textContent = t("loading");
    empty.hidden = true;

    try {
      const trimmed = cmQuery.trim();
      const isCodeQuery = /^[a-f0-9]{8}$/i.test(trimmed) || /^ponchik\d$/i.test(trimmed);
      if (isCodeQuery && !append) {
        const byCode = await globalThis.CsxWpCommunity.getByCode(trimmed).catch(() => null);
        if (byCode) {
          grid.appendChild(buildCommunityCard(byCode));
          status.textContent = `#${byCode.short_code}`;
          more.hidden = true;
          return;
        }
      }

      const { items } = await globalThis.CsxWpCommunity.listPublic({
        category: cmCat,
        search: cmQuery,
        sort: cmSort,
        limit: 24,
        offset: cmOffset
      });

      for (const row of items) {
        grid.appendChild(buildCommunityCard(row));
      }
      cmOffset += items.length;
      more.hidden = items.length < 24;
      status.textContent = grid.children.length > 0 ? `${grid.children.length}` : "";
      if (grid.children.length === 0) {
        empty.textContent = t("cmEmpty");
        empty.hidden = false;
      }
    } catch {
      if (grid.children.length === 0) {
        empty.textContent = t("cmEmpty");
        empty.hidden = false;
      }
    } finally {
      cmLoading = false;
    }
  }

  async function loadMyPublications() {
    const grid = $("my-pub-grid");
    const empty = $("my-pub-empty");
    const status = $("my-pub-status");
    if (!grid || !globalThis.CsxWpCommunity) return;
    try {
      const items = await globalThis.CsxWpCommunity.listMine();
      grid.textContent = "";
      for (const row of items) {
        grid.appendChild(buildCommunityCard(row, { isMine: true }));
      }
      status.textContent = items.length > 0 ? `${items.length}` : "";
      empty.hidden = items.length > 0;
    } catch {
      grid.textContent = "";
      status.textContent = "";
      empty.hidden = false;
    }
  }

  async function handlePublishSubmit() {
    if (!globalThis.CsxWpCommunity) return;
    const title = $("pub-title").value.trim();
    const author = $("pub-author").value.trim() || "Anonymous";
    const category = $("pub-cat").value;
    const visibility = document.querySelector('input[name="pub-vis"]:checked')?.value || "public";
    let mediaUrl = $("pub-url").value.trim();
    let mediaType = "image";

    if (title.length < 2) {
      setPubMsg("Введите название (минимум 2 символа)", "err");
      return;
    }

    const submitBtn = $("pub-submit");
    submitBtn.disabled = true;
    setPubMsg("Публикация...", "");

    try {
      if (pubFile) {
        setPubMsg("Загрузка файла...", "");
        mediaUrl = await globalThis.CsxWpCommunity.uploadFile(pubFile);
        mediaType = detectKindFromMimeOrUrl(pubFile.type, pubFile.name) || "image";
      } else if (mediaUrl) {
        if (!mediaUrl.startsWith("https://") && !mediaUrl.startsWith("shader:")) {
          throw new Error("Укажите HTTPS-ссылку или выберите файл");
        }
        mediaType = mediaUrl.startsWith("shader:")
          ? "shader"
          : detectKindFromMimeOrUrl("", mediaUrl) || "image";
      } else {
        throw new Error("Выберите файл, вставьте HTTPS-ссылку или нажмите «Взять текущие»");
      }

      const created = await globalThis.CsxWpCommunity.publish({
        title,
        authorName: author,
        mediaUrl,
        mediaType,
        category,
        visibility
      });

      pubFile = null;
      $("pub-file").value = "";
      $("pub-file-wrap").classList.remove("has-file");
      $("pub-file-label").textContent = "Выбрать файл (до 15 МБ)";
      $("pub-title").value = "";
      $("pub-url").value = "";

      setPubMsg(
        `Опубликовано! Код обоев: #${created.short_code} (видимость: ${created.visibility})`,
        "ok"
      );
      await Promise.all([loadCommunity(false), loadMyPublications()]);
    } catch (err) {
      setPubMsg(err?.message || "Ошибка публикации", "err");
    } finally {
      submitBtn.disabled = false;
    }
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

    // Community & Publish bindings
    $("cm-search-btn")?.addEventListener("click", () => {
      cmQuery = $("cm-search").value.trim();
      void loadCommunity(false);
    });
    $("cm-search")?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        cmQuery = $("cm-search").value.trim();
        void loadCommunity(false);
      }
    });
    document.querySelectorAll("#cm-sort .csx-wp-seg").forEach((btn) => {
      btn.addEventListener("click", () => {
        cmSort = btn.dataset.sort;
        document.querySelectorAll("#cm-sort .csx-wp-seg").forEach((b) =>
          b.classList.toggle("is-active", b === btn)
        );
        void loadCommunity(false);
      });
    });
    $("cm-more")?.addEventListener("click", () => void loadCommunity(true));
    $("cm-open-publish")?.addEventListener("click", () => {
      const box = $("cm-publish-box");
      if (box) box.hidden = !box.hidden;
    });
    $("pub-close")?.addEventListener("click", () => {
      const box = $("cm-publish-box");
      if (box) box.hidden = true;
    });
    document.querySelectorAll("#pub-vis-group .csx-wp-vis-opt").forEach((label) => {
      label.addEventListener("click", () => {
        document.querySelectorAll("#pub-vis-group .csx-wp-vis-opt").forEach((el) =>
          el.classList.toggle("is-active", el === label)
        );
      });
    });
    $("pub-file")?.addEventListener("change", (e) => {
      const file = e.target.files?.[0] || null;
      pubFile = file;
      const wrap = $("pub-file-wrap");
      const lbl = $("pub-file-label");
      if (file) {
        wrap?.classList.add("has-file");
        if (lbl) lbl.textContent = file.name.slice(0, 28);
      } else {
        wrap?.classList.remove("has-file");
        if (lbl) lbl.textContent = "Выбрать файл (до 15 МБ)";
      }
    });
    $("pub-use-current")?.addEventListener("click", () => {
      if (!activeMeta) {
        setPubMsg("Сначала выберите обои", "err");
        return;
      }
      if (activeMeta.kind === "shader") {
        $("pub-url").value = activeMeta.shaderId || activeMeta.id || "";
      } else if (String(activeMeta.src || "").startsWith("https://")) {
        $("pub-url").value = activeMeta.src;
      } else {
        setPubMsg("Локальный файл с ПК прикрепите через «Выбрать файл»", "err");
        return;
      }
      if (!$("pub-title").value.trim() && activeMeta.title) {
        $("pub-title").value = activeMeta.title;
      }
      setPubMsg("Текущие обои подставлены", "ok");
    });
    $("pub-submit")?.addEventListener("click", () => void handlePublishSubmit());

    // FACEIT Level Color Customizer bindings
    $("lvl-enabled")?.addEventListener("change", (e) => {
      levelColors.enabled = e.target.checked;
      saveLevelColorsSoon();
      syncPreviewLevels();
    });
    $("lvl-reset")?.addEventListener("click", () => {
      levelColors = {
        enabled: levelColors.enabled,
        preset: "classic",
        colors: { ...LEVEL_PRESETS.classic.colors }
      };
      renderLevelColorControls();
      saveLevelColorsSoon();
      syncPreviewLevels();
    });
  }

  function saveLevelColorsSoon() {
    clearTimeout(saveLvlTimer);
    saveLvlTimer = setTimeout(() => {
      api.storage.local.set({ csxLevelColors: levelColors }).catch(() => {});
    }, 90);
  }

  function syncPreviewLevels() {
    document.querySelectorAll(".csx-wp-prev-row .csx-wp-lvl").forEach((el) => {
      const lvl = Number(el.textContent.trim());
      if (levelColors.enabled && levelColors.colors?.[lvl]) {
        const c = levelColors.colors[lvl];
        el.style.borderColor = c;
        el.style.color = c;
      } else {
        el.style.removeProperty("border-color");
        el.style.removeProperty("color");
      }
    });
  }

  function renderLevelColorControls() {
    const presetsEl = $("lvl-presets");
    const gridEl = $("lvl-grid");
    if (!presetsEl || !gridEl) return;

    presetsEl.textContent = "";
    for (const [key, preset] of Object.entries(LEVEL_PRESETS)) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "csx-wp-preset";
      btn.classList.toggle("is-active", levelColors.preset === key);
      btn.textContent = preset.label[locale] || preset.label.en;
      btn.addEventListener("click", () => {
        levelColors.preset = key;
        levelColors.colors = { ...preset.colors };
        levelColors.enabled = true;
        if ($("lvl-enabled")) $("lvl-enabled").checked = true;
        renderLevelColorControls();
        saveLevelColorsSoon();
        syncPreviewLevels();
      });
      presetsEl.appendChild(btn);
    }

    gridEl.textContent = "";
    for (let lvl = 1; lvl <= 20; lvl += 1) {
      const color = levelColors.colors[lvl] || LEVEL_PRESETS.classic.colors[lvl];
      const item = document.createElement("label");
      item.className = "csx-wp-lvl-item";
      item.style.setProperty("--lvl-color", color);

      const ring = document.createElement("div");
      ring.className = "csx-wp-lvl-ring";
      ring.textContent = String(lvl);

      const hex = document.createElement("span");
      hex.className = "csx-wp-lvl-hex";
      hex.textContent = color;

      const picker = document.createElement("input");
      picker.type = "color";
      picker.className = "csx-wp-lvl-picker";
      picker.value = color;
      picker.addEventListener("input", (e) => {
        const nextColor = e.target.value;
        levelColors.colors[lvl] = nextColor;
        levelColors.preset = "custom";
        levelColors.enabled = true;
        if ($("lvl-enabled")) $("lvl-enabled").checked = true;
        item.style.setProperty("--lvl-color", nextColor);
        hex.textContent = nextColor;
        presetsEl.querySelectorAll(".csx-wp-preset").forEach((b) => b.classList.remove("is-active"));
        saveLevelColorsSoon();
        syncPreviewLevels();
      });

      item.append(ring, hex, picker);
      gridEl.appendChild(item);
    }
  }

  async function init() {
    const [syncData, localData, savedAuthor, savedLikes] = await Promise.all([
      api.storage.sync.get("settings").catch(() => ({})),
      api.storage.local
        .get(["csxWpEnabled", "csxWpMeta", "csxWpThumb", "csxWpOpts", "csxWpFx", "csxWpRot", "csxLevelColors"])
        .catch(() => ({})),
      globalThis.CsxWpCommunity?.getAuthorName().catch(() => ""),
      globalThis.CsxWpCommunity?.getLikedIds().catch(() => new Set())
    ]);

    if (savedLikes instanceof Set) likedIds = savedLikes;
    if ($("pub-author") && savedAuthor) $("pub-author").value = savedAuthor;
    if (localData.csxLevelColors) {
      levelColors = {
        enabled: localData.csxLevelColors.enabled === true,
        preset: localData.csxLevelColors.preset || "classic",
        colors: { ...LEVEL_PRESETS.classic.colors, ...(localData.csxLevelColors.colors || {}) }
      };
    }
    if ($("lvl-enabled")) $("lvl-enabled").checked = levelColors.enabled;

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
    renderCommunityCategories();
    renderCategoryChips();
    syncOptControls();
    syncFxControls();
    renderLevelColorControls();
    syncPreviewLevels();
    bindEvents();

    await Promise.all([
      loadCommunity(false),
      loadMyPublications(),
      renderLibrary(),
      loadCurated(),
      checkWallhavenPermission()
    ]);
    void renderStage();
    void loadWallhaven(false);
  }

  void init();
})();
