/**
 * Enhances options.html with:
 * 1) A native "Обои" / "Wallpapers" item in the left sidebar (#faceit/wallpapers)
 *    rendering Wallpaper Studio seamlessly inside <main>.
 * 2) The "Цвета уровней FACEIT (1–10)" customizer card directly inside #faceit/profile.
 */
(() => {
  const api = globalThis.browser?.runtime?.id ? globalThis.browser : globalThis.chrome;
  if (!api?.storage?.local || !api?.runtime?.getURL) return;

  const LEVEL_KEY = "csxLevelColors";
  const WALLPAPER_HASH = "#faceit/wallpapers";
  const PROFILE_HASH = "#faceit/profile";

  const LEVEL_PRESETS = {
    classic: {
      label: { ru: "Classic", uk: "Classic", en: "Classic" },
      colors: { 1: "#eeeeee", 2: "#1ce400", 3: "#1ce400", 4: "#ffc800", 5: "#ffc800", 6: "#ffc800", 7: "#ffc800", 8: "#ff6309", 9: "#ff6309", 10: "#fe1f00" }
    },
    cyber: {
      label: { ru: "Cyber Neon", uk: "Cyber Neon", en: "Cyber Neon" },
      colors: { 1: "#94a3b8", 2: "#38bdf8", 3: "#22d3ee", 4: "#6080ff", 5: "#818cf8", 6: "#a855f7", 7: "#c084fc", 8: "#e879f9", 9: "#f43f5e", 10: "#ff2e97" }
    },
    emerald: {
      label: { ru: "Toxic Matrix", uk: "Toxic Matrix", en: "Toxic Matrix" },
      colors: { 1: "#cbd5e1", 2: "#a7f3d0", 3: "#6ee7b7", 4: "#34d399", 5: "#10b981", 6: "#22c55e", 7: "#4ade80", 8: "#84cc16", 9: "#a3e635", 10: "#00ff88" }
    },
    crimson: {
      label: { ru: "Crimson Fury", uk: "Crimson Fury", en: "Crimson Fury" },
      colors: { 1: "#e2e8f0", 2: "#fde047", 3: "#facc15", 4: "#fbbf24", 5: "#fb923c", 6: "#f97316", 7: "#ea580c", 8: "#ef4444", 9: "#dc2626", 10: "#ff003c" }
    },
    ice: {
      label: { ru: "Arctic Ice", uk: "Arctic Ice", en: "Arctic Ice" },
      colors: { 1: "#f8fafc", 2: "#e0f2fe", 3: "#bae6fd", 4: "#7dd3fc", 5: "#38bdf8", 6: "#0ea5e9", 7: "#3b82f6", 8: "#6080ff", 9: "#4f46e5", 10: "#00e5ff" }
    },
    gold: {
      label: { ru: "Gold Prestige", uk: "Gold Prestige", en: "Gold Prestige" },
      colors: { 1: "#d6d3d1", 2: "#cd7f32", 3: "#d97706", 4: "#f59e0b", 5: "#fbbf24", 6: "#fcd34d", 7: "#fde047", 8: "#fef08a", 9: "#ffdf6b", 10: "#ffd700" }
    }
  };

  const I18N = {
    ru: {
      navWallpaper: "Обои",
      lvlTitle: "Цвета уровней FACEIT (1–10)",
      lvlSub: "Готовые палитры или свой цвет для каждого уровня",
      lvlEnable: "Включить",
      lvlReset: "Сбросить"
    },
    uk: {
      navWallpaper: "Шпалери",
      lvlTitle: "Кольори рівнів FACEIT (1–10)",
      lvlSub: "Готові палітри або свій колір для кожного рівня",
      lvlEnable: "Увімкнути",
      lvlReset: "Скинути"
    },
    en: {
      navWallpaper: "Wallpapers",
      lvlTitle: "FACEIT Level Colors (1–10)",
      lvlSub: "Ready-made palettes or custom color per level",
      lvlEnable: "Enable",
      lvlReset: "Reset"
    }
  };

  let locale = "ru";
  let levelColors = {
    enabled: false,
    preset: "classic",
    colors: { ...LEVEL_PRESETS.classic.colors }
  };
  let saveTimer = 0;

  function t(key) {
    return I18N[locale]?.[key] || I18N.en[key] || key;
  }

  function resolveLocale(raw) {
    const code = String(raw || api.i18n?.getUILanguage?.() || "en").toLowerCase().slice(0, 2);
    return I18N[code] ? code : "en";
  }

  function createWallpaperIcon() {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "18");
    svg.setAttribute("height", "18");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.9");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");

    const r = document.createElementNS(ns, "rect");
    r.setAttribute("x", "3");
    r.setAttribute("y", "4");
    r.setAttribute("width", "18");
    r.setAttribute("height", "16");
    r.setAttribute("rx", "3");

    const c = document.createElementNS(ns, "circle");
    c.setAttribute("cx", "8.5");
    c.setAttribute("cy", "9.5");
    c.setAttribute("r", "1.5");

    const p = document.createElementNS(ns, "path");
    p.setAttribute("d", "m21 16-5-5-8 8");

    svg.append(r, c, p);
    return svg;
  }

  function saveLevelColorsSoon() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      api.storage.local.set({ [LEVEL_KEY]: levelColors }).catch(() => {});
    }, 90);
  }

  function mountSidebarNav() {
    const nav = document.querySelector("aside nav");
    if (!nav || nav.querySelector("[data-csx-ff-nav-wp]")) return;

    const btn = document.createElement("a");
    btn.href = WALLPAPER_HASH;
    btn.className = "csx-ff-nav-wp";
    btn.dataset.csxFfNavWp = "1";

    const icon = createWallpaperIcon();
    const label = document.createElement("span");
    label.textContent = t("navWallpaper");
    btn.append(icon, label);

    btn.addEventListener("click", (e) => {
      e.preventDefault();
      if (window.location.hash !== WALLPAPER_HASH) {
        window.location.hash = WALLPAPER_HASH;
      } else {
        syncRouteView();
      }
    });

    nav.appendChild(btn);

    nav.querySelectorAll("a:not([data-csx-ff-nav-wp]), button:not([data-csx-ff-nav-wp])").forEach((el) => {
      el.addEventListener("click", () => {
        setTimeout(syncRouteView, 0);
      });
    });
  }

  function syncRouteView() {
    const isWp = window.location.hash === WALLPAPER_HASH;
    const main = document.querySelector("main");
    const navWp = document.querySelector("[data-csx-ff-nav-wp]");

    if (navWp) {
      navWp.classList.toggle("is-active", isWp);
    }

    if (!main) return;

    let frame = main.querySelector("[data-csx-ff-wp-frame]");
    if (isWp) {
      main.classList.add("csx-ff-main-wp-mode");
      if (!frame) {
        frame = document.createElement("iframe");
        frame.className = "csx-ff-wp-embed";
        frame.dataset.csxFfWpFrame = "1";
        frame.src = api.runtime.getURL("firefox/wallpaper.html");
        main.appendChild(frame);
      }
      frame.hidden = false;
    } else {
      main.classList.remove("csx-ff-main-wp-mode");
      if (frame) frame.hidden = true;
      if (window.location.hash === PROFILE_HASH) {
        mountProfileLevelColors();
      }
    }
  }

  function renderProfileLevelCard(card) {
    const presetsEl = card.querySelector("[data-csx-lvl-presets]");
    const gridEl = card.querySelector("[data-csx-lvl-grid]");
    const toggle = card.querySelector("[data-csx-lvl-toggle]");
    if (!presetsEl || !gridEl || !toggle) return;

    toggle.checked = levelColors.enabled === true;

    presetsEl.textContent = "";
    for (const [key, preset] of Object.entries(LEVEL_PRESETS)) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "csx-ff-lvl-preset";
      btn.classList.toggle("is-active", levelColors.preset === key);
      btn.textContent = preset.label[locale] || preset.label.en;
      btn.addEventListener("click", () => {
        levelColors.preset = key;
        levelColors.colors = { ...preset.colors };
        levelColors.enabled = true;
        renderProfileLevelCard(card);
        saveLevelColorsSoon();
      });
      presetsEl.appendChild(btn);
    }

    gridEl.textContent = "";
    for (let lvl = 1; lvl <= 10; lvl += 1) {
      const color = levelColors.colors[lvl] || LEVEL_PRESETS.classic.colors[lvl];
      const item = document.createElement("label");
      item.className = "csx-ff-lvl-item";
      item.style.setProperty("--lvl-color", color);

      const ring = document.createElement("div");
      ring.className = "csx-ff-lvl-ring";
      ring.textContent = String(lvl);

      const hex = document.createElement("span");
      hex.className = "csx-ff-lvl-hex";
      hex.textContent = color;

      const picker = document.createElement("input");
      picker.type = "color";
      picker.className = "csx-ff-lvl-picker";
      picker.value = color;
      picker.addEventListener("input", (e) => {
        const nextColor = e.target.value;
        levelColors.colors[lvl] = nextColor;
        levelColors.preset = "custom";
        levelColors.enabled = true;
        toggle.checked = true;
        item.style.setProperty("--lvl-color", nextColor);
        hex.textContent = nextColor;
        presetsEl.querySelectorAll(".csx-ff-lvl-preset").forEach((b) => b.classList.remove("is-active"));
        saveLevelColorsSoon();
      });

      item.append(ring, hex, picker);
      gridEl.appendChild(item);
    }
  }

  function mountProfileLevelColors() {
    if (window.location.hash !== PROFILE_HASH) return;
    const main = document.querySelector("main");
    if (!main) return;

    const existing = main.querySelector("[data-csx-ff-profile-levels]");
    if (existing) return;

    // Find the scrollable settings container inside <main>
    const container =
      main.querySelector(":scope > div:not([data-csx-ff-wp-frame]) > div:last-child") ||
      main.querySelector(":scope > div:not([data-csx-ff-wp-frame])") ||
      main;
    if (!container || container.children.length === 0) return;

    const card = document.createElement("section");
    card.className = "csx-ff-lvl-profile-card";
    card.dataset.csxFfProfileLevels = "1";

    const head = document.createElement("div");
    head.className = "csx-ff-lvl-profile-head";

    const titleWrap = document.createElement("div");
    const h3 = document.createElement("h3");
    h3.textContent = t("lvlTitle");
    const sub = document.createElement("p");
    sub.textContent = t("lvlSub");
    titleWrap.append(h3, sub);

    const actions = document.createElement("div");
    actions.className = "csx-ff-lvl-profile-actions";

    const enableWrap = document.createElement("label");
    enableWrap.className = "csx-ff-lvl-switch-wrap";
    const enableLbl = document.createElement("span");
    enableLbl.textContent = t("lvlEnable");
    const toggle = document.createElement("input");
    toggle.type = "checkbox";
    toggle.className = "csx-ff-lvl-switch";
    toggle.dataset.csxLvlToggle = "1";
    toggle.addEventListener("change", (e) => {
      levelColors.enabled = e.target.checked;
      saveLevelColorsSoon();
    });
    enableWrap.append(enableLbl, toggle);

    const resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "csx-ff-lvl-reset";
    resetBtn.textContent = t("lvlReset");
    resetBtn.addEventListener("click", () => {
      levelColors = {
        enabled: levelColors.enabled,
        preset: "classic",
        colors: { ...LEVEL_PRESETS.classic.colors }
      };
      renderProfileLevelCard(card);
      saveLevelColorsSoon();
    });

    actions.append(enableWrap, resetBtn);
    head.append(titleWrap, actions);

    const presets = document.createElement("div");
    presets.className = "csx-ff-lvl-presets";
    presets.dataset.csxLvlPresets = "1";

    const grid = document.createElement("div");
    grid.className = "csx-ff-lvl-grid";
    grid.dataset.csxLvlGrid = "1";

    card.append(head, presets, grid);
    container.appendChild(card);

    renderProfileLevelCard(card);
  }

  async function init() {
    const [syncData, localData] = await Promise.all([
      api.storage.sync.get("settings").catch(() => ({})),
      api.storage.local.get(LEVEL_KEY).catch(() => ({}))
    ]);
    const rawLang = syncData?.settings?.values?.language;
    locale = resolveLocale(rawLang && rawLang !== "auto" ? rawLang : "");
    if (localData[LEVEL_KEY]) {
      levelColors = {
        enabled: localData[LEVEL_KEY].enabled === true,
        preset: localData[LEVEL_KEY].preset || "classic",
        colors: { ...LEVEL_PRESETS.classic.colors, ...(localData[LEVEL_KEY].colors || {}) }
      };
    }

    const observer = new MutationObserver(() => {
      mountSidebarNav();
      syncRouteView();
    });
    observer.observe(document.body, { childList: true, subtree: true });

    window.addEventListener("hashchange", syncRouteView);

    api.storage.onChanged.addListener((changes, area) => {
      if (area !== "local" || !changes[LEVEL_KEY]?.newValue) return;
      const next = changes[LEVEL_KEY].newValue;
      levelColors = {
        enabled: next.enabled === true,
        preset: next.preset || "classic",
        colors: { ...LEVEL_PRESETS.classic.colors, ...(next.colors || {}) }
      };
      const card = document.querySelector("[data-csx-ff-profile-levels]");
      if (card) renderProfileLevelCard(card);
    });

    mountSidebarNav();
    syncRouteView();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => void init(), { once: true });
  } else {
    void init();
  }
})();
