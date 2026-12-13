// audio.js — every sound is synthesized with WebAudio: sword, bow, ember,
// prayer, river-dawn birdsong under it all. No audio files, M to mute.

let ctx = null;
let master = null;
let muted = false;
let ambienceStarted = false;

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
}

export function isMuted() {
  return muted;
}

function ensureCtx() {
  // Browsers refuse audio before a user gesture; stay silent until then
  // rather than logging autoplay warnings on the title screen.
  if (!ctx && navigator.userActivation && !navigator.userActivation.hasBeenActive) return null;
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  return ctx;
}

function tone(freq, dur, type, vol, slideTo, delay) {
  const ac = ensureCtx();
  if (!ac || muted) return;
  const t0 = ac.currentTime + (delay || 0);
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  gain.gain.setValueAtTime(vol || 0.2, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, vol, filterFreq, delay) {
  const ac = ensureCtx();
  if (!ac || muted) return;
  const t0 = ac.currentTime + (delay || 0);
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq || 1200;
  const gain = ac.createGain();
  gain.gain.value = vol || 0.2;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start(t0);
}

export const sfx = {
  select() { tone(660, 0.07, 'triangle', 0.12, 880); },
  move() { noise(0.12, 0.08, 500); tone(180, 0.1, 'sine', 0.05, 120); },
  sword() { noise(0.16, 0.22, 2600); tone(1400, 0.12, 'sawtooth', 0.05, 300); },
  bow() { noise(0.1, 0.16, 3200); tone(900, 0.18, 'sine', 0.07, 240); },
  magic() { tone(320, 0.32, 'sawtooth', 0.08, 980); noise(0.3, 0.12, 900); },
  heal() { tone(523, 0.22, 'sine', 0.14); tone(659, 0.22, 'sine', 0.14, null, 0.09); tone(784, 0.34, 'sine', 0.14, null, 0.18); },
  hurt() { tone(160, 0.16, 'square', 0.1, 80); noise(0.12, 0.14, 700); },
  miss() { noise(0.14, 0.1, 2000); },
  death() { tone(392, 0.4, 'triangle', 0.16, 196); noise(0.35, 0.1, 400); },
  horn() { tone(196, 0.5, 'sawtooth', 0.1); tone(294, 0.5, 'sawtooth', 0.08, null, 0.05); },
  turn() { tone(440, 0.12, 'triangle', 0.12); tone(587, 0.18, 'triangle', 0.12, null, 0.1); },
  victory() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.42, 'triangle', 0.16, null, i * 0.14));
    tone(1319, 0.7, 'triangle', 0.14, null, 0.58);
  },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.5, 'triangle', 0.15, null, i * 0.18)); },
};

// A quiet river and dawn birds, started on the first user gesture.
export function startAmbience() {
  const ac = ensureCtx();
  if (!ac || ambienceStarted) return;
  ambienceStarted = true;
  const len = ac.sampleRate * 2;
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.96 + white * 0.04;
    data[i] = last * 2.4;
  }
  const src = ac.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 520;
  const gain = ac.createGain();
  gain.gain.value = 0.05;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start();
  (function chirp() {
    if (!muted) {
      const base = 2100 + Math.random() * 900;
      tone(base, 0.09, 'sine', 0.025, base * 1.3);
      tone(base * 1.15, 0.07, 'sine', 0.02, base * 0.9, 0.12);
    }
    setTimeout(chirp, 2600 + Math.random() * 4200);
  })();
}
