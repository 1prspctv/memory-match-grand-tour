import { Game, CLASSIC, STOPS, stopConfig, starsFor, dailyConfig, dailyNumber, dayKey, rng, hash } from './engine.js';
import { Board, art, pic } from './board.js';
import { CARD_INFO, BACK_INFO } from './cards.js';
import { store, save, totalStars } from './store.js';
import * as net from './net.js';
import * as fx from './fx.js';
import { play, unlock, music, buzz, suspend } from './audio.js';

const $ = (id) => document.getElementById(id);
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const icon = (n) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); u.setAttribute('href', '#i-' + n); s.append(u); s.setAttribute('aria-hidden', 'true'); return s; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const now = () => performance.now();
const say = (t) => { $('live').textContent = t; };
const secs = (ms) => (ms / 1000).toFixed(1) + 's';

// ---------- screens ----------
let screen = '';
function show(id) {
  const first = !screen;
  if (screen === 'game' && id !== 'game') stopGame();
  screen = id; document.querySelectorAll('.screen').forEach((s) => { s.hidden = s.id !== id; });
  document.body.dataset.screen = id; closeSheet(true); if (id !== 'game') document.body.style.removeProperty('--tint');
  if (id === 'home') drawHome(); if (id === 'journey') drawJourney(); if (id === 'passport') drawPassport(); if (id === 'boards') drawBoards();
  if (id !== 'game' && !first) $(id).querySelector('[data-home], #play-classic')?.focus({ preventScroll: true });
}
document.querySelectorAll('[data-home]').forEach((b) => b.addEventListener('click', () => { play('tap'); show('home'); }));

// ---------- sheets ----------
let sheetClose = null, sheetFrom = null;
function openSheet(build, { onClose, cls = '' } = {}) {
  const s = $('sheet'); s.replaceChildren(); s.className = 'sheet ' + cls; build(s); sheetClose = onClose || null; sheetFrom = document.activeElement;
  $('veil').hidden = false; s.hidden = false; s.scrollTop = 0; $('app').inert = true; s.focus({ preventScroll: true });
}
function closeSheet(silent) { if ($('sheet').hidden) return; $('sheet').hidden = true; $('veil').hidden = true; $('app').inert = false; const c = sheetClose; sheetClose = null; if (!silent) { c?.(); if (sheetFrom?.isConnected) sheetFrom.focus({ preventScroll: true }); } }
$('veil').addEventListener('click', () => { if (sheetClose) closeSheet(); });
const btn = (text, cls, fn) => { const b = el('button', 'btn ' + cls, text); b.type = 'button'; b.addEventListener('click', () => { play('tap'); fn(b); }); return b; };
const title = (t, cls) => { const h = el('h2', cls, t); h.id = 'sheet-title'; return h; };
let toastT; function toast(t) { const e = $('toast'); e.textContent = t; e.hidden = false; e.classList.remove('in'); void e.offsetWidth; e.classList.add('in'); clearTimeout(toastT); toastT = setTimeout(() => { e.hidden = true; }, 2600); }

// ---------- home ----------
let leaders = null, fanT = 0;
function drawHome() {
  $('name-label').textContent = store.name || 'Add your name';
  const st = Object.keys(store.stars).length; $('journey-sub').textContent = st ? `${st} of 12 stops, ${totalStars()} stars` : '12 stops, new rules';
  $('passport-sub').textContent = `${Object.keys(store.seen).length} of 24 stamps`;
  const k = dayKey(), done = store.daily[k]; $('daily-sub').textContent = done ? `Done: ${fmt(done.score)}` : streakNow() ? `${streakNow()}-day streak` : 'One board, one shot';
  $('play-daily').classList.toggle('done', !!done);
  if (!$('fan').children.length) for (const m of [14, 24, 1, 5, 19]) { const c = el('span', 'fcard'); const f = el('i'); f.style.backgroundImage = `url(${art(m)})`; c.append(f); $('fan').append(c); }
  loadBeat();
}
async function loadBeat() {
  try { leaders = await net.top('alltime'); const t = leaders[0]; $('beat-name').textContent = t ? t.player_name : 'Nobody yet'; $('beat-score').textContent = t ? fmt(t.score) : ''; }
  catch { $('beat-name').textContent = 'Leaderboard'; $('beat-score').textContent = ''; }
}
function streakNow() { const y = dayKey(new Date(Date.now() - 864e5)); return store.lastDay === dayKey() || store.lastDay === y ? store.dayStreak : 0; }

