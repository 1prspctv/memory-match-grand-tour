// Test bench. Only in the lab build: nothing here ships, and it never posts scores.
export default function lab(mm) {
  const q = new URLSearchParams(location.search); window.mm = mm;
  if (q.has('name')) { mm.store.name = q.get('name'); }
  if (q.has('stars')) { mm.store.stars = {}; for (let i = 1; i <= +q.get('stars'); i++) mm.store.stars[i] = 1 + (i % 3); for (let i = 1; i <= 17; i++) mm.store.seen[i] = i; mm.store.taught = true; }
  if (q.has('limit')) mm.CLASSIC.limit = +q.get('limit') * 1000;
  const go = q.get('go'); if (q.has('click')) setTimeout(() => q.get('click').split(',').forEach((i) => document.getElementById(i).click()), 300); if (go === 'classic') mm.begin(mm.CLASSIC); else if (go === 'duel') document.getElementById('play-duel').click(); else if (go?.startsWith('stop')) mm.begin(mm.stopConfig(mm.STOPS[+go.slice(4) - 1])); else if (go?.startsWith('brief')) mm.briefing(mm.STOPS[+go.slice(5) - 1]); else if (go) mm.show(go);
  if (q.get('test') === 'stress') stress(mm); if (q.get('test') === 'audio') sound();
  const auto = +q.get('auto') || 0, miss = +q.get('miss') || 0, stop = q.has('until') ? +q.get('until') : 99, pace = +q.get('pace') || 420; if (!auto) return;
  let missed = 0; const step = () => { const g = mm.game; if (!g || mm.busy) return; if (g.over || g.found >= stop) { return; } const down = g.cards.filter((c) => !c.matched && !g.open.includes(c.uid) && !(g.pending || []).includes(c.uid)); if (!down.length) return;
    if (!g.open.length) { mm.tap(down[0].uid); return; } const f = g.cards[g.open[0]]; const bad = missed < miss && down.find((c) => c.key !== f.key); if (bad) { missed++; mm.tap(bad.uid); return; } mm.tap(down.find((c) => c.key === f.key).uid); };
  setInterval(step, pace);
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const report = (t) => { const p = document.createElement('pre'); p.id = 'report'; p.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:99;background:#000;color:#6f6;font:12px/1.35 monospace;padding:8px;white-space:pre-wrap;margin:0'; p.textContent = t; document.getElementById('report')?.remove(); document.body.append(p); };
async function sound() { const { measure, NAMES } = await import('./audio.js'); let out = ''; for (const n of NAMES) { for (const a of n === 'match' ? [1, 4, 9] : n === 'count' ? [.5] : [0]) { const m = await measure(n, a); out += `${n}(${a}) peak ${m.peak} rms ${m.rms} ${m.ms}ms\n`; } } report(out); }
// Mashes the board with random taps, pauses and lanterns, then checks that what
// you see is what the rules think: no stuck cards, no lost cards.
async function stress(mm) {
  const errs = [], seen = { taps: 0, checks: 0, pauses: 0, lanterns: 0, wins: 0, frames: 0, worst: 0 }; addEventListener('error', (e) => errs.push(e.message)); addEventListener('unhandledrejection', (e) => errs.push('promise ' + e.reason));
  let last = performance.now(), long = 0; const tick = (t) => { const d = t - last; last = t; seen.frames++; if (d > 50) long++; seen.worst = Math.max(seen.worst, Math.round(d)); requestAnimationFrame(tick); }; requestAnimationFrame(tick); const t0 = performance.now();
  for (const [label, run] of [['classic', () => mm.begin(mm.CLASSIC)], ['gust', () => mm.begin(mm.stopConfig(mm.STOPS[5]))], ['world', () => mm.begin(mm.stopConfig(mm.STOPS[11]))], ['triples', () => mm.begin(mm.stopConfig(mm.STOPS[3]))], ['duel', () => document.getElementById('play-duel').click()]]) {
    run(); await wait(2200);
    for (let round = 0; round < 3; round++) {
      const until = performance.now() + 2200; while (performance.now() < until && mm.game && !mm.game.over) { const r = Math.random(), g = mm.game; if (r < .03) { mm.pause(); seen.pauses++; await wait(60); [...document.querySelectorAll('#sheet .btn')].find((b) => b.textContent === 'Keep playing')?.click(); } else if (r < .05 && !document.getElementById('lantern').hidden && g.lanterns) { document.getElementById('lantern').click(); seen.lanterns++; } else { const c = g.cards[Math.floor(Math.random() * g.cards.length)]; const smart = Math.random() < .5 && g.open.length ? g.cards.find((k) => !k.matched && k.key === g.cards[g.open[0]].key && !g.open.includes(k.uid)) : c; mm.tap((smart || c).uid); seen.taps++; } await wait(20 + Math.random() * 110); }
      await wait(2600); const g = mm.game; if (!g) { errs.push(label + ': game gone'); break; } if (g.over) { seen.wins++; break; }
      const up = [...document.querySelectorAll('.card')].map((e, i) => [e, i]).filter(([e, i]) => e.classList.contains('up') && !g.cards[i].matched).map(([, i]) => i).sort().join(), want = [...g.open].sort().join(); if (up !== want) errs.push(`${label} r${round}: showing [${up}] rules say [${want}]`);
      const dim = [...document.querySelectorAll('.card.done')].length, m = g.cards.filter((c) => c.matched).length; if (dim !== m) errs.push(`${label}: ${dim} dimmed, ${m} matched`); const tray = document.querySelectorAll('.tray .in').length; if (tray !== g.found) errs.push(`${label}: tray ${tray}, found ${g.found}`); seen.checks++;
    }
    report(`${label} done\n` + JSON.stringify(seen) + '\n' + errs.join('\n'));
  }
  report(`STRESS FINISHED\n${JSON.stringify(seen)}\nfps ${(seen.frames / ((performance.now() - t0) / 1000)).toFixed(0)}, slow frames ${long}\n${errs.length ? 'PROBLEMS\n' + errs.join('\n') : 'no problems'}`);
}
