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
  const SOUND_KEY = "csxSoundPack";
  const WALLPAPER_HASH = "#faceit/wallpapers";
  const PROFILE_HASH = "#faceit/profile";
  const MATCHROOM_HASH = "#faceit/matchroom";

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
  let soundPack = {
    enabled: false,
    pack: "cs2",
    volume: 70,
    events: { matchFound: true, vetoStart: true, lobbyReady: true, ipCopied: true },
    customMatchFound: ""
  };
  let saveTimer = 0;
  let saveSoundTimer = 0;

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

  function saveSoundPackSoon() {
    clearTimeout(saveSoundTimer);
    saveSoundTimer = setTimeout(() => {
      api.storage.local.set({ [SOUND_KEY]: soundPack }).catch(() => {});
    }, 90);
  }

  function mountSidebarNav() {
    const nav = document.querySelector("aside nav");
    if (!nav || nav.querySelector("[data-csx-ff-nav-wp]")) return;

    const nativeItems = Array.from(nav.children);
    const sample = nativeItems[nativeItems.length - 1] || nativeItems[0];
    let btn;

    if (sample) {
      btn = sample.cloneNode(true);
      btn.dataset.csxFfNavWp = "1";
      btn.classList.add("csx-ff-nav-wp");
      if (btn.tagName === "A") btn.href = WALLPAPER_HASH;
      btn.removeAttribute("aria-current");
      // Replace SVG and text while preserving native wrapper classes
      const oldSvg = btn.querySelector("svg");
      const newSvg = createWallpaperIcon();
      if (oldSvg) {
        if (oldSvg.getAttribute("class")) newSvg.setAttribute("class", oldSvg.getAttribute("class"));
        oldSvg.replaceWith(newSvg);
      } else {
        btn.prepend(newSvg);
      }
      const span = btn.querySelector("span") || btn.lastElementChild;
      if (span) span.textContent = t("navWallpaper");
      else btn.appendChild(document.createTextNode(t("navWallpaper")));
    } else {
      btn = document.createElement("a");
      btn.href = WALLPAPER_HASH;
      btn.className = "csx-ff-nav-wp";
      btn.dataset.csxFfNavWp = "1";
      const icon = createWallpaperIcon();
      const label = document.createElement("span");
      label.textContent = t("navWallpaper");
      btn.append(icon, label);
    }

    btn.addEventListener("click", (e) => {
      e.preventDefault();
      if (window.location.hash !== WALLPAPER_HASH) {
        window.location.hash = WALLPAPER_HASH;
      } else {
        syncRouteView();
      }
    });

    nav.appendChild(btn);

    nav.querySelectorAll(":scope > :not([data-csx-ff-nav-wp])").forEach((el) => {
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
      if (navWp) {
        const nativeItems = Array.from(nav.children).filter((el) => el !== navWp);
        const activeNative = nativeItems.find((el) => {
          const bg = getComputedStyle(el).backgroundColor;
          return bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent";
        });
        if (isWp && activeNative) {
          // Copy active classes from native item if any
          const baseClasses = new Set(
            (nativeItems.find((el) => el !== activeNative)?.className || "").split(/\s+/).filter(Boolean)
          );
          const extra = activeNative.className
            .split(/\s+/)
            .filter((c) => c && !baseClasses.has(c));
          navWp.dataset.csxExtra = extra.join(" ");
          extra.forEach((c) => navWp.classList.add(c));
        } else if (!isWp && navWp.dataset.csxExtra) {
          navWp.dataset.csxExtra.split(/\s+/).filter(Boolean).forEach((c) => navWp.classList.remove(c));
        }
      }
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
        mountProfileExportCard();
      } else if (window.location.hash === MATCHROOM_HASH) {
        mountMatchroomSoundPack();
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

  function encodeThemeConfig(payload) {
    const json = JSON.stringify(payload);
    const bytes = new TextEncoder().encode(json);
    let bin = "";
    for (const b of bytes) bin += String.fromCharCode(b);
    return `CSX1:${btoa(bin)}`;
  }

  function decodeThemeConfig(raw) {
    const str = String(raw || "").trim();
    if (!str) throw new Error("Empty config");
    const jsonStr = str.startsWith("CSX1:")
      ? new TextDecoder().decode(Uint8Array.from(atob(str.slice(5)), (c) => c.charCodeAt(0)))
      : str;
    const parsed = JSON.parse(jsonStr);
    if (!parsed || typeof parsed !== "object") throw new Error("Invalid config");
    return parsed;
  }

  function mountProfileExportCard() {
    if (window.location.hash !== PROFILE_HASH) return;
    const main = document.querySelector("main");
    if (!main || main.querySelector("[data-csx-ff-profile-export]")) return;

    const container =
      main.querySelector(":scope > div:not([data-csx-ff-wp-frame]) > div:last-child") ||
      main.querySelector(":scope > div:not([data-csx-ff-wp-frame])") ||
      main;
    if (!container || container.children.length === 0) return;

    const card = document.createElement("section");
    card.className = "csx-ff-lvl-profile-card";
    card.dataset.csxFfProfileExport = "1";

    const head = document.createElement("div");
    head.className = "csx-ff-lvl-profile-head";
    const titleWrap = document.createElement("div");
    const h3 = document.createElement("h3");
    h3.textContent = "Профиль оформления (Экспорт / Импорт)";
    const sub = document.createElement("p");
    sub.textContent = "Поделитесь полным сетапом (обои, FX, прозрачность, цвета уровней) одним кодом";
    titleWrap.append(h3, sub);
    head.appendChild(titleWrap);

    const row = document.createElement("div");
    row.className = "csx-ff-export-row";

    const input = document.createElement("input");
    input.type = "text";
    input.className = "csx-ff-export-input";
    input.placeholder = "Вставьте код CSX1:... или нажмите «Экспорт»";

    const exportBtn = document.createElement("button");
    exportBtn.type = "button";
    exportBtn.className = "csx-ff-lvl-preset is-active";
    exportBtn.textContent = "Экспорт";

    const importBtn = document.createElement("button");
    importBtn.type = "button";
    importBtn.className = "csx-ff-lvl-preset";
    importBtn.textContent = "Применить";

    const msg = document.createElement("span");
    msg.className = "csx-ff-export-msg";

    exportBtn.addEventListener("click", async () => {
      try {
        const data = await api.storage.local.get([
          LEVEL_KEY,
          "csxWpEnabled",
          "csxWpMeta",
          "csxWpOpts",
          "csxWpFx"
        ]);
        const meta = data.csxWpMeta
          ? {
              id: data.csxWpMeta.id,
              kind: data.csxWpMeta.kind,
              shaderId: data.csxWpMeta.shaderId,
              src: String(data.csxWpMeta.src || "").startsWith("https://") ? data.csxWpMeta.src : "",
              title: data.csxWpMeta.title
            }
          : null;
        const code = encodeThemeConfig({
          v: 1,
          lvl: data[LEVEL_KEY] || levelColors,
          wpEnabled: data.csxWpEnabled === true,
          wpMeta: meta,
          wpOpts: data.csxWpOpts || null,
          wpFx: data.csxWpFx || null
        });
        input.value = code;
        await navigator.clipboard.writeText(code).catch(() => {});
        msg.textContent = "Код скопирован в буфер!";
        msg.dataset.type = "ok";
      } catch {
        msg.textContent = "Ошибка экспорта";
        msg.dataset.type = "err";
      }
    });

    importBtn.addEventListener("click", async () => {
      try {
        const cfg = decodeThemeConfig(input.value);
        const patch = {};
        if (cfg.lvl && typeof cfg.lvl === "object") {
          levelColors = {
            enabled: cfg.lvl.enabled === true,
            preset: cfg.lvl.preset || "custom",
            colors: { ...LEVEL_PRESETS.classic.colors, ...(cfg.lvl.colors || {}) }
          };
          patch[LEVEL_KEY] = levelColors;
        }
        if (cfg.wpOpts && typeof cfg.wpOpts === "object") patch.csxWpOpts = cfg.wpOpts;
        if (cfg.wpFx && typeof cfg.wpFx === "object") patch.csxWpFx = cfg.wpFx;
        if (typeof cfg.wpEnabled === "boolean") patch.csxWpEnabled = cfg.wpEnabled;
        if (cfg.wpMeta && (cfg.wpMeta.kind === "shader" || String(cfg.wpMeta.src || "").startsWith("https://"))) {
          patch.csxWpMeta = cfg.wpMeta;
        }
        await api.storage.local.set(patch);
        const lvlCard = document.querySelector("[data-csx-ff-profile-levels]");
        if (lvlCard) renderProfileLevelCard(lvlCard);
        msg.textContent = "Профиль оформления применён!";
        msg.dataset.type = "ok";
      } catch {
        msg.textContent = "Неверный код конфига";
        msg.dataset.type = "err";
      }
    });

    row.append(input, exportBtn, importBtn);
    card.append(head, row, msg);
    container.appendChild(card);
  }

  function mountMatchroomSoundPack() {
    if (window.location.hash !== MATCHROOM_HASH) return;
    const main = document.querySelector("main");
    if (!main || main.querySelector("[data-csx-ff-sound-pack]")) return;

    const container =
      main.querySelector(":scope > div:not([data-csx-ff-wp-frame]) > div:last-child") ||
      main.querySelector(":scope > div:not([data-csx-ff-wp-frame])") ||
      main;
    if (!container || container.children.length === 0) return;

    const card = document.createElement("section");
    card.className = "csx-ff-lvl-profile-card";
    card.dataset.csxFfSoundPack = "1";

    const head = document.createElement("div");
    head.className = "csx-ff-lvl-profile-head";
    const titleWrap = document.createElement("div");
    const h3 = document.createElement("h3");
    h3.textContent = "Умный Sound Pack для матч-рума";
    const sub = document.createElement("p");
    sub.textContent = "Звуковые уведомления при нахождении матча, вето карт, готовности лобби и копировании IP";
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
    toggle.checked = soundPack.enabled === true;
    toggle.addEventListener("change", (e) => {
      soundPack.enabled = e.target.checked;
      saveSoundPackSoon();
    });
    enableWrap.append(enableLbl, toggle);
    actions.appendChild(enableWrap);
    head.append(titleWrap, actions);

    // Pack selector
    const packsRow = document.createElement("div");
    packsRow.className = "csx-ff-lvl-presets";
    const PACKS = [
      ["cs2", "CS2 Radio"],
      ["soft", "Soft UI"],
      ["cyber", "Cyber"]
    ];
    for (const [id, name] of PACKS) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "csx-ff-lvl-preset";
      btn.classList.toggle("is-active", soundPack.pack === id);
      btn.textContent = name;
      btn.addEventListener("click", () => {
        soundPack.pack = id;
        packsRow.querySelectorAll(".csx-ff-lvl-preset").forEach((b) => b.classList.toggle("is-active", b === btn));
        saveSoundPackSoon();
        void globalThis.CsxSoundEngine?.play("matchFound", soundPack);
      });
      packsRow.appendChild(btn);
    }

    // Volume slider
    const volRow = document.createElement("div");
    volRow.className = "csx-ff-sound-vol";
    const volLbl = document.createElement("span");
    volLbl.textContent = "Громкость";
    const volRange = document.createElement("input");
    volRange.type = "range";
    volRange.min = "0";
    volRange.max = "100";
    volRange.value = String(soundPack.volume ?? 70);
    const volVal = document.createElement("strong");
    volVal.textContent = `${soundPack.volume ?? 70}%`;
    volRange.addEventListener("input", (e) => {
      soundPack.volume = Number(e.target.value);
      volVal.textContent = `${soundPack.volume}%`;
      saveSoundPackSoon();
    });
    volRow.append(volLbl, volRange, volVal);

    // Events list with Test buttons
    const eventsWrap = document.createElement("div");
    eventsWrap.className = "csx-ff-sound-events";
    const EVENTS = [
      ["matchFound", "Матч найден"],
      ["vetoStart", "Начало голосования карт"],
      ["lobbyReady", "Готовность лобби (IP сервера)"],
      ["ipCopied", "Копирование IP сервера"]
    ];
    for (const [evKey, evLabel] of EVENTS) {
      const row = document.createElement("div");
      row.className = "csx-ff-sound-event-row";

      const lbl = document.createElement("label");
      lbl.className = "csx-ff-lvl-switch-wrap";
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.className = "csx-ff-lvl-switch";
      cb.checked = soundPack.events?.[evKey] !== false;
      cb.addEventListener("change", (e) => {
        soundPack.events[evKey] = e.target.checked;
        saveSoundPackSoon();
      });
      const txt = document.createElement("span");
      txt.textContent = evLabel;
      lbl.append(cb, txt);

      const testBtn = document.createElement("button");
      testBtn.type = "button";
      testBtn.className = "csx-ff-lvl-reset";
      testBtn.textContent = "Тест";
      testBtn.addEventListener("click", () => {
        void globalThis.CsxSoundEngine?.play(evKey, soundPack);
      });

      row.append(lbl, testBtn);
      eventsWrap.appendChild(row);
    }

    // Custom audio for Match Found
    const customRow = document.createElement("div");
    customRow.className = "csx-ff-export-row";
    const fileLabel = document.createElement("label");
    fileLabel.className = "csx-ff-lvl-preset";
    fileLabel.style.cursor = "pointer";
    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.accept = "audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/webm";
    fileInput.hidden = true;
    const fileTxt = document.createElement("span");
    fileTxt.textContent = soundPack.customMatchFound
      ? "Кастомный звук на «Матч найден» установлен (заменить)"
      : "Загрузить свой звук на «Матч найден» (MP3/WAV/OGG, до 2 МБ)";
    fileLabel.append(fileInput, fileTxt);

    const clearCustom = document.createElement("button");
    clearCustom.type = "button";
    clearCustom.className = "csx-ff-lvl-reset";
    clearCustom.textContent = "Сбросить звук";
    clearCustom.hidden = !soundPack.customMatchFound;

    const soundMsg = document.createElement("span");
    soundMsg.className = "csx-ff-export-msg";

    fileInput.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (file.size > 2 * 1024 * 1024) {
        soundMsg.textContent = "Файл больше 2 МБ";
        soundMsg.dataset.type = "err";
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string" && reader.result.startsWith("data:audio/")) {
          soundPack.customMatchFound = reader.result;
          soundPack.enabled = true;
          toggle.checked = true;
          fileTxt.textContent = `Кастомный звук: ${file.name.slice(0, 26)}`;
          clearCustom.hidden = false;
          soundMsg.textContent = "Кастомный звук сохранён!";
          soundMsg.dataset.type = "ok";
          saveSoundPackSoon();
          void globalThis.CsxSoundEngine?.play("matchFound", soundPack);
        }
      };
      reader.readAsDataURL(file);
    });

    clearCustom.addEventListener("click", () => {
      soundPack.customMatchFound = "";
      fileInput.value = "";
      fileTxt.textContent = "Загрузить свой звук на «Матч найден» (MP3/WAV/OGG, до 2 МБ)";
      clearCustom.hidden = true;
      soundMsg.textContent = "Используется звук выбранного набора";
      soundMsg.dataset.type = "ok";
      saveSoundPackSoon();
    });

    customRow.append(fileLabel, clearCustom);
    card.append(head, packsRow, volRow, eventsWrap, customRow, soundMsg);
    container.appendChild(card);
  }

  async function init() {
    const [syncData, localData] = await Promise.all([
      api.storage.sync.get("settings").catch(() => ({})),
      api.storage.local.get([LEVEL_KEY, SOUND_KEY]).catch(() => ({}))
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
    if (localData[SOUND_KEY]) {
      soundPack = {
        ...soundPack,
        ...localData[SOUND_KEY],
        events: { ...soundPack.events, ...(localData[SOUND_KEY].events || {}) }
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
