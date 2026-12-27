// App icon and link preview.
import { INK } from './backs.mjs';
import { CARD_INFO } from '../src/js/cards.js';
// Drawn with the open Noto emoji font.
const glyph = async (sharp, emoji) => (await sharp({ text: { text: emoji, font: 'Noto Color Emoji', rgba: true, dpi: 900 } }).png().toBuffer()).toString('base64');
const cardSVG = ({ color }, png) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400" width="300" height="400"><rect width="300" height="400" fill="${INK.cream}"/><rect x="15" y="15" width="270" height="370" rx="14" fill="${color}"/><circle cx="150" cy="200" r="120" fill="#fff" opacity=".36"/><image x="62" y="112" width="176" height="176" href="data:image/png;base64,${png}"/></svg>`;
export default async function brand(sharp) {
  const rays = Array.from({ length: 24 }, (_, i) => { const a = i / 24 * 6.2832, b = a + .1309; return `<path d="M256 256L${256 + 500 * Math.cos(a)} ${256 + 500 * Math.sin(a)}L${256 + 500 * Math.cos(b)} ${256 + 500 * Math.sin(b)}Z" fill="#0F6470"/>`; }).join('');
  const star = (x, y, r, f) => `<path d="M${x} ${y - r}Q${x + r * .15} ${y - r * .15} ${x + r} ${y}Q${x + r * .15} ${y + r * .15} ${x} ${y + r}Q${x - r * .15} ${y + r * .15} ${x - r} ${y}Q${x - r * .15} ${y - r * .15} ${x} ${y - r}Z" fill="${f}"/>`;
  const cardAt = (x, y, rot, bg) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-72" y="-96" width="144" height="192" rx="18" fill="${INK.ink}" opacity=".35" transform="translate(6 12)"/><rect x="-72" y="-96" width="144" height="192" rx="18" fill="${INK.cream}"/><rect x="-59" y="-83" width="118" height="166" rx="10" fill="${bg}"/>${star(0, 0, 52, INK.gold)}</g>`;
  const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="${INK.petrol}"/>${rays}<g transform="translate(256 256) scale(1.3) translate(-256 -256)">${cardAt(204, 264, -11, INK.coral)}${cardAt(308, 250, 11, INK.coral)}</g></svg>`;
  for (const s of [180, 192, 512]) await sharp(Buffer.from(icon), { density: 144 }).resize(s, s).png().toFile(`docs/img/icon-${s}.png`);
  const pick = [14, 24, 1, 5, 19], W = 1200, H = 630;
  const bg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630"><rect width="1200" height="630" fill="${INK.petrol}"/>${Array.from({ length: 24 }, (_, i) => { const a = i / 24 * 6.2832, b = a + .1309; return `<path d="M600 330L${600 + 900 * Math.cos(a)} ${330 + 900 * Math.sin(a)}L${600 + 900 * Math.cos(b)} ${330 + 900 * Math.sin(b)}Z" fill="#0F6470"/>`; }).join('')}${[['#10233A', 10], [INK.coral, 6], [INK.cream, 0]].map(([f, d]) => `<text x="${600 + d}" y="${168 + d}" font-family="Bungee" font-size="118" text-anchor="middle" fill="${f}">MEMORY MATCH</text>`).join('')}</svg>`; // needs the Bungee font installed
  const cards = await Promise.all(pick.map(async (id, i) => { const k = i - 2, img = await sharp(Buffer.from(cardSVG(CARD_INFO[id], await glyph(sharp, CARD_INFO[id].emoji))), { density: 144 })
    .resize(236).composite([{ input: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="236" height="315"><rect width="236" height="315" rx="20" fill="#fff"/></svg>'), blend: 'dest-in' }]).png().toBuffer(); const r = await sharp(img).rotate(k * 7, { background: '#0000' }).png().toBuffer({ resolveWithObject: true }); return { input: r.data, left: Math.round(600 + k * 188 - r.info.width / 2), top: Math.round(430 + k * k * 15 - r.info.height / 2) }; }));
  await sharp(Buffer.from(bg)).composite([cards[0], cards[4], cards[1], cards[3], cards[2]]).jpeg({ quality: 88 }).toFile('docs/img/share.jpg');
}
