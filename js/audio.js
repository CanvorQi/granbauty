// Every sound is synthesised with Web Audio; there are no audio files.
import { settings } from './state.js';

let ctx, sfxBus, musicBus, noise;

export function unlock() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  sfxBus = ctx.createGain();
  musicBus = ctx.createGain();
  sfxBus.connect(ctx.destination);
  musicBus.connect(ctx.destination);
  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  applySettings();
  nextBar = ctx.currentTime + 0.3;
  setInterval(schedule, 400);
}

export function applySettings() {
  if (!ctx) return;
  sfxBus.gain.value = settings.sfx ? 0.5 : 0;
  musicBus.gain.value = settings.music ? 0.32 : 0;
}

export const suspend = () => ctx?.suspend();
export const resume = () => ctx?.resume();

function tone({ f, to = f, t = 0, dur = 0.15, vol = 0.3, type = 'square', attack = 0.005, bus = sfxBus, vib = 0, vibRate = 20 }) {
  const at = ctx.currentTime + t;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, at);
  o.frequency.exponentialRampToValueAtTime(to, at + dur);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(vol, at + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  if (vib) {
    const l = ctx.createOscillator();
    const lg = ctx.createGain();
    l.frequency.value = vibRate;
    lg.gain.value = vib;
    l.connect(lg).connect(o.frequency);
    l.start(at);
    l.stop(at + dur);
  }
  o.connect(g).connect(bus);
  o.start(at);
  o.stop(at + dur + 0.02);
}

function hiss({ t = 0, dur = 0.1, vol = 0.3, f = 2000, to = f, q = 1, type = 'bandpass' }) {
  const at = ctx.currentTime + t;
  const s = ctx.createBufferSource();
  const b = ctx.createBiquadFilter();
  const g = ctx.createGain();
  s.buffer = noise;
  b.type = type;
  b.Q.value = q;
  b.frequency.setValueAtTime(f, at);
  b.frequency.exponentialRampToValueAtTime(to, at + dur);
  g.gain.setValueAtTime(vol, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  s.connect(b).connect(g).connect(sfxBus);
  s.start(at, Math.random() * 0.5);
  s.stop(at + dur);
}

const EFFECTS = {
  click: () => tone({ f: 520, to: 380, dur: 0.05, vol: 0.15 }),
  wood: () => { tone({ f: 190, to: 90, dur: 0.09, vol: 0.5, type: 'triangle' }); hiss({ dur: 0.05, f: 900, vol: 0.4 }); },
  leaf: () => { hiss({ dur: 0.09, f: 3200, to: 1800, vol: 0.45 }); hiss({ t: 0.05, dur: 0.08, f: 4500, to: 2600, vol: 0.3 }); tone({ f: 560 + Math.random() * 120, to: 760, dur: 0.07, vol: 0.08, type: 'triangle' }); },
  drink: () => { for (let i = 0; i < 3; i++) tone({ f: 240 + i * 40, to: 480 + i * 50, t: i * 0.14, dur: 0.1, vol: 0.35, type: 'sine' }); },
  coin: () => { tone({ f: 988, dur: 0.08, vol: 0.2 }); tone({ f: 1319, t: 0.07, dur: 0.28, vol: 0.2 }); },
  deny: () => { tone({ f: 180, dur: 0.1, vol: 0.2 }); tone({ f: 140, t: 0.11, dur: 0.16, vol: 0.2 }); },
  level: () => [523, 659, 784, 1047].forEach((f, i) => tone({ f, t: i * 0.09, dur: 0.24, vol: 0.2 })),
  chicken: () => { for (let i = 0; i < 3; i++) tone({ f: 620, to: 430, t: i * 0.12, dur: 0.07, vol: 0.25, type: 'sawtooth' }); tone({ f: 560, to: 980, t: 0.38, dur: 0.24, vol: 0.28, type: 'sawtooth' }); },
  duck: () => { for (let i = 0; i < 2; i++) tone({ f: 330, to: 210, t: i * 0.22, dur: 0.17, vol: 0.3, type: 'sawtooth', vib: 60, vibRate: 55 }); },
  cow: () => { tone({ f: 130, to: 165, dur: 0.5, vol: 0.4, type: 'sawtooth', attack: 0.12 }); tone({ f: 165, to: 110, t: 0.42, dur: 0.8, vol: 0.4, type: 'sawtooth', attack: 0.06 }); },
  goat: () => tone({ f: 430, to: 360, dur: 0.75, vol: 0.28, type: 'sawtooth', vib: 45, vibRate: 11, attack: 0.04 }),
};

export function play(name) {
  if (!ctx || ctx.state !== 'running' || !settings.sfx) return;
  EFFECTS[name]();
}

// ---------- endless, gently varying background tune ----------

const BAR = 3.2;
const CHORDS = [[0, 4, 7], [-3, 0, 4], [5, 9, 12], [7, 11, 14]];
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16];
const hz = (semi) => 261.63 * 2 ** (semi / 12);
let nextBar = 0;
let bar = 0;
let note = 3;

function schedule() {
  if (ctx.state !== 'running' || ctx.currentTime + 1 < nextBar) return;
  if (nextBar < ctx.currentTime) nextBar = ctx.currentTime + 0.1;
  const t0 = nextBar - ctx.currentTime;
  const chord = CHORDS[bar % 4];
  tone({ f: hz(chord[0] - 24), t: t0, dur: BAR * 0.95, vol: 0.35, type: 'triangle', attack: 0.05, bus: musicBus });
  for (let i = 0; i < 8; i++) tone({ f: hz(chord[[0, 1, 2, 1, 0, 2, 1, 2][i]] - 12), t: t0 + (i * BAR) / 8, dur: 0.5, vol: 0.16, type: 'triangle', attack: 0.02, bus: musicBus });
  if (bar % 8 < 6) {
    for (let i = 0; i < 8; i++) {
      if (Math.random() < (i % 2 ? 0.3 : 0.75)) {
        note = Math.max(0, Math.min(SCALE.length - 1, note + Math.floor(Math.random() * 5) - 2));
        tone({ f: hz(SCALE[note]), t: t0 + (i * BAR) / 8, dur: 0.55, vol: 0.2, type: 'sine', attack: 0.015, bus: musicBus });
      }
    }
  } else {
    // birdsong fills the quiet bars
    for (let i = 0; i < 4; i++) {
      const f = 2400 + Math.random() * 900;
      tone({ f, to: f * 1.25, t: t0 + Math.random() * BAR, dur: 0.09, vol: 0.05, type: 'sine', bus: musicBus });
    }
  }
  nextBar += BAR;
  bar++;
}
