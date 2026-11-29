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