function askName(after) {
  openSheet((s) => {
    s.append(title('Who’s playing?'), el('p', 'hint', 'Shown on the public leaderboard. Leave it empty to play without posting.'));
    const f = el('form'), i = el('input'); i.maxLength = 20; i.value = store.name; i.placeholder = 'Your name'; i.autocomplete = 'nickname'; i.setAttribute('aria-label', 'Your name'); i.enterKeyHint = 'done';
    const b = el('button', 'btn gold', 'Save name'); f.append(i, b); f.addEventListener('submit', (e) => { e.preventDefault(); store.name = i.value.trim(); save(); play(store.name ? 'stamp' : 'tap'); closeSheet(true); drawHome(); after?.(); }); s.append(f); setTimeout(() => i.focus(), 60);
  }, { onClose: () => {} });
}
$('name-chip').addEventListener('click', () => { play('tap'); askName(); });

function settings() {
  openSheet((s) => {
    s.append(title('Settings'));
    for (const [k, label, note] of [['sound', 'Sound effects', ''], ['music', 'Music', 'A slow kalimba that never repeats'], ['haptics', 'Vibration', 'Where your phone supports it']]) {
      const l = el('label', 'row'), t = el('span'); t.append(el('b', '', label)); if (note) t.append(el('small', '', note)); const i = el('input'); i.type = 'checkbox'; i.className = 'switch'; i.checked = store[k]; i.addEventListener('change', () => { store[k] = i.checked; save(); unlock(); if (k === 'music') music(i.checked); play('tap'); if (k === 'haptics') buzz('match'); }); l.append(t, i); s.append(l);
    }
    const how = el('details'); how.append(el('summary', '', 'How scoring works'), el('p', '', 'Classic uses the original rules. You start at 1,000,000, lose 25,000 for each miss, and after 10 seconds lose 10,000 a second. You can tap ahead without waiting for cards to turn back, and the clock counts the time you skipped, so new scores are fair against the old ones.'), el('p', '', 'Daily Deal and Journey only charge you for slips, meaning cards you had already seen. Bad luck on a first look is free.')); s.append(how, btn('Done', 'gold', () => closeSheet()));
  }, { onClose: () => {} });
}
$('open-settings').addEventListener('click', () => { play('tap'); settings(); });

// ---------- play ----------
let game = null, cfg = null, token = 0, raf = 0, closeT = 0, busy = false, lastTick = -1, runner = null;
const board = new Board($('board'), tap);
function stopGame() { token++; cancelAnimationFrame(raf); clearTimeout(closeT); game = null; delete document.body.dataset.turn; document.body.classList.remove('low'); fx.clear(); }

async function begin(c, seed) {
  unlock(); cfg = c; runner = () => begin(c, seed); show('game'); stopGame(); const my = ++token; busy = true;
  game = new Game(c, seed ? rng(seed) : Math.random); const g = game;
  document.body.style.setProperty('--tint', c.mode === 'journey' ? STOPS[c.stop - 1].tint : c.mode === 'daily' ? '#7a2f2a' : c.duel ? '#17375e' : '#0a3b45');
  if (!c.duel) $('score').textContent = fmt(g.live(0)); $('score-sub').textContent = ''; $('streak').textContent = ''; $('streak').className = 'streak';
  $('clock').hidden = !!c.duel; $('time').textContent = Math.ceil((c.limit || 0) / 1000); $('ring').style.strokeDashoffset = 0;
  $('lantern').hidden = c.lanterns === undefined; lanternUI(); drawTray(); drawTurn(); lastTick = -1;
  await board.load(g, store.back); if (my !== token) return;
  // deal
  const quick = fx.calm(); g.cards.forEach((k, i) => setTimeout(() => { if (my !== token) return; board.cards[k.uid].classList.remove('dealt'); play('deal', i); }, quick ? 0 : 60 + i * 34));
  await wait(quick ? 150 : 60 + g.cards.length * 34 + 260); if (my !== token) return;
  if (c.peek) { say('Take a look. Cards turn over in a moment.'); g.cards.forEach((k) => board.up(k.uid)); await wait(c.peek); if (my !== token) return; g.cards.forEach((k) => board.up(k.uid, false)); await wait(260); if (my !== token) return; }
  busy = false; g.start(now()); if ($('sheet').hidden) board.cards[g.cards.find((k) => k.pos === 0).uid].focus({ preventScroll: true }); if (document.hidden) pause(); else loop();
  if (!store.taught) { $('streak').textContent = 'Flip two cards. Find the pair.'; } say('Go');
}
function loop() {
  cancelAnimationFrame(raf);
  const f = () => {
    const g = game; if (!g || g.over || g.pausedAt !== null) return; const t = now();
    if (g.expire(t)) { finish(false); return; }
    if (!cfg.duel) {
      const sc = g.live(t); $('score').textContent = fmt(sc);
      const left = Math.ceil(g.left(t) / 1000); if (left !== lastTick) { lastTick = left; $('time').textContent = left; $('ring').style.strokeDashoffset = 100 - (g.left(t) / cfg.limit) * 100; const low = left <= 10; document.body.classList.toggle('low', low); if (low && left > 0) play('tick'); if (cfg.mode === 'classic') { const p = paceText(sc), e = $('score-sub'); if (p !== e.textContent) { e.textContent = p; e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); } } }
    }
    raf = requestAnimationFrame(f);
  }; raf = requestAnimationFrame(f);
}
function paceText(sc) { if (!leaders?.length) return ''; const above = leaders.filter((l) => l.score >= sc).length; return above === 0 ? 'On pace for #1' : above < leaders.length ? `On pace for #${above + 1}` : `Top 10 needs ${fmt(leaders[leaders.length - 1].score)}`; }

