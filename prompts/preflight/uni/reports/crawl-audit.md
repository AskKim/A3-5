# Crawl Audit | 2026-12-29T00:00:00Z | freebuff | main @ 234b35186

SCORE: 85/100
ISSUES: 1 (crit=0 high=1 med=0 low=0)
CRAWLER VIEW: text measured on dist/index.html via verify:indexability; 11 emitted pages pass 300+ chars / 7+ anchors
URL SPACE: sitemap=18 screens=27

## Verdict

Done — FLAG (flagged=1 unresolved=1). Static discoverability files, subpath build, site identity and indexability gates pass; the human-only Search Console / Bing verification and sitemap submission have no evidence.

## Inventory

- `public/robots.txt`: `Allow: /`, absolute `Sitemap: %SITE_URL%sitemap.xml`, `Disallow:` for `%SITE_BASE%assets/prompts-manifest.json`, `admin-quick-add-pack.json`, `build.json`, `hidden-omitted.json` (repeated for named AI crawler group).
- `public/sitemap.xml`: 18 `<loc>` entries, no localhost/preview host; 27 screens in `ROUTE_TITLES`.
- `public/404.html`: exists, carries `<meta name="robots" content="noindex">`, redirects to `%SITE_BASE%` with search/hash preserved.
- `index.html`: `<html lang="en-US">`, title, description, canonical `%SITE_URL%`; 2 JSON-LD blocks (`WebApplication`, `WebSite`) parse as valid JSON; description sentence agrees across meta/og/twitter/JSON-LD.
- **Phase B gates:** `npm run build -- --base="/A3-5/"` exit 0 and emitted `dist/robots.txt`, `dist/sitemap.xml`, `dist/404.html`; `npm run verify:site-identity -- --base="/A3-5/"` exit 0 — 11 canonicals, 11 sitemap URLs, robots.txt and 404 redirect agree on `https://askkim.github.io/A3-5/`; `npm run verify:indexability` exit 0 — 11 pages, 11 sitemap URLs, 300+ characters and 7+ anchors per page, structured data valid, no reachable artifact above 100 KB outside JS/CSS; root build restored afterwards.
- Search Console / Bing verification: no verification meta tag or dated submission note in the tree.

## Unresolved

| Finding | Why | Owner action |
| --- | --- | --- |
| Search Console / Bing property verification and sitemap submission not evidenced | Human-only step; no verification tag or submission note in tree | Kim verifies both properties and submits the sitemap, then records evidence |

Explain it like I'm 5: the site has a map for search engines, but nobody has told the search companies the map exists yet.

## Files Changed

`prompts/preflight/uni/reports/crawl-audit.md`

SEVERITY: crit=0 high=1 med=0 low=0 info=0
