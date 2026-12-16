// Runs after `vite build` (see the root package.json postbuild script).
// Adds search markup to the built tool pages, the products page and the home page
// in dist/, so the hand-written source pages stay untouched:
//   - Product + Offer with the real prices from data.mjs, and a breadcrumb,
//     unless the page already has its own structured data
//   - Open Graph and Twitter tags where a page has none
//   - Organization + WebSite on the home page, ItemList on the products page
// Safe to run twice: pages already marked with data-vd-seo are skipped.
import {readFileSync, writeFileSync, existsSync} from 'node:fs';
import {SITE, tools} from './data.mjs';

const DIST = new URL(process.argv[2] ? 'file://' + process.argv[2].replace(/\/?$/, '/') : '../../projects/the-velvet-desk/dist/', import.meta.url);
const SOCIAL = SITE + '/media/velvet-desk-social-2026.jpg';
const ld = o => '<script type="application/ld+json" data-vd-seo>' + JSON.stringify(o).replace(/</g, '\\u003c') + '</script>';
const attr = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const unescape = s => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');

function inject(rel, blocks) {
  const file = new URL(rel, DIST);
  if (!existsSync(file)) return console.warn('seo-head: missing ' + rel);
  let html = readFileSync(file, 'utf8');
  if (html.includes('data-vd-seo')) return;
  const title = unescape((html.match(/<title>([^<]*)<\/title>/) || [])[1] || '');
  const description = unescape((html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '');
  const url = (html.match(/<link rel="canonical" href="([^"]*)"/) || [])[1] || SITE + '/' + rel.replace(/index\.html$/, '');
  const hasLd = html.includes('application/ld+json');
  let add = blocks({title, description, url, hasLd}).map(ld).join('');
  if (!/property="og:title"/.test(html))
    add += `<meta property="og:type" content="website"><meta property="og:site_name" content="The Velvet Desk"><meta property="og:title" content="${attr(title)}"><meta property="og:description" content="${attr(description)}"><meta property="og:url" content="${attr(url)}"><meta property="og:image" content="${SOCIAL}"><meta name="twitter:card" content="summary_large_image">`;
  if (!html.includes('</head>')) return console.warn('seo-head: no </head> in ' + rel);
  html = html.replace('</head>', add + '</head>');
  writeFileSync(file, html);
}

const seller = {'@type': 'Organization', name: 'The Velvet Desk', url: SITE + '/'};

for (const t of Object.values(tools)) {
  inject(t.path.slice(1) + 'index.html', ({description, url, hasLd}) => {
    if (hasLd) return []; // The page already carries its own product markup (Sweepquote).
    const offers = t.offers.map(([price, name]) => ({'@type': 'Offer', name, price: price.toFixed(2), priceCurrency: 'USD', availability: 'https://schema.org/InStock', url, seller}));
    return [
      {'@context': 'https://schema.org', '@type': 'Product', name: t.name, description: description || t.pitch, category: t.category, url,
        image: SOCIAL, brand: {'@type': 'Brand', name: 'The Velvet Desk'}, offers: offers.length === 1 ? offers[0] : offers},
      {'@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
        {'@type': 'ListItem', position: 1, name: 'All tools', item: SITE + '/products/'},
        {'@type': 'ListItem', position: 2, name: t.name, item: url}]}
    ];
  });
}

inject('products/index.html', () => [{'@context': 'https://schema.org', '@type': 'ItemList', name: 'Tools from The Velvet Desk',
  itemListElement: Object.values(tools).map((t, i) => ({'@type': 'ListItem', position: i + 1, name: t.name, url: SITE + t.path}))}]);

inject('index.html', ({description}) => [
  {'@context': 'https://schema.org', '@type': 'Organization', name: 'The Velvet Desk', url: SITE + '/', email: 'velvetdesk@dotmail.com', description},
  {'@context': 'https://schema.org', '@type': 'WebSite', name: 'The Velvet Desk', url: SITE + '/'}
]);
