/**
 * Injects the wallpaper background frame behind FACEIT and transforms dark opaque
 * surface styles into translucent panels with frosted-glass overlays.
 */
(() => {
  const api = globalThis.browser?.runtime?.id ? globalThis.browser : globalThis.chrome;
  if (!api?.runtime?.getURL || !api?.storage?.local) return;

  const DEFAULT_OPTS = {
    panel: 0.62,
    dim: 0.22,
    blur: 0,
    speed: 1,
    pause: true
  };

  let enabled = false;
  let extEnabled = true;
  let activeMeta = null;
  let opts = { ...DEFAULT_OPTS };

  let frameEl = null;
  let styleEl = null;
  let lastSheetSig = "";
  let rafId = 0;
  let rescanTimer = 0;

  const COLOR_RE = /rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*[,/]\s*([\d.]+))?\s*\)/g;

  function parseColor(raw) {
    if (!raw || typeof raw !== "string") return null;
    const str = raw.trim().toLowerCase();
    if (str.startsWith("#")) {
      const hex = str.slice(1);
      if (hex.length === 3 || hex.length === 4) {
        const r = parseInt(hex[0] + hex[0], 16);
        const g = parseInt(hex[1] + hex[1], 16);
        const b = parseInt(hex[2] + hex[2], 16);
        const a = hex.length === 4 ? parseInt(hex[3] + hex[3], 16) / 255 : 1;
        return [r, g, b, a];
      }
      if (hex.length === 6 || hex.length === 8) {
        const r = parseInt(hex.slice(0, 2), 16);
        const g = parseInt(hex.slice(2, 4), 16);
        const b = parseInt(hex.slice(4, 6), 16);
        const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
        return [r, g, b, a];
      }
      return null;
    }

    const match = /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*[,/]\s*([\d.]+))?\s*\)$/.exec(str);
    if (!match) return null;
    return [Number(match[1]), Number(match[2]), Number(match[3]), match[4] !== undefined ? Number(match[4]) : 1];
  }

  function isDarkOpaqueSurface(r, g, b, a = 1) {
    if (a < 0.72) return false;
    const maxCh = Math.max(r, g, b);
    const minCh = Math.min(r, g, b);
    return maxCh <= 58 && maxCh - minCh <= 26;
  }

  function translucent(r, g, b, mult = 1) {
    const alpha = Math.min(0.96, Math.max(0.08, opts.panel * mult));
    return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
  }

  function getAccessibleRules(sheet) {
    try {
      return sheet.cssRules;
    } catch {
      return null;
    }
  }

  function countRuleSignature() {
    let total = 0;
    const sheets = document.styleSheets;
    for (const sheet of sheets) {
      if (sheet.ownerNode === styleEl) continue;
      const rules = getAccessibleRules(sheet);
      if (rules) total += rules.length;
    }
    return `${sheets.length}:${total}:${opts.panel}`;
  }

  function buildTransparencyCss(force = false) {
    if (!frameEl) return;
    const sig = countRuleSignature();
    if (!force && sig === lastSheetSig && styleEl?.isConnected) return;
    lastSheetSig = sig;

    const rulesOut = [];
    const customVars = new Map();

    function scanRuleList(rules) {
      for (const rule of rules) {
        if (rule.cssRules && !rule.selectorText) {
          scanRuleList(rule.cssRules);
          continue;
        }
        const decl = rule.style;
        const sel = rule.selectorText;
        if (!decl || !sel) continue;

        for (let i = 0; i < decl.length; i += 1) {
          const prop = decl[i];
          if (!prop.startsWith("--")) continue;
          const val = decl.getPropertyValue(prop).trim();
          if (!customVars.has(prop)) customVars.set(prop, val);
          const parsed = parseColor(val);
          if (parsed && isDarkOpaqueSurface(...parsed)) {
            rulesOut.push(`${sel}{${prop}:${translucent(parsed[0], parsed[1], parsed[2])}!important}`);
          }
        }

        const bgImage = decl.backgroundImage;
        if (bgImage && bgImage.includes("gradient(")) {
          let changed = false;
          const updated = bgImage.replace(COLOR_RE, (full, r, g, b, a) => {
            const alpha = a !== undefined ? Number(a) : 1;
            if (!isDarkOpaqueSurface(Number(r), Number(g), Number(b), alpha)) return full;
            changed = true;
            return translucent(Number(r), Number(g), Number(b));
          });
          if (changed) {
            rulesOut.push(`${sel}{background-image:${updated}!important}`);
          }
        }

        const bgColor = decl.backgroundColor;
        if (bgColor) {
          const parsed = parseColor(bgColor);
          if (parsed && isDarkOpaqueSurface(...parsed)) {
            if (decl.position === "sticky" || decl.position === "fixed") {
              rulesOut.push(
                `${sel}{background-color:${translucent(parsed[0], parsed[1], parsed[2], 1.12)}!important;backdrop-filter:blur(16px) saturate(1.2)!important}`
              );
            } else {
              rulesOut.push(`${sel}{background-color:${translucent(parsed[0], parsed[1], parsed[2])}!important}`);
            }
          }
        }
      }
    }

    for (const sheet of document.styleSheets) {
      if (sheet.ownerNode === styleEl) continue;
      const rules = getAccessibleRules(sheet);
      if (rules) scanRuleList(rules);
    }

    // Temporarily disable our own stylesheet while sampling FACEIT's original :root --f-* vars
    // so repeated rescans don't see our already-translucent rgba() and drop the overrides.
    const wasDisabled = styleEl ? styleEl.disabled : false;
    if (styleEl) styleEl.disabled = true;

    const rootComputed = getComputedStyle(document.documentElement);
    const rootVarOverrides = [];
    for (let i = 0; i < rootComputed.length; i += 1) {
      const prop = rootComputed[i];
      if (!prop.startsWith("--f-")) continue;
      const val = rootComputed.getPropertyValue(prop).trim();
      const parsed = parseColor(val);
      if (parsed && isDarkOpaqueSurface(...parsed)) {
        rootVarOverrides.push(`${prop}:${translucent(parsed[0], parsed[1], parsed[2])}`);
      }
    }

    if (styleEl) styleEl.disabled = wasDisabled;

    const resolveVar = (val, depth = 0) => {
      const m = depth < 6 && /^var\(\s*(--[\w-]+)\s*(?:,\s*(.+))?\)$/.exec(val || "");
      if (!m) return val;
      if (customVars.has(m[1])) return resolveVar(customVars.get(m[1]), depth + 1);
      if (m[2]) return resolveVar(m[2].trim(), depth + 1);
      return val;
    };

    const skillVars = [];
    for (const [k, v] of customVars.entries()) {
      if (!k.startsWith("--f-surface-level-")) continue;
      const resolved = resolveVar(v);
      if (parseColor(resolved)) {
        skillVars.push(`${k}:${resolved}!important`);
      }
    }

    const cssChunks = [
      "html, body, #__next, #canvas-wrapper, #canvas-body { background: transparent !important; }",
      '[class*="Matchmaking__Background-"]::before, [class*="Matchmaking__Background-"]::after { background-image: none !important; }',
      `[role="dialog"]:not([data-dialog-type="LEAF"]), [role="menu"], [role="listbox"], [role="tooltip"], [data-dialog-type]:not([data-dialog-type="LEAF"]) { backdrop-filter: blur(20px) saturate(1.25) !important; background-color: rgba(14, 16, 24, ${Math.max(0.78, opts.panel).toFixed(3)}) !important; }`,
      rootVarOverrides.length > 0 ? `:root { ${rootVarOverrides.join(";")} }` : "",
      ...rulesOut,
      skillVars.length > 0
        ? `svg[data-level][role="img"], svg[class*="SkillIcon__StyledSvg"] { ${skillVars.join(";")} }`
        : ""
    ].filter(Boolean);

    if (!styleEl || !styleEl.isConnected) {
      styleEl = document.createElement("style");
      styleEl.id = "csx-wp-css";
    }
    const parent = document.head || document.documentElement;
    if (parent.lastElementChild !== styleEl) {
      parent.append(styleEl);
    }
    const nextText = cssChunks.join("\n");
    if (styleEl.textContent !== nextText) {
      styleEl.textContent = nextText;
    }
  }

  function scheduleRescan(force = false) {
    if (!frameEl) return;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      buildTransparencyCss(force);
    });
  }

  function postFocusState(away) {
    if (!frameEl?.contentWindow) return;
    frameEl.contentWindow.postMessage({ csxWp: "focus", away: Boolean(away) }, "*");
  }

  function teardown() {
    document.documentElement.removeAttribute("data-csx-wp");
    if (rescanTimer) {
      clearInterval(rescanTimer);
      rescanTimer = 0;
    }
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    frameEl?.remove();
    styleEl?.remove();
    frameEl = null;
    styleEl = null;
    lastSheetSig = "";
  }

  function syncMount() {
    const shouldShow = Boolean(extEnabled && enabled && activeMeta);
    if (!shouldShow) {
      teardown();
      return;
    }

    if (!frameEl || !frameEl.isConnected) {
      teardown();
      frameEl = document.createElement("iframe");
      frameEl.id = "csx-wp-frame";
      frameEl.setAttribute("aria-hidden", "true");
      frameEl.tabIndex = -1;
      frameEl.src = api.runtime.getURL("firefox/wallpaper-frame.html");
      frameEl.style.cssText =
        "position:fixed;inset:0;width:100vw;height:100vh;border:0;z-index:-1;pointer-events:none;background:#0b0e14;color-scheme:normal;";
      frameEl.addEventListener("load", () => postFocusState(!document.hasFocus()));
      document.documentElement.append(frameEl);
      document.documentElement.setAttribute("data-csx-wp", "1");
      buildTransparencyCss(true);

      rescanTimer = setInterval(() => {
        if (!frameEl?.isConnected && enabled && extEnabled && activeMeta) {
          document.documentElement.append(frameEl);
        }
        buildTransparencyCss(false);
      }, 3500);
    } else {
      scheduleRescan(true);
    }
  }

  document.addEventListener("csx-wp-css", () => scheduleRescan(false));
  window.addEventListener("focus", () => postFocusState(false));
  window.addEventListener("blur", () => postFocusState(true));
  document.addEventListener("visibilitychange", () => postFocusState(document.hidden));

  api.storage.onChanged.addListener((changes, area) => {
    if (area === "local") {
      if (changes.csxWpEnabled) enabled = changes.csxWpEnabled.newValue === true;
      if (changes.csxWpMeta) activeMeta = changes.csxWpMeta.newValue || null;
      if (changes.csxWpOpts) opts = { ...DEFAULT_OPTS, ...(changes.csxWpOpts.newValue || {}) };
      syncMount();
    }
    if (area === "sync" && changes.settings?.newValue?.values) {
      const nextExtEnabled = changes.settings.newValue.values["extension.enabled"] !== false;
      if (nextExtEnabled !== extEnabled) {
        extEnabled = nextExtEnabled;
        syncMount();
      }
    }
  });

  Promise.all([
    api.storage.local.get(["csxWpEnabled", "csxWpMeta", "csxWpOpts"]).catch(() => ({})),
    api.storage.sync.get("settings").catch(() => ({}))
  ]).then(([localData, syncData]) => {
    enabled = localData.csxWpEnabled === true;
    activeMeta = localData.csxWpMeta || null;
    opts = { ...DEFAULT_OPTS, ...(localData.csxWpOpts || {}) };
    extEnabled = syncData.settings?.values?.["extension.enabled"] !== false;
    syncMount();

    if (enabled) {
      api.runtime.sendMessage({ type: "csx-wp-visit" }).catch(() => {});
    }
  });
})();