function tap(uid) {
  const g = game; if (!g || busy || g.pausedAt !== null) return;
  const evs = g.flip(uid, now()); if (!evs.length) return; clearTimeout(closeT); let n = 0;
  for (const e of evs) {
    if (e.type === 'close') { e.uids.forEach((u) => board.up(u, false)); }
    if (e.type === 'open') { board.up(e.uid); play('flip', g.open.length > 1 || g.pending); buzz('light'); say(board.title(g.cards[e.uid])); }
    if (e.type === 'match') onMatch(g, e);
    if (e.type === 'miss') onMiss(g, e);
    if (e.type === 'gust') setTimeout(() => { if (g === game) onGust(e); }, 860);
    if (e.type === 'win') { cancelAnimationFrame(raf); setTimeout(() => { if (g === game) finish(true); }, 900); }
    if (e.type === 'timeup') finish(false);
    n++;
  }
}
function onMatch(g, e) {
  const my = token; if (!store.taught) { store.taught = true; save(); }
  store.seen[e.motif] = (store.seen[e.motif] || 0) + 1; save();
  setTimeout(() => {
    if (my !== token) return; play('match', e.streak); buzz('match'); board.mark(e.uids, 'pop', 520);
    e.uids.forEach((u) => { const [x, y] = board.center(u); fx.burst(x, y, Math.min(5, e.streak)); });
    e.uids.forEach((u) => board.label(g.cards[u], true)); say(`${board.title(g.cards[e.uids[0]])} matched. ${g.found} of ${cfg.sets}.`);
    setTimeout(() => { if (my === token) { board.mark(e.uids, 'done'); fly(e); } }, 380);
    if (cfg.duel) drawTurn(); else streakUI(e.streak); if (e.lantern) { play('earn'); lanternUI(true); $('streak').textContent = `${e.streak} in a row, lantern earned`; }
  }, 210);
}
function onMiss(g, e) {
  const my = token; setTimeout(() => { if (my === token) { play('miss'); buzz('miss'); board.mark(e.uids, 'shake', 420); } }, 260);
  closeT = setTimeout(() => { if (my !== token) return; const p = g.settle(now()); if (p) { p.forEach((u) => board.up(u, false)); play('close'); } }, 800);
  if (cfg.duel) { setTimeout(() => { if (my === token) { play('turn'); drawTurn(); } }, 700); } else streakUI(0, e.slip);
}
function onGust(e) { play('gust'); fx.wind(); { const s = $('streak'); s.className = 'streak free'; s.textContent = 'A gust! Two cards swapped.'; say('A gust swapped two cards.'); } board.mark(e.uids, 'gust', 950); setTimeout(() => { if (game) { board.layout(); board.labels(); } }, 160); }
function streakUI(n, slip) {
  const s = $('streak'); s.className = 'streak'; void s.offsetWidth;
  if (n >= 2) { s.textContent = `${n} in a row`; s.classList.add('hot'); s.style.setProperty('--n', Math.min(n, 6)); }
  else if (n === 0 && cfg.mode !== 'classic') { s.textContent = slip ? 'Slip. You’d seen that one.' : 'Unlucky. No charge.'; s.classList.add(slip ? 'slip' : 'free'); }
  else s.textContent = '';
}
function lanternUI(pop) { const b = $('lantern'); if (!game) return; $('lantern-n').textContent = game.lanterns; b.disabled = !game.lanterns; if (pop) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); } }
$('lantern').addEventListener('click', async () => {
  if (!game || busy) return; const g = game, my = token; g.settle(now()); const u = g.useLantern(); if (!u) return; clearTimeout(closeT); g.cards.forEach((c) => { if (!c.matched && !g.open.includes(c.uid)) board.up(c.uid, false); });
  busy = true; play('lantern'); buzz('match'); lanternUI(); $('board').classList.add('glow'); u.forEach((x) => board.up(x)); await wait(1350); if (my !== token) return; u.forEach((x) => board.up(x, false)); $('board').classList.remove('glow'); await wait(200); if (my === token) busy = false;
});
function drawTray() { const t = $('tray'); t.replaceChildren(...Array.from({ length: cfg.sets }, () => el('i'))); t.style.setProperty('--n', cfg.sets); }
function fly(e) {
  const slot = [...$('tray').children].find((x) => !x.className); if (!slot) return; const c = game.cards[e.uids[1]], url = `url(${art(c.motif, c.night)})`;
  slot.className = cfg.duel ? 'p' + e.by : 'on'; const land = () => { slot.style.backgroundImage = url; slot.classList.add('in'); };
  if (fx.calm()) { land(); return; }
  const a = board.cards[e.uids[1]].getBoundingClientRect(), b = slot.getBoundingClientRect(), f = el('div', 'flyer'); f.style.cssText = `left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px;background-image:${url}`; document.body.append(f);
  const sx = b.width / a.width; f.animate([{ transform: 'none' }, { transform: `translate(${(b.left - a.left) * .4}px,${(b.top - a.top) * .55 - 30}px) scale(${.6 + sx * .3}) rotate(-8deg)`, offset: .5 }, { transform: `translate(${b.left - a.left}px,${b.top - a.top}px) scale(${sx})` }], { duration: 430, easing: 'cubic-bezier(.5,0,.3,1)' }).finished.then(land, land).then(() => f.remove());
}
function drawTurn() {
  if (!cfg.duel || !game) { delete document.body.dataset.turn; return; } document.body.dataset.turn = game.turn; const [a, b] = game.points; const c1 = el('i', 'c', a), c2 = el('i', 't', b); if (!game.over) (game.turn ? c2 : c1).classList.add('now'); $('score').replaceChildren(c1, c2); $('score-sub').textContent = game.over ? '' : game.turn ? 'Teal’s turn' : 'Coral’s turn'; say($('score-sub').textContent);
}

