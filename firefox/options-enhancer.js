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
      label: { ru: "FACEIT Ascent", uk: "FACEIT Ascent", en: "FACEIT Ascent" },
      colors: {
        1: "#52525b", 2: "#6b7280", 3: "#4d7c0f", 4: "#65a30d", 5: "#84cc16",
        6: "#eab308", 7: "#f59e0b", 8: "#f97316", 9: "#ea580c", 10: "#ef4444",
        11: "#e11d48", 12: "#ec4899", 13: "#d946ef", 14: "#c026d3", 15: "#a855f7",
        16: "#8b5cf6", 17: "#6366f1", 18: "#3b82f6", 19: "#0ea5e9", 20: "#00f5ff"
      }
    },
    rustgold: {
      label: { ru: "Rust to Gold", uk: "Rust to Gold", en: "Rust to Gold" },
      colors: {
        1: "#57534e", 2: "#6b5b4e", 3: "#785c3a", 4: "#854d0e", 5: "#92400e",
        6: "#a16207", 7: "#b45309", 8: "#ca8a04", 9: "#d97706", 10: "#eab308",
        11: "#f59e0b", 12: "#fbbf24", 13: "#fcd34d", 14: "#fde047", 15: "#fef08a",
        16: "#ffd700", 17: "#ffdf40", 18: "#ffe666", 19: "#ffed8a", 20: "#fff6b3"
      }
    },
    cyber: {
      label: { ru: "Cyber Ascent", uk: "Cyber Ascent", en: "Cyber Ascent" },
      colors: {
        1: "#3f3f46", 2: "#475569", 3: "#52525b", 4: "#4b5563", 5: "#64748b",
        6: "#4f46e5", 7: "#6366f1", 8: "#6080ff", 9: "#3b82f6", 10: "#0ea5e9",
        11: "#06b6d4", 12: "#22d3ee", 13: "#8b5cf6", 14: "#a855f7", 15: "#d946ef",
        16: "#e879f9", 17: "#ec4899", 18: "#ff2e97", 19: "#00e5ff", 20: "#00ffd5"
      }
    },
    swamp: {
      label: { ru: "Swamp to Toxic", uk: "Swamp to Toxic", en: "Swamp to Toxic" },
      colors: {
        1: "#4d4a3a", 2: "#57533c", 3: "#5c5f3b", 4: "#4d6b2a", 5: "#3f7a24",
        6: "#368a27", 7: "#2d9c30", 8: "#22c55e", 9: "#16a34a", 10: "#10b981",
        11: "#34d399", 12: "#4ade80", 13: "#6ee7b7", 14: "#84cc16", 15: "#a3e635",
        16: "#bef264", 17: "#00ff88", 18: "#39ff14", 19: "#5cff38", 20: "#00ffaa"
      }
    },
    ashcrimson: {
      label: { ru: "Ash to Crimson", uk: "Ash to Crimson", en: "Ash to Crimson" },
      colors: {
        1: "#44403c", 2: "#57534e", 3: "#6b4c43", 4: "#7f3f36", 5: "#991b1b",
        6: "#b91c1c", 7: "#dc2626", 8: "#ea580c", 9: "#f97316", 10: "#ef4444",
        11: "#f43f5e", 12: "#e11d48", 13: "#be123c", 14: "#ff1a4b", 15: "#ff2a55",
        16: "#ff003c", 17: "#ff2e63", 18: "#ff477e", 19: "#ff0055", 20: "#ff1e56"
      }
    },
    coaldiamond: {
      label: { ru: "Coal to Diamond", uk: "Coal to Diamond", en: "Coal to Diamond" },
      colors: {
        1: "#334155", 2: "#475569", 3: "#526277", 4: "#64748b", 5: "#78859b",
        6: "#94a3b8", 7: "#a8b5c8", 8: "#cbd5e1", 9: "#e2e8f0", 10: "#38bdf8",
        11: "#0ea5e9", 12: "#22d3ee", 13: "#67e8f9", 14: "#7dd3fc", 15: "#93c5fd",
        16: "#bae6fd", 17: "#a5f3fc", 18: "#cffafe", 19: "#e0f2fe", 20: "#ffffff"
      }
    }
  };

  const I18N = {
    ru: {
      navWallpaper: "Обои",
      lvlTitle: "Цвета уровней (1–20)",
      lvlSub: "Готовые пресеты или свой цвет для каждого уровня",
      lvlEnable: "Включить",
      lvlReset: "Сбросить"
    },
    uk: {
      navWallpaper: "Шпалери",
      lvlTitle: "Кольори рівнів (1–20)",
      lvlSub: "Готові пресети або свій колір для кожного рівня",
      lvlEnable: "Увімкнути",
      lvlReset: "Скинути"
    },
    en: {
      navWallpaper: "Wallpapers",
      lvlTitle: "Level Colors (1–20)",
      lvlSub: "Ready-made presets or custom color per level",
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
    const nav = document.querySelector("aside nav");
    const navWp = document.querySelector("[data-csx-ff-nav-wp]");

    if (nav) {
      nav.classList.toggle("csx-ff-nav-wp-active", isWp);
    }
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
    for (let lvl = 1; lvl <= 20; lvl += 1) {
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
