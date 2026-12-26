// Leaderboards. Same Supabase table as the original game, separate board names,
// so the original boards are never touched. The key is the public browser key.
import { store, save } from './store.js';
const URL_ = 'https://olmqngeqmtkwcxnukpuv.supabase.co/rest/v1/leaderboards';
const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9sbXFuZ2VxbXRrd2N4bnVrcHV2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njc4MzQzOTYsImV4cCI6MjA4MzQxMDM5Nn0.VGc6a7uiGtZN_ZgWu9ritsj60H0Kt-Pn6mgdcmri_Yo';
const HEAD = { apikey: KEY, Authorization: 'Bearer ' + KEY };
export const BOARDS = { today: 'memory-tour-daily', alltime: 'memory-tour-alltime', deal: 'memory-tour-daily-deal' };
const midnight = () => new Date().toISOString().slice(0, 10) + 'T00:00:00Z';
const fetchT = (u, o = {}, ms = 9000) => { const c = new AbortController(); const t = setTimeout(() => c.abort(), ms); return fetch(u, { ...o, signal: c.signal }).finally(() => clearTimeout(t)); };
const query = (board, extra) => { const q = new URLSearchParams({ game_id: 'eq.' + BOARDS[board], ...extra }); if (board !== 'alltime') q.set('created_at', 'gte.' + midnight()); return URL_ + '?' + q; };

export async function top(board, limit = 10) {
  const r = await fetchT(query(board, { select: 'player_name,score,metadata,created_at', order: 'score.desc,created_at.asc', limit }), { headers: HEAD });
  if (!r.ok) throw new Error('board ' + r.status);
  return (await r.json()).map((e, i) => ({ ...e, rank: i + 1 }));
}
export async function rankOf(board, score) {
  const r = await fetchT(query(board, { select: 'score', score: 'gt.' + score, limit: 1000 }), { headers: HEAD });
  if (!r.ok) throw new Error('rank ' + r.status);
  return (await r.json()).length + 1;
}
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) => (+c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (+c / 4)))).toString(16)));
export async function insert(rows) {
  if (__LAB__) { console.log('lab save, not sent', rows); return true; }
  const r = await fetchT(URL_, { method: 'POST', headers: { ...HEAD, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(rows) });
  if (r.ok || r.status === 409) return true; // 409: this exact score already arrived
  throw new Error('save ' + r.status);
}
// The score is written to this device first, then sent. Each row carries its own
// id, so a retry can never post the same score twice.
export function queueScore(boards, name, score, meta) {
  const at = new Date().toISOString();
  store.queue.push({ at: Date.now(), rows: boards.map((b) => ({ id: uuid(), game_id: BOARDS[b], player_name: name.slice(0, 20), score, metadata: { ...meta, v: 3 }, created_at: at })) });
  save();
}
let busy = null;
export function flush() {
  busy ??= (async () => {
    try {
      store.queue = store.queue.filter((q) => Date.now() - q.at < 7 * 864e5);
      while (store.queue.length) { await insert(store.queue[0].rows); store.queue.shift(); save(); }
      return true;
    } catch { return false; } finally { busy = null; }
  })();
  return busy;
}
