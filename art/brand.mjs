// App icon and link preview.
import { CARDS, INK, cardSVG } from './cards.mjs';
export default async function brand(sharp) {
  const rays = Array.from({ length: 24 }, (_, i) => { const a = i / 24 * 6.2832, b = a + .1309; return `<path d="M256 256L${256 + 500 * Math.cos(a)} ${256 + 500 * Math.sin(a)}L${256 + 500 * Math.cos(b)} ${256 + 500 * Math.sin(b)}Z" fill="#0F6470"/>`; }).join('');
  const star = (x, y, r, f) => `<path d="M${x} ${y - r}Q${x + r * .15} ${y - r * .15} ${x + r} ${y}Q${x + r * .15} ${y + r * .15} ${x} ${y + r}Q${x - r * .15} ${y + r * .15} ${x - r} ${y}Q${x - r * .15} ${y - r * .15} ${x} ${y - r}Z" fill="${f}"/>`;
  const cardAt = (x, y, rot, bg) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-72" y="-96" width="144" height="192" rx="18" fill="${INK.ink}" opacity=".35" transform="translate(6 12)"/><rect x="-72" y="-96" width="144" height="192" rx="18" fill="${INK.cream}"/><rect x="-59" y="-83" width="118" height="166" rx="10" fill="${bg}"/>${star(0, 0, 52, INK.gold)}</g>`;
  const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="${INK.petrol}"/>${rays}${cardAt(190, 262, -11, INK.coral)}${cardAt(322, 252, 11, INK.coral)}</svg>`;
  for (const s of [180, 192, 512]) await sharp(Buffer.from(icon), { density: 144 }).resize(s, s).png().toFile(`docs/img/icon-${s}.png`);
  const pick = [14, 24, 1, 5, 19], W = 1200, H = 630;
  const bg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630"><rect width="1200" height="630" fill="${INK.petrol}"/>${Array.from({ length: 24 }, (_, i) => { const a = i / 24 * 6.2832, b = a + .1309; return `<path d="M600 330L${600 + 900 * Math.cos(a)} ${330 + 900 * Math.sin(a)}L${600 + 900 * Math.cos(b)} ${330 + 900 * Math.sin(b)}Z" fill="#0F6470"/>`; }).join('')}</svg>`;
  const cards = await Promise.all(pick.map(async (id, i) => { const k = i - 2, img = await sharp(Buffer.from(cardSVG(CARDS.find((c) => c.id === id))), { density: 144 }).resize(255).png().toBuffer(); const r = await sharp(img).rotate(k * 7, { background: '#0000' }).png().toBuffer({ resolveWithObject: true }); return { input: r.data, left: Math.round(600 + k * 205 - r.info.width / 2), top: Math.round(315 + k * k * 16 - 20 - r.info.height / 2) }; }));
  await sharp(Buffer.from(bg)).composite([cards[0], cards[4], cards[1], cards[3], cards[2]]).jpeg({ quality: 88 }).toFile('docs/img/share.jpg');
}
