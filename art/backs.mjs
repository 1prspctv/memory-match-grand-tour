// The six card backs, drawn in code, 300 x 400. The card faces are emoji: see src/js/cards.js.
export const INK = {
  cream: '#FFF1D6', paper: '#FBE6C2', ink: '#10233A', navy: '#17375E', petrol: '#0C5560', teal: '#17938F',
  mint: '#9FDDC0', leaf: '#2F9E62', sky: '#8AD0E6', blue: '#2F7FC1', coral: '#F0573F', red: '#D7332F', tang: '#F78B2D',
  gold: '#FFC23C', pink: '#F8A5B4', rose: '#E8628A', plum: '#6A2A5B', grape: '#8E4AA0', white: '#FFFFFF', sand: '#F3CF92', stone: '#8FA3AD',
};
const I = INK;
const R = (x, y, w, h, f, e = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${e}/>`;
const C = (x, y, r, f, e = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`;
const E = (x, y, a, b, f, e = '') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${e}/>`;
const P = (d, f, e = '') => `<path d="${d}" fill="${f}" ${e}/>`;
const L = (d, s, w, e = '') => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${e}/>`;
const G = (t, ...k) => `<g transform="${t}">${k.join('')}</g>`;
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const pol = (cx, cy, r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
const rays = (cx, cy, r, n, f, off = 0) => rep(n, (i) => {
  const a = off + (i / n) * Math.PI * 2, b = a + Math.PI / n;
  const [x1, y1] = pol(cx, cy, r, a), [x2, y2] = pol(cx, cy, r, b);
  return P(`M${cx} ${cy}L${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}Z`, f);
});
const star = (x, y, r, f) => P(`M${x} ${y - r}Q${x + r * .15} ${y - r * .15} ${x + r} ${y}Q${x + r * .15} ${y + r * .15} ${x} ${y + r}Q${x - r * .15} ${y + r * .15} ${x - r} ${y}Q${x - r * .15} ${y - r * .15} ${x} ${y - r}Z`, f);

// Card backs. Unlocked by stars on the Journey.
const back = (bg, a, b, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400" width="300" height="400"><defs><clipPath id="c"><rect x="15" y="15" width="270" height="370" rx="14"/></clipPath></defs><rect width="300" height="400" fill="${INK.cream}"/><g clip-path="url(#c)"><rect width="300" height="400" fill="${bg}"/>${[body].flat(9).join('')}</g><rect x="27" y="27" width="246" height="346" rx="8" fill="none" stroke="${a}" stroke-width="3"/></svg>`;
const compass = (x, y, s, a, b, c) => G(`translate(${x} ${y}) scale(${s})`, C(0, 0, 70, 'none', `stroke="${a}" stroke-width="3"`), C(0, 0, 58, 'none', `stroke="${a}" stroke-width="1.5" stroke-dasharray="1.5 6"`), rep(4, (i) => G(`rotate(${i * 90 + 45})`, P('M0 -50L8 -8L0 0Z', b), P('M0 -50L-8 -8L0 0Z', a))), rep(4, (i) => G(`rotate(${i * 90})`, P('M0 -84L13 -13L0 0Z', c), P('M0 -84L-13 -13L0 0Z', a))), C(0, 0, 8, b));
const dots = (c, step, r) => rep(Math.ceil(400 / step) + 1, (j) => rep(Math.ceil(300 / step) + 1, (i) => C(i * step + (j % 2) * step / 2, j * step, r, c)));
export const BACKS = [
  { id: 'compass', name: 'Compass Rose', stars: 0, svg: () => back(I.petrol, I.gold, I.coral, [rays(150, 200, 340, 24, '#0F6470', .065), compass(150, 200, 1.2, I.gold, I.cream, I.coral), ...[[50, 50], [250, 50], [50, 350], [250, 350]].map(([x, y]) => star(x, y, 13, I.gold))]) },
  { id: 'waves', name: 'Seven Seas', stars: 5, svg: () => back(I.navy, I.sky, I.white, [rep(12, (j) => rep(6, (i) => { const x = i * 60 + (j % 2) * 30, y = 30 + j * 34; return C(x, y + 14, 29, [I.navy, I.blue][j % 2]) + C(x, y + 14, 29, 'none', `stroke="${I.sky}" stroke-width="3"`) + C(x, y + 14, 18, 'none', `stroke="${I.sky}" stroke-width="3"`) + C(x, y + 14, 7, I.sky); }))]) },
  { id: 'sunburst', name: 'Sunburst', stars: 11, svg: () => back(I.coral, I.cream, I.gold, [rays(150, 200, 340, 18, I.tang, .09), C(150, 200, 74, I.gold), C(150, 200, 58, I.coral), C(150, 200, 44, I.cream), star(150, 200, 34, I.coral)]) },
  { id: 'baggage', name: 'Baggage Tag', stars: 18, svg: () => back(I.gold, I.ink, I.coral, [rep(16, (i) => P(`M${-420 + i * 60} 0h30l400 400h-30Z`, I.tang)), C(150, 200, 86, I.cream), C(150, 200, 78, 'none', `stroke="${I.ink}" stroke-width="3"`), G('translate(150 204) scale(.5) rotate(-24)', P('M-134 0Q-134 -24 -84 -26H70Q124 -22 134 4Q124 24 70 26H-90Q-130 20 -134 0Z', I.ink), P('M-16 -20L-66 -108H-36L34 -20ZM-10 12L-52 112H-20L46 14ZM-126 -14L-146 -62H-122L-90 -14Z', I.ink))]) },
  { id: 'night', name: 'Night Flight', stars: 25, svg: () => back(I.ink, I.gold, I.sky, [rep(40, (i) => C((i * 83) % 300, (i * 131) % 400, i % 5 ? 1.8 : 3, i % 3 ? I.cream : I.gold)), P('M186 116A92 92 0 1 0 238 262A106 106 0 0 1 186 116Z', I.gold), star(206, 190, 20, I.cream), star(84, 92, 12, I.sky), star(230, 330, 12, I.sky)]) },
  { id: 'royal', name: 'Grand Tour Gold', stars: 32, svg: () => back(I.plum, I.gold, I.rose, [rep(7, (j) => rep(5, (i) => G(`translate(${i * 75 + (j % 2) * 37.5} ${j * 66 + 2})`, P('M0 -30L22 0L0 30L-22 0Z', I.grape), star(0, 0, 11, I.gold)))), C(150, 200, 70, I.plum), C(150, 200, 70, 'none', `stroke="${I.gold}" stroke-width="5"`), G('translate(150 206) scale(.42) translate(-150 -220)', P('M70 286L52 146L108 206L150 116L192 206L248 146L230 286ZM66 296H234V318H66Z', I.gold), C(52, 140, 14, I.gold), C(248, 140, 14, I.gold), C(150, 108, 17, I.gold))]) },
];