// ---------- pause ----------
function pause() {
  if (!game || game.over || busy || game.pausedAt !== null || screen !== 'game') return; game.pause(now()); cancelAnimationFrame(raf); clearTimeout(closeT); $('board').classList.add('hide');
  openSheet((s) => { s.append(title('Paused'), el('p', 'hint', 'The clock has stopped and the board is covered.'), btn('Keep playing', 'gold', () => closeSheet()), btn('Start over', 'plain', () => { closeSheet(true); $('board').classList.remove('hide'); runner(); }), btn('Leave game', 'plain', () => { $('board').classList.remove('hide'); show(cfg.mode === 'journey' ? 'journey' : 'home'); })); }, { onClose: resume });
}
function resume() { $('board').classList.remove('hide'); if (!game) return; game.resume(now()); if (game.pending) { const p = game.settle(now()); p?.forEach((u) => board.up(u, false)); } loop(); }
$('pause').addEventListener('click', () => { play('tap'); pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); suspend(true); } else { suspend(false); net.flush(); } });
addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (!$('sheet').hidden) { if (sheetClose) closeSheet(); } else if (screen === 'game') pause(); else if (screen !== 'home') show('home'); } if (e.key === 'l' && screen === 'game' && !$('lantern').hidden && $('sheet').hidden) $('lantern').click(); });
addEventListener('online', () => net.flush());

// ---------- results ----------
const VERDICT = [[0, 'Flawless'], [1, 'Razor sharp'], [3, 'Nicely done'], [6, 'Made it'], [99, 'Got there']];
async function finish(won) {
  const g = game, c = cfg; if (!g) return; cancelAnimationFrame(raf); clearTimeout(closeT); busy = true; document.body.classList.remove('low');
  store.games++; if (won) store.wins++; store.topStreak = Math.max(store.topStreak, g.bestStreak); save();
  if (won) { play('win'); buzz('win'); fx.rain(c.mode === 'classic' && g.misses < 4 ? 170 : 110); const order = [...g.cards].sort((a, b) => a.pos - b.pos); order.forEach((k, i) => setTimeout(() => { if (g === game) { board.cards[k.uid].classList.remove('done'); board.mark([k.uid], 'cheer', 600); } }, i * 30)); }
  else { $('time').textContent = 0; $('ring').style.strokeDashoffset = 100; $('score-sub').textContent = ''; play('lose'); g.cards.filter((k) => !k.matched).forEach((k, i) => setTimeout(() => { if (g === game) board.up(k.uid); }, i * 40)); }
  await wait(won ? 900 : 1300); if (g !== game) return;
  c.duel ? duelResult(g) : won ? wonResult(g, c) : lostResult(g, c);
}
function line(k, v, cls = '') { const r = el('div', 'line ' + cls); r.append(el('span', '', k), el('b', '', v)); return r; }
function countUp(node, to, ms = 900) { if (fx.calm()) { node.textContent = fmt(to); return; } const s = now(); let l = 0; const f = () => { const k = Math.min(1, (now() - s) / ms), e = 1 - (1 - k) ** 3; node.textContent = fmt(to * e); if (now() - l > 60 && k < 1) { l = now(); play('count', e); } if (k < 1 && node.isConnected) requestAnimationFrame(f); }; f(); }
const again = (label = 'Play again') => btn(label, 'gold big', () => { closeSheet(true); runner(); });
const leave = () => btn(cfg.mode === 'journey' ? 'Back to the map' : 'Home', 'plain', () => show(cfg.mode === 'journey' ? 'journey' : 'home'));

