# Crawl Audit | 2026-12-30T02:13:07Z | freebuff | main @ be91a4c9d

Re-check: 2026-12-30T02:13:07Z | freebuff | main @ 0.1.0-alpha.4

SCORE: 85 -> 85 (0)
ISSUES: 1 (crit=0 high=1 med=0 low=0)
CRAWLER VIEW: text=775 h1=1
URL SPACE: sitemap=11 screens=27

## Verdict

Done — FLAG (flagged=1 unresolved=1). Static discoverability files, subpath build, site identity and indexability gates pass; the human-only Search Console / Bing verification and sitemap submission remain without evidence.

## Inventory

- `npm run build -- --base="/A3-5/"` exit 0 — `dist/robots.txt`, `dist/sitemap.xml`, `dist/404.html` and `dist/manifest.webmanifest` present; manifest `id=./ scope=./ start_url=./`; subpath references carry `/A3-5/`.
- `npm run -s verify:site-identity -- --base="/A3-5/"` exit 0 — 11 canonicals, 11 sitemap URLs, robots.txt and 404 redirect agree on `https://askkim.github.io/A3-5/`.
- `npm run -s verify:indexability` exit 0 — 11 pages, 11 sitemap URLs, 300+ chars / 7+ anchors per page, structured data valid, large non-page artifacts blocked.
- `public/robots.txt` in the subpath build allows `/` and blocks `prompts-manifest.json`, `admin-quick-add-pack.json`, `build.json`, `hidden-omitted.json` (repeated for named AI crawler group); `sitemap.xml` has 11 `<loc>` entries; `404.html` carries `noindex` and preserves search/hash.
- Crawler view: `CRAWLER_VIEW text=775 h1=1`; crawl trap scan lists `admin-quick-add-pack.json 112602` (blocked in robots.txt); JSON-LD parses with 4 valid blocks (`WebApplication` complete, `WebSite`, `WebPage`, `BreadcrumbList`).
- Live curl: home=200, unknown path=404, `robots.txt`=200; live robots is the dev-preview `Disallow: /` variant and live title/canonical agree with `dist/`; rendered crawl/link graph UNVERIFIED — no browser.
- Root build restored afterwards (`dist/` 186 files, 7,132,594 B).

## Unresolved

| Finding | Why | Owner action |
| --- | --- | --- |
| Search Console / Bing property verification and sitemap submission not evidenced | Human-only step; no verification tag or dated submission note in tree | Kim verifies both properties and submits the sitemap, then records evidence |

Explain it like I'm 5: the site has a map for search engines, but nobody has told the search companies the map exists yet.

## Files Changed

`prompts/preflight/uni/reports/crawl-audit.md`, `prompts/preflight/uni/reports/_triage.md`

SEVERITY: crit=0 high=1 med=0 low=0 info=0
