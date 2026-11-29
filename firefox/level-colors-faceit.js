/**
 * Customizes FACEIT skill level (1-10) badge colors on faceit.com in real time.
 */
(() => {
  const api = globalThis.browser?.runtime?.id ? globalThis.browser : globalThis.chrome;
  if (!api?.storage?.local) return;

  const STORAGE_KEY = "csxLevelColors";
  const DEFAULT_COLORS = {
    1: "#eeeeee", 2: "#1ce400", 3: "#1ce400", 4: "#ffc800", 5: "#ffc800",
    6: "#ffc800", 7: "#ffc800", 8: "#ff6309", 9: "#ff6309", 10: "#fe1f00",
    11: "#ff2e63", 12: "#ff2e63", 13: "#ec4899", 14: "#d946ef", 15: "#d946ef",
    16: "#c084fc", 17: "#a855f7", 18: "#8b5cf6", 19: "#38bdf8", 20: "#00e5ff"
  };

  let state = { enabled: false, preset: "classic", colors: { ...DEFAULT_COLORS } };
  let rafId = 0;

  function detectLevelFromElement(el) {
    if (!el) return null;
    const label =
      el.getAttribute("aria-label") ||
      el.getAttribute("title") ||
      el.getAttribute("alt") ||
      el.getAttribute("data-testid") ||
      "";
    const labelMatch = /(?:skill\s*level|level|уровень)\s*[:#-]?\s*(20|1[0-9]|[1-9])\b/i.exec(label);
    if (labelMatch) return Number(labelMatch[1]);

    if (el.tagName === "IMG") {
      const src = el.getAttribute("src") || "";
      const srcMatch = /(?:skill[_-]?level|lvl)[_-]?(20|1[0-9]|[1-9])\b/i.exec(src);
      if (srcMatch) return Number(srcMatch[1]);
    }

    if (el.tagName === "SVG" || el.tagName === "svg") {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.width <= 52 && rect.height > 0 && rect.height <= 52) {
        const textEl = el.querySelector("text");
        const txt = textEl?.textContent?.trim();
        if (txt && /^(20|1[0-9]|[1-9])$/.test(txt)) {
          return Number(txt);
        }
      }
    }
    return null;
  }

  function applyColorToSvg(svg, color) {
    svg.dataset.csxLvlStyled = "1";
    svg.style.color = color;
    svg.style.setProperty("filter", `drop-shadow(0 0 4px ${color}55)`);
    const nodes = svg.querySelectorAll("path, circle, rect, polygon");
    nodes.forEach((node) => {
      const stroke = (node.getAttribute("stroke") || "").toLowerCase();
      const fill = (node.getAttribute("fill") || "").toLowerCase();
      if (stroke && stroke !== "none" && stroke !== "transparent") {
        if (!node.dataset.csxOrigStroke) node.dataset.csxOrigStroke = stroke;
        node.style.stroke = color;
      }
      if (fill && fill !== "none" && fill !== "transparent" && fill !== "#1f1f23" && fill !== "#121212" && fill !== "#000000") {
        if (!node.dataset.csxOrigFill) node.dataset.csxOrigFill = fill;
        node.style.fill = color;
      }
    });
    const textEl = svg.querySelector("text");
    if (textEl) {
      if (!textEl.dataset.csxOrigFill) textEl.dataset.csxOrigFill = textEl.getAttribute("fill") || "";
      textEl.style.fill = color;
    }
  }

  function clearStyledElements() {
    document.querySelectorAll("[data-csx-lvl-styled]").forEach((el) => {
      delete el.dataset.csxLvlStyled;
      el.style.removeProperty("color");
      el.style.removeProperty("filter");
      el.querySelectorAll("path, circle, rect, polygon, text").forEach((node) => {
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

    const candidates = document.querySelectorAll(
      'svg, img[src*="level"], [aria-label*="Level"], [aria-label*="level"], [aria-label*="уров"]'
    );
    for (const el of candidates) {
      const lvl = detectLevelFromElement(el);
      if (!lvl || lvl < 1 || lvl > 20) continue;
      const color = state.colors?.[lvl] || DEFAULT_COLORS[lvl];
      if (!color) continue;

      if (el.tagName.toLowerCase() === "svg") {
        applyColorToSvg(el, color);
      } else {
        const innerSvg = el.querySelector?.("svg");
        if (innerSvg) applyColorToSvg(innerSvg, color);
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