function slipText(m, n) { return n === 0 ? (m === 1 ? 'That miss was a first look. Your memory was perfect.' : 'Every miss was a first look. Your memory was perfect.') : n === m ? (n === 1 ? 'You’d already seen that one.' : 'You’d already seen all of those.') : `${n} of those ${n === 1 ? 'was a card' : 'were cards'} you’d already seen. The rest was luck.`; }
function wonResult(g, c) {
  const p = g.parts(0), sc = g.score(0), errs = c.mode === 'classic' ? g.misses : g.slips; const bestKey = c.mode === 'journey' ? 'stop' + c.stop : c.mode, old = store.best[bestKey] || 0, pb = sc > old; if (pb) store.best[bestKey] = sc;
  let stars = 0, day = null;
  if (c.mode === 'journey') { stars = starsFor(STOPS[c.stop - 1], g.slips, p.t); }
  if (c.mode === 'daily' && !store.daily[c.day]) { const y = dayKey(new Date(Date.parse(c.day + 'T12:00:00Z') - 864e5)); store.dayStreak = store.lastDay === y ? store.dayStreak + 1 : 1; store.lastDay = c.day; day = store.daily[c.day] = { score: sc, t: p.t, slips: g.slips, log: g.log.join('') }; for (const k of Object.keys(store.daily).sort().slice(0, -30)) delete store.daily[k]; }
  const hadLast = !!store.stars[12], before = totalStars(); if (stars > (store.stars[c.stop] || 0)) store.stars[c.stop] = stars; const after = totalStars(); save();
  openSheet((s) => {
    const finale = c.mode === 'journey' && c.stop === 12 && !hadLast;
    s.append(title(finale ? 'Tour complete' : VERDICT.find(([n]) => errs <= n)[1])); if (finale) s.append(el('p', 'lead', `Twelve stops, ${after} of 36 stars. You’ve been around the world.`));
    if (stars) { const r = el('div', 'stars'); r.setAttribute('aria-label', `${stars} of 3 stars`); for (let i = 0; i < 3; i++) { const x = icon('star'); if (i < stars) setTimeout(() => { x.classList.add('on'); play('star', i); }, 350 + i * 320); r.append(x); } s.append(r); }
    const big = el('div', 'total'), n = el('b', '', '0'); big.append(n); if (pb && old) big.append(el('i', 'badge', 'New best')); s.append(big); countUp(n, sc);
    const b = el('div', 'lines'); b.append(line(`Time, ${secs(p.t)}`, p.time ? '-' + fmt(p.time) : 'Free', p.time ? '' : 'good')); if (c.mode === 'classic') b.append(line(g.misses === 1 ? '1 miss' : `${g.misses} misses`, p.miss ? '-' + fmt(p.miss) : 'Perfect', p.miss ? '' : 'good')); else { b.append(line(g.slips === 1 ? '1 slip' : `${g.slips} slips`, p.miss ? '-' + fmt(p.miss) : 'Perfect', p.miss ? '' : 'good')); if (p.bonus) b.append(line('Streak bonus', '+' + fmt(p.bonus), 'good')); } s.append(b);
    if (c.mode === 'journey') { const [s2, s3, t3] = STOPS[c.stop - 1].stars; if (stars < 3) s.append(el('p', 'tip', stars === 1 ? `Two stars: ${s2} slips or fewer.` : `Three stars: ${s3 === 0 ? 'no slips' : s3 === 1 ? '1 slip at most' : s3 + ' slips at most'}, under ${t3} seconds.`)); const u = BACK_INFO.find((x) => x.stars > before && x.stars <= after); if (u) s.append(el('p', 'unlock', `New card back: ${u.name}. It’s in your Passport.`)); }
    if (c.mode === 'classic' && g.misses) s.append(el('p', 'tip', slipText(g.misses, g.slips))); const slot = el('div', 'rank'); if (c.mode !== 'journey') { s.append(slot); if (c.mode === 'daily' && !day) slot.append(el('p', 'hint', 'Practice run. Your first try today is the one that counts.')); else saveScore(slot, c, sc, { time: Math.round(p.t), wrong: g.misses, slips: g.slips }); }
    const row = el('div', 'actions');
    if (c.mode === 'journey' && c.stop < 12) { row.append(btn(`Next: ${STOPS[c.stop].name}`, 'gold big', () => { closeSheet(true); briefing(STOPS[c.stop]); }), btn('Play again', 'plain', () => { closeSheet(true); runner(); })); }
    else if (c.mode === 'daily') row.append(btn('Share result', 'gold big', shareDaily), btn('Practice again', 'plain', () => { closeSheet(true); runner(); })); else { if (c.mode === 'journey' && !hadLast) { fx.rain(200); row.append(btn('Share the trip', 'coral', () => shareText(`I finished the Grand Tour in Memory Match: 12 stops, ${after} of 36 stars.\nhttps://memory.medalkatz.com`))); } row.append(again()); }
    row.append(leave()); s.append(row);
  }, { cls: 'result' });
}
function lostResult(g, c) {
  const left = c.sets - g.found;
  openSheet((s) => { s.append(title('Time’s up'), el('p', 'lead', left === 1 ? 'One pair short. That close.' : `${g.found} of ${c.sets} found.`), el('p', 'hint', c.mode === 'classic' ? 'Scores count when the whole board is matched.' : c.lanterns !== undefined ? 'Three matches in a row earns a lantern. Use it early.' : 'Same board, same cards. Try it again.')); const row = el('div', 'actions'); row.append(again('Try again'), leave()); s.append(row); }, { cls: 'result' });
}
function duelResult(g) {
  const [a, b] = g.points; drawTurn();
  openSheet((s) => { s.append(title(a === b ? 'Dead heat' : a > b ? 'Coral wins' : 'Teal wins')); const d = el('div', 'duel'); d.append(el('b', 'c', a), el('b', 't', b)); s.append(d); const row = el('div', 'actions'); row.append(again('Rematch'), leave()); s.append(row); }, { cls: 'result' });
}
async function saveScore(slot, c, sc, meta) {
  if (sc <= 0) return;
  if (!store.name) { const ask = el('p', 'hint', 'Put this score on the leaderboard?'); slot.append(ask); net.rankOf(c.mode === 'classic' ? 'alltime' : 'deal', sc).then((r) => { if (r <= 20) { ask.className = 'tip'; ask.textContent = c.mode === 'classic' ? `That’s #${r} all-time. Put your name on it?` : `That’s #${r} on today’s deal. Put your name on it?`; } }).catch(() => {}); const f = el('form', 'inline'), i = el('input'); i.maxLength = 20; i.placeholder = 'Your name'; i.autocomplete = 'nickname'; i.setAttribute('aria-label', 'Your name'); i.enterKeyHint = 'done'; const b = el('button', 'btn coral', 'Save'); f.append(i, b); f.addEventListener('submit', (e) => { e.preventDefault(); const v = i.value.trim(); if (!v) { i.focus(); return; } store.name = v; save(); slot.replaceChildren(); saveScore(slot, c, sc, meta); }); slot.append(f); return; }
  const boards = c.mode === 'classic' ? ['today', 'alltime'] : ['deal']; const p = el('p', 'hint', 'Saving your score'); slot.append(p); net.queueScore(boards, store.name, sc, meta); const ok = await net.flush();
  if (!ok) { p.textContent = 'You’re offline. Your score is safe on this device and will post when you’re back.'; return; }
  play('stamp');
  try { const rs = await Promise.all(boards.map((b) => net.rankOf(b, sc))); p.remove(); const w = el('div', 'ranks'); rs.forEach((r, i) => { const x = el('div', r <= 3 ? 'top' : ''); x.append(el('b', '', '#' + r), el('span', '', { today: 'today', alltime: 'all-time', deal: 'on today’s deal' }[boards[i]])); w.append(x); }); slot.append(w); if (Math.min(...rs) <= 3) fx.rain(80);
    if (c.mode === 'classic') { leaders = await net.top('alltime'); const next = [...leaders].reverse().find((l) => l.score > sc); if (rs[1] <= 11 && next) slot.append(el('p', 'tip', `${fmt(next.score - sc)} more passes ${next.player_name}.`)); } }
  catch { p.textContent = 'Score saved.'; }
}
async function shareDaily() {
  const d = store.daily[dayKey()]; if (!d) return; const text = `Memory Match Daily Deal #${dailyNumber(dayKey())}\n${fmt(d.score)} in ${secs(d.t)}, ${d.slips === 1 ? '1 slip' : d.slips + ' slips'}\n${[...d.log].map((x) => ({ h: '🟩', m: '⬜', s: '🟥' }[x])).join('').replace(/(\p{Emoji}{10})/gu, '$1\n').trim()}\nhttps://memory.medalkatz.com`;
  shareText(text);
}
async function shareText(text) {
  try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); toast('Copied. Paste it anywhere.'); } } catch { /* they closed the share sheet */ }
}

