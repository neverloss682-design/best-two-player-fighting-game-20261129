// audio.js — WebAudio synth sound effects only. No audio files, no network.
// One clear job: make every hit, block, jump and bell audible.
let ctx = null;
let master = null;

export function ensureAudio() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') void ctx.resume();
  } catch { /* sound is optional; the game plays on without it */ }
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || !master) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(master);
  o.start(t); o.stop(t + dur + 0.02);
}

function noise(dur, vol, filterFreq) {
  if (!ctx || !master) return;
  const t = ctx.currentTime;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass'; f.frequency.value = filterFreq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(f); f.connect(g); g.connect(master);
  src.start(t);
}

export const sfx = {
  punch() { noise(0.09, 0.9, 900); tone(160, 0.1, 'sine', 0.9, 60); },
  kick() { noise(0.12, 1.0, 600); tone(110, 0.14, 'sine', 1.0, 45); },
  heavy() { noise(0.2, 1.0, 450); tone(90, 0.25, 'sine', 1.0, 35); },
  block() { tone(620, 0.07, 'square', 0.35, 480); noise(0.05, 0.4, 3000); },
  whiff() { noise(0.07, 0.35, 1800); },
  jump() { tone(280, 0.14, 'sine', 0.3, 560); },
  dash() { noise(0.1, 0.45, 2400); },
  hit() { tone(220, 0.08, 'triangle', 0.5, 140); },
  ko() { noise(0.5, 1.0, 300); tone(70, 0.5, 'sine', 1.0, 28); tone(880, 0.3, 'sine', 0.25, 440); },
  bell() { tone(880, 0.5, 'sine', 0.5); tone(1318, 0.4, 'sine', 0.3); },
  select() { tone(520, 0.08, 'square', 0.3, 780); },
};
