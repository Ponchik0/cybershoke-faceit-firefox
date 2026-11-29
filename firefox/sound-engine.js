/**
 * Synthesized Web Audio API Sound Pack engine (CS2 Radio, Soft UI, Cyber)
 * plus custom audio file playback for matchFound.
 */
(() => {
  let ctx = null;

  function getCtx() {
    if (!ctx) {
      const AudioCtx = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === "suspended") {
      void ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(audioCtx, { freq, endFreq = null, type = "sine", start = 0, dur = 0.12, gain = 0.25 }) {
    const t0 = audioCtx.currentTime + start;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq && endFreq > 0) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + dur);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.001, gain), t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(audioCtx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function playSynth(pack, eventName, vol = 0.7) {
    const audioCtx = getCtx();
    if (!audioCtx) return;
    const v = Math.max(0.02, Math.min(1, Number(vol) || 0.7)) * 0.38;

    if (pack === "cs2") {
      if (eventName === "matchFound") {
        tone(audioCtx, { freq: 1320, endFreq: 1760, type: "triangle", start: 0, dur: 0.09, gain: v });
        tone(audioCtx, { freq: 1760, type: "sine", start: 0.11, dur: 0.14, gain: v * 1.05 });
        tone(audioCtx, { freq: 2093, type: "sine", start: 0.26, dur: 0.18, gain: v });
      } else if (eventName === "vetoStart") {
        tone(audioCtx, { freq: 880, endFreq: 1100, type: "triangle", start: 0, dur: 0.08, gain: v * 0.85 });
      } else if (eventName === "lobbyReady") {
        tone(audioCtx, { freq: 1046, type: "triangle", start: 0, dur: 0.09, gain: v * 0.9 });
        tone(audioCtx, { freq: 1568, type: "triangle", start: 0.1, dur: 0.14, gain: v });
      } else {
        tone(audioCtx, { freq: 1480, endFreq: 980, type: "square", start: 0, dur: 0.055, gain: v * 0.45 });
      }
      return;
    }

    if (pack === "cyber") {
      if (eventName === "matchFound") {
        tone(audioCtx, { freq: 587, type: "sawtooth", start: 0, dur: 0.09, gain: v * 0.55 });
        tone(audioCtx, { freq: 740, type: "sawtooth", start: 0.08, dur: 0.09, gain: v * 0.55 });
        tone(audioCtx, { freq: 880, type: "triangle", start: 0.16, dur: 0.11, gain: v * 0.8 });
        tone(audioCtx, { freq: 1174, type: "sine", start: 0.26, dur: 0.22, gain: v });
      } else if (eventName === "vetoStart") {
        tone(audioCtx, { freq: 440, endFreq: 880, type: "triangle", start: 0, dur: 0.12, gain: v * 0.75 });
      } else if (eventName === "lobbyReady") {
        tone(audioCtx, { freq: 660, type: "triangle", start: 0, dur: 0.09, gain: v * 0.75 });
        tone(audioCtx, { freq: 990, type: "sine", start: 0.09, dur: 0.18, gain: v * 0.95 });
      } else {
        tone(audioCtx, { freq: 1200, endFreq: 1800, type: "sine", start: 0, dur: 0.06, gain: v * 0.7 });
      }
      return;
    }

    // Default: "soft" (Soft UI)
    if (eventName === "matchFound") {
      tone(audioCtx, { freq: 523.25, type: "sine", start: 0, dur: 0.14, gain: v * 0.85 });
      tone(audioCtx, { freq: 659.25, type: "sine", start: 0.1, dur: 0.14, gain: v * 0.9 });
      tone(audioCtx, { freq: 783.99, type: "sine", start: 0.2, dur: 0.24, gain: v });
    } else if (eventName === "vetoStart") {
      tone(audioCtx, { freq: 440, type: "sine", start: 0, dur: 0.1, gain: v * 0.75 });
      tone(audioCtx, { freq: 523.25, type: "sine", start: 0.09, dur: 0.12, gain: v * 0.8 });
    } else if (eventName === "lobbyReady") {
      tone(audioCtx, { freq: 587.33, type: "sine", start: 0, dur: 0.12, gain: v * 0.85 });
      tone(audioCtx, { freq: 880, type: "sine", start: 0.11, dur: 0.2, gain: v * 0.95 });
    } else {
      tone(audioCtx, { freq: 740, endFreq: 880, type: "sine", start: 0, dur: 0.07, gain: v * 0.65 });
    }
  }

  async function play(eventName, settings = {}) {
    const vol = Math.max(0, Math.min(1, Number(settings.volume ?? 70) / 100));
    if (vol <= 0) return;

    if (
      eventName === "matchFound" &&
      typeof settings.customMatchFound === "string" &&
      settings.customMatchFound.startsWith("data:audio/")
    ) {
      try {
        const audio = new Audio(settings.customMatchFound);
        audio.volume = vol;
        await audio.play();
        return;
      } catch {
        // Fallback to synthesized sound if autoplay/decode fails.
      }
    }

    playSynth(settings.pack || "cs2", eventName, vol);
  }

  globalThis.CsxSoundEngine = { play };
})();
