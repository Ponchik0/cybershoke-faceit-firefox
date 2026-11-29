/**
 * Visual effects, color filters, and seamless video-loop helpers for wallpapers.
 */
(() => {
  const DEFAULT_FX = {
    br: 100,
    ct: 100,
    sat: 100,
    warm: 0,
    vig: 0,
    fx: "",
    loop: false
  };

  const PRESETS = {
    cobalt: {
      filter: "contrast(1.08) saturate(1.25)",
      tint: "linear-gradient(135deg, rgba(96, 128, 255, 0.28), rgba(17, 20, 28, 0.35))",
      mode: "overlay"
    },
    cyber: {
      filter: "contrast(1.15) saturate(1.45) hue-rotate(-16deg)",
      tint: "linear-gradient(180deg, rgba(255, 46, 151, 0.34), rgba(30, 200, 255, 0.34))",
      mode: "soft-light"
    },
    neon: {
      filter: "saturate(1.85) contrast(1.18) brightness(1.05)",
      tint: "linear-gradient(120deg, rgba(255, 0, 170, 0.26), rgba(0, 229, 255, 0.26))",
      mode: "overlay"
    },
    sunset: {
      filter: "sepia(0.24) saturate(1.35)",
      tint: "linear-gradient(180deg, rgba(255, 140, 60, 0.36), rgba(160, 35, 105, 0.36))",
      mode: "soft-light"
    },
    mono: {
      filter: "grayscale(1) contrast(1.14)",
      tint: "none",
      mode: "normal"
    }
  };

  function clamp(val, min, max, fallback) {
    const num = Number(val);
    return Number.isFinite(num) ? Math.min(max, Math.max(min, num)) : fallback;
  }

  function normalize(raw) {
    const src = raw && typeof raw === "object" ? raw : {};
    return {
      br: clamp(src.br, 50, 150, DEFAULT_FX.br),
      ct: clamp(src.ct, 50, 150, DEFAULT_FX.ct),
      sat: clamp(src.sat, 0, 200, DEFAULT_FX.sat),
      warm: clamp(src.warm, -100, 100, DEFAULT_FX.warm),
      vig: clamp(src.vig, 0, 100, DEFAULT_FX.vig),
      fx: Object.prototype.hasOwnProperty.call(PRESETS, src.fx) ? src.fx : "",
      loop: src.loop === true
    };
  }

  function isDefault(raw) {
    const fx = normalize(raw);
    return Object.keys(DEFAULT_FX).every((k) => fx[k] === DEFAULT_FX[k]);
  }

  function buildFilterString(raw) {
    const fx = normalize(raw);
    const parts = [];
    if (fx.br !== 100) parts.push(`brightness(${fx.br / 100})`);
    if (fx.ct !== 100) parts.push(`contrast(${fx.ct / 100})`);
    if (fx.sat !== 100) parts.push(`saturate(${fx.sat / 100})`);
    if (fx.fx && PRESETS[fx.fx]) parts.push(PRESETS[fx.fx].filter);
    return parts.join(" ");
  }

  function ensureLayer(host, className) {
    let el = host.querySelector(`:scope > .${className}`);
    if (!el) {
      el = document.createElement("div");
      el.className = className;
      el.style.cssText = "position:absolute;inset:0;pointer-events:none;";
      host.appendChild(el);
    }
    return el;
  }

  function configureSmoothLoop(videoEl, host, enabled) {
    if (!enabled) {
      videoEl.loop = true;
      if (videoEl.__csxEndedHandler) {
        videoEl.removeEventListener("ended", videoEl.__csxEndedHandler);
        videoEl.__csxEndedHandler = null;
      }
      host.querySelector(":scope > canvas.csx-fx-hold")?.remove();
      return;
    }

    videoEl.loop = false;
    if (videoEl.__csxEndedHandler) return;

    videoEl.__csxEndedHandler = () => {
      let hold = host.querySelector(":scope > canvas.csx-fx-hold");
      if (!hold) {
        hold = document.createElement("canvas");
        hold.className = "csx-fx-hold";
        hold.style.cssText =
          "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;opacity:0;";
        videoEl.after(hold);
      }

      const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
      const w = host.clientWidth || videoEl.clientWidth || 1280;
      const h = host.clientHeight || videoEl.clientHeight || 720;
      hold.width = Math.max(1, Math.round(w * dpr));
      hold.height = Math.max(1, Math.round(h * dpr));

      const vw = videoEl.videoWidth || hold.width;
      const vh = videoEl.videoHeight || hold.height;
      try {
        const ctx = hold.getContext("2d");
        const scale = Math.max(hold.width / vw, hold.height / vh);
        ctx.drawImage(
          videoEl,
          (hold.width - vw * scale) / 2,
          (hold.height - vh * scale) / 2,
          vw * scale,
          vh * scale
        );
      } catch {
        // Ignore cross-frame draw errors.
      }

      hold.style.filter = videoEl.style.filter;
      hold.style.transition = "none";
      hold.style.opacity = "1";

      const fadeMs = Math.min(800, Math.round(((videoEl.duration || 8) * 1000) / 10));
      videoEl.currentTime = 0;
      videoEl.play().catch(() => {});

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          hold.style.transition = `opacity ${fadeMs}ms linear`;
          hold.style.opacity = "0";
        });
      });
    };

    videoEl.addEventListener("ended", videoEl.__csxEndedHandler);
  }

  function apply(mediaEl, host, rawFx, extraFilter = "") {
    const fx = normalize(rawFx);
    const filterCss = [extraFilter, buildFilterString(fx)].filter(Boolean).join(" ");

    if (mediaEl) {
      mediaEl.style.filter = filterCss;
    }
    if (!host) return;

    const warmLayer = ensureLayer(host, "csx-fx-warm");
    const tintLayer = ensureLayer(host, "csx-fx-tint");
    const vigLayer = ensureLayer(host, "csx-fx-vig");

    warmLayer.style.background =
      fx.warm > 0 ? "rgb(255, 140, 40)" : fx.warm < 0 ? "rgb(60, 150, 255)" : "none";
    warmLayer.style.mixBlendMode = "soft-light";
    warmLayer.style.opacity = String((Math.abs(fx.warm) / 100) * 0.6);

    const preset = fx.fx ? PRESETS[fx.fx] : null;
    tintLayer.style.background = preset ? preset.tint : "none";
    tintLayer.style.mixBlendMode = preset ? preset.mode : "normal";

    vigLayer.style.background =
      fx.vig > 0
        ? `radial-gradient(ellipse at center, transparent 42%, rgba(0, 0, 0, ${((fx.vig / 100) * 0.88).toFixed(3)}) 100%)`
        : "none";

    if (mediaEl && mediaEl.tagName === "VIDEO") {
      configureSmoothLoop(mediaEl, host, fx.loop);
    }
  }

  globalThis.CsxWpFx = {
    DEF: DEFAULT_FX,
    PRESETS: Object.keys(PRESETS),
    norm: normalize,
    isDefault,
    filter: buildFilterString,
    apply
  };
})();
