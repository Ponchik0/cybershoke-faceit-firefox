/**
 * Smart Match-Room Sound Pack watcher on faceit.com.
 */
(() => {
  const api = globalThis.browser?.runtime?.id ? globalThis.browser : globalThis.chrome;
  if (!api?.storage?.local || !globalThis.CsxSoundEngine) return;

  const STORAGE_KEY = "csxSoundPack";
  let cfg = {
    enabled: false,
    pack: "cs2",
    volume: 70,
    events: { matchFound: true, vetoStart: true, lobbyReady: true, ipCopied: true },
    customMatchFound: ""
  };

  const lastFired = new Map();
  let lastRoomKey = "";
  let vetoTriggeredForRoom = false;
  let lobbyTriggeredForRoom = false;
  let scanTimer = 0;

  function fire(eventName, cooldownMs = 7000) {
    if (!cfg.enabled || !cfg.events?.[eventName]) return;
    const now = Date.now();
    if (now - (lastFired.get(eventName) || 0) < cooldownMs) return;
    lastFired.set(eventName, now);
    void globalThis.CsxSoundEngine.play(eventName, cfg);
  }

  function scanDom() {
    scanTimer = 0;
    if (!cfg.enabled) return;

    const roomMatch = /\/room\/([^/?#]+)/i.exec(window.location.pathname);
    const roomKey = roomMatch ? roomMatch[1] : "";
    if (roomKey !== lastRoomKey) {
      lastRoomKey = roomKey;
      vetoTriggeredForRoom = false;
      lobbyTriggeredForRoom = false;
    }

    // 1. Match Found (Accept button in ready-check modal)
    const buttons = document.querySelectorAll("button");
    for (const btn of buttons) {
      const txt = btn.textContent?.trim();
      if (!txt) continue;
      if (/^(accept|принять|прийняти)$/i.test(txt) && !btn.disabled) {
        const rect = btn.getBoundingClientRect();
        if (rect.width > 40 && rect.height > 20) {
          fire("matchFound", 12000);
          break;
        }
      }
    }

    if (!roomKey) return;

    // 2. Map Veto start
    if (!vetoTriggeredForRoom) {
      const bodyText = document.body?.innerText || "";
      if (/\b(ban|pick)\b.*map|голосование|выбор карт|забанить/i.test(bodyText)) {
        const hasVetoBtn = Array.from(buttons).some((b) =>
          /^(ban|pick|бан|пик)$/i.test(b.textContent?.trim() || "")
        );
        if (hasVetoBtn) {
          vetoTriggeredForRoom = true;
          fire("vetoStart", 15000);
        }
      }
    }

    // 3. Lobby Ready (server IP / connect button visible)
    if (!lobbyTriggeredForRoom) {
      const hasConnect = Array.from(buttons).some((b) =>
        /^(connect|подключиться|підключитися|copy ip|скопировать ip)$/i.test(
          b.textContent?.trim() || ""
        )
      );
      if (hasConnect) {
        lobbyTriggeredForRoom = true;
        fire("lobbyReady", 15000);
      }
    }
  }

  function scheduleScan() {
    if (scanTimer) return;
    scanTimer = setTimeout(scanDom, 250);
  }

  async function init() {
    const data = await api.storage.local.get(STORAGE_KEY).catch(() => ({}));
    if (data[STORAGE_KEY]) {
      cfg = {
        ...cfg,
        ...data[STORAGE_KEY],
        events: { ...cfg.events, ...(data[STORAGE_KEY].events || {}) }
      };
    }

    const observer = new MutationObserver(() => {
      if (cfg.enabled) scheduleScan();
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });

    document.addEventListener("click", (e) => {
      if (!cfg.enabled || !cfg.events?.ipCopied) return;
      const btn = e.target?.closest?.("button, [role='button']");
      if (!btn) return;
      const txt = btn.textContent?.trim() || "";
      if (/copy|копир|ip|connect\s+\d/i.test(txt) && /\/room\//i.test(window.location.pathname)) {
        fire("ipCopied", 1200);
      }
    });

    document.addEventListener("copy", () => {
      if (!cfg.enabled || !cfg.events?.ipCopied) return;
      if (/\/room\//i.test(window.location.pathname)) {
        const sel = String(window.getSelection?.() || "");
        if (/connect\s+|:\d{4,5}/i.test(sel)) {
          fire("ipCopied", 1200);
        }
      }
    });

    api.storage.onChanged.addListener((changes, area) => {
      if (area !== "local" || !changes[STORAGE_KEY]?.newValue) return;
      const next = changes[STORAGE_KEY].newValue;
      cfg = {
        ...cfg,
        ...next,
        events: { ...cfg.events, ...(next.events || {}) }
      };
    });
  }

  void init();
})();