// ---------- modes ----------
$('play-classic').addEventListener('click', () => begin(CLASSIC));
$('play-duel').addEventListener('click', () => begin({ mode: 'duel', duel: true, sets: 10, group: 2, limit: 0, motifs: 24 }));
$('play-daily').addEventListener('click', () => {
  play('tap'); const k = dayKey(), d = store.daily[k], c = dailyConfig(k), go = () => { closeSheet(true); begin(c, hash('tour' + k)); };
  openSheet((s) => {
    s.append(title(`Daily Deal #${dailyNumber(k)}`), el('p', 'lead', 'Ten pairs, dealt the same for everyone today.')); if (c.night) s.append(el('p', 'twist', 'Today: day and night versions are different cards.')); if (c.gust) s.append(el('p', 'twist', `Today: every ${c.gust === 3 ? 'third' : 'fourth'} miss, a gust swaps two cards.`));
    const h = Math.floor((864e5 - (Date.now() % 864e5)) / 36e5), m = Math.floor(((864e5 - (Date.now() % 864e5)) % 36e5) / 6e4);
    if (d) { s.append(line('Your score', fmt(d.score)), line('Next deal in', `${h}h ${m}m`), btn('Share result', 'gold big', shareDaily), btn('Practice this board', 'plain', go)); }
    else s.append(el('p', 'hint', 'Your first finish is the one that counts.'), btn('Deal me in', 'gold big', go)); s.append(btn('Not now', 'plain', () => closeSheet()));
  }, { onClose: () => {} });
});
function briefing(st) {
  if (screen !== 'journey') show('journey');
  openSheet((s) => {
    const pc = el('div', 'poster'); pc.style.backgroundImage = `url(${art(st.motif)})`; s.append(pc, title(st.name)); if (st.twist) s.append(el('p', 'twist', st.twist)); s.append(el('p', 'lead', st.say)); const [s2, s3, t3] = st.stars; const g = el('div', 'goals'); [[1, 'Finish the board'], [2, `${s2} slips or fewer`], [3, `${s3 === 0 ? 'No slips' : s3 === 1 ? '1 slip at most' : s3 + ' slips at most'}, under ${t3}s`]].forEach(([n, t]) => { const r = el('div', (store.stars[st.id] || 0) >= n ? 'got' : ''); for (let i = 0; i < n; i++) r.append(icon('star')); r.append(el('span', '', t)); g.append(r); }); s.append(g, el('p', 'hint', 'A slip is a miss on a card you’d already seen.'), btn('Play', 'gold big', () => { closeSheet(true); begin(stopConfig(st)); }), btn('Not now', 'plain', () => closeSheet()));
  }, { cls: 'brief', onClose: () => {} });
}
$('open-journey').addEventListener('click', () => { play('tap'); show('journey'); });
function drawJourney() {
  $('star-total').textContent = `${totalStars()}/36`; const next = STOPS.find((s) => !store.stars[s.id])?.id || 13; let here;
  $('map').replaceChildren(...STOPS.map((s) => { const li = el('li', s.id === next ? 'next' : s.id < next ? 'past' : 'locked'), b = el('button', 'stop'); b.type = 'button'; b.disabled = s.id > next; const pc = el('span', 'pic'); pc.style.backgroundImage = `url(${art(s.motif)})`; if (s.id > next) pc.append(icon('lock')); const t = el('span', 'txt'); t.append(el('b', '', s.name), el('small', '', s.id > next ? `Finish ${STOPS[s.id - 2].name} first` : [`${s.sets} ${s.group === 3 ? 'triples' : 'pairs'}`, s.group === 3 ? '' : s.twist?.toLowerCase()].filter(Boolean).join(', '))); const r = el('span', 'mini'); for (let i = 1; i <= 3; i++) { const x = icon('star'); if ((store.stars[s.id] || 0) >= i) x.classList.add('on'); r.append(x); } if (s.id <= next) t.append(r); b.append(pc, t); b.setAttribute('aria-label', `${s.name}, ${s.id > next ? 'locked' : (store.stars[s.id] || 0) + ' of 3 stars'}`); b.addEventListener('click', () => { play('tap'); briefing(s); }); li.append(b); if (s.id === next) here = li; return li; }));
  here?.scrollIntoView({ block: 'center' });
}
$('open-passport').addEventListener('click', () => { play('tap'); show('passport'); });
function drawPassport() {
  const got = Object.keys(store.seen).length; $('stamp-total').textContent = `${got}/24`;
  $('stats').replaceChildren(...[[fmt(store.best.classic || 0), 'Classic best'], [store.wins, 'Boards cleared'], [store.topStreak, 'Best streak'], [streakNow(), 'Daily streak']].map(([v, k]) => { const d = el('div'); d.append(el('b', '', v), el('span', '', k)); return d; }));
  $('stamps').replaceChildren(...Object.entries(CARD_INFO).map(([id, c]) => { const n = store.seen[id], b = el('button', n ? 'stamp' : 'stamp none'); b.type = 'button'; b.disabled = !n; b.setAttribute('aria-label', n ? `${c.name}, matched ${n} times` : 'Not collected yet'); if (n) b.style.backgroundImage = `url(${art(id)})`; b.addEventListener('click', () => { play('tap'); openSheet((s) => { const p = el('div', 'poster xl'); p.style.backgroundImage = `url(${pic('xl/' + c.key)})`; s.append(p, title(c.name), el('p', 'twist', c.place), el('p', 'lead', c.say), el('p', 'hint', `Matched ${n} ${n === 1 ? 'time' : 'times'}`), btn('Close', 'plain', () => closeSheet())); }, { cls: 'brief', onClose: () => {} }); }); return b; }));
  const st = totalStars(); $('backs').replaceChildren(...BACK_INFO.map((k) => { const open = st >= k.stars, b = el('button', 'bk' + (store.back === k.id ? ' sel' : '') + (open ? '' : ' none')); b.type = 'button'; b.disabled = !open; const p = el('span', 'pic'); p.style.backgroundImage = `url(${pic('back-' + k.id)})`; if (!open) p.append(icon('lock')); b.append(p, el('small', '', open ? k.name : `${k.stars} stars`)); b.setAttribute('aria-pressed', store.back === k.id); b.addEventListener('click', () => { store.back = k.id; save(); play('stamp'); drawPassport(); }); return b; }));
}

