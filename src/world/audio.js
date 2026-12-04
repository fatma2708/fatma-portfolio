/* Procedural lo-fi music + sound effects built on the Web Audio API.
 * No audio files are shipped, so there is nothing to license and nothing to download. */

const STORE_KEY = "fatmafolio.world.muted";

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

const THEMES = {
  office: {
    bpm: 74,
    chords: [[48, 55, 59, 64], [45, 55, 60, 64], [50, 57, 60, 65], [43, 53, 59, 62]],
    scale: [60, 62, 64, 67, 69, 72],
    melody: 0.32
  },
  living: {
    bpm: 66,
    chords: [[41, 57, 60, 64], [40, 55, 59, 62], [50, 57, 60, 65], [48, 55, 59, 64]],
    scale: [57, 60, 62, 64, 67, 69],
    melody: 0.28
  },
  garden: {
    bpm: 82,
    chords: [[43, 59, 62, 66], [40, 55, 59, 62], [48, 55, 59, 64], [50, 57, 62, 66]],
    scale: [67, 69, 71, 74, 76, 79],
    melody: 0.45,
    birds: true
  }
};

export function readMuted() {
  try {
    return window.localStorage.getItem(STORE_KEY) === "1";
  } catch (_) {
    return false;
  }
}

function writeMuted(value) {
  try {
    window.localStorage.setItem(STORE_KEY, value ? "1" : "0");
  } catch (_) {
    /* storage unavailable */
  }
}

