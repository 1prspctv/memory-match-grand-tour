// Every sound is synthesised here. No samples, nothing to download.
import { store } from './store.js';
let K = 1; // loudness of the sound being played, set from the meter readings
const LOUD = { tap: 3, deal: 4, flip: 4, close: 4, match: 1, miss: 1.9, lantern: 1.4, earn: 1, gust: 4, tick: 5, count: 5, star: 2.6, win: .9, lose: 1.5, turn: 2.4, stamp: 3.4 };
let ctx, master, sfx, mus, noise, timer, step = 0, nextAt = 0;
function boot(given) {
  if (ctx && !given) return;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ctx = given || new AC();
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(ctx.destination);
  master = ctx.createGain(); master.gain.value = .9; master.connect(comp);
  sfx = ctx.createGain(); sfx.connect(master); mus = ctx.createGain(); mus.gain.value = 0; mus.connect(master);
  // A short, soft room so the notes don't sound dry.
  const len = ctx.sampleRate * 1.1, ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2; }
  const rev = ctx.createConvolver(); rev.buffer = ir; const wet = ctx.createGain(); wet.gain.value = .16; sfx.connect(rev); mus.connect(rev); rev.connect(wet); wet.connect(master);
  noise = ctx.createBuffer(1, ctx.sampleRate * .5, ctx.sampleRate); const n = noise.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
}
export function unlock() { boot(); if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); if (store.music) music(true); }
export function suspend(on) { if (!ctx) return; if (on) ctx.suspend?.().catch?.(() => {}); else ctx.resume?.().catch?.(() => {}); }
function tone(f, { t = 0, d = .3, g = .2, type = 'sine', to, bus = sfx, a = .004 } = {}) {
  const at = ctx.currentTime + t, o = ctx.createOscillator(), v = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + d);
  v.gain.setValueAtTime(.0001, at); v.gain.exponentialRampToValueAtTime(bus === sfx ? g * K : g, at + a); v.gain.exponentialRampToValueAtTime(.0001, at + d);
  o.connect(v); v.connect(bus); o.start(at); o.stop(at + d + .02);
}
function hiss({ t = 0, d = .08, g = .2, f = 2400, to, q = .8 } = {}) {
  const at = ctx.currentTime + t, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), v = ctx.createGain();
  s.buffer = noise; s.loop = true; b.type = 'bandpass'; b.frequency.setValueAtTime(f, at); if (to) b.frequency.exponentialRampToValueAtTime(to, at + d); b.Q.value = q;
  v.gain.setValueAtTime(.0001, at); v.gain.exponentialRampToValueAtTime(g * K, at + d * .25); v.gain.exponentialRampToValueAtTime(.0001, at + d);
  s.connect(b); b.connect(v); v.connect(sfx); s.start(at, Math.random() * .3); s.stop(at + d + .02);
}
const marimba = (f, t = 0, g = .26) => { tone(f, { t, d: .5, g }); tone(f * 4, { t, d: .12, g: g * .28 }); tone(f * 2, { t, d: .22, g: g * .18, type: 'triangle' }); };
const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093, 2349.3];
const S = {
  tap: () => { tone(420, { d: .07, g: .12, type: 'triangle', to: 300 }); },
  deal: (i) => { hiss({ d: .05, g: .1, f: 3200 + (i % 4) * 300 }); },
  flip: (i) => { hiss({ d: .07, g: .16, f: 1700, to: 4200 }); tone(i ? 392 : 330, { t: .03, d: .09, g: .1, type: 'triangle' }); },
  close: () => { hiss({ d: .07, g: .09, f: 3000, to: 1300 }); },
  match: (streak) => { const n = Math.min(streak - 1, SCALE.length - 3); marimba(SCALE[n]); marimba(SCALE[n + 2], .09); if (streak > 2) marimba(SCALE[Math.min(n + 4, SCALE.length - 1)], .18, .2); },
  miss: () => { tone(196, { d: .16, g: .16, type: 'triangle', to: 174 }); tone(147, { t: .1, d: .22, g: .16, type: 'triangle', to: 131 }); },
  lantern: () => { [0, 1, 2, 3, 4].forEach((i) => tone(SCALE[i * 2], { t: i * .05, d: .5, g: .09 })); },
  earn: () => { marimba(1318.5, .25, .14); marimba(1760, .33, .14); },
  gust: () => { hiss({ d: .7, g: .22, f: 300, to: 1600, q: 1.4 }); hiss({ t: .3, d: .6, g: .14, f: 1400, to: 380, q: 1.4 }); },
  tick: () => { tone(880, { d: .05, g: .07, type: 'square' }); },
  count: (p) => { tone(500 + p * 700, { d: .035, g: .045, type: 'triangle' }); },
  star: (i) => { marimba(SCALE[3 + i * 2], 0, .28); hiss({ d: .2, g: .06, f: 6000 }); },
  win: () => { [0, 2, 4, 5, 7].forEach((n, i) => marimba(SCALE[n], i * .1, .24)); [261.6, 392, 523.25].forEach((f) => tone(f, { t: .5, d: 1.3, g: .09, type: 'triangle', a: .03 })); },
  lose: () => { [392, 349.2, 311.1, 261.6].forEach((f, i) => tone(f, { t: i * .16, d: .4, g: .16, type: 'triangle' })); },
  turn: () => { tone(587, { d: .1, g: .1, type: 'triangle' }); tone(440, { t: .08, d: .14, g: .1, type: 'triangle' }); },
  stamp: () => { tone(110, { d: .14, g: .4, to: 60 }); hiss({ d: .06, g: .22, f: 900 }); },
};
export function play(name, arg) { if (!store.sound) return; boot(); if (!ctx || ctx.state !== 'running') return; try { K = LOUD[name] || 1; S[name](arg); } catch { /* sound must never stop play */ } }

