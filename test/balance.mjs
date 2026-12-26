// Simulates players with imperfect memory to set star targets and time limits.
import { Game, STOPS, stopConfig, CLASSIC, dailyConfig, rng, shuffle } from '../src/js/engine.js';
export function play(cfg, skill, rand) {
  const g = new Game({ ...cfg, lanterns: undefined }, rand); let now = 0; g.start(0);
  const mem = new Map(); let step = 0; // pos -> {key, at}
  const see = (u) => { const c = g.cards[u]; mem.set(c.pos, { key: c.key, at: step }); };
  if (cfg.peek) g.cards.forEach((c) => { if (rand() < skill.peek) see(c.uid); });
  const recall = (pos) => { const m = mem.get(pos); if (!m) return null; const age = step - m.at; return rand() < Math.exp(-age / skill.span) ? m.key : (m.key.endsWith('n') || cfg.night) && rand() < .25 ? null : null; };
  while (!g.over && now < 6e5) {
    step++;
    const down = shuffle(g.cards.filter((c) => !c.matched), rand);
    const known = new Map(); for (const c of down) { const k = recall(c.pos); if (k) known.set(k, [...(known.get(k) || []), c.uid]); }
    const n = g.cfg.group; let pick = [...known.values()].find((v) => v.length >= n);
    const seq = pick ? pick.slice(0, n) : null;
    const first = seq ? seq[0] : (down.find((c) => !mem.has(c.pos)) || down[0]).uid;
    now += skill.pace; let ev = g.flip(first, now); see(first);
    let key = g.cards[first].key, chosen = [first];
    while (g.open.length && !g.over) {
      const cand = (known.get(key) || []).filter((u) => !chosen.includes(u));
      const next = cand[0] ?? (down.find((c) => !chosen.includes(c.uid) && !c.matched && !mem.has(c.pos)) || down.find((c) => !chosen.includes(c.uid) && !c.matched)).uid;
      now += skill.pace * .75; ev = g.flip(next, now); chosen.push(next); see(next);
      if (ev.some((e) => e.type === 'miss')) { now += 650; break; }
    }
    g.expire(now);
  }
  return g;
}
export const SKILLS = { casual: { pace: 1150, span: 9, peek: .35 }, good: { pace: 850, span: 22, peek: .6 }, sharp: { pace: 620, span: 60, peek: .85 } };
if (process.argv[1].endsWith('balance.mjs')) {
  const q = (a, p) => a.sort((x, y) => x - y)[Math.floor(a.length * p)];
  for (const [label, cfg] of [['classic', CLASSIC], ['daily', dailyConfig('2026-12-28')], ...STOPS.map((s) => [s.id + ' ' + s.name, stopConfig(s)])]) {
    let row = label.padEnd(20);
    for (const [sk, skill] of Object.entries(SKILLS)) { const r = rng(7); const gs = Array.from({ length: 400 }, () => play(cfg, skill, r)); const w = gs.filter((g) => !g.lost); row += `| ${sk} win ${(w.length / 4).toFixed(0)}% t ${(q(w.map((g) => g.frozen / 1000), .5) || 0).toFixed(0)}s slips ${q(w.map((g) => g.slips), .25)}/${q(w.map((g) => g.slips), .5)}/${q(w.map((g) => g.slips), .75)} score ${Math.round((q(w.map((g) => g.score(0)), .5) || 0) / 1000)}k `; }
    console.log(row);
  }
}
if (process.argv[1].endsWith('balance.mjs')) {
  const { starsFor } = await import('../src/js/engine.js'); console.log('\nstars (1/2/3 %) and time-outs per skill');
  for (const s of STOPS) { let row = `${s.id} ${s.name}`.padEnd(20); for (const [k, sk] of Object.entries(SKILLS)) { const r = rng(11), n = [0, 0, 0, 0]; for (let i = 0; i < 300; i++) { const g = play(stopConfig(s), sk, r); n[g.lost ? 0 : starsFor(s, g.slips, g.frozen)]++; } row += `| ${k} ${n.slice(1).map((x) => Math.round(x / 3)).join('/')} lost ${Math.round(n[0] / 3)} `; } console.log(row); }
}
