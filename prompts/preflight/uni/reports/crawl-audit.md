# Crawl Audit | 2026-12-25T08:49:00Z | freebuff | scorecard-job4-sweep-2026-12-25 @ 0.1.0-alpha.4 (8565af04)

**Base:** fresh `origin/main` `8565af041` (2026-12-25). **Mode:** full sweep step `crawl-guide` re-check on the current main tip; report-only refresh. The crawl surface files (`index.html`, `public/robots.txt`, `scripts/prerender.ts`, `scripts/verify-indexability.ts`, `src/app/routeHeadMetadata.ts`) are unchanged since `9bf8663c7`, where the round-2 findings were confirmed fixed.

## Verdict

SCORE: 92 -> 92 (0) — **92/100**
ISSUES: 3 (crit=0 high=3 med=0 low=0)
CRAWLER VIEW: text=763 h1=1 (crawl surface unchanged since `9bf8663c7`)
URL SPACE: sitemap=10, emitted pages=10 (landing + 9 visible screens)
FLAG (flagged=1 unresolved=1)

The crawl surface is correct on `8565af041`: the subpath build passes both crawl gates, the sitemap lists 10 emitted pages with self-referential canonicals, the 404 document is `noindex`, the `admin-quick-add-pack.json` artifact is blocked in `robots.txt`, and structured data, metadata and the manifest agree. The 8-point verification gap is the owner-only Google Search Console / Bing verification and sitemap submission, still carried by `account-verification-strings` (which absorbs `account-search-console` and `account-bing`); it is counted unresolved HIGH and keeps the score at 92/100.

## Inventory

| Command | Exit | Result |
| --- | ---: | --- |
| `npm run build -- --base="/A3-5/"` | 0 | PASS — 123 precache entries / 4641.19 KiB; `dist/robots.txt`, `dist/sitemap.xml`, `dist/404.html` present; `404.html` has `noindex` |
| `npm run -s verify:site-identity -- --base="/A3-5/"` | 0 | PASS — 10 canonicals, 10 sitemap URLs, robots.txt and 404.html agree on `https://askkim.github.io/A3-5/` |
| `npm run build` | 0 | PASS — entry `assets/index-BTn9hbyd.js`, builtAt `2026-12-25T08:49:06.230Z`, commit `8565af04`, precache 123 entries / 4640.56 KiB |
| `npm run -s verify:indexability` | 0 | PASS — 10 pages, 10 sitemap URLs, 300+ characters and 7+ anchors per page, structured data valid, every non-asset artifact above 50 KB blocked in robots.txt |
| `robots.txt` trap check | 0 | `admin-quick-add-pack.json` blocked in both crawler groups (2 occurrences) |
| sitemap | 0 | 10 URLs, starting with `https://askkim.github.io/A3-5/` |

## Unresolved

| Finding | Why | Owner action |
| --- | --- | --- |
| Owner-only Search Console / Bing verification and sitemap submission (`account-verification-strings`, absorbs `account-search-console` and `account-bing`, 8-point score gap) | Owner-only secrets and search-console work; cannot be done in this chat | Kim: add `GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION`, `INDEXNOW_KEY`, verify both properties and submit the sitemap, then close the row |

## Files Changed
`prompts/preflight/uni/reports/crawl-audit.md`

SEVERITY: crit=0 high=1 med=0 low=0 info=0
