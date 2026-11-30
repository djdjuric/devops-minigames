// Tiny synthesized sound effects using the Web Audio API. No audio files are
// loaded, so the strict Content Security Policy does not need to change.
const STORAGE_KEY = "devops-minigames:sound";
let context = null;
let muted = readMuted();
const listeners = new Set();
let lastCorrectAt = 0;
const lastPlayed = new Map();
// Ignore a repeat of the same sound within this window (StrictMode mounts effects twice in dev).
const REPEAT_MS = 80;

function readMuted() {
  try {
    return globalThis.localStorage?.getItem(STORAGE_KEY) === "off";
  } catch {
    return false;
  }
}

export function isMuted() {
  return muted;
}

export function setMuted(value) {
  muted = Boolean(value);
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, muted ? "off" : "on");
  } catch {
    // storage unavailable; the setting lasts for this tab only
  }
  listeners.forEach((listener) => listener(muted));
}

export function onMutedChange(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function audio() {
  if (muted) return null;
  const AudioContext = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!AudioContext) return null;
  try {
    context ??= new AudioContext();
    if (context.state === "suspended") void context.resume();
    return context;
  } catch {
    return null;
  }
}

function tone(ctx, { freq, to = freq, start = 0, length = 0.12, type = "sine", volume = 0.12 }) {
  const at = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  if (to !== freq) osc.frequency.exponentialRampToValueAtTime(to, at + length);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + length + 0.02);
}

const SOUNDS = {
  click: (ctx) => tone(ctx, { freq: 660, length: 0.05, type: "triangle", volume: 0.05 }),
  correct: (ctx) => {
    tone(ctx, { freq: 660, length: 0.1, type: "triangle" });
    tone(ctx, { freq: 990, start: 0.09, length: 0.16, type: "triangle" });
  },
  wrong: (ctx) => {
    tone(ctx, { freq: 220, to: 150, length: 0.22, type: "sawtooth", volume: 0.06 });
  },
  coin: (ctx) => {
    tone(ctx, { freq: 988, length: 0.06, type: "square", volume: 0.04 });
    tone(ctx, { freq: 1319, start: 0.06, length: 0.14, type: "square", volume: 0.04 });
  },
  quack: (ctx) => {
    tone(ctx, { freq: 520, to: 300, length: 0.13, type: "sawtooth", volume: 0.07 });
    tone(ctx, { freq: 480, to: 280, start: 0.16, length: 0.11, type: "sawtooth", volume: 0.05 });
  },
  star: (ctx) => tone(ctx, { freq: 1175, to: 1568, length: 0.18, type: "triangle", volume: 0.08 }),
  fanfare: (ctx) => {
    [523, 659, 784, 1047].forEach((freq, i) => tone(ctx, { freq, start: i * 0.11, length: 0.22, type: "triangle", volume: 0.09 }));
  },
  whoosh: (ctx) => tone(ctx, { freq: 300, to: 900, length: 0.18, type: "sine", volume: 0.04 }),
  page: (ctx) => tone(ctx, { freq: 880, to: 700, length: 0.07, type: "sine", volume: 0.04 }),
};

export function play(name, { delay = 0 } = {}) {
  const sound = SOUNDS[name];
  if (!sound) return;
  // Checked when the sound actually starts, so delayed sounds are spaced correctly.
  const run = () => {
    const now = Date.now();
    if (now - (lastPlayed.get(name) ?? -Infinity) < REPEAT_MS) return;
    // A correct answer also raises the score; skip the coin that would double it.
    if (name === "coin" && now - lastCorrectAt < 250) return;
    lastPlayed.set(name, now);
    if (name === "correct") lastCorrectAt = now;
    const ctx = audio();
    if (ctx) sound(ctx);
  };
  if (delay > 0) setTimeout(run, delay);
  else run();
}
