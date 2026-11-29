(function () {
  "use strict";

  const api = typeof browser !== "undefined" ? browser : chrome;
  if (!api || !api.runtime || !api.runtime.onMessage) return;

  api.runtime.onMessage.addListener((msg) => {
    if (!msg || msg.type !== "csx:copyToClipboard" || typeof msg.text !== "string") {
      return undefined;
    }

    return (async () => {
      try {
        const hasPerm = api.permissions
          ? await api.permissions.contains({ permissions: ["clipboardWrite"] }).catch(() => false)
          : true;
        if (!hasPerm) {
          return { ok: false, needsPermission: true };
        }
        if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
          await navigator.clipboard.writeText(msg.text);
          return { ok: true };
        }
        return { ok: false, error: "clipboard_unavailable" };
      } catch (err) {
        return { ok: false, error: String(err && err.message ? err.message : err) };
      }
    })();
  });
})();
