// node build.mjs : src/ becomes public/.  The light and the fur in public/light are worked out beforehand (see bake/) and are not touched here.
import { build } from 'esbuild'; import fs from 'fs'; import { createHash } from 'crypto';
const HERE = new URL('.', import.meta.url).pathname; process.chdir(HERE);
const own = { name: 'three-outside', setup(b) { b.onResolve({ filter: /^three$/ }, () => ({ path: 'three', namespace: 'g' })); b.onLoad({ filter: /.*/, namespace: 'g' }, () => ({ contents: 'module.exports = window.THREE;', loader: 'js' })); } };
await build({ stdin: { contents: "export * from 'three';", resolveDir: HERE }, bundle: true, minify: true, format: 'iife', globalName: 'THREE', outfile: 'public/three.js', legalComments: 'inline', logLevel: 'warning' });
await build({ entryPoints: ['src/app.js'], bundle: true, minify: true, format: 'iife', charset: 'utf8', outfile: 'public/world.js', plugins: [own], logLevel: 'warning' });
fs.copyFileSync('src/load.js', 'public/load.js');
// each file is asked for by its contents, so it can be kept for a year and still never be out of date
const VER = {}; for (const f of ['three.js', 'world.js', 'load.js', 'film.mp4', ...fs.readdirSync('public/light').filter(f => f.endsWith('.js')).map(f => 'light/' + f)]) if (fs.existsSync('public/' + f)) VER[f] = createHash('sha256').update(fs.readFileSync('public/' + f)).digest('hex').slice(0, 10);
const site = (process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL : 'http://localhost:4000')).replace(/\/$/, ''), b64 = k => fs.readFileSync(`fonts/fr-${k}.woff2`).toString('base64');
const title = 'What the Cat Knows', about = 'Christmas Eve, about a foot off the floor. A star is dying on top of the tree, and only the cat knows where it belongs. Walk him round the house, pet him, look through his eyes, or let him lead.';
const head = `<meta name="description" content="${about}">
<link rel="canonical" href="${site}/">
<link rel="icon" href="icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="icon-180.png">
<link rel="manifest" href="cat.webmanifest">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="The Cat">
<meta property="og:type" content="website">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${about}">
<meta property="og:url" content="${site}/">
<meta property="og:image" content="${site}/share.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="A big fluffy orange cat asleep at a snowy window, a candle beside him">
<meta name="twitter:card" content="summary_large_image">
<link rel="preload" as="script" href="three.js?v=${VER['three.js']}">
<link rel="preload" as="script" href="light/house.js?v=${VER['light/house.js']}">
<link rel="preload" as="script" href="light/cat.js?v=${VER['light/cat.js']}">
<link rel="preload" as="script" href="world.js?v=${VER['world.js']}">
<script>window.VER=${JSON.stringify(VER)}</script>`;
let html = fs.readFileSync('src/page.html', 'utf8').replace('{{N}}', b64('normal')).replace('{{I}}', b64('italic')).replace(/(\d\.\d)00\b/g, '$1').replace(/<!--film-->([\s\S]*?)<!--\/film-->/g, fs.existsSync('public/film.mp4') ? '$1' : '').replace(/<meta name="claude:search"[^>]*>\n?/, '');
html = html.replace('<title>', head + '\n<title>').replace('src="load.js"', `src="load.js?v=${VER['load.js']}"`); fs.writeFileSync('public/index.html', html);
console.log(Object.keys(VER).map(f => `${f} ${Math.round(fs.statSync('public/' + f).size / 1024)} KB`).join('\n'), '\n' + site);
