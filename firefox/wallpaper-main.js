/**
 * Lightweight MAIN-world stylesheet observer on faceit.com.
 * Emits `csx-wp-css` when styled-components/runtime CSSStyleSheets update
 * while CYBERSHOKE wallpapers are active.
 */
(() => {
  if (window.__csxWpHooked) return;
  window.__csxWpHooked = true;

  const root = document.documentElement;
  let queued = false;

  function notify() {
    try {
      if (queued || !root.hasAttribute("data-csx-wp")) return;
      queued = true;
      queueMicrotask(() => {
        queued = false;
        document.dispatchEvent(new Event("csx-wp-css"));
      });
    } catch {
      // Ignore cross-realm errors.
    }
  }

  function wrapMethod(proto, methodName) {
    const orig = proto && proto[methodName];
    if (typeof orig !== "function") return;
    proto[methodName] = function (...args) {
      const result = orig.apply(this, args);
      notify();
      return result;
    };
  }

  wrapMethod(CSSStyleSheet.prototype, "insertRule");
  wrapMethod(CSSStyleSheet.prototype, "replaceSync");
  wrapMethod(CSSStyleSheet.prototype, "replace");
  if (window.CSSGroupingRule) {
    wrapMethod(CSSGroupingRule.prototype, "insertRule");
  }
})();
