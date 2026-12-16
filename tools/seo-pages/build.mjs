// Writes the search guides, comparison pages, embeddable calculators, a sitemap
// for them and llms.txt into projects/the-velvet-desk/public/.
// Run from the repository root after editing data.mjs:  node tools/seo-pages/build.mjs
// The output is committed, so the site build does not depend on this script.
import {mkdirSync, writeFileSync} from 'node:fs';
import {SITE, CHECKED, tools, guides, alternatives, embeds} from './data.mjs';
import {calculators} from '../../projects/the-velvet-desk/public/guides/calc.mjs';

const ROOT = new URL('../../projects/the-velvet-desk/public/', import.meta.url);
const LASTMOD = '2026-12-16';
const SOCIAL = SITE + '/media/velvet-desk-social-2026.jpg';
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);
const json = o => '<script type="application/ld+json">' + JSON.stringify(o).replace(/</g, '\\u003c') + '</script>';
const write = (path, html) => {
  const url = new URL(path, ROOT);
  mkdirSync(new URL('./', url), {recursive: true});
  writeFileSync(url, html);
};
const bySlug = Object.fromEntries(guides.map(g => [g.slug, g]));

// Link from a page at depth 2 (e.g. /guides/x/) to a tool, carrying the campaign label where the tool reads it.
const toolHref = (key, label, sample = false) => {
  const t = tools[key];
  return '../..' + t.path + (sample && t.sample ? '?sample' : '') + (t.tag ? '#from-' + label : '');
};

function head({title, description, path, type = 'article', noindex = false, css, ld = []}) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${SITE + path}">${noindex ? '\n<meta name="robots" content="noindex">' : ''}
<meta property="og:type" content="${type}"><meta property="og:site_name" content="The Velvet Desk"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${SITE + path}"><meta property="og:image" content="${SOCIAL}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='16' fill='%23150a0e'/%3E%3Cpath d='M13 18h38L36 47h-8L13 18Z' fill='%23f2dfc4'/%3E%3C/svg%3E">
<link rel="stylesheet" href="${css}">
${ld.map(json).join('\n')}
</head>`;
}

const bodyOpen = ([ink, accent, bg], cls = '') => `<body${cls ? ' class="' + cls + '"' : ''} style="--ink:${ink};--accent:${accent};--bg:${bg}">`;
const top = up => `<div class="wrap"><header class="top"><b>The Velvet Desk</b><nav><a href="${up}guides/">Guides</a><a href="${up}products/">All tools ↗</a></nav></header>`;
const foot = up => `<footer class="foot"><a href="${up}">The Velvet Desk</a><span><a href="${up}privacy/">Privacy</a> · <a href="${up}terms/">Terms</a> · <a href="${up}refunds/">Refunds</a> · <a href="${up}#reach-out">Support ↗</a></span></footer></div>`;
const crumbs = (items) => ({'@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([name, path], i) => ({'@type': 'ListItem', position: i + 1, name, item: SITE + path}))});

function guidePage(g) {
  const t = tools[g.tool], path = '/guides/' + g.slug + '/';
  const faqLd = {'@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: g.faq.map(([q, a]) => ({'@type': 'Question', name: q, acceptedAnswer: {'@type': 'Answer', text: a}}))};
  const panel = g.calc
    ? `<div class="panel"><h2>${esc(calculators[g.calc].title)}</h2><div data-calc="${g.calc}"></div></div>`
    : `<div class="panel tool-pitch"><h2>${esc(t.name)}</h2><p>${esc(t.pitch)}</p><p class="source">${esc(t.price)}</p><a class="cta" href="${toolHref(g.tool, 'guide')}">Try ${esc(t.name)} free</a></div>`;
  const section = s => `<div><h2>${esc(s.h)}</h2>${s.steps ? '<ol class="steps">' + s.steps.map(x => '<li>' + esc(x) + '</li>').join('') + '</ol>' : ''}${(s.p || []).map(x => '<p>' + esc(x) + '</p>').join('')}</div>`;
  const alts = alternatives.filter(a => a.tools.includes(g.tool));
  const related = [...g.related.map(s => [bySlug[s].h1, '../' + s + '/']), ...alts.map(a => [a.other + ' alternative', '../../alternatives/' + a.slug + '/']), [t.name + ' ↗', toolHref(g.tool, 'guide')]];
  return head({title: g.title + ' | The Velvet Desk', description: g.description, path, css: '../guides.css',
    ld: [crumbs([['Guides', '/guides/'], [g.h1, path]]), faqLd]}) + `
