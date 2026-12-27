// Draws a Game on screen and turns touches into flips.
import { CARD_INFO } from './cards.js';
const $ = (t, c) => { const e = document.createElement(t); if (c) e.className = c; return e; };
export const pic = (f) => new URL(`img/${f}.webp`, document.baseURI).href;
// The emoji is live text, so each device draws its own familiar set.
export function face(el, motif, night) {
  const f = $('span', night ? 'emo nt' : 'emo'), e = $('em'); f.setAttribute('aria-hidden', 'true'); f.style.setProperty('--c', CARD_INFO[motif].color); e.textContent = CARD_INFO[motif].emoji; f.append(e); el.append(f); return el;
}
export class Board {
  constructor(el, onFlip) {
    this.el = el; this.onFlip = onFlip; this.cards = [];
    el.addEventListener('pointerdown', (e) => { const b = e.target.closest('.card'); if (b && e.button === 0) { e.preventDefault(); b.focus({ preventScroll: true }); this.onFlip(+b.dataset.uid); } });
    el.addEventListener('click', (e) => { if (e.detail === 0) { const b = e.target.closest('.card'); if (b) this.onFlip(+b.dataset.uid); } });
    el.addEventListener('keydown', (e) => {
      const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -this.cols, ArrowDown: this.cols }[e.key]; const b = e.target.closest('.card'); if (!d || !b) return; e.preventDefault();
      const p = this.game.cards[+b.dataset.uid].pos + d; const n = this.game.cards.find((c) => c.pos === p); if (n && !(Math.abs(d) === 1 && Math.floor(p / this.cols) !== Math.floor((p - d) / this.cols))) this.cards[n.uid].focus();
    });
    new ResizeObserver(() => this.layout()).observe(el);
  }
  async load(game, back) {
    this.game = game; this.el.replaceChildren(); this.el.style.setProperty('--back', `url(${pic('back-' + back)})`);
    this.cards = game.cards.map((c) => {
      const b = $('button', 'card dealt'); b.type = 'button'; b.dataset.uid = c.uid;
      const i = $('span', 'inner'), f = $('span', 'face front'), k = $('span', 'face back'); face(f, c.motif, c.night); i.append(k, f); b.append($('span', 'shade'), i); this.el.append(b); return b;
    });
    this.layout(); this.labels();
    const im = new Image(); im.src = pic('back-' + back); await Promise.race([im.decode().catch(() => {}), new Promise((r) => setTimeout(r, 4000))]);
  }
  layout() {
    if (!this.game) return; const n = this.game.cards.length, W = this.el.clientWidth, H = this.el.clientHeight; if (!W || !H) return;
    const gap = Math.max(7, Math.min(14, W * .02)); let best = null; const fixed = this.game.cfg.cols;
    for (let c = fixed || 3; c <= (fixed || 8); c++) { const r = Math.ceil(n / c); const w = Math.min((W - gap * (c - 1)) / c, ((H - gap * (r - 1)) / r) * .75, 168), full = n % c === 0, v = w * (full ? 1 : .92); if (!best || v > best.v + .5) best = { w, c, r, v }; }
    const { w, c, r } = best, h = w / .75; this.cols = c; this.w = w; this.h = h;
    const ox = (W - (w * c + gap * (c - 1))) / 2, oy = (H - (h * r + gap * (r - 1))) / 2;
    this.game.cards.forEach((k) => { const row = Math.floor(k.pos / c), short = row === r - 1 && n % c ? ((c - n % c) * (w + gap)) / 2 : 0, x = ox + short + (k.pos % c) * (w + gap), y = oy + row * (h + gap), s = this.cards[k.uid].style; s.setProperty('--x', x + 'px'); s.setProperty('--y', y + 'px'); s.width = w + 'px'; s.height = h + 'px'; });
    this.el.style.setProperty('--w', w + 'px');
  }
  labels() { this.game.cards.forEach((c) => this.label(c)); }
  label(c, up) { const b = this.cards[c.uid]; if (!b) return; const r = Math.floor(c.pos / this.cols) + 1, k = (c.pos % this.cols) + 1; b.setAttribute('aria-label', `Row ${r}, column ${k}, ${c.matched ? 'matched, ' + this.title(c) : up ? this.title(c) : 'face down'}`); if (c.matched) b.setAttribute('aria-disabled', 'true'); }
  title(c) { return CARD_INFO[c.motif].name + (c.night ? ' at night' : ''); }
  up(uid, on = true) { this.cards[uid].classList.toggle('up', on); this.label(this.game.cards[uid], on); }
  mark(uids, cls, ms) { uids.forEach((u) => { const c = this.cards[u].classList; c.remove(cls); void this.cards[u].offsetWidth; c.add(cls); if (ms) setTimeout(() => c.remove(cls), ms); }); }
  center(uid) { const r = this.cards[uid].getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
}
