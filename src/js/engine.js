// Pure game rules. No DOM, no timers: the caller passes the time in, so every
// rule can be tested and simulated.
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function hash(str) { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
export function shuffle(list, rand) { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// Motifs that change enough after dark to be fair lookalikes.
export const NIGHT_SAFE = [1, 2, 6, 8, 9, 10, 12, 13, 14, 15, 16, 19, 20, 21, 22, 24];

const touching = (a, b, cols) => { const ra = Math.floor(a / cols), rb = Math.floor(b / cols), ca = a % cols, cb = b % cols; return (ra === rb && Math.abs(ca - cb) === 1) || (ca === cb && Math.abs(ra - rb) === 1); };

export function deal({ sets, group = 2, night = 0, cols = 4, apart = false, motifs = 24 }, rand) {
  const keys = [];
  if (night) for (const m of shuffle(NIGHT_SAFE, rand).slice(0, night)) keys.push({ motif: m, night: false }, { motif: m, night: true });
  const used = new Set(keys.map((k) => k.motif));
  for (const m of shuffle(Array.from({ length: motifs }, (_, i) => i + 1), rand)) { if (keys.length >= sets) break; if (!used.has(m)) keys.push({ motif: m, night: false }); }
  const all = keys.flatMap((k) => Array.from({ length: group }, () => ({ ...k, key: k.motif + (k.night ? 'n' : 'd') })));
  let cards;
  for (let tries = 0; tries < 2000; tries++) {
    cards = shuffle(all, rand);
    if (!apart || !cards.some((c, i) => cards.some((d, j) => j > i && c.key === d.key && touching(i, j, cols)))) break;
  }
  return cards.map((c, i) => ({ ...c, uid: i, pos: i, seen: false, matched: false }));
}

export const CLASSIC = { sets: 8, group: 2, cols: 4, apart: true, limit: 90000, motifs: 24, mode: 'classic' };
export const HOLD_MISS = 800, HOLD_MATCH = 300;

export class Game {
  constructor(cfg, rand = Math.random) {
    this.cfg = { group: 2, limit: 0, ...cfg };
    this.rand = rand;
    this.cards = deal(this.cfg, rand);
    this.open = []; this.pending = null;
    this.misses = 0; this.slips = 0; this.streak = 0; this.bestStreak = 0; this.bonus = 0;
    this.found = 0; this.flips = 0; this.log = [];
    this.t0 = null; this.pausedAt = null; this.frozen = null; this.lockUntil = 0;
    this.lanterns = this.cfg.lanterns || 0; this.over = false; this.turn = 0; this.points = [0, 0];
  }
  start(now) { this.t0 = now; }
  pause(now) { if (this.pausedAt === null && !this.over && this.t0 !== null) this.pausedAt = now; }
  resume(now) { if (this.pausedAt !== null) { const d = now - this.pausedAt; this.t0 += d; this.lockUntil += d; this.pausedAt = null; } }
  elapsed(now) { if (this.frozen !== null) return this.frozen; if (this.t0 === null) return 0; return Math.max(0, (this.pausedAt ?? now) - this.t0); }
  left(now) { return this.cfg.limit ? Math.max(0, this.cfg.limit - this.elapsed(now)) : Infinity; }

  // The original game froze the board for 0.8 s after a miss and 0.3 s after a
  // match. Here you can tap straight through, and the clock is charged for the
  // time you skipped, so scores stay comparable with the old board.
  settle(now) { if (now < this.lockUntil) this.t0 -= this.lockUntil - now; this.lockUntil = 0; const p = this.pending; this.pending = null; return p; }

  flip(uid, now) {
    const ev = [];
    const card = this.cards[uid];
    if (this.over || this.pausedAt !== null || this.t0 === null || !card || card.matched || this.open.includes(uid)) return ev;
    if (this.expire(now)) return [{ type: 'timeup' }];
    if (this.pending || now < this.lockUntil) { const p = this.settle(now); if (p) { ev.push({ type: 'close', uids: p }); if (p.includes(uid) && this.cfg.strictReflip) return ev; } }
    const first = this.open[0] !== undefined ? this.cards[this.open[0]] : null;
    const wasSeen = card.seen;
    if (first === null) {
      card.partnerKnown = this.cards.filter((c) => c.key === card.key && c.uid !== uid && c.seen).length >= this.cfg.group - 1;
    }
    card.seen = true; this.flips++; this.open.push(uid);
    ev.push({ type: 'open', uid });
    if (this.open.length === 1) return ev;
    if (card.key !== first.key) {
      const slip = wasSeen || !!first.partnerKnown;
      this.misses++; if (slip) this.slips++; this.streak = 0; this.log.push(slip ? 's' : 'm');
      this.pending = this.open; this.open = []; this.lockUntil = now + HOLD_MISS;
      const e = { type: 'miss', uids: this.pending, slip };
      if (this.cfg.duel) { this.turn = 1 - this.turn; e.turn = this.turn; }
      ev.push(e);
      if (this.cfg.gust && this.misses % this.cfg.gust === 0) { const s = this.gust(); if (s) ev.push({ type: 'gust', uids: s }); }
      return ev;
    }
    if (this.open.length < this.cfg.group) return ev;
    const uids = this.open; this.open = [];
    uids.forEach((u) => { this.cards[u].matched = true; });
    this.found++; this.streak++; this.bestStreak = Math.max(this.bestStreak, this.streak); this.log.push('h');
    if (this.streak > 1) this.bonus += (this.streak - 1) * 5000;
    if (this.cfg.duel) this.points[this.turn]++;
    this.lockUntil = now + HOLD_MATCH;
    const e = { type: 'match', uids, streak: this.streak, key: card.key, motif: card.motif, by: this.turn };
    if (this.cfg.lanterns !== undefined && this.streak % 3 === 0 && this.lanterns < 2) { this.lanterns++; e.lantern = true; }
    ev.push(e);
    if (this.found === this.cfg.sets) { this.frozen = Math.max(0, now - this.t0) + HOLD_MATCH; this.over = true; ev.push({ type: 'win' }); }
    return ev;
  }
  gust() {
    const down = this.cards.filter((c) => !c.matched && !(this.pending || []).includes(c.uid) && !this.open.includes(c.uid));
    if (down.length < 2) return null;
    const [a, b] = shuffle(down, this.rand); [a.pos, b.pos] = [b.pos, a.pos]; return [a.uid, b.uid];
  }
  useLantern() { if (this.over || !this.lanterns || this.pausedAt !== null) return null; this.lanterns--; return this.cards.filter((c) => !c.matched && !this.open.includes(c.uid) && !(this.pending || []).includes(c.uid)).map((c) => c.uid); }
  expire(now) { if (!this.over && this.cfg.limit && this.elapsed(now) >= this.cfg.limit) { this.frozen = this.cfg.limit; this.over = true; this.lost = true; return true; } return false; }

  parts(now) {
    const t = this.elapsed(now);
    if (this.cfg.mode === 'classic') return { base: this.found * 125000, miss: this.misses * 25000, time: Math.max(0, t - 10000) * 10, bonus: 0, t };
    return { base: Math.round((1000000 * this.found) / this.cfg.sets), miss: this.slips * 30000, time: Math.max(0, t - 15000) * 5, bonus: this.bonus, t };
  }
  score(now) { const p = this.parts(now); return Math.max(0, Math.round(p.base + p.bonus - p.miss - p.time)); }
  // Best score still possible right now: what the original showed while you play.
  live(now) { const p = this.parts(now); const full = this.cfg.mode === 'classic' ? 1000000 : 1000000 + p.bonus; return Math.max(0, Math.round(full - p.miss - p.time)); }
}

export const STOPS = [
  { id: 1, name: 'High Alps', motif: 1, sets: 6, limit: 60, stars: [2,0,25], peek: 2200, tint: '#5b2350', say: 'A gentle start. You get a peek at the cards, and one lantern: tap it to light up the whole board for a moment.' },
  { id: 2, name: 'Palm Cove', motif: 2, sets: 8, limit: 75, stars: [3,1,35], tint: '#8a3a22', say: 'Eight pairs. Same board as Classic.' },
  { id: 3, name: 'Miyajima', motif: 14, sets: 8, night: 2, limit: 75, stars: [3,1,36], tint: '#0c4f58', say: 'Day and night are different cards. Look twice.', twist: 'Day & night' },
  { id: 4, name: 'The Boardwalk', motif: 15, sets: 5, group: 3, limit: 85, stars: [3,1,38], tint: '#7a2f2a', say: 'Find three of a kind.', twist: 'Triples' },
  { id: 5, name: 'Harbor Mouth', motif: 19, sets: 10, limit: 90, stars: [4,1,46], tint: '#17375e', say: 'Ten pairs. Room to roam.' },
  { id: 6, name: 'Cappadocia', motif: 24, sets: 8, gust: 3, limit: 80, stars: [3,1,38], tint: '#7d3a1d', say: 'Every third miss, a gust swaps two cards.', twist: 'Gusts' },
  { id: 7, name: 'Rhine Country', motif: 9, sets: 12, limit: 110, stars: [5,2,56], tint: '#1d5a3c', say: 'Twelve pairs. Build a map in your head.' },
  { id: 8, name: 'Rapa Nui', motif: 13, sets: 6, group: 3, limit: 105, stars: [4,1,50], tint: '#46244f', say: 'Triples again, on a bigger board.', twist: 'Triples' },
  { id: 9, name: 'Tokyo', motif: 8, sets: 10, night: 4, limit: 100, stars: [4,1,48], tint: '#2a1f5c', say: 'Four places, day and night. Stay sharp.', twist: 'Day & night' },
  { id: 10, name: 'Athens', motif: 12, sets: 10, gust: 3, limit: 100, stars: [5,2,50], tint: '#123f74', say: 'The wind picks up.', twist: 'Gusts' },
  { id: 11, name: 'New York', motif: 10, sets: 12, night: 4, limit: 120, stars: [5,2,60], tint: '#0d4a4d', say: 'A big board that never sleeps.', twist: 'Day & night' },
  { id: 12, name: 'Around the World', motif: 22, sets: 12, night: 4, gust: 4, limit: 125, stars: [6,2,62], tint: '#10233a', say: 'Everything at once. Bon voyage.', twist: 'Night + gusts' },
];
export const stopConfig = (s) => ({ mode: 'journey', stop: s.id, sets: s.sets, group: s.group || 2, night: s.night || 0, gust: s.gust || 0, peek: s.peek || 0, limit: s.limit * 1000, lanterns: 1, motifs: 24 });

export const DAILY_TWISTS = [{}, { night: 2 }, {}, { gust: 4 }, { night: 3 }, { gust: 3 }, { night: 4 }];
export const dayKey = (d = new Date()) => d.toISOString().slice(0, 10);
export function dailyConfig(key) { const dow = new Date(key + 'T12:00:00Z').getUTCDay(); return { mode: 'daily', day: key, sets: 10, group: 2, limit: 180000, motifs: 24, ...DAILY_TWISTS[dow] }; }
export const dailyNumber = (key) => Math.round((Date.parse(key + 'T00:00:00Z') - Date.parse('2026-12-26T00:00:00Z')) / 864e5) + 1;
export function starsFor(stop, slips, ms) { const [s2, s3, t3] = stop.stars; return slips <= s3 && ms <= t3 * 1000 ? 3 : slips <= s2 ? 2 : 1; }