${bodyOpen(t.colors)}
${top('../../')}
<main>
<p class="crumbs"><a href="../">Guides</a> / ${esc(t.category)}</p>
<section class="hero"><div><small>${esc(g.eyebrow)}</small><h1>${esc(g.h1)}</h1><p class="lede">${esc(g.lede)}</p>
<div class="cta-row"><a class="cta" href="${toolHref(g.tool, 'guide')}">Open ${esc(t.name)} free</a>${t.sample ? `<a class="cta ghost" href="${toolHref(g.tool, 'guide', true)}">See a worked example</a>` : ''}</div>
<p class="price">${esc(t.price)}</p></div>
${panel}</section>
<section class="cols">${g.sections.map(section).join('')}</section>
<section class="faq"><h2>Questions</h2>${g.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</section>
<section><h2>Related</h2><nav class="related" aria-label="Related pages">${related.map(([n, h]) => `<a href="${h}">${esc(n)}</a>`).join('')}</nav></section>
</main>
${foot('../../')}
${g.calc ? '<script type="module" src="../calc.mjs"></script>' : ''}
</body></html>
`;
}

function altPage(a) {
  const path = '/alternatives/' + a.slug + '/', main = tools[a.tools[0]];
  return head({title: a.title + ' | The Velvet Desk', description: a.description, path, css: '../../guides/guides.css',
    ld: [crumbs([['Guides', '/guides/'], [a.h1, path]])]}) + `
${bodyOpen(main.colors)}
${top('../../')}
<main>
<p class="crumbs"><a href="../../guides/">Guides</a> / Comparisons</p>
<section class="hero"><div><small>${esc(a.other)} alternative</small><h1>${esc(a.h1)}</h1><p class="lede">${esc(a.lede)}</p>
<div class="cta-row"><a class="cta" href="${toolHref(a.tools[0], 'compare')}">Try ${esc(main.name)} free</a></div><p class="price">${esc(main.price)}</p></div>
<div class="panel"><h2>Which fits you</h2><p>${esc(a.when)}</p></div></section>
<section><h2>${esc(a.other)} and The Velvet Desk, side by side</h2>
<div class="scroll"><table class="compare"><thead><tr><th scope="col"></th><th scope="col">${esc(a.other)}</th><th scope="col">The Velvet Desk</th></tr></thead><tbody>
${a.rows.map(r => '<tr>' + r.map(c => '<td>' + esc(c) + '</td>').join('') + '</tr>').join('\n')}
</tbody></table></div>
<p class="source">${esc(a.other)} details are from ${a.sources.map(([n, u]) => `<a href="${esc(u)}" rel="nofollow noopener" target="_blank">${esc(n)}</a>`).join(' and ')}, checked ${CHECKED}. Prices change, so check their site before you decide. ${esc(a.other)} is a trademark of its owner. The Velvet Desk is not affiliated with it.</p></section>
<section><h2>Our tools for this job</h2><div class="cards">${a.tools.map(k => `<a href="${toolHref(k, 'compare')}"><b>${esc(tools[k].name)}</b>${esc(tools[k].pitch)}<br><span class="source">${esc(tools[k].price)}</span></a>`).join('')}</div></section>
</main>
${foot('../../')}
</body></html>
`;
}

function embedPage(e) {
  const c = calculators[e.id], g = bySlug[e.guide], t = tools[g.tool];
  return head({title: e.name + ' | The Velvet Desk', description: c.note, path: '/embed/' + e.id + '/', type: 'website', noindex: true, css: '../../guides/guides.css'}) + `
${bodyOpen(t.colors, 'embed')}
<div class="box"><h1>${esc(e.name)}</h1><div data-calc="${e.id}"></div>
<p class="powered"><span>Free calculator</span><a href="${SITE}/guides/${g.slug}/" target="_blank" rel="noopener">Powered by The Velvet Desk ↗</a></p></div>
<script type="module" src="../../guides/calc.mjs"></script>
</body></html>
`;
}

const snippet = e => `<iframe src="${SITE}/embed/${e.id}/" title="${e.name}" width="100%" height="${e.height}" style="border:0;max-width:560px" loading="lazy"></iframe>
<p style="font-size:13px">Free <a href="${SITE}/guides/${e.guide}/">${e.name.toLowerCase()}</a> by The Velvet Desk</p>`;

function embedIndex() {
  const path = '/embed/';
  return head({title: 'Free Calculators to Embed on Your Website | The Velvet Desk', description: 'Add a free paint, flooring, menu price, card fee, cleaning price or materials calculator to your site. Copy one snippet. No sign-up.', path, type: 'website', css: '../guides/guides.css',
    ld: [crumbs([['Guides', '/guides/'], ['Free calculators for your site', path]])]}) + `
${bodyOpen(['#581a31', '#f2d29d', '#faf7ef'])}
${top('../')}
<main>
<section class="hero"><div><small>Free widgets</small><h1>Free calculators for your website</h1><p class="lede">Give your readers a working calculator. Copy the snippet, paste it into any page that accepts HTML, and you are done. No sign-up and no cost.</p></div>
<div class="panel"><h2>How to add one</h2><ol class="steps"><li>Pick a calculator below.</li><li>Press Copy snippet.</li><li>Paste it into an HTML or embed block on your page.</li><li>Keep the credit line under the calculator.</li></ol></div></section>
${embeds.map(e => `<section><h2>${esc(e.name)}</h2><div class="cols"><div><iframe src="${e.id}/" title="${esc(e.name)}" width="100%" height="${e.height}" style="border:0;max-width:560px" loading="lazy"></iframe></div>
<div><p>${esc(calculators[e.id].note)}</p><pre id="s-${e.id}">${esc(snippet(e))}</pre><button class="copy" type="button" data-copy="s-${e.id}">Copy snippet</button></div></div></section>`).join('\n')}
<section class="faq"><h2>Questions</h2>
<details><summary>Is it free?</summary><p>Yes. The calculators are free to embed on any site. Please keep the credit line.</p></details>
<details><summary>Does it work on WordPress, Squarespace or Wix?</summary><p>Yes, wherever you can add an HTML, code or embed block.</p></details>
<details><summary>Do you collect what visitors type?</summary><p>No. The math runs in the visitor’s browser and nothing typed is sent anywhere.</p></details>
</section>
</main>
${foot('../')}
<script>document.querySelectorAll('[data-copy]').forEach(b=>b.onclick=async()=>{const t=document.getElementById(b.dataset.copy).textContent;try{await navigator.clipboard.writeText(t);b.textContent='Copied'}catch{b.textContent='Select the text and copy it'}setTimeout(()=>b.textContent='Copy snippet',2500)})</script>
</body></html>
`;
}

function hub() {
  const path = '/guides/', groups = {};
  for (const g of guides) (groups[tools[g.tool].category] ||= []).push(g);
  const items = [...guides.map(g => '/guides/' + g.slug + '/'), ...alternatives.map(a => '/alternatives/' + a.slug + '/')];
  return head({title: 'Guides for Contractors, Kitchens & Small Business | The Velvet Desk', description: 'Plain how-to guides for takeoffs, invoices, card fees, food cost, painting, cleaning and payroll, each with a free tool or calculator.', path, type: 'website', css: 'guides.css',
    ld: [{'@context': 'https://schema.org', '@type': 'ItemList', itemListElement: items.map((p, i) => ({'@type': 'ListItem', position: i + 1, url: SITE + p}))}]}) + `
${bodyOpen(['#581a31', '#f2d29d', '#faf7ef'])}
${top('../')}
<main>
<section class="hero"><div><small>Guides</small><h1>Get the number right, then get on with the job</h1><p class="lede">Short guides for the counts and prices small businesses work out every week. Each one has a free tool or calculator.</p>
<div class="cta-row"><a class="cta" href="../products/">See all tools</a><a class="cta ghost" href="../embed/">Calculators for your site</a></div></div>
<div class="panel"><h2>Jump to</h2><nav class="related">${Object.keys(groups).map(k => `<a href="#${k.toLowerCase().replace(/[^a-z]+/g, '-')}">${esc(k)}</a>`).join('')}<a href="#compare">Comparisons</a></nav></div></section>
${Object.entries(groups).map(([k, list]) => `<section id="${k.toLowerCase().replace(/[^a-z]+/g, '-')}"><h2>${esc(k)}</h2><div class="cards">${list.map(g => `<a href="${g.slug}/"><b>${esc(g.h1)}</b>${esc(g.description)}</a>`).join('')}</div></section>`).join('\n')}
<section id="compare"><h2>Comparisons</h2><div class="cards">${alternatives.map(a => `<a href="../alternatives/${a.slug}/"><b>${esc(a.h1)}</b>${esc(a.description)}</a>`).join('')}</div></section>
</main>
${foot('../')}
</body></html>
`;
}

function altIndex() {
  const path = '/alternatives/';
  return head({title: 'Alternatives to Paid Estimating & Finance Software | The Velvet Desk', description: 'How our pay-per-use tools compare with PlanSwift, Bluebeam, DocuClipper, Draftable, meez and PaintScout, with prices checked on their own pages.', path, type: 'website', css: '../guides/guides.css'}) + `
${bodyOpen(['#581a31', '#f2d29d', '#faf7ef'])}
${top('../')}
<main><section class="hero"><div><small>Comparisons</small><h1>When a smaller tool is enough</h1><p class="lede">Big platforms do a lot. If you need one job done a few times a month, paying per use can cost far less. Here is an honest side-by-side for each.</p></div></section>
<section><div class="cards">${alternatives.map(a => `<a href="${a.slug}/"><b>${esc(a.h1)}</b>${esc(a.description)}</a>`).join('')}</div></section></main>
${foot('../')}
</body></html>
`;
}

function sitemap() {
  const urls = ['/guides/', ...guides.map(g => '/guides/' + g.slug + '/'), '/alternatives/', ...alternatives.map(a => '/alternatives/' + a.slug + '/'), '/embed/'];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url><loc>${SITE + u}</loc><lastmod>${LASTMOD}</lastmod></url>`).join('\n')}
