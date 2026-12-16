// Builds the photo tool pages: node tools/photo-pages/build.mjs
import {writeFileSync, mkdirSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {tools} from './data.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '../../projects/the-velvet-desk/public/tools');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const json = o => JSON.stringify(o).replace(/</g, '\\u003c');

function cover(t) {
  const size = t.glyph.length > 3 ? 30 : t.glyph.length > 2 ? 38 : t.glyph.length > 1 ? 50 : 70;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="310" height="234" viewBox="0 0 310 234"><rect width="310" height="234" fill="${t.ink}"/>`
    + `<rect x="38" y="44" width="176" height="146" rx="18" fill="none" stroke="${t.accent}" stroke-width="5"/>`
    + `<rect x="98" y="30" width="56" height="20" rx="6" fill="${t.accent}"/>`
    + `<circle cx="126" cy="117" r="42" fill="none" stroke="#ffffff" stroke-width="5"/><circle cx="126" cy="117" r="18" fill="${t.accent}"/>`
    + `<g transform="translate(232 150)"><circle r="52" fill="${t.accent}"/><text text-anchor="middle" y="${Math.round(size * 0.35)}" font-family="Georgia" font-size="${size}" fill="${t.ink}">${esc(t.glyph)}</text></g></svg>\n`;
}

function page(t) {
  const cfg = {
    disclaimer: t.disclaimer, working: t.working, rowName: t.rowName, fakeValue: t.fakeValue, fakeRow: t.fakeRow,
    rowLinks: Boolean(t.rowLinks), searchLinks: Boolean(t.searchLinks),
    exampleNote: 'Example result from a sample photo. Your scan gives one for your own photo.',
    empty: 'Add a photo to start. The free preview shows what it found; the full result unlocks for $2.'
  };
  const desc = t.pitch + ' Free preview · $2 per scan.';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><meta name="theme-color" content="${t.ink}">
<title>${esc(t.seo)} | ${esc(t.brand)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="https://thevelvetdesk.org/tools/${t.slug}/"><link rel="icon" href="cover.svg"><link rel="stylesheet" href="../workshop/base.css"><link rel="stylesheet" href="../photo/scan.css">
<script type="module">import {init} from '../photo/scan.mjs'; init(${json(cfg)});</script></head>
<body data-photo-tool="${t.key}" data-slug="${t.slug}" style="--ink:${t.ink};--accent:${t.accent};--bg:${t.bg}">
<header><b><span class="mark">${esc(t.brand[0])}</span> ${esc(t.brand)}</b><a href="/products/#photo-tools">All tools ↗</a></header>
<main><section class="hero"><div><small>${esc(t.eyebrow)}</small><h1>${esc(t.title)}</h1><p>${esc(t.pitch)}</p><div class="row"><a class="cta" href="#workspace">Add a photo ↓</a><button id="example">See an example</button></div></div><img src="cover.svg" width="310" height="234" alt=""></section>
<div class="strip"><span>Free preview · $2 per scan</span><span>Estimates, not guarantees</span><span>Photos aren't stored</span></div>
<section id="workspace"><article><p class="soon" id="soon" hidden><b>Launching soon.</b>Scanning opens soon. Tap “See an example” to see what you'll get.</p>
<label class="drop" id="drop"><input type="file" id="pick" accept="image/*"><span id="drop-text"><b>Take or choose a photo</b><br><span class="fine">${esc(t.tip)}</span></span><img id="shot" alt="Your photo" hidden></label>
<div class="row" style="margin-top:14px"><button class="primary" id="go" disabled>Scan photo</button><button id="reset" hidden>Use another photo</button></div></article>
<div id="panel"><aside><small id="stage">Result</small><div id="result" aria-live="polite"></div><div id="actions"></div><p id="error" role="alert"></p></aside></div></section>
<details id="guide"><summary>How it works</summary><p>Your photo is shrunk on your device, then sent to an AI service that reads it and returns the result. We don't keep your photo.</p><p>Every scan shows a free preview of what it found. The full result costs $2, or there's a monthly plan of 100 scans for $9.99 a month. If the photo can't be read, you aren't charged.</p><p>${esc(t.disclaimer)}</p></details>
<script type="application/json" id="example-data">${json(t.example)}</script>
<noscript>Enable JavaScript to scan photos.</noscript></main><footer><a href="/">The Velvet Desk</a><span class="legal"><a href="/privacy/">Privacy</a> · <a href="/terms/">Terms</a> · <a href="/refunds/">Refunds</a> · <a href="/#reach-out">Support ↗</a></span></footer></body></html>
`;
}

for (const t of tools) {
  const dir = join(out, t.slug);
  mkdirSync(dir, {recursive: true});
  writeFileSync(join(dir, 'index.html'), page(t));
  writeFileSync(join(dir, 'cover.svg'), cover(t));
}
console.log('built', tools.length, 'photo tool pages');
