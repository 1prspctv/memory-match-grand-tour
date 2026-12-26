import test from 'node:test'; import assert from 'node:assert/strict';
import { Game, CLASSIC, STOPS, stopConfig, starsFor, dailyConfig, rng, HOLD_MISS } from '../src/js/engine.js';
const pairOf = (g, uid) => g.cards.find((c) => c.uid !== uid && c.key === g.cards[uid].key).uid;
const other = (g, uid) => g.cards.find((c) => !c.matched && c.key !== g.cards[uid].key).uid;
const original = (pairs, wrong, ms) => Math.max(0, pairs * 125000 - wrong * 25000 - (ms > 10000 ? (ms - 10000) * 10 : 0));

test('classic deal: 8 pairs, never side by side', () => { for (let s = 0; s < 500; s++) { const g = new Game(CLASSIC, rng(s)); assert.equal(g.cards.length, 16); for (const c of g.cards) { const p = pairOf(g, c.uid), d = Math.abs(p - c.uid), row = Math.floor(p / 4) === Math.floor(c.uid / 4); assert.ok(!(d === 4 || (d === 1 && row))); } } });
// The original stored its time one second after it froze the score.
test('classic score equals the original formula, copied rows included', () => {
  for (const [score, time, wrong] of [[847280, 16273, 4], [837610, 17240, 4], [828360, 18166, 4], [778750, 20626, 5], [734270, 22574, 6]]) {
    const g = new Game(CLASSIC, rng(1)); g.start(0); g.found = 8; g.misses = wrong; g.frozen = time - 1000; assert.ok(Math.abs(g.score(0) - original(8, wrong, time - 1000)) < 1); assert.ok(Math.abs(g.score(0) - score) <= 200, `${g.score(0)} vs ${score}`);
  }
});
test('tapping through a miss is charged the time skipped', () => { const g = new Game(CLASSIC, rng(3)); g.start(0); g.flip(0, 1000); g.flip(other(g, 0), 1500); const n = g.cards.find((c) => !(g.pending || []).includes(c.uid)).uid; const ev = g.flip(n, 1700); assert.equal(ev[0].type, 'close'); assert.equal(ev[1].type, 'open'); assert.equal(g.elapsed(1700), 1500 + HOLD_MISS); });
test('luck is not a slip, forgetting is', () => {
  const g = new Game(CLASSIC, rng(4)); g.start(0); const a = 0, b = other(g, 0); g.flip(a, 1); g.flip(b, 2); assert.equal(g.misses, 1); assert.equal(g.slips, 0);
  g.flip(pairOf(g, a), 2000); const wrong = g.cards.find((c) => !c.seen).uid; g.flip(wrong, 2100); assert.equal(g.slips, 1);
});
test('same card twice, matched cards and finished games ignore taps', () => { const g = new Game(CLASSIC, rng(5)); g.start(0); g.flip(0, 1); assert.deepEqual(g.flip(0, 2), []); g.flip(pairOf(g, 0), 3); assert.equal(g.found, 1); assert.deepEqual(g.flip(0, 900), []); });
test('full clear of every mode', () => { for (const cfg of [CLASSIC, dailyConfig('2026-12-26'), ...STOPS.map(stopConfig)]) { const g = new Game(cfg, rng(9)); assert.equal(g.cards.length, cfg.sets * (cfg.group || 2)); let t = 0; g.start(0); for (const c of g.cards) if (!c.matched) for (const d of g.cards.filter((x) => x.key === c.key)) g.flip(d.uid, (t += 400)); assert.ok(g.over && !g.lost); assert.ok(g.score(0) > 0); } });
test('pause stops the clock', () => { const g = new Game(CLASSIC, rng(2)); g.start(0); g.pause(5000); assert.equal(g.elapsed(9000), 5000); g.resume(20000); assert.equal(g.elapsed(21000), 6000); });
test('time runs out once', () => { const g = new Game(CLASSIC, rng(2)); g.start(0); assert.equal(g.expire(89999), false); assert.equal(g.expire(90000), true); assert.ok(g.lost); assert.deepEqual(g.flip(0, 90001), []); });
test('gust swaps two face-down cards and nothing else', () => { const g = new Game(stopConfig(STOPS[5]), rng(6)); g.start(0); let t = 0, hit = 0; for (let i = 0; i < 40 && !g.over; i++) { const d = g.cards.filter((c) => !c.matched); const before = g.cards.map((c) => c.pos); t += 1000; g.flip(d[0].uid, t); const ev = g.flip(other(g, d[0].uid), t + 100); if (ev.some((e) => e.type === 'gust')) { hit++; const moved = g.cards.filter((c) => c.pos !== before[c.uid]); assert.equal(moved.length, 2); assert.ok(moved.every((c) => !g.pending.includes(c.uid))); } assert.equal(new Set(g.cards.map((c) => c.pos)).size, 16); } assert.ok(hit > 5); });
test('daily board is identical for everyone', () => { const a = new Game(dailyConfig('2027-01-04'), rng(77)), b = new Game(dailyConfig('2027-01-04'), rng(77)); assert.deepEqual(a.cards.map((c) => c.key), b.cards.map((c) => c.key)); });
test('duel passes the turn on a miss and keeps it on a match', () => { const g = new Game({ mode: 'duel', duel: true, sets: 10 }, rng(8)); g.start(0); g.flip(0, 1); g.flip(other(g, 0), 2); assert.equal(g.turn, 1); g.flip(0, 1000); g.flip(pairOf(g, 0), 1001); assert.equal(g.turn, 1); assert.deepEqual(g.points, [0, 1]); });
test('stars', () => { const s = STOPS[1]; assert.equal(starsFor(s, 0, 20000), 3); assert.equal(starsFor(s, 1, 60000), 2); assert.equal(starsFor(s, 9, 20000), 1); });