</urlset>
`;
}

function llms() {
  return `# The Velvet Desk

> Small, single-purpose web tools for contractors, restaurants and small businesses. Most run in the browser, offer a free preview, and charge once per report or project. Built by The Velvet Desk (${SITE}).

## Tools

${Object.values(tools).map(t => `- [${t.name}](${SITE + t.path}): ${t.pitch} Price: ${t.price}.`).join('\n')}

## Guides

${guides.map(g => `- [${g.h1}](${SITE}/guides/${g.slug}/): ${g.description}`).join('\n')}

## Comparisons

${alternatives.map(a => `- [${a.h1}](${SITE}/alternatives/${a.slug}/): ${a.description}`).join('\n')}

## Free calculators to embed

- [Embeddable calculators](${SITE}/embed/): paint, flooring boxes, menu price, card processing rate, cleaning price and materials order.

## Contact

- Support: velvetdesk@dotmail.com
- Policies: [Privacy](${SITE}/privacy/), [Terms](${SITE}/terms/), [Refunds](${SITE}/refunds/)
`;
}

for (const g of guides) write('guides/' + g.slug + '/index.html', guidePage(g));
for (const a of alternatives) write('alternatives/' + a.slug + '/index.html', altPage(a));
for (const e of embeds) write('embed/' + e.id + '/index.html', embedPage(e));
write('guides/index.html', hub());
write('alternatives/index.html', altIndex());
write('embed/index.html', embedIndex());
write('sitemap-guides.xml', sitemap());
write('llms.txt', llms());
console.log(`Wrote ${guides.length} guides, ${alternatives.length} comparisons, ${embeds.length} embeds, hubs, sitemap and llms.txt.`);