// ---------- leaderboard ----------
let tab = 'alltime';
$('open-boards').addEventListener('click', () => { play('tap'); show('boards'); });
document.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { play('tap'); tab = b.dataset.tab; drawBoards(); }));
async function drawBoards() {
  document.querySelectorAll('[data-tab]').forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === tab)); const my = tab, L = $('list'), N = $('list-note'); N.textContent = ''; L.replaceChildren(...Array.from({ length: 6 }, () => el('li', 'ghost')));
  try {
    const rows = await net.top(my); if (my !== tab || screen !== 'boards') return; if (my === 'alltime') leaders = rows;
    L.replaceChildren(...rows.map((r) => { const li = el('li', [r.rank <= 3 ? 'm' + r.rank : '', store.name && r.player_name.toLowerCase() === store.name.toLowerCase() ? 'me' : ''].join(' ')); const w = el('span', 'who'); const nm = el('b', '', r.player_name); w.append(nm); if (r.metadata?.from) nm.append(el('i', 'og', 'Original')); const w0 = r.metadata?.wrong, t = my === 'deal' ? r.metadata?.time : w0 === undefined ? 0 : (1e6 - w0 * 25000 - r.score) / 10 + 10000, bits = []; if (t > 0) bits.push(secs(t)); if (r.metadata?.wrong !== undefined) bits.push(r.metadata.wrong === 1 ? '1 miss' : r.metadata.wrong + ' misses'); w.append(el('small', '', bits.join(', '))); li.append(el('span', 'no', r.rank), w, el('span', 'pts', fmt(r.score))); return li; }));
    const h = Math.ceil((864e5 - (Date.now() % 864e5)) / 36e5);
    if (!rows.length) L.replaceChildren(el('li', 'empty', my === 'deal' ? 'Nobody has played today’s deal yet. Be first.' : 'No scores yet today. The top spot is open.')); N.textContent = my === 'alltime' ? 'Classic scores, old and new, on the same rules.' : `Starts fresh in about ${h} ${h === 1 ? 'hour' : 'hours'}.`;
  } catch { if (my !== tab) return; L.replaceChildren(el('li', 'empty', 'The leaderboard didn’t load. Check your connection.')); N.textContent = ''; const li = el('li', 'empty'); li.append(btn('Try again', 'plain', drawBoards)); L.append(li); }
}

// Keep the sheet above the on-screen keyboard.
const vv = window.visualViewport; vv?.addEventListener('resize', () => { const k = Math.max(0, innerHeight - vv.height - vv.offsetTop); $('sheet').style.marginBottom = k > 80 ? k + 'px' : ''; });

// ---------- go ----------
for (const t of ['pointerdown', 'touchend', 'click', 'keydown']) addEventListener(t, unlock, { capture: true, passive: true });
addEventListener('contextmenu', (e) => { if (e.target.closest('.card,.fan')) e.preventDefault(); });
addEventListener('dblclick', (e) => e.preventDefault());
net.flush(); show('home');
(window.requestIdleCallback || ((f) => setTimeout(f, 1500)))(() => Object.keys(CARD_INFO).forEach((m) => { new Image().src = art(m); }));
if (__LAB__) import('./lab.js').then((m) => m.default({ get game() { return game; }, get busy() { return busy; }, get cfg() { return cfg; }, tap, store, save, begin, finish, show, stopConfig, STOPS, CLASSIC, briefing, pause, drawHome }));

if (!__LAB__ && 'serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {})); // play with no signal
