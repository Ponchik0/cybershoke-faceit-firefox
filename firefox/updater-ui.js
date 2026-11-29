/**
 * Minimalist Firefox / Zen update & wallpaper controls integrated into
 * CYBERSHOKE popup header and options sidebar without touching footer actions.
 */
(() => {
  const api = globalThis.browser?.runtime?.id ? globalThis.browser : globalThis.chrome;
  if (!api?.runtime?.sendMessage) return;

  const isOptionsPage = location.pathname.endsWith("/options.html");
  const isPopupPage = !isOptionsPage;

  const STRINGS = {
    ru: {
      updatesTitle: "Обновления",
      installed: "Версия",
      latest: "На GitHub",
      checked: "Проверка",
      checking: "Проверяем...",
      upToDate: "Актуальная",
      updateAvailable: "Доступна v{version}",
      updateShort: "↑",
      checkError: "Ошибка сети",
      neverChecked: "ещё не было",
      justNow: "только что",
      minAgo: "{n} мин назад",
      hourAgo: "{n} ч назад",
      checkBtn: "Проверить",
      installBtn: "Установить v{version}",
      downloadBtn: "Скачать .zip · v{version}",
      openGithub: "GitHub",
      close: "Закрыть",
      wallpaperBtn: "Обои FACEIT"
    },
    uk: {
      updatesTitle: "Оновлення",
      installed: "Версія",
      latest: "На GitHub",
      checked: "Перевірка",
      checking: "Перевірка...",
      upToDate: "Актуальна",
      updateAvailable: "Доступна v{version}",
      updateShort: "↑",
      checkError: "Помилка мережі",
      neverChecked: "ще не було",
      justNow: "щойно",
      minAgo: "{n} хв тому",
      hourAgo: "{n} год тому",
      checkBtn: "Перевірити",
      installBtn: "Встановити v{version}",
      downloadBtn: "Завантажити .zip · v{version}",
      openGithub: "GitHub",
      close: "Закрити",
      wallpaperBtn: "Шпалери FACEIT"
    },
    en: {
      updatesTitle: "Updates",
      installed: "Version",
      latest: "On GitHub",
      checked: "Checked",
      checking: "Checking...",
      upToDate: "Up to date",
      updateAvailable: "v{version} available",
      updateShort: "↑",
      checkError: "Network error",
      neverChecked: "never",
      justNow: "just now",
      minAgo: "{n}m ago",
      hourAgo: "{n}h ago",
      checkBtn: "Check updates",
      installBtn: "Install v{version}",
      downloadBtn: "Download .zip · v{version}",
      openGithub: "GitHub",
      close: "Close",
      wallpaperBtn: "FACEIT Wallpapers"
    }
  };

  function resolveLocale(langCode) {
    const raw = String(langCode || document.documentElement.lang || api.i18n?.getUILanguage?.() || "en")
      .toLowerCase()
      .slice(0, 2);
    if (raw === "ru") return "ru";
    if (raw === "uk") return "uk";
    return "en";
  }

  let currentLocale = resolveLocale();

  function t(key, vars = {}) {
    const dict = STRINGS[currentLocale] || STRINGS.en;
    let text = dict[key] ?? STRINGS.en[key] ?? key;
    for (const [k, v] of Object.entries(vars)) {
      text = text.replace(`{${k}}`, String(v));
    }
    return text;
  }

  function formatRelativeTime(ts) {
    if (!ts || !Number.isFinite(ts)) return t("neverChecked");
    const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diffSec < 60) return t("justNow");
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return t("minAgo", { n: diffMin });
    const diffHour = Math.floor(diffMin / 60);
    if (diffHour < 24) return t("hourAgo", { n: diffHour });
    return new Date(ts).toLocaleDateString(currentLocale === "en" ? "en-US" : currentLocale);
  }

  function sendMessage(type, payload = null) {
    return new Promise((resolve, reject) => {
      try {
        const res = api.runtime.sendMessage({ type, payload });
        if (res && typeof res.then === "function") {
          res.then(
            (r) => (r?.ok ? resolve(r.data) : reject(new Error(r?.error || "error"))),
            reject
          );
          return;
        }
      } catch (err) {
        reject(err);
        return;
      }
      api.runtime.sendMessage({ type, payload }, (r) => {
        const err = api.runtime.lastError;
        if (err) reject(new Error(err.message));
        else if (r?.ok) resolve(r.data);
        else reject(new Error(r?.error || "error"));
      });
    });
  }

  function svgEl(tag, attrs = {}, children = []) {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [k, v] of Object.entries(attrs)) {
      node.setAttribute(k, String(v));
    }
    for (const child of children) node.appendChild(child);
    return node;
  }

  function createRefreshIcon(size = 13) {
    return svgEl(
      "svg",
      {
        width: size,
        height: size,
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2.1",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        "aria-hidden": "true"
      },
      [
        svgEl("path", { d: "M21 12a9 9 0 1 1-2.64-6.36" }),
        svgEl("polyline", { points: "21 3 21 9 15 9" })
      ]
    );
  }

  function createGithubIcon(size = 14) {
    return svgEl(
      "svg",
      {
        width: size,
        height: size,
        viewBox: "0 0 24 24",
        fill: "currentColor",
        "aria-hidden": "true"
      },
      [
        svgEl("path", {
          d: "M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z"
        })
      ]
    );
  }

  function createCloseIcon(size = 13) {
    return svgEl(
      "svg",
      {
        width: size,
        height: size,
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2.2",
        "stroke-linecap": "round",
        "aria-hidden": "true"
      },
      [svgEl("path", { d: "M18 6 6 18" }), svgEl("path", { d: "m6 6 12 12" })]
    );
  }

  function createWallpaperIcon(size = 18) {
    return svgEl(
      "svg",
      {
        width: size,
        height: size,
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "1.9",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        "aria-hidden": "true"
      },
      [
        svgEl("rect", { x: "3", y: "4", width: "18", height: "16", rx: "3" }),
        svgEl("circle", { cx: "8.5", cy: "9.5", r: "1.5" }),
        svgEl("path", { d: "m21 16-5-5-8 8" })
      ]
    );
  }

  const manifestVersion = api.runtime.getManifest()?.version || "1.0.6.0";
  let state = {
    status: "idle",
    currentVersion: manifestVersion,
    latestVersion: manifestVersion,
    upstreamVersion: "1.0.5",
    signed: null,
    checkedAt: 0,
    updateLink: null,
    releaseUrl: "https://github.com/Ponchik0/cybershoke-faceit-firefox/releases",
    repoUrl: "https://github.com/Ponchik0/cybershoke-faceit-firefox",
    error: null
  };
  let checking = false;
  let popoverOpen = false;
  let wpEnabled = false;
  const listeners = new Set();

  function notify() {
    for (const fn of listeners) fn();
  }

  function openWallpaperStudio() {
    sendMessage("csx-wp-open-studio").catch(() => {
      window.open(api.runtime.getURL("firefox/wallpaper.html"), "_blank", "noopener,noreferrer");
    });
  }

  async function syncWallpaperFlag() {
    try {
      const res = await api.storage.local.get(["csxWpEnabled", "csxWpMeta"]);
      wpEnabled = Boolean(res?.csxWpEnabled && res?.csxWpMeta);
      notify();
    } catch {
      // Ignore storage errors.
    }
  }

  async function syncLanguageFromSettings() {
    try {
      const res = await api.storage.sync.get("settings");
      const lang = res?.settings?.values?.language;
      if (lang && lang !== "auto") {
        currentLocale = resolveLocale(lang);
        notify();
      }
    } catch {
      // Fallback to document/browser language.
    }
  }

  async function loadInitialState() {
    try {
      const data = await sendMessage("ff-update-get");
      if (data && typeof data === "object") {
        state = { ...state, ...data };
        notify();
      }
    } catch {
      // Keep default state.
    }
  }

  async function triggerCheck() {
    if (checking) return;
    checking = true;
    notify();
    try {
      const data = await sendMessage("ff-update-check");
      if (data && typeof data === "object") {
        state = { ...state, ...data };
      }
    } catch (err) {
      state = { ...state, status: "error", error: err?.message || "network_error" };
    } finally {
      checking = false;
      notify();
    }
  }

  function openTargetUrl(url) {
    sendMessage("ff-update-open", { url }).catch(() => {
      window.open(url, "_blank", "noopener,noreferrer");
    });
  }

  function getInstallUrl() {
    if (state.signed === true && state.updateLink) return state.updateLink;
    if (state.zipLink) return state.zipLink;
    return state.releaseUrl || state.repoUrl;
  }

  function getStatusText() {
    if (checking) return t("checking");
    if (state.status === "update_available") {
      return t("updateAvailable", { version: state.latestVersion });
    }
    if (state.status === "error") return t("checkError");
    return t("upToDate");
  }

  function buildCustomBrandLockup(size = 24) {
    const wrap = document.createElement("span");
    wrap.className = "csx-ff-brand-lockup";
    wrap.dataset.csxFfBrandLockup = "1";

    const img = document.createElement("img");
    img.src = api.runtime.getURL("icons/48.png");
    img.alt = "Ponchik";
    img.width = size;
    img.height = size;
    img.className = "csx-ff-brand-emblem";

    const words = document.createElement("span");
    words.className = "csx-ff-brand-words";

    const top = document.createElement("span");
    top.className = "csx-ff-brand-main";
    top.textContent = "PONCHIK";

    const sub = document.createElement("span");
    sub.className = "csx-ff-brand-sub";
    sub.textContent = "CYBERSHOKE";

    words.append(top, sub);
    wrap.append(img, words);
    return wrap;
  }

  function mountPopupHeaderControls() {
    const header = document.querySelector("main header");
    if (!header) return;

    const logoSpan = header.firstElementChild;
    if (logoSpan && !logoSpan.querySelector("[data-csx-ff-brand-lockup]")) {
      logoSpan.replaceChildren(buildCustomBrandLockup(24));
    }

    // 1. Minimalist version button right beside the CYBERSHOKE logo (keeps footer untouched)
    if (logoSpan && !header.querySelector("[data-csx-ff-ver]")) {
      const verWrap = document.createElement("div");
      verWrap.className = "csx-ff-ver-wrap";
      verWrap.dataset.csxFfVer = "1";

      const verBtn = document.createElement("button");
      verBtn.type = "button";
      verBtn.className = "csx-ff-ver-btn";
      verBtn.setAttribute("aria-haspopup", "dialog");
      verBtn.addEventListener("click", () => {
        popoverOpen = !popoverOpen;
        render();
      });

      const popover = document.createElement("div");
      popover.className = "csx-ff-popover";
      popover.setAttribute("role", "dialog");

      const head = document.createElement("div");
      head.className = "csx-ff-pop-head";
      const title = document.createElement("span");
      title.className = "csx-ff-pop-title";
      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "csx-ff-close";
      closeBtn.appendChild(createCloseIcon(13));
      closeBtn.addEventListener("click", () => {
        popoverOpen = false;
        render();
      });
      head.append(title, closeBtn);

      const rows = document.createElement("div");
      rows.className = "csx-ff-rows";

      function makeRow() {
        const row = document.createElement("div");
        row.className = "csx-ff-row";
        const label = document.createElement("span");
        label.className = "csx-ff-row-label";
        const val = document.createElement("span");
        val.className = "csx-ff-row-val";
        row.append(label, val);
        rows.appendChild(row);
        return { label, val };
      }

      const rInstalled = makeRow();
      const rLatest = makeRow();
      const rChecked = makeRow();

      const actions = document.createElement("div");
      actions.className = "csx-ff-actions";

      const primaryBtn = document.createElement("button");
      primaryBtn.type = "button";

      const recheckBtn = document.createElement("button");
      recheckBtn.type = "button";
      recheckBtn.className = "csx-ff-btn csx-ff-btn-icon";
      recheckBtn.appendChild(createRefreshIcon(13));
      recheckBtn.addEventListener("click", () => void triggerCheck());

      const githubBtn = document.createElement("button");
      githubBtn.type = "button";
      githubBtn.className = "csx-ff-btn csx-ff-btn-icon";
      githubBtn.appendChild(createGithubIcon(13));
      githubBtn.addEventListener("click", () => openTargetUrl(state.releaseUrl || state.repoUrl));

      actions.append(primaryBtn, recheckBtn, githubBtn);
      popover.append(head, rows, actions);
      verWrap.append(verBtn, popover);
      logoSpan.after(verWrap);

      primaryBtn.addEventListener("click", () => {
        if (state.status === "update_available") {
          openTargetUrl(getInstallUrl());
        } else {
          void triggerCheck();
        }
      });

      const onOutsideClick = (e) => {
        if (!verWrap.isConnected) {
          document.removeEventListener("mousedown", onOutsideClick);
          document.removeEventListener("keydown", onKeyDown);
          listeners.delete(render);
          return;
        }
        if (popoverOpen && !verWrap.contains(e.target)) {
          popoverOpen = false;
          render();
        }
      };
      const onKeyDown = (e) => {
        if (!verWrap.isConnected) {
          document.removeEventListener("mousedown", onOutsideClick);
          document.removeEventListener("keydown", onKeyDown);
          listeners.delete(render);
          return;
        }
        if (e.key === "Escape" && popoverOpen) {
          popoverOpen = false;
          render();
          verBtn.focus();
        }
      };
      document.addEventListener("mousedown", onOutsideClick);
      document.addEventListener("keydown", onKeyDown);

      function render() {
        const hasUpdate = state.status === "update_available";
        verBtn.dataset.status = state.status;
        verBtn.setAttribute("aria-expanded", String(popoverOpen));
        verBtn.textContent = hasUpdate
          ? `↑ ${state.latestVersion}`
          : `${state.currentVersion}`;
        verBtn.title = `${t("updatesTitle")}: ${getStatusText()}`;

        popover.dataset.open = String(popoverOpen);
        title.textContent = t("updatesTitle");
        closeBtn.setAttribute("aria-label", t("close"));

        rInstalled.label.textContent = t("installed");
        rInstalled.val.textContent = `v${state.currentVersion}`;

        rLatest.label.textContent = t("latest");
        rLatest.val.dataset.status = state.status;
        rLatest.val.textContent = `v${state.latestVersion || state.currentVersion}`;

        rChecked.label.textContent = t("checked");
        rChecked.val.dataset.status = checking ? "checking" : state.status;
        rChecked.val.textContent = checking
          ? t("checking")
          : state.status === "error"
            ? t("checkError")
            : formatRelativeTime(state.checkedAt);

        primaryBtn.replaceChildren();
        if (hasUpdate) {
          primaryBtn.className = "csx-ff-btn csx-ff-btn-primary";
          primaryBtn.disabled = checking;
          const label =
            state.signed === true
              ? t("installBtn", { version: state.latestVersion })
              : t("downloadBtn", { version: state.latestVersion });
          primaryBtn.textContent = label;
          recheckBtn.hidden = false;
        } else {
          primaryBtn.className = "csx-ff-btn csx-ff-btn-secondary";
          primaryBtn.disabled = checking;
          const icon = createRefreshIcon(13);
          if (checking) icon.classList.add("csx-ff-spin");
          primaryBtn.append(icon, document.createTextNode(checking ? t("checking") : t("checkBtn")));
          recheckBtn.hidden = true;
        }

        recheckBtn.disabled = checking;
        recheckBtn.firstElementChild?.classList.toggle("csx-ff-spin", checking);
        githubBtn.title = t("openGithub");
        githubBtn.setAttribute("aria-label", t("openGithub"));
      }

      listeners.add(render);
      render();
    }

    // 2. Wallpaper Studio icon button beside Notes & Side-panel buttons
    if (!header.querySelector("[data-csx-ff-wp-btn]")) {
      const wpBtn = document.createElement("button");
      wpBtn.type = "button";
      wpBtn.className = "csx-ff-wp-header-btn";
      wpBtn.dataset.csxFfWpBtn = "1";
      wpBtn.appendChild(createWallpaperIcon(19));
      wpBtn.addEventListener("click", openWallpaperStudio);

      const anchor = header.querySelector("[data-csx-ff-ver]") || logoSpan;
      if (anchor) anchor.after(wpBtn);
      else header.prepend(wpBtn);

      const renderWp = () => {
        wpBtn.dataset.active = String(wpEnabled);
        wpBtn.title = t("wallpaperBtn");
        wpBtn.setAttribute("aria-label", t("wallpaperBtn"));
      };
      listeners.add(renderWp);
      renderWp();
    }
  }

  function mountOptionsWidget() {
    const aside = document.querySelector("aside");
    const logoLink = aside?.firstElementChild;
    if (logoLink && !logoLink.querySelector("[data-csx-ff-brand-lockup]")) {
      logoLink.replaceChildren(buildCustomBrandLockup(30));
    }

    const versionBox = aside?.lastElementChild;
    if (!versionBox || versionBox.querySelector("[data-csx-ff-updater]")) return;

    const block = document.createElement("div");
    block.className = "csx-ff-options-block";
    block.dataset.csxFfUpdater = "options";

    const versionsLine = document.createElement("div");
    versionsLine.className = "csx-ff-opt-versions";

    const metaLine = document.createElement("div");
    metaLine.className = "csx-ff-opt-meta";

    const actions = document.createElement("div");
    actions.className = "csx-ff-opt-actions";

    const actionBtn = document.createElement("button");
    actionBtn.type = "button";

    const recheckBtn = document.createElement("button");
    recheckBtn.type = "button";
    recheckBtn.className = "csx-ff-opt-btn csx-ff-opt-btn--recheck";
    recheckBtn.addEventListener("click", () => void triggerCheck());

    const ghBtn = document.createElement("button");
    ghBtn.type = "button";
    ghBtn.className = "csx-ff-opt-btn csx-ff-opt-btn--gh";
    ghBtn.appendChild(createGithubIcon(13));
    ghBtn.addEventListener("click", () => openTargetUrl(state.releaseUrl || state.repoUrl));

    actions.append(actionBtn, recheckBtn, ghBtn);
    block.append(versionsLine, metaLine, actions);
    versionBox.append(block);

    actionBtn.addEventListener("click", () => {
      if (state.status === "update_available") {
        openTargetUrl(getInstallUrl());
      } else {
        void triggerCheck();
      }
    });

    function render() {
      const hasUpdate = state.status === "update_available";
      const cwsVer = state.upstreamVersion || "1.0.5";
      versionsLine.textContent = `Chrome: v${cwsVer} · by Ponchik: v${state.currentVersion}`;
      metaLine.dataset.status = checking ? "checking" : state.status;
      metaLine.textContent = checking
        ? t("checking")
        : hasUpdate
          ? t("updateAvailable", { version: state.latestVersion })
          : state.status === "error"
            ? t("checkError")
            : `${t("upToDate")} · ${formatRelativeTime(state.checkedAt)}`;

      actionBtn.replaceChildren();
      if (hasUpdate) {
        actionBtn.className = "csx-ff-opt-btn csx-ff-opt-btn--install";
        actionBtn.disabled = checking;
        const label =
          state.signed === true
            ? t("installBtn", { version: state.latestVersion })
            : t("downloadBtn", { version: state.latestVersion });
        actionBtn.textContent = label;
        recheckBtn.hidden = false;
      } else {
        actionBtn.className = "csx-ff-opt-btn csx-ff-opt-btn--check";
        actionBtn.disabled = checking;
        const icon = createRefreshIcon(13);
        if (checking) icon.classList.add("csx-ff-spin");
        actionBtn.append(icon, document.createTextNode(checking ? t("checking") : t("checkBtn")));
        recheckBtn.hidden = true;
      }

      recheckBtn.replaceChildren();
      const recheckIcon = createRefreshIcon(13);
      if (checking) recheckIcon.classList.add("csx-ff-spin");
      recheckBtn.append(recheckIcon, document.createTextNode(t("checkBtn")));
      recheckBtn.disabled = checking;
      recheckBtn.title = t("checkBtn");
      ghBtn.title = t("openGithub");
    }

    listeners.add(render);
    render();
  }

  function tryMount() {
    const appLang =
      document.querySelector("#root [lang]")?.getAttribute("lang") || document.documentElement.lang;
    if (appLang) {
      const resolved = resolveLocale(appLang);
      if (resolved !== currentLocale) {
        currentLocale = resolved;
        notify();
      }
    }
    if (isPopupPage) mountPopupHeaderControls();
    else mountOptionsWidget();
  }

  const root = document.getElementById("root") || document.body;
  const observer = new MutationObserver(() => tryMount());
  observer.observe(root, { childList: true, subtree: true });

  api.storage?.onChanged?.addListener((changes, area) => {
    if (area === "local" && changes["ff:update-state"]?.newValue) {
      state = { ...state, ...changes["ff:update-state"].newValue };
      notify();
    }
    if (area === "local" && (changes.csxWpEnabled || changes.csxWpMeta)) {
      void syncWallpaperFlag();
    }
    if (area === "sync" && changes.settings?.newValue?.values?.language) {
      const lang = changes.settings.newValue.values.language;
      currentLocale = resolveLocale(lang === "auto" ? "" : lang);
      notify();
    }
  });

  tryMount();
  void syncLanguageFromSettings();
  void syncWallpaperFlag();
  void loadInitialState();
})();
