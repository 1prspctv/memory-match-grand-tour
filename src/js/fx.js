// Paper confetti and wind on one canvas. The loop stops itself when it is empty.
const cv = document.getElementById('fx'), g = cv.getContext('2d');
let bits = [], raf = 0, W = 0, H = 0, last = 0;
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export function resize() { const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); }
addEventListener('resize', resize); resize();
const COL = ['#FFC23C', '#F0573F', '#17938F', '#FFF1D6', '#8AD0E6', '#F8A5B4', '#F78B2D'];
const go = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } };
function loop(now) {
  const dt = Math.min(.033, (now - last) / 1000); last = now; g.clearRect(0, 0, W, H);
  bits = bits.filter((b) => (b.t += dt) < b.life && b.y < H + 40);
  for (const b of bits) {
    if (b.t < 0) continue;
    const k = b.t / b.life;
    if (b.wind) { g.globalAlpha = Math.sin(k * Math.PI) * .5; g.strokeStyle = '#FFF1D6'; g.lineWidth = b.s; g.lineCap = 'round'; g.beginPath(); const x = b.x + b.vx * b.t; g.moveTo(x, b.y); g.quadraticCurveTo(x + b.w / 2, b.y - 16, x + b.w, b.y); g.stroke(); continue; }
    if (b.ring) { g.globalAlpha = (1 - k) * .8; g.strokeStyle = b.c; g.lineWidth = 5 * (1 - k); g.beginPath(); g.arc(b.x, b.y, b.r * (1 - (1 - k) ** 3), 0, 7); g.stroke(); continue; }
    b.vy += b.gr * dt; b.vx *= 1 - 1.6 * dt; b.x += b.vx * dt + Math.sin(b.t * 6 + b.p) * b.sway; b.y += b.vy * dt; b.a += b.va * dt;
    g.globalAlpha = k > .75 ? (1 - k) * 4 : 1; g.fillStyle = b.c; g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.scale(1, Math.cos(b.t * b.sp + b.p)); b.round ? (g.beginPath(), g.arc(0, 0, b.s / 2, 0, 7), g.fill()) : g.fillRect(-b.s / 2, -b.s / 3, b.s, b.s * .66); g.restore();
  }
  g.globalAlpha = 1; raf = bits.length ? requestAnimationFrame(loop) : 0;
}
export function burst(x, y, power = 1, col = COL) {
  if (calm()) return; const n = Math.round(14 + power * 7);
  bits.push({ ring: 1, x, y, r: 60 + power * 14, c: col[0], t: 0, life: .5 });
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 90 + Math.random() * (170 + power * 40); bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 130, gr: 620, a: a, va: (Math.random() - .5) * 14, s: 5 + Math.random() * 6, c: col[i % col.length], t: 0, life: .7 + Math.random() * .5, sp: 8 + Math.random() * 8, p: a, sway: 0, round: i % 3 === 0 }); } go();
}
export function rain(n = 130) { if (calm()) return; for (let i = 0; i < n; i++) bits.push({ x: Math.random() * W, y: -20 - Math.random() * H * .5, vx: (Math.random() - .5) * 60, vy: 90 + Math.random() * 120, gr: 60, a: Math.random() * 6, va: (Math.random() - .5) * 8, s: 7 + Math.random() * 7, c: COL[i % COL.length], t: 0, life: 4.5, sp: 5 + Math.random() * 6, p: Math.random() * 6, sway: .7, round: i % 4 === 0 }); go(); }
export function wind() { if (calm()) return; for (let i = 0; i < 16; i++) bits.push({ wind: 1, x: -260 - Math.random() * 200, y: H * (.18 + Math.random() * .66), vx: W * 1.5 + Math.random() * 400, w: 90 + Math.random() * 130, s: 2 + Math.random() * 2, t: -Math.random() * .35, life: .95 }); go(); }
export const clear = () => { bits = []; };
