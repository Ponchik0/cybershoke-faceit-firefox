/**
 * Background iframe renderer for FACEIT wallpapers.
 * Supports local IndexedDB blobs (images/GIFs/videos) and zero-download live canvas shaders.
 */
(() => {
  const api = globalThis.browser?.runtime?.id ? globalThis.browser : globalThis.chrome;
  if (!api?.storage?.local) return;

  const DEFAULT_OPTS = {
    panel: 0.62,
    dim: 0.22,
    blur: 0,
    speed: 1,
    pause: true
  };

  const shade = document.getElementById("shade");
  let mediaEl = null;
  let objectUrl = null;
  let shaderCancel = null;
  let activeKey = null;
  let currentMeta = null;
  let opts = { ...DEFAULT_OPTS };
  let fxMap = {};
  let away = false;

  function applyVisualParams() {
    shade.style.background = `rgba(6, 8, 13, ${opts.dim})`;
    if (!mediaEl) return;

    const blurFilter = opts.blur > 0 ? `blur(${opts.blur}px)` : "";
    const fxKey = currentMeta?.id || currentMeta?.src || "default";
    const itemFx = fxMap[fxKey];

    if (globalThis.CsxWpFx) {
      globalThis.CsxWpFx.apply(mediaEl, document.body, itemFx, blurFilter);
    } else {
      mediaEl.style.filter = blurFilter;
    }

    mediaEl.style.transform =
      opts.blur > 0 ? `scale(${(1 + opts.blur / 180 + 0.02).toFixed(3)})` : "";

    if (mediaEl.tagName === "VIDEO") {
      mediaEl.playbackRate = Math.min(1, Math.max(0.5, Number(opts.speed) || 1));
    }
  }

  function updatePlaybackState() {
    const paused = document.hidden || (opts.pause !== false && away);
    if (mediaEl && mediaEl.tagName === "VIDEO") {
      if (paused) mediaEl.pause();
      else mediaEl.play().catch(() => {});
    }
  }

  function clearMedia() {
    if (shaderCancel) {
      shaderCancel();
      shaderCancel = null;
    }
    if (mediaEl) {
      mediaEl.remove();
      mediaEl = null;
    }
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
      objectUrl = null;
    }
    document
      .querySelectorAll(".csx-fx-warm, .csx-fx-tint, .csx-fx-vig, .csx-fx-hold")
      .forEach((node) => node.remove());
  }

  function startLiveShader(shaderId) {
    const canvas = document.createElement("canvas");
    canvas.id = "shader";
    document.body.prepend(canvas);
    mediaEl = canvas;

    const ctx = canvas.getContext("2d");
    let rafId = 0;
    let width = 0;
    let height = 0;
    const startTime = performance.now();

    const palettes = {
      "shader:cobalt": ["#0b101d", "#18264c", "#6080ff", "#3149a6"],
      "shader:cyber": ["#12091c", "#2e1240", "#ff3d9a", "#2ad4ff"],
      "shader:ember": ["#160c0a", "#32150c", "#ff5500", "#fdb510"],
      "shader:aurora": ["#091518", "#0f2c32", "#34d399", "#6080ff"]
    };
    const [bg0, bg1, c1, c2] = palettes[shaderId] || palettes["shader:cobalt"];

    const particles = Array.from({ length: 42 }, (_, idx) => ({
      x: (idx * 0.6180339) % 1,
      y: (idx * 0.381966) % 1,
      r: 0.14 + ((idx % 7) * 0.045),
      vx: ((idx % 2 === 0 ? 1 : -1) * (0.012 + (idx % 5) * 0.004)),
      vy: ((idx % 3 === 0 ? 1 : -1) * (0.01 + (idx % 4) * 0.003)),
      color: idx % 2 === 0 ? c1 : c2
    }));

    function resize() {
      const dpr = Math.min(1.5, globalThis.devicePixelRatio || 1);
      width = Math.max(320, Math.round(window.innerWidth * dpr * 0.5));
      height = Math.max(180, Math.round(window.innerHeight * dpr * 0.5));
      canvas.width = width;
      canvas.height = height;
    }

    function tick(now) {
      if (!document.hidden && !(opts.pause !== false && away)) {
        const t = ((now - startTime) / 1000) * Math.min(1, Math.max(0.5, Number(opts.speed) || 1));
        const bgGrad = ctx.createLinearGradient(0, 0, width, height);
        bgGrad.addColorStop(0, bg0);
        bgGrad.addColorStop(1, bg1);
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 1;
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, width, height);

        if (shaderId === "shader:cobalt") {
          ctx.strokeStyle = "rgba(96, 128, 255, 0.16)";
          ctx.lineWidth = 1;
          const step = Math.max(28, Math.round(width / 18));
          const offset = (t * 18) % step;
          for (let x = -step; x < width + step; x += step) {
            ctx.beginPath();
            ctx.moveTo(x + offset, 0);
            ctx.lineTo(x + offset, height);
            ctx.stroke();
          }
          for (let y = -step; y < height + step; y += step) {
            ctx.beginPath();
            ctx.moveTo(0, y + offset * 0.5);
            ctx.lineTo(width, y + offset * 0.5);
            ctx.stroke();
          }
        }

        ctx.globalCompositeOperation = "screen";
        for (const p of particles) {
          const px = (((p.x + p.vx * t) % 1 + 1) % 1) * width;
          const py = (((p.y + p.vy * t) % 1 + 1) % 1) * height;
          const rad = Math.max(width, height) * p.r;
          const g = ctx.createRadialGradient(px, py, 0, px, py, rad);
          g.addColorStop(0, p.color);
          g.addColorStop(1, "transparent");
          ctx.globalAlpha = 0.24;
          ctx.fillStyle = g;
          ctx.fillRect(px - rad, py - rad, rad * 2, rad * 2);
        }
      }
      rafId = requestAnimationFrame(tick);
    }

    resize();
    window.addEventListener("resize", resize);
    rafId = requestAnimationFrame(tick);
    shaderCancel = () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }

  async function renderWallpaper(meta) {
    const key = meta ? `${meta.id || meta.src}:${meta.ver || 0}` : null;
    if (key === activeKey) {
      applyVisualParams();
      return;
    }

    activeKey = key;
    currentMeta = meta;
    clearMedia();
    if (!meta) return;

    if (meta.kind === "shader" && typeof meta.shaderId === "string") {
      startLiveShader(meta.shaderId);
      applyVisualParams();
      return;
    }

    const blob = await globalThis.CsxWpDb.get(meta.id).catch(() => null);
    if (!blob || key !== activeKey) return;

    objectUrl = URL.createObjectURL(blob);
    mediaEl = document.createElement(meta.kind === "video" ? "video" : "img");
    mediaEl.id = "media";

    if (meta.kind === "video") {
      Object.assign(mediaEl, {
        muted: true,
        loop: true,
        autoplay: true,
        playsInline: true
      });
    } else {
      mediaEl.decoding = "async";
      mediaEl.alt = "";
    }

    mediaEl.src = objectUrl;
    document.body.prepend(mediaEl);
    applyVisualParams();
    updatePlaybackState();
  }

  api.storage.local.get(["csxWpMeta", "csxWpOpts", "csxWpFx"]).then((data) => {
    opts = { ...DEFAULT_OPTS, ...(data.csxWpOpts || {}) };
    fxMap = data.csxWpFx || {};
    void renderWallpaper(data.csxWpMeta || null);
  });

  api.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if (changes.csxWpOpts) {
      opts = { ...DEFAULT_OPTS, ...(changes.csxWpOpts.newValue || {}) };
      applyVisualParams();
      updatePlaybackState();
    }
    if (changes.csxWpFx) {
      fxMap = changes.csxWpFx.newValue || {};
      applyVisualParams();
    }
    if (changes.csxWpMeta) {
      void renderWallpaper(changes.csxWpMeta.newValue || null);
    }
  });

  document.addEventListener("visibilitychange", updatePlaybackState);
  window.addEventListener("message", (event) => {
    if (event.origin !== "https://www.faceit.com") return;
    if (event.data && event.data.csxWp === "focus") {
      away = Boolean(event.data.away);
      updatePlaybackState();
    }
  });
})();
