const KEY = __LAB__ ? 'mm-lab' : 'mm-tour-v1';
if (__LAB__ && new URLSearchParams(location.search).has('fresh')) localStorage.removeItem(KEY);
const fresh = () => ({ name: '', sound: true, music: false, haptics: true, back: 'compass', stars: {}, best: {}, seen: {}, games: 0, wins: 0, topStreak: 0, daily: {}, dayStreak: 0, lastDay: '', queue: [], taught: false, bestTime: 0 });
let data = fresh();
try { data = { ...fresh(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* private mode: play on without saving */ }
export const store = data;
export function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* storage full or blocked */ } }
export const totalStars = () => Object.values(data.stars).reduce((a, b) => a + b, 0);