// Lab only: renders one sound offline and measures it.
export async function measure(name, arg) {
  if (!__LAB__) return null; const keep = ctx, off = new OfflineAudioContext(2, 44100 * 2.4, 44100); boot(off); K = LOUD[name] || 1; S[name](arg); const buf = await off.startRendering(); ctx = keep;
  const d = buf.getChannelData(0); let peak = 0, sum = 0, end = 0; for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > peak) peak = v; sum += v * v; if (v > .004) end = i; }
  return { name, peak: +peak.toFixed(3), rms: +Math.sqrt(sum / Math.max(1, end)).toFixed(3), ms: Math.round(end / 44.1) };
}
export const NAMES = Object.keys(S);

// A slow kalimba loop, made as it plays so it never repeats exactly.
const CHORDS = [[261.63, 329.63, 392], [220, 261.63, 329.63], [174.61, 220, 261.63], [196, 246.94, 293.66]];
export function music(on) {
  if (!ctx) return; clearInterval(timer); timer = 0; mus.gain.setTargetAtTime(on ? .5 : 0, ctx.currentTime, .4);
  if (!on) return; nextAt = ctx.currentTime + .1;
  timer = setInterval(() => {
    if (ctx.state !== 'running') return; if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + .05;
    while (nextAt < ctx.currentTime + .4) {
      const t = nextAt - ctx.currentTime, ch = CHORDS[Math.floor(step / 16) % 4];
      if (step % 16 === 0) ch.forEach((f) => tone(f / 2, { t, d: 5.6, g: .05, bus: mus, a: 1.2, type: 'triangle' }));
      if (step % 4 === 0 || Math.random() < .34) { const f = ch[Math.floor(Math.random() * 3)] * (Math.random() < .5 ? 2 : 1); tone(f, { t, d: .9, g: .1, bus: mus }); tone(f * 3, { t, d: .12, g: .02, bus: mus }); }
      step++; nextAt += .34;
    }
  }, 120);
}

let sw;
export function buzz(kind) {
  if (!store.haptics) return;
  if (navigator.vibrate) { navigator.vibrate({ light: 8, match: [12, 40, 18], miss: 28, win: [20, 60, 20, 60, 50] }[kind] || 8); return; }
  // iPhones have no vibration API; recent versions tick when a switch control toggles.
  try { if (!sw) { sw = document.createElement('label'); sw.className = 'haptic'; sw.setAttribute('aria-hidden', 'true'); sw.innerHTML = '<input type="checkbox" switch tabindex="-1">'; document.body.append(sw); } sw.click(); } catch { /* no haptics here */ }
}
