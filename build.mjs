import { build } from 'esbuild'; import sharp from 'sharp'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
import { CARDS, BACKS, INK, cardSVG } from './art/cards.mjs';
const req = createRequire(import.meta.url), lab = process.argv.includes('--lab'), artToo = process.argv.includes('--art') || !fs.existsSync('docs/img/peak.webp');
const NIGHT = new Set([1, 2, 6, 8, 9, 10, 12, 13, 14, 15, 16, 19, 20, 21, 22, 24]);
const webp = (svg, w, out, q = 86) => sharp(Buffer.from(svg), { density: 72 * w / 300 * 1.5 }).resize(w).webp({ quality: q, smartSubsample: true }).toFile(out);
const fdir = (p) => path.join(path.dirname(req.resolve(p + '/package.json')), 'files');
fs.mkdirSync('docs/img/xl', { recursive: true }); fs.mkdirSync('docs/fonts', { recursive: true });
fs.copyFileSync(fdir('@fontsource/bungee') + '/bungee-latin-400-normal.woff2', 'docs/fonts/bungee.woff2');
fs.copyFileSync(fdir('@fontsource-variable/dm-sans') + '/dm-sans-latin-wght-normal.woff2', 'docs/fonts/dmsans.woff2');
if (artToo) {
  for (const c of CARDS) { await webp(cardSVG(c), 360, `docs/img/${c.key}.webp`); await webp(cardSVG(c), 720, `docs/img/xl/${c.key}.webp`, 84); if (NIGHT.has(c.id)) await webp(cardSVG(c, true), 360, `docs/img/${c.key}-n.webp`); }
  for (const b of BACKS) await webp(b.svg(), 360, `docs/img/back-${b.id}.webp`);
  await import('./art/brand.mjs').then((m) => m.default(sharp));
}
const stamp = Date.now().toString(36);
const make = async (out, LAB) => {
  fs.mkdirSync(out, { recursive: true });
  await build({ entryPoints: ['src/js/main.js'], bundle: true, minify: true, format: 'esm', target: 'es2021', outfile: out + '/game.js', define: { __LAB__: String(LAB) } });
  await build({ entryPoints: ['src/style.css'], minify: true, outfile: out + '/style.css', external: ['*.woff2'], bundle: true });
  let h = fs.readFileSync('src/index.html', 'utf8').replace('href="style.css"', `href="style.css?${stamp}"`).replace('src="game.js"', `src="game.js?${stamp}"`);
  if (LAB) h = h.replace('<head>', `<head><base href="../"><meta name="robots" content="noindex">`).replace('style.css?', 'lab/style.css?').replace('game.js?', 'lab/game.js?');
  fs.writeFileSync(out + '/index.html', h);
  if (LAB) fs.writeFileSync(out + '/style.css', fs.readFileSync(out + '/style.css', 'utf8').replaceAll('url(fonts/', 'url(../fonts/'));
};
fs.rmSync('docs/lab', { recursive: true, force: true }); await make('docs', false); if (lab) { await make('docs/lab', true); fs.writeFileSync('docs/lab/phone.html', `<!doctype html><meta name=robots content=noindex><title>phone bench</title><style>body{margin:0;background:#222;display:flex;gap:12px}iframe{border:0;background:#000;flex:none}</style><body><script>const q=new URLSearchParams(location.search),[w,h]=(q.get('s')||'390x800').split('x');for(const u of q.getAll('u')){const f=document.createElement('iframe');f.width=w;f.ariaHidden='true';f.height=h;f.src='./?v='+q.get('v')+'&'+u.replaceAll('~','&');document.body.append(f)}</script>`); }
const files = ['./', `game.js?${stamp}`, `style.css?${stamp}`, 'fonts/bungee.woff2', 'fonts/dmsans.woff2', ...fs.readdirSync('docs/img').filter((f) => f.endsWith('.webp')).map((f) => 'img/' + f)];
fs.writeFileSync('docs/sw.js', fs.readFileSync('src/sw.js', 'utf8').replace('__STAMP__', stamp).replace('__FILES__', JSON.stringify(files)));
fs.writeFileSync('docs/.nojekyll', ''); fs.writeFileSync('docs/CNAME', 'memory.medalkatz.com\n');
fs.writeFileSync('docs/manifest.webmanifest', JSON.stringify({ name: 'Memory Match: Grand Tour', short_name: 'Memory Match', start_url: './', display: 'standalone', orientation: 'portrait', background_color: INK.petrol, theme_color: INK.petrol, icons: [192, 512].map((s) => ({ src: `img/icon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png', purpose: 'any maskable' })) }));
console.log('built', lab ? 'with lab' : '');
