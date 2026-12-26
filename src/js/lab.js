// Test bench. Only in the lab build: nothing here ships, and it never posts scores.
export default function lab(mm) {
  const q = new URLSearchParams(location.search); window.mm = mm;
  if (q.has('name')) { mm.store.name = q.get('name'); }
  if (q.has('stars')) { for (let i = 1; i <= +q.get('stars'); i++) mm.store.stars[i] = 1 + (i % 3); for (let i = 1; i <= 17; i++) mm.store.seen[i] = i; mm.store.taught = true; }
  if (q.has('limit')) mm.CLASSIC.limit = +q.get('limit') * 1000;
  const go = q.get('go'); if (q.has('click')) setTimeout(() => q.get('click').split(',').forEach((i) => document.getElementById(i).click()), 300); if (go === 'classic') mm.begin(mm.CLASSIC); else if (go === 'duel') document.getElementById('play-duel').click(); else if (go?.startsWith('stop')) mm.begin(mm.stopConfig(mm.STOPS[+go.slice(4) - 1])); else if (go?.startsWith('brief')) mm.briefing(mm.STOPS[+go.slice(5) - 1]); else if (go) mm.show(go);
  const auto = +q.get('auto') || 0, miss = +q.get('miss') || 0, stop = q.has('until') ? +q.get('until') : 99, pace = +q.get('pace') || 420; if (!auto) return;
  let missed = 0; const step = () => { const g = mm.game; if (!g || mm.busy) return; if (g.over || g.found >= stop) { return; } const down = g.cards.filter((c) => !c.matched && !g.open.includes(c.uid) && !(g.pending || []).includes(c.uid)); if (!down.length) return;
    if (!g.open.length) { mm.tap(down[0].uid); return; } const f = g.cards[g.open[0]]; const bad = missed < miss && down.find((c) => c.key !== f.key); if (bad) { missed++; mm.tap(bad.uid); return; } mm.tap(down.find((c) => c.key === f.key).uid); };
  setInterval(step, pace);
}
