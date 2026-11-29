(function () {
  "use strict";

  const api = typeof browser !== "undefined" ? browser : chrome;
  if (!api || !api.storage || !api.storage.local) return;
  if (window.__csxLevelColorsFaceitLoaded) return;
  window.__csxLevelColorsFaceitLoaded = true;

  const STORAGE_KEY = "csxLevelColors";
  const STYLE_ID = "csx-lvl-colors-css";
  const DEFAULT_COLORS = {
    1: "#52525b", 2: "#6b7280", 3: "#4d7c0f", 4: "#65a30d", 5: "#84cc16",
    6: "#eab308", 7: "#f59e0b", 8: "#f97316", 9: "#ea580c", 10: "#ef4444",
    11: "#e11d48", 12: "#ec4899", 13: "#d946ef", 14: "#c026d3", 15: "#a855f7",
    16: "#8b5cf6", 17: "#6366f1", 18: "#3b82f6", 19: "#0ea5e9", 20: "#00f5ff"
  };

  let state = { enabled: false, preset: "classic", colors: { ...DEFAULT_COLORS } };
  let rafId = 0;
  let lastCss = "";

  function eloToLevel(elo) {
    if (!Number.isFinite(elo) || elo <= 0) return null;
    if (elo <= 500) return 1;
    if (elo <= 750) return 2;
    if (elo <= 900) return 3;
    if (elo <= 1050) return 4;
    if (elo <= 1200) return 5;
    if (elo <= 1350) return 6;
    if (elo <= 1530) return 7;
    if (elo <= 1750) return 8;
    if (elo <= 2000) return 9;
    if (elo <= 2200) return 10;
    return Math.min(20, 10 + Math.ceil((elo - 2200) / 200));
  }

  function validHex(c) {
    return typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c.trim()) ? c.trim() : null;
  }

  function ensureStyleEl() {
    let el = document.getElementById(STYLE_ID);
    if (!el) {
      el = document.createElement("style");
      el.id = STYLE_ID;
      (document.head || document.documentElement).appendChild(el);
    }
    return el;
  }

  function syncStylesheet() {
    const el = ensureStyleEl();
    if (!state.enabled) {
      if (lastCss !== "") {
        el.textContent = "";
        lastCss = "";
      }
      return;
    }

    const rules = [];
    for (let lvl = 1; lvl <= 20; lvl += 1) {
      const color = validHex(state.colors?.[lvl]) || DEFAULT_COLORS[lvl];
      if (!color) continue;
      rules.push(
        `svg[data-csx-lvl="${lvl}"]{` +
          `--_si-fill-start:${color} !important;` +
          `--_si-fill-end:${color} !important;` +
          `--fill-start:${color} !important;` +
          `--fill-end:${color} !important;` +
          `filter:drop-shadow(0 0 4px ${color}55) !important;` +
        `}`
      );
    }
    const nextCss = rules.join("\n");
    if (nextCss !== lastCss) {
      el.textContent = nextCss;
      lastCss = nextCss;
    }
  }

  function isLevelSvgCandidate(svg) {
    if (!svg || svg.tagName.toLowerCase() !== "svg") return false;
    if (
      svg.matches(
        'svg[class*="SkillIcon__StyledSvg"], svg[style*="--_si-"], svg[data-level], [data-level] svg'
      )
    ) {
      return true;
    }
    if (svg.querySelector('[class*="level-number"], [data-part="glyph"], text.qmv2jlm')) {
      return true;
    }
    const label =
      svg.getAttribute("aria-label") ||
      svg.getAttribute("title") ||
      svg.querySelector("title")?.textContent ||
      "";
    return /(?:skill\s*level|уровень|level)/i.test(label);
  }

  function detectLevelFromSvg(svg) {
    if (!isLevelSvgCandidate(svg)) return null;
    const rect = svg.getBoundingClientRect();
    if (rect.width < 12 || rect.width > 56 || rect.height < 12 || rect.height > 56) return null;
    if (Math.abs(rect.width - rect.height) > 8) return null;

    // 1. FACEIT native data-level attribute
    const dataLevel =
      svg.getAttribute("data-level") ||
      svg.closest("[data-level]")?.getAttribute("data-level") ||
      "";
    if (/^(20|1[0-9]|[1-9])$/.test(dataLevel.trim())) {
      return Number(dataLevel.trim());
    }

    // 2. Direct <text> / <tspan> inside the level badge (including Enhancer's injected <text>)
    const textNode = svg.querySelector("text, tspan");
    const txt = textNode?.textContent?.trim();
    if (txt && /^(20|1[0-9]|[1-9])$/.test(txt)) {
      return Number(txt);
    }

    // 3. Explicit aria-label / title / <title>
    const label =
      svg.getAttribute("aria-label") ||
      svg.getAttribute("title") ||
      svg.querySelector("title")?.textContent ||
      svg.parentElement?.getAttribute("aria-label") ||
      svg.parentElement?.getAttribute("title") ||
      "";
    const match = /(?:skill\s*level|уровень(?:\s*навыка)?|level)\s*[:#-]?\s*(20|1[0-9]|[1-9])\b/i.exec(
      label
    );
    if (match) return Number(match[1]);

    // 4. Adjacent ELO number inside SkillIconWrapper / LevelAndElo / row
    const scope =
      svg.closest(
        '[class*="SkillIconWrapper"], [class*="LevelAndElo"], [class*="PlayerRankings__Item"]'
      ) || svg.parentElement?.parentElement;
    if (scope) {
      const eloEl = scope.querySelector('[class*="EloText"], [class$="_elo"], h5, span');
      const eloSource = eloEl?.textContent || scope.textContent || "";
      const eloMatch = /\b([1-5][,\s\u00a0]?\d{3}|[1-9]\d{2})\b/.exec(eloSource);
      if (eloMatch) {
        const lvl = eloToLevel(Number(eloMatch[1].replace(/[^\d]/g, "")));
        if (lvl) return lvl;
      }
    }

    return null;
  }

  function clearStyledElements() {
    document.querySelectorAll("[data-csx-lvl]").forEach((el) => {
      el.removeAttribute("data-csx-lvl");
    });
  }

  function scanAndApply() {
    rafId = 0;
    syncStylesheet();

    if (!state.enabled) {
      clearStyledElements();
      return;
    }

    const svgs = document.querySelectorAll(
      'svg[class*="SkillIcon__StyledSvg"], svg[style*="--_si-"], svg[data-level], [data-level] svg, svg'
    );
    for (const svg of svgs) {
      const lvl = detectLevelFromSvg(svg);
      if (!lvl || lvl < 1 || lvl > 20) continue;
      const lvlStr = String(lvl);
      if (svg.getAttribute("data-csx-lvl") !== lvlStr) {
        svg.setAttribute("data-csx-lvl", lvlStr);
      }
    }
  }

  function scheduleScan() {
    if (rafId) return;
    rafId = requestAnimationFrame(scanAndApply);
  }

  async function init() {
    const data = await api.storage.local.get(STORAGE_KEY).catch(() => ({}));
    if (data[STORAGE_KEY]) {
      state = {
        enabled: data[STORAGE_KEY].enabled === true,
        preset: data[STORAGE_KEY].preset || "classic",
        colors: { ...DEFAULT_COLORS, ...(data[STORAGE_KEY].colors || {}) }
      };
    }
    scheduleScan();

    const observer = new MutationObserver(() => {
      if (state.enabled) scheduleScan();
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });

    api.storage.onChanged.addListener((changes, area) => {
      if (area !== "local" || !changes[STORAGE_KEY]) return;
      const next = changes[STORAGE_KEY].newValue;
      state = next
        ? {
            enabled: next.enabled === true,
            preset: next.preset || "classic",
            colors: { ...DEFAULT_COLORS, ...(next.colors || {}) }
          }
        : { enabled: false, preset: "classic", colors: { ...DEFAULT_COLORS } };
      scheduleScan();
    });
  }

  void init();
})();