export function createAudio() {
  let ctx = null;
  let master = null;
  let noise = null;
  let timer = null;
  let theme = "office";
  let nextBar = 0;
  let bar = 0;
  let variation = 0;
  let muted = readMuted();
  let lastMelody = -1;

  const now = () => ctx.currentTime;

  function makeNoise() {
    const len = ctx.sampleRate * 1.5;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  function tone({type = "sine", freq, t, dur, gain = 0.1, attack = 0.01, release = 0.1, to, dest, filter}) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.setTargetAtTime(0.0001, t + Math.max(dur - release, attack), release / 3);
    let node = osc;
    if (filter) {
      const f = ctx.createBiquadFilter();
      f.type = filter.type;
      f.frequency.value = filter.freq;
      if (filter.q) f.Q.value = filter.q;
      osc.connect(f);
      node = f;
    }
    node.connect(g);
    g.connect(dest || master);
    osc.start(t);
    osc.stop(t + dur + 0.3);
  }

  function burst({t, dur, gain, type = "bandpass", freq, q = 1, dest}) {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.playbackRate.value = 0.8 + Math.random() * 0.5;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(dest || master);
    src.start(t, Math.random());
    src.stop(t + dur + 0.05);
  }

  function chirp(t) {
    for (let i = 0; i < 3; i += 1) {
      const f = 2600 + Math.random() * 900;
      tone({freq: f, to: f * 1.35, t: t + i * 0.09, dur: 0.07, gain: 0.025, attack: 0.005, release: 0.04});
    }
  }

  function scheduleBar(t) {
    const th = THEMES[theme] || THEMES.office;
    const beat = 60 / th.bpm;
    const chord = th.chords[(bar + variation) % th.chords.length];

    chord.slice(1).forEach((m, i) => {
      tone({
        type: "triangle",
        freq: mtof(m),
        t: t + i * 0.012,
        dur: beat * 3.9,
        gain: 0.032,
        attack: 0.25,
        release: 0.9,
        filter: {type: "lowpass", freq: 1100}
      });
    });

    [0, 2].forEach((b) => {
      tone({type: "sine", freq: mtof(chord[0]), t: t + b * beat, dur: beat * 1.6, gain: 0.12, attack: 0.02, release: 0.4});
    });

    [0, 2].forEach((b) => {
      tone({type: "sine", freq: 130, to: 48, t: t + b * beat, dur: 0.16, gain: 0.16, attack: 0.002, release: 0.1});
    });
    [1, 3].forEach((b) => {
      burst({t: t + b * beat, dur: 0.09, gain: 0.05, freq: 1800, q: 0.8});
    });
    for (let i = 0; i < 8; i += 1) {
      const swing = i % 2 ? beat * 0.06 : 0;
      burst({t: t + i * (beat / 2) + swing, dur: 0.035, gain: i % 2 ? 0.02 : 0.012, type: "highpass", freq: 7500});
    }

    for (let i = 0; i < 8; i += 1) {
      if (Math.random() < th.melody) {
        let idx = Math.floor(Math.random() * th.scale.length);
        if (idx === lastMelody) idx = (idx + 2) % th.scale.length;
        lastMelody = idx;
        tone({
          type: "triangle",
          freq: mtof(th.scale[idx]),
          t: t + i * (beat / 2),
          dur: beat * 1.1,
          gain: 0.045,
          attack: 0.008,
          release: 0.55
        });
      }
    }

    if (Math.random() < 0.5) burst({t: t + Math.random() * beat * 3, dur: 0.02, gain: 0.03, type: "highpass", freq: 3000});
    if (th.birds && Math.random() < 0.55) chirp(t + Math.random() * beat * 3);

    bar += 1;
    return beat * 4;
  }

  function tick() {
    if (!ctx) return;
    while (nextBar < now() + 0.6) {
      nextBar += scheduleBar(Math.max(nextBar, now() + 0.05));
    }
  }

  const api = {
    init() {
      if (ctx) {
        if (ctx.state === "suspended") ctx.resume();
        return;
      }
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      ctx = new Ctx();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.85;
      master.connect(ctx.destination);
      noise = makeNoise();
      nextBar = ctx.currentTime + 0.1;
      timer = window.setInterval(tick, 120);
      tick();
    },
    setTheme(name) {
      theme = THEMES[name] ? name : "office";
    },
    shuffle() {
      variation = (variation + 1) % 4;
      bar = 0;
    },
    isMuted: () => muted,
    setMuted(value) {
      muted = value;
      writeMuted(value);
      if (ctx) master.gain.setTargetAtTime(value ? 0 : 0.85, now(), 0.05);
    },
    pause() {
      if (ctx && ctx.state === "running") ctx.suspend();
    },
    resume() {
      if (ctx && ctx.state === "suspended") ctx.resume();
    },
    sfx(name, arg) {
      if (!ctx || muted || ctx.state !== "running") return;
      const t = now() + 0.005;
      switch (name) {
        case "step":
          if (arg === "garden") burst({t, dur: 0.05, gain: 0.025, type: "lowpass", freq: 900});
          else burst({t, dur: 0.045, gain: 0.03, type: "bandpass", freq: 380 + Math.random() * 120, q: 1.2});
          break;
        case "door":
          tone({freq: 392, t, dur: 0.14, gain: 0.1, release: 0.1});
          tone({freq: 523, t: t + 0.09, dur: 0.18, gain: 0.1, release: 0.12});
          burst({t, dur: 0.1, gain: 0.05, type: "lowpass", freq: 300});
          break;
        case "meow": {
          const base = 640 * (arg || 1);
          tone({
            type: "sawtooth",
            freq: base,
            to: base * 1.5,
            t,
            dur: 0.16,
            gain: 0.07,
            attack: 0.03,
            release: 0.06,
            filter: {type: "bandpass", freq: 1500, q: 4}
          });
          tone({
            type: "sawtooth",
            freq: base * 1.5,
            to: base * 0.8,
            t: t + 0.16,
            dur: 0.26,
            gain: 0.06,
            attack: 0.02,
            release: 0.18,
            filter: {type: "bandpass", freq: 1200, q: 4}
          });
          break;
        }
        case "purr": {
          const src = ctx.createBufferSource();
          src.buffer = noise;
          src.loop = true;
          const f = ctx.createBiquadFilter();
          f.type = "lowpass";
          f.frequency.value = 260;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(0.09, t + 0.2);
          g.gain.setTargetAtTime(0.0001, t + 1.0, 0.2);
          const lfo = ctx.createOscillator();
          lfo.frequency.value = 22;
          const lg = ctx.createGain();
          lg.gain.value = 0.05;
          lfo.connect(lg);
          lg.connect(g.gain);
          src.connect(f);
          f.connect(g);
          g.connect(master);
          src.start(t);
          lfo.start(t);
          src.stop(t + 1.8);
          lfo.stop(t + 1.8);
          break;
        }
        case "pop":
          tone({freq: 600, to: 900, t, dur: 0.07, gain: 0.09, release: 0.05});
          break;
        case "close":
          tone({freq: 700, to: 450, t, dur: 0.07, gain: 0.08, release: 0.05});
          break;
        case "click":
          tone({freq: 880, t, dur: 0.04, gain: 0.07, release: 0.03});
          break;
        case "sent":
          [523, 659, 784, 1047].forEach((f, i) => tone({type: "triangle", freq: f, t: t + i * 0.08, dur: 0.2, gain: 0.09, release: 0.15}));
          break;
        case "secret":
          [784, 988, 1175, 1568, 1976].forEach((f, i) => tone({type: "triangle", freq: f, t: t + i * 0.07, dur: 0.3, gain: 0.08, release: 0.2}));
          break;
        case "error":
          tone({type: "triangle", freq: 240, to: 170, t, dur: 0.25, gain: 0.09, release: 0.15});
          break;
        default:
          break;
      }
    },
    dispose() {
      if (timer) window.clearInterval(timer);
      timer = null;
      if (ctx) ctx.close();
      ctx = null;
    }
  };
  return api;
}
