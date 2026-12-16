// Checks for the generated search pages. Run: node tools/seo-pages/test.mjs
import {readFileSync, readdirSync, statSync, existsSync, mkdtempSync, cpSync, rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join, dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {formulas} from '../../projects/the-velvet-desk/public/guides/calc.mjs';
import {tools} from './data.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const project = resolve(here, '../../projects/the-velvet-desk');
const pub = join(project, 'public');
let failures = 0;
const check = (name, fn) => { try { fn(); } catch (e) { failures++; console.error('FAIL ' + name + ': ' + e.message); } };

// 1. Formulas give the same answers as the full tools (figures from the Dec 16 tool tests).
check('paint matches Coat & Co.', () => assert.equal(formulas.paint({length: 12, width: 10, height: 8, openings: 40}).gallons, 2));
check('paint 12x12 FAQ answer', () => assert.deepEqual(formulas.paint({length: 12, width: 12, height: 8, openings: 40}), {area: 344, gallons: 3}));
check('floor matches Floorline', () => { const r = formulas.floor({area: 675, waste: 10, box: 24, price: 48}); assert.equal(r.boxes, 31); assert.equal(r.cost, 1488); });
check('food matches Platewise', () => assert.equal(formulas.food({batch: 8.25, portions: 4, target: 30}).price, 6.88));
check('food current cost', () => assert.equal(Math.round(formulas.food({batch: 8.25, portions: 4, target: 30, menu: 12}).current * 100) / 100, 17.19));
check('fees match Ratecheck', () => { const r = formulas.fees({sales: 50000, fees: 1450, transactions: 1000, rate: 2.6, per: .1, monthly: 10}); assert.equal(r.effective.toFixed(3), '2.900'); assert.equal(r.quoted, 1410); assert.equal(r.difference, 40); });
check('fees without quote', () => assert.equal(formulas.fees({sales: 1000, fees: 30}).quoted, null));
check('cleaning matches Sweepquote', () => assert.equal(formulas.cleaning({hours: 7, wage: 24, supplies: 21, margin: 35}).price, 295));
check('order rounds up', () => assert.equal(formulas.order({count: 12, spare: 5, price: 35}).qty, 13));
check('bad input throws', () => assert.throws(() => formulas.paint({length: 1, width: 1, height: 1, openings: 100})));

// 2. Every generated page: links resolve, markup parses, titles and descriptions are sane.
const siteFile = p => { // site path -> file on disk (public/ or a Vite page in the project root)
  const clean = p.split(/[?#]/)[0];
  const rel = clean.endsWith('/') ? clean + 'index.html' : clean;
  return [join(pub, rel), join(project, rel)].find(f => existsSync(f) && statSync(f).isFile());
};
const walk = d => readdirSync(d).flatMap(f => statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]);
const pages = ['guides', 'alternatives', 'embed'].flatMap(d => walk(join(pub, d))).filter(f => f.endsWith('.html'));
const seen = {title: new Map(), description: new Map()};
for (const f of walk(join(pub, 'tools')).filter(f => f.endsWith('index.html'))) {
  const h = readFileSync(f, 'utf8');
  seen.title.set((h.match(/<title>([^<]*)/) || [])[1], f);
}
check('page count', () => assert.equal(pages.length, 24 + 6 + 6 + 3));
for (const f of pages) {
  const html = readFileSync(f, 'utf8'), site = '/' + f.slice(pub.length + 1).replace(/index\.html$/, '');
  check(site + ' structure', () => {
    for (const tag of ['main', 'section', 'div', 'details', 'nav', 'table', 'a', 'p', 'h1', 'h2', 'ol', 'li', 'header', 'footer'])
      assert.equal((html.match(new RegExp('<' + tag + '[ >]', 'g')) || []).length, (html.match(new RegExp('</' + tag + '>', 'g')) || []).length, tag + ' tags unbalanced');
    assert.equal((html.match(/<h1[ >]/g) || []).length, 1, 'one h1');
    assert.match(html, /<link rel="canonical" href="https:\/\/thevelvetdesk\.org\//);
  });
  check(site + ' title and description', () => {
    const title = html.match(/<title>([^<]*)<\/title>/)[1], desc = html.match(/<meta name="description" content="([^"]*)"/)[1];
    if (!f.includes('/embed/') || site === '/embed/') {
      assert.ok(title.length <= 90, 'title ' + title.length + ' chars');
      assert.ok(desc.length >= 70 && desc.length <= 165, 'description ' + desc.length + ' chars');
      for (const [k, v] of [['title', title], ['description', desc]]) { assert.ok(!seen[k].has(v), k + ' duplicates ' + seen[k].get(v)); seen[k].set(v, f); }
    }
  });
  check(site + ' json-ld', () => {
    for (const [, body] of html.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g)) {
      const o = JSON.parse(body); assert.equal(o['@context'], 'https://schema.org');
      if (o['@type'] === 'FAQPage') assert.ok(o.mainEntity.length >= 2);
    }
  });
  check(site + ' links', () => {
    for (const [, url] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      if (/^(https?:|data:|mailto:)/.test(url)) { if (url.startsWith('https://thevelvetdesk.org/')) assert.ok(siteFile(url.slice(25)), 'missing ' + url); continue; }
      if (url.startsWith('#')) { assert.ok(html.includes('id="' + url.slice(1) + '"'), 'missing anchor ' + url); continue; }
      const target = new URL(url, 'https://x' + site).pathname;
      assert.ok(siteFile(target), 'broken link ' + url + ' -> ' + target);
    }
  });
}

// 3. Tool campaign labels exist where the pages send them.
for (const [k, t] of Object.entries(tools)) check(k + ' tag support', () => {
  const file = {electrical: 'electrical-takeoff/app.mjs', plumbing: 'trade-count/app.mjs', hvac: 'trade-count/app.mjs', sprinkler: 'trade-count/app.mjs'}[k] || 'workshop/delivery.mjs';
  const src = readFileSync(join(pub, 'tools', file), 'utf8');
  if (t.tag) assert.ok(src.includes("'#from-guide':'guide'") && src.includes("'#from-compare':'compare'"), file);
});

// 4. Build-time head markup on a copy of the pages.
check('head injection', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'vd-seo-'));
  try {
    cpSync(pub, tmp, {recursive: true});
    cpSync(join(project, 'index.html'), join(tmp, 'index.html'));
    cpSync(join(project, 'products'), join(tmp, 'products'), {recursive: true});
    execFileSync('node', [join(here, 'head.mjs'), tmp]);
    execFileSync('node', [join(here, 'head.mjs'), tmp]); // second run must not duplicate
    for (const t of Object.values(tools)) {
      const h = readFileSync(join(tmp, t.path, 'index.html'), 'utf8');
      const blocks = [...h.matchAll(/<script type="application\/ld\+json"[^>]*>([^<]*)<\/script>/g)].map(m => JSON.parse(m[1]));
      const product = blocks.find(b => b['@type'] === 'Product');
      if (t.name === 'Sweepquote') { assert.ok(!product, 'Sweepquote keeps its own markup'); continue; }
      assert.ok(product, 'no Product on ' + t.path);
      const offers = [].concat(product.offers);
      assert.deepEqual(offers.map(o => Number(o.price)), t.offers.map(o => o[0]), t.path + ' prices');
      assert.equal((h.match(/data-vd-seo/g) || []).length, 2, 'injected once on ' + t.path);
      assert.equal((h.match(/property="og:title"/g) || []).length, 1, 'one og:title on ' + t.path);
    }
    const home = readFileSync(join(tmp, 'index.html'), 'utf8');
    assert.ok(home.includes('"@type":"Organization"'));
  } finally { rmSync(tmp, {recursive: true, force: true}); }
});

console.log(failures ? failures + ' check(s) failed' : 'All checks passed (' + pages.length + ' pages)');
process.exit(failures ? 1 : 0);
