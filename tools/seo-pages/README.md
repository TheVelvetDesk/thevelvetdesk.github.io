# Search pages

Pages built to bring search traffic to the tools without outreach.

- `/guides/` and `/guides/<slug>/`: one page per search people type, each with a free calculator or a link into the tool's free preview.
- `/alternatives/<slug>/`: honest comparisons with paid products. Every fact about another product cites its own pricing page and the date it was checked.
- `/embed/` and `/embed/<id>/`: free calculators other sites can paste in, with a credit link back. The frames are `noindex`.
- `/sitemap-guides.xml` (listed in `robots.txt`) and `/llms.txt`.

## Edit

1. Change copy in `data.mjs`. Calculator formulas live in `projects/the-velvet-desk/public/guides/calc.mjs` and must match the full tools.
2. Run `node tools/seo-pages/build.mjs` from the repository root. It rewrites the generated files under `projects/the-velvet-desk/public/`.
3. Run `node tools/seo-pages/test.mjs`. It checks the formulas against the tools, every link, the structured data and the build-time markup.
4. Commit the data change and the generated pages together.

When a tool's price changes, update `tools` in `data.mjs` as well as the tool, then rebuild.

## Build-time markup

`head.mjs` runs after `vite build` (root `postbuild`). It adds Product and Offer markup with the prices from `data.mjs`, a breadcrumb and Open Graph tags to the built tool pages, an ItemList to the products page and Organization markup to the home page. The source pages are not changed.

## Measuring

Links from guides and comparisons into the tools add `#from-guide` or `#from-compare`. Tools that read campaign labels pass them to Stripe as `utm_campaign=template_guide` or `template_compare`, so sales from these pages show in Stripe. Search Console shows impressions and clicks per page.
