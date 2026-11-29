/**
 * Firefox / Zen updater UI mounted cleanly into CYBERSHOKE popup footer & options sidebar.
 * Relies on semantic HTML anchors (`main footer`, `aside`) rather than build-hashed CSS classes
 * so upstream Chrome Web Store updates keep working without layout breakage.
 */
(() => {
  const api = globalThis.browser?.runtime?.id ? globalThis.browser : globalThis.chrome;
  if (!api?.runtime?.sendMessage) return;

  const isOptionsPage = location.pathname.endsWith("/options.html");
  const isPopupPage = !isOptionsPage;

  const STRINGS = {
    ru: {
      portTag: "Firefox / Zen",
      installed: "Установлена",
      latest: "На GitHub",
      status: "Статус",
      checking: "Проверка...",
      upToDate: "Актуальная версия",
      updateAvailable: "Доступна v{version}",
      updateBadge: "Обнова",
      checkError: "Ошибка сети",
      neverChecked: "Не проверялось",
      justNow: "только что",
      minAgo: "{n} мин назад",
      hourAgo: "{n} ч назад",
      checkedAt: "Проверено: {time}",
      autoSource: "Канал: GitHub + автосборка CWS",
      checkBtn: "Проверить",
      checkTitle: "Проверить обновления на GitHub",
      installBtn: "Установить v{version}",
      downloadBtn: "Обновить до v{version}",
      openGithub: "Открыть GitHub",
      close: "Закрыть",
      cwsPrefix: "CWS",
      wallpaperBtn: "Обои FACEIT · Мастерская"
    },
    uk: {
      portTag: "Firefox / Zen",
      installed: "Встановлено",
      latest: "На GitHub",
      status: "Статус",
      checking: "Перевірка...",
      upToDate: "Актуальна версія",
      updateAvailable: "Доступна v{version}",
      updateBadge: "Онова",
      checkError: "Помилка мережі",
      neverChecked: "Не перевірялось",
      justNow: "щойно",
      minAgo: "{n} хв тому",
      hourAgo: "{n} год тому",
      checkedAt: "Перевірено: {time}",
      autoSource: "Канал: GitHub + автосинхронізація CWS",
      checkBtn: "Перевірити",
      checkTitle: "Перевірити оновлення на GitHub",
      installBtn: "Встановити v{version}",
      downloadBtn: "Оновити до v{version}",
      openGithub: "Відкрити GitHub",
      close: "Закрити",
      cwsPrefix: "CWS",
      wallpaperBtn: "Шпалери FACEIT · Майстерня"
    },
    en: {
      portTag: "Firefox / Zen",
      installed: "Installed",
      latest: "On GitHub",
      status: "Status",
      checking: "Checking...",
      upToDate: "Up to date",
      updateAvailable: "v{version} available",
      updateBadge: "Update",
      checkError: "Network error",
      neverChecked: "Not checked yet",
      justNow: "just now",
      minAgo: "{n}m ago",
      hourAgo: "{n}h ago",
      checkedAt: "Checked: {time}",
      autoSource: "Channel: GitHub + CWS auto-sync",
      checkBtn: "Check",
      checkTitle: "Check for updates on GitHub",
      installBtn: "Install v{version}",
      downloadBtn: "Update to v{version}",
      openGithub: "Open GitHub",
      close: "Close",
      cwsPrefix: "CWS",
      wallpaperBtn: "FACEIT Wallpapers · Studio"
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

  function createRefreshIcon(size = 14) {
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

  function createCloseIcon(size = 14) {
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

  function createDownloadIcon(size = 14) {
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
        svgEl("path", { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" }),
        svgEl("polyline", { points: "7 10 12 15 17 10" }),
        svgEl("line", { x1: "12", y1: "15", x2: "12", y2: "3" })
      ]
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

  const manifestVersion = api.runtime.getManifest()?.version || "1.0.5";
  let state = {
    status: "idle",
    currentVersion: manifestVersion,
    latestVersion: manifestVersion,
    upstreamVersion: null,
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
      // Ignore storage read errors.
    }
  }

  function notify() {
    for (const fn of listeners) fn();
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

  async function triggerCheck({ openOnUpdate = false } = {}) {
    if (checking) return;
    checking = true;
    notify();
    try {
      const data = await sendMessage("ff-update-check");
      if (data && typeof data === "object") {
        state = { ...state, ...data };
        if (openOnUpdate && state.status === "update_available") {
          popoverOpen = true;
        }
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
    return state.releaseUrl || state.repoUrl;
  }

  function getStatusLabel() {
    if (checking) return t("checking");
    if (state.status === "update_available") {
      return t("updateAvailable", { version: state.latestVersion });
    }
    if (state.status === "error") return t("checkError");
    return t("upToDate");
  }

  function mountPopupWidget() {
    const footer = document.querySelector("main footer");
    if (!footer || footer.querySelector("[data-csx-ff-updater]")) return;

    const wrap = document.createElement("div");
    wrap.className = "csx-ff-footer-wrap";
    wrap.dataset.csxFfUpdater = "popup";

    // Popover card
    const popover = document.createElement("div");
    popover.className = "csx-ff-popover";
    popover.setAttribute("role", "dialog");
    popover.setAttribute("aria-label", "Firefox / Zen Update");

    const popHead = document.createElement("div");
    popHead.className = "csx-ff-pop-head";

    const popTitle = document.createElement("div");
    popTitle.className = "csx-ff-pop-title";
    const popTitleText = document.createElement("span");
    popTitleText.textContent = "CYBERSHOKE";
    const popTag = document.createElement("span");
    popTag.className = "csx-ff-tag";
    popTag.textContent = t("portTag");
    popTitle.append(popTitleText, popTag);

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "csx-ff-close";
    closeBtn.setAttribute("aria-label", t("close"));
    closeBtn.appendChild(createCloseIcon(14));
    closeBtn.addEventListener("click", () => {
      popoverOpen = false;
      render();
    });

    popHead.append(popTitle, closeBtn);

    const card = document.createElement("div");
    card.className = "csx-ff-card";

    function makeRow(labelKey) {
      const row = document.createElement("div");
      row.className = "csx-ff-row";
      const label = document.createElement("span");
      label.className = "csx-ff-row-label";
      label.textContent = t(labelKey);
      const val = document.createElement("span");
      val.className = "csx-ff-row-val";
      row.append(label, val);
      return { row, label, val };
    }

    const rInstalled = makeRow("installed");
    const rLatest = makeRow("latest");
    const rStatus = makeRow("status");
    rStatus.val.classList.add("csx-ff-status-text");
    card.append(rInstalled.row, rLatest.row, rStatus.row);

    const metaNote = document.createElement("div");
    metaNote.className = "csx-ff-meta-note";
    const metaChannel = document.createElement("span");
    const metaTime = document.createElement("span");
    metaNote.append(metaChannel, metaTime);

    const actions = document.createElement("div");
    actions.className = "csx-ff-actions";

    const primaryBtn = document.createElement("button");
    primaryBtn.type = "button";
    primaryBtn.className = "csx-ff-btn";

    const recheckBtn = document.createElement("button");
    recheckBtn.type = "button";
    recheckBtn.className = "csx-ff-btn csx-ff-btn-icon";
    recheckBtn.appendChild(createRefreshIcon(14));
    recheckBtn.addEventListener("click", () => void triggerCheck());

    const githubBtn = document.createElement("button");
    githubBtn.type = "button";
    githubBtn.className = "csx-ff-btn csx-ff-btn-icon";
    githubBtn.appendChild(createGithubIcon(14));
    githubBtn.addEventListener("click", () => openTargetUrl(state.releaseUrl || state.repoUrl));

    actions.append(primaryBtn, recheckBtn, githubBtn);
    popover.append(popHead, card, metaNote, actions);

    // Pill inside footer
    const pill = document.createElement("div");
    pill.className = "csx-ff-pill";

    const pillMain = document.createElement("button");
    pillMain.type = "button";
    pillMain.className = "csx-ff-pill-main";
    pillMain.setAttribute("aria-haspopup", "dialog");
    pillMain.addEventListener("click", () => {
      popoverOpen = !popoverOpen;
      render();
    });

    const dot = document.createElement("span");
    dot.className = "csx-ff-dot";

    const verSpan = document.createElement("span");
    verSpan.className = "csx-ff-ver";

    const updateBadge = document.createElement("span");
    updateBadge.className = "csx-ff-badge";

    pillMain.append(dot, verSpan, updateBadge);

    const sep = document.createElement("span");
    sep.className = "csx-ff-sep";
    sep.setAttribute("aria-hidden", "true");

    const quickCheckBtn = document.createElement("button");
    quickCheckBtn.type = "button";
    quickCheckBtn.className = "csx-ff-check-btn";
    const quickIcon = createRefreshIcon(13);
    quickCheckBtn.appendChild(quickIcon);
    quickCheckBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      void triggerCheck({ openOnUpdate: true });
    });

    pill.append(pillMain, sep, quickCheckBtn);
    wrap.append(popover, pill);
    footer.prepend(wrap);

    primaryBtn.addEventListener("click", () => {
      if (state.status === "update_available") {
        openTargetUrl(getInstallUrl());
      } else {
        void triggerCheck();
      }
    });

    const onOutsideClick = (e) => {
      if (!wrap.isConnected) {
        document.removeEventListener("mousedown", onOutsideClick);
        document.removeEventListener("keydown", onKeyDown);
        listeners.delete(render);
        return;
      }
      if (popoverOpen && !wrap.contains(e.target)) {
        popoverOpen = false;
        render();
      }
    };
    const onKeyDown = (e) => {
      if (!wrap.isConnected) {
        document.removeEventListener("mousedown", onOutsideClick);
        document.removeEventListener("keydown", onKeyDown);
        listeners.delete(render);
        return;
      }
      if (e.key === "Escape" && popoverOpen) {
        popoverOpen = false;
        render();
        pillMain.focus();
      }
    };
    document.addEventListener("mousedown", onOutsideClick);
    document.addEventListener("keydown", onKeyDown);

    function render() {
      const hasUpdate = state.status === "update_available";
      pill.dataset.status = state.status;
      dot.dataset.status = state.status;
      dot.dataset.checking = String(checking);

      verSpan.textContent = `v${state.currentVersion}`;
      if (hasUpdate) {
        updateBadge.hidden = false;
        updateBadge.textContent = t("updateBadge");
      } else {
        updateBadge.hidden = true;
      }

      pillMain.setAttribute("aria-expanded", String(popoverOpen));
      pillMain.title = `${t("installed")}: v${state.currentVersion} — ${getStatusLabel()}`;
      quickCheckBtn.disabled = checking;
      quickCheckBtn.title = t("checkTitle");
      quickCheckBtn.setAttribute("aria-label", t("checkTitle"));
      quickIcon.classList.toggle("csx-ff-spin", checking);

      popover.dataset.open = String(popoverOpen);
      popTag.textContent = t("portTag");
      closeBtn.setAttribute("aria-label", t("close"));

      rInstalled.label.textContent = t("installed");
      rInstalled.val.replaceChildren();
      rInstalled.val.append(document.createTextNode(`v${state.currentVersion}`));
      if (state.upstreamVersion) {
        const chip = document.createElement("span");
        chip.className = "csx-ff-cws-chip";
        chip.textContent = `${t("cwsPrefix")} ${state.upstreamVersion}`;
        rInstalled.val.appendChild(chip);
      }

      rLatest.label.textContent = t("latest");
      rLatest.val.textContent = `v${state.latestVersion || state.currentVersion}`;

      rStatus.label.textContent = t("status");
      rStatus.val.dataset.status = checking ? "checking" : state.status;
      rStatus.val.textContent = getStatusLabel();

      metaChannel.textContent = t("autoSource");
      metaTime.textContent = t("checkedAt", { time: formatRelativeTime(state.checkedAt) });

      primaryBtn.replaceChildren();
      if (hasUpdate) {
        primaryBtn.className = "csx-ff-btn csx-ff-btn-primary";
        primaryBtn.disabled = checking;
        primaryBtn.appendChild(createDownloadIcon(13));
        const label = state.signed === true
          ? t("installBtn", { version: state.latestVersion })
          : t("downloadBtn", { version: state.latestVersion });
        primaryBtn.appendChild(document.createTextNode(label));
        recheckBtn.hidden = false;
      } else {
        primaryBtn.className = "csx-ff-btn csx-ff-btn-secondary";
        primaryBtn.disabled = checking;
        const icon = createRefreshIcon(13);
        if (checking) icon.classList.add("csx-ff-spin");
        primaryBtn.appendChild(icon);
        primaryBtn.appendChild(document.createTextNode(checking ? t("checking") : t("checkBtn")));
        recheckBtn.hidden = true;
      }

      recheckBtn.disabled = checking;
      recheckBtn.title = t("checkTitle");
      recheckBtn.setAttribute("aria-label", t("checkTitle"));
      recheckBtn.firstElementChild?.classList.toggle("csx-ff-spin", checking);

      githubBtn.title = t("openGithub");
      githubBtn.setAttribute("aria-label", t("openGithub"));
    }

    listeners.add(render);
    render();
  }

  function mountPopupWallpaperButton() {
    const header = document.querySelector("main header");
    if (!header || header.querySelector("[data-csx-ff-wp-btn]")) return;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "csx-ff-wp-header-btn";
    btn.dataset.csxFfWpBtn = "1";
    btn.appendChild(createWallpaperIcon(19));
    btn.addEventListener("click", openWallpaperStudio);

    const logoAnchor = header.firstElementChild;
    if (logoAnchor) logoAnchor.after(btn);
    else header.prepend(btn);

    const renderWpBtn = () => {
      btn.dataset.active = String(wpEnabled);
      btn.title = t("wallpaperBtn");
      btn.setAttribute("aria-label", t("wallpaperBtn"));
    };
    listeners.add(renderWpBtn);
    renderWpBtn();
  }

  function mountOptionsWidget() {
    const aside = document.querySelector("aside");
    const versionBox = aside?.lastElementChild;
    if (!versionBox || versionBox.querySelector("[data-csx-ff-updater]")) return;

    const wpBtn = document.createElement("button");
    wpBtn.type = "button";
    wpBtn.className = "csx-ff-wp-opt-btn";
    const wpIcon = createWallpaperIcon(15);
    const wpLabel = document.createElement("span");
    wpBtn.append(wpIcon, wpLabel);
    wpBtn.addEventListener("click", openWallpaperStudio);
    versionBox.appendChild(wpBtn);

    const card = document.createElement("div");
    card.className = "csx-ff-options-card";
    card.dataset.csxFfUpdater = "options";

    const head = document.createElement("div");
    head.className = "csx-ff-opt-head";

    const statusWrap = document.createElement("span");
    statusWrap.className = "csx-ff-opt-status";
    const dot = document.createElement("span");
    dot.className = "csx-ff-dot";
    const statusText = document.createElement("span");
    statusText.className = "csx-ff-status-text";
    statusWrap.append(dot, statusText);

    const timeSpan = document.createElement("span");
    timeSpan.className = "csx-ff-opt-time";
    head.append(statusWrap, timeSpan);

    const actions = document.createElement("div");
    actions.className = "csx-ff-opt-actions";

    const actionBtn = document.createElement("button");
    actionBtn.type = "button";
    actionBtn.className = "csx-ff-opt-btn";

    const recheckBtn = document.createElement("button");
    recheckBtn.type = "button";
    recheckBtn.className = "csx-ff-opt-btn csx-ff-opt-btn--gh";
    recheckBtn.appendChild(createRefreshIcon(13));
    recheckBtn.addEventListener("click", () => void triggerCheck());

    const ghBtn = document.createElement("button");
    ghBtn.type = "button";
    ghBtn.className = "csx-ff-opt-btn csx-ff-opt-btn--gh";
    ghBtn.appendChild(createGithubIcon(13));
    ghBtn.addEventListener("click", () => openTargetUrl(state.releaseUrl || state.repoUrl));

    actions.append(actionBtn, recheckBtn, ghBtn);
    card.append(head, actions);
    versionBox.appendChild(card);

    actionBtn.addEventListener("click", () => {
      if (state.status === "update_available") {
        openTargetUrl(getInstallUrl());
      } else {
        void triggerCheck();
      }
    });

    function render() {
      const hasUpdate = state.status === "update_available";
      dot.dataset.status = state.status;
      dot.dataset.checking = String(checking);
      statusText.dataset.status = checking ? "checking" : state.status;
      statusText.textContent = getStatusLabel();
      timeSpan.textContent = formatRelativeTime(state.checkedAt);

      actionBtn.replaceChildren();
      if (hasUpdate) {
        actionBtn.className = "csx-ff-opt-btn csx-ff-opt-btn--install";
        actionBtn.disabled = checking;
        actionBtn.appendChild(createDownloadIcon(13));
        const label = state.signed === true
          ? t("installBtn", { version: state.latestVersion })
          : t("downloadBtn", { version: state.latestVersion });
        actionBtn.appendChild(document.createTextNode(label));
        recheckBtn.hidden = false;
      } else {
        actionBtn.className = "csx-ff-opt-btn csx-ff-opt-btn--check";
        actionBtn.disabled = checking;
        const icon = createRefreshIcon(13);
        if (checking) icon.classList.add("csx-ff-spin");
        actionBtn.appendChild(icon);
        actionBtn.appendChild(document.createTextNode(checking ? t("checking") : t("checkBtn")));
        recheckBtn.hidden = true;
      }

      recheckBtn.disabled = checking;
      recheckBtn.title = t("checkTitle");
      recheckBtn.firstElementChild?.classList.toggle("csx-ff-spin", checking);
      ghBtn.title = t("openGithub");
      wpLabel.textContent = t("wallpaperBtn");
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
    if (isPopupPage) {
      mountPopupWidget();
      mountPopupWallpaperButton();
    } else {
      mountOptionsWidget();
    }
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
