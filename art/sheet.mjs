import sharp from 'sharp'; import { CARDS, cardSVG, BACKS } from './cards.mjs';
const night = process.argv[2] === 'n', w = 180, h = 240, cols = 8;
const list = process.argv[2] === 'b' ? BACKS.map((b) => b.svg()) : CARDS.map((c) => cardSVG(c, night));
const comp = await Promise.all(list.map(async (svg, i) => ({ input: await sharp(Buffer.from(svg), { density: 72 }).resize(w, h).png().toBuffer(), left: (i % cols) * (w + 10) + 10, top: Math.floor(i / cols) * (h + 10) + 10 })));
await sharp({ create: { width: cols * (w + 10) + 10, height: 3 * (h + 10) + 10, channels: 3, background: '#0b3b42' } }).composite(comp).png().toFile(process.argv[3] || '/tmp/sheet.png');
