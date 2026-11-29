/**
 * Customizes FACEIT skill level (1-20) badge colors on faceit.com in real time
 * using FACEIT's native SkillIcon CSS variables (--_si-fill-start / --_si-fill-end)
 * and glyph selectors ([class*="level-number"], [data-part="glyph"]).
 */
(() => {
  const api = globalThis.browser?.runtime?.id ? globalThis.browser : globalThis.chrome;
  if (!api?.storage?.local) return;

  const STORAGE_KEY = "csxLevelColors";
  const DEFAULT_COLORS = {
    1: "#52525b", 2: "#6b7280", 3: "#4d7c0f", 4: "#65a30d", 5: "#84cc16",
    6: "#eab308", 7: "#f59e0b", 8: "#f97316", 9: "#ea580c", 10: "#ef4444",
    11: "#e11d48", 12: "#ec4899", 13: "#d946ef", 14: "#c026d3", 15: "#a855f7",
    16: "#8b5cf6", 17: "#6366f1", 18: "#3b82f6", 19: "#0ea5e9", 20: "#00f5ff"
  };

  let state = { enabled: false, preset: "classic", colors: { ...DEFAULT_COLORS } };
  let rafId = 0;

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

  function isDarkColor(cssColor) {
    if (!cssColor || cssColor === "none" || cssColor === "transparent") return true;
    const m = /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*[,/]\s*([\d.]+))?\s*\)$/i.exec(
      cssColor.trim()
    );
    if (!m) return false;
    const r = Number(m[1]);
    const g = Number(m[2]);
    const b = Number(m[3]);
    const a = m[4] !== undefined ? Number(m[4]) : 1;
    if (a < 0.15) return true;
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    return luma < 68;
  }

  function detectLevelFromSvg(svg) {
    if (!svg || svg.tagName.toLowerCase() !== "svg") return null;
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

    // 2. Direct <text> / <tspan> inside the level badge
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
    const match = /(?:skill\s*level|уровень\s*навыка|level)\s*[:#-]?\s*(20|1[0-9]|[1-9])\b/i.exec(label);
    if (match) return Number(match[1]);

    // 4. Adjacent ELO number inside SkillIconWrapper / LevelAndElo / row
    const scope =
      svg.closest('[class*="SkillIconWrapper"], [class*="LevelAndElo"], [class*="PlayerRankings__Item"]') ||
      svg.parentElement?.parentElement;
    if (scope) {
      const eloEl = scope.querySelector('[class*="EloText"], [class$="_elo"], h5, span');
      const rawElo = (eloEl?.textContent || scope.textContent || "").replace(/[^\d]/g, "");
      if (rawElo.length >= 3 && rawElo.length <= 4) {
        const lvl = eloToLevel(Number(rawElo));
        if (lvl) return lvl;
      }
    }

    return null;
  }

  function applyColorToSvg(svg, color) {
    svg.dataset.csxLvlStyled = "1";
    svg.style.setProperty("--_si-fill-start", color, "important");
    svg.style.setProperty("--_si-fill-end", color, "important");
    svg.style.setProperty("--fill-start", color, "important");
    svg.style.setProperty("--fill-end", color, "important");
    svg.style.setProperty("color", color, "important");
    svg.style.setProperty("filter", `drop-shadow(0 0 4px ${color}55)`);

    const isSkillIcon =
      svg.matches('svg[class*="SkillIcon__StyledSvg"], svg[style*="--_si-"]') ||
      Boolean(svg.querySelector('[class*="level-number"], [data-part="glyph"]'));

    svg.querySelectorAll('[class*="level-number"], [data-part="glyph"], text, tspan').forEach((node) => {
      node.style.setProperty("fill", color, "important");
    });

    if (isSkillIcon) {
      return;
    }

    const shapes = svg.querySelectorAll("path, circle, rect, polygon");
    shapes.forEach((node) => {
      if (node.closest("defs, mask, clipPath, pattern")) return;
      const cs = getComputedStyle(node);
      const strokeAttr = (node.getAttribute("stroke") || "").toLowerCase();
      const fillAttr = (node.getAttribute("fill") || "").toLowerCase();

      if (
        strokeAttr === "currentcolor" ||
        (cs.stroke && cs.stroke !== "none" && !isDarkColor(cs.stroke))
      ) {
        node.style.setProperty("stroke", color, "important");
      }
      if (
        fillAttr === "currentcolor" ||
        (cs.fill && cs.fill !== "none" && !isDarkColor(cs.fill))
      ) {
        node.style.setProperty("fill", color, "important");
      }
    });
  }

  function clearStyledElements() {
    document.querySelectorAll("[data-csx-lvl-styled]").forEach((el) => {
      delete el.dataset.csxLvlStyled;
      el.style.removeProperty("--_si-fill-start");
      el.style.removeProperty("--_si-fill-end");
      el.style.removeProperty("--fill-start");
      el.style.removeProperty("--fill-end");
      el.style.removeProperty("color");
      el.style.removeProperty("filter");
      el.querySelectorAll("path, circle, rect, polygon, text, tspan, [class*='level-number'], [data-part='glyph']").forEach((node) => {
        node.style.removeProperty("stroke");
        node.style.removeProperty("fill");
      });
    });
  }

  function scanAndApply() {
    rafId = 0;
    if (!state.enabled) {
      clearStyledElements();
      return;
    }

    const svgs = document.querySelectorAll(
      'svg[class*="SkillIcon__StyledSvg"], svg[style*="--_si-"], svg[data-level], svg'
    );
    for (const svg of svgs) {
      const lvl = detectLevelFromSvg(svg);
      if (!lvl || lvl < 1 || lvl > 20) continue;
      const color = state.colors?.[lvl] || DEFAULT_COLORS[lvl];
      if (!color) continue;
      applyColorToSvg(svg, color);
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
