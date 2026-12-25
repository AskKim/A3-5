# Crawl Audit | 2026-12-24T14:31:19Z | freebuff | dana-crawl-round2-2026-12-24 @ 0.1.0-alpha.4

**Base:** initial audit at `94e0c5967` (fresh `origin/main`, 2026-12-24); row 1 landed in merge `9a73e26ae`, row 2 (fixes `b415fdded` and `f60458b95`, queued at branch merge `c629ffc19`) landed in merge `a23e73c33`.
**Mode:** full sweep step `crawl-guide`, round-2 audit and fix. No ceiling or budget raised, no test skipped or narrowed, nothing under `prompts/` changed except this report and one `CRAWL` line in `_triage.md`, no manifest edit, no `AGENTS.md`, master prompt, deploy file or live-repo change.

## Verdict

SCORE: 92 -> 92 (0) — **92/100**
ISSUES: 3 (crit=0 high=3 med=0 low=0)
CRAWLER VIEW: text=763 h1=1
URL SPACE: sitemap=10, emitted pages=10 (landing + 9 visible screens)
FLAG (flagged=1 unresolved=1)

The crawl surface is correct on current main: the subpath build passes both crawl gates, the sitemap lists 10 emitted pages with self-referential canonicals, the 404 document is `noindex`, every JSON-LD block parses, and structured data, metadata and the manifest agree. This run found two regressions and fixed both: an unblocked 112,602-byte data artifact in `robots.txt`, and the landing page's no-JavaScript text dropping from the previous 729-character baseline to 442. The 8-point verification gap is the owner-only Google Search Console / Bing verification and sitemap submission, still carried by `account-verification-strings`; it is counted unresolved HIGH and keeps the score at 92/100.

## Inventory

### Checks run (command — exit — result)

| Command | Exit | Result |
| --- | ---: | --- |
| `git fetch origin refs/heads/main:refs/remotes/origin/main` | 0 | Audit base `94e0c5967`; row 1 merge `9a73e26ae`; row 2 merge `a23e73c33` |
| `git submodule update --init --depth 1 packages/engine` | 0 | `packages/engine` at `9dc381f4097b8e0c9c87b8b1193c84784a83f319` |
| `npm run build -- --base="/Pedigree/"` | 0 | PASS — 123 precache entries / 4,641.90 KiB; `dist/robots.txt`, `sitemap.xml`, `404.html`, `manifest.webmanifest` emitted |
| `npm run -s verify:site-identity -- --base="/Pedigree/"` | 0 | PASS — 10 canonicals, 10 sitemap URLs, `robots.txt` and the `404.html` target all agree on `https://askkim.github.io/Pedigree/` |
| `npm run -s verify:indexability` | 0 | PASS after fix — 10 pages, 10 sitemap URLs, 300+ characters and 7+ anchors per page, structured data valid, no reachable artifact above 100 KB outside JS/CSS, every non-asset artifact above 50 KB blocked in `robots.txt`, authored intro matches generated copy |
| `node -e "…CRAWLER_VIEW…"` | 0 | Before fix `text=442 h1=1`; after fix `CRAWLER_VIEW text=763 h1=1` (previous report baseline `text=729 h1=1`) |
| `node -e "…trap scan…"` | 0 | Prints `admin-quick-add-pack.json 112602`; after fix `dist/robots.txt:8,25` disallows it in both crawler groups |
| `node -e "…JSON-LD parse…"` | 0 | 4 blocks, all parse; `TYPES=WebApplication,WebSite,WebPage,BreadcrumbList`; no missing app key |
| Manifest + metadata scan (10 emitted pages) | 0 | `id=./ scope=./ start_url=./`; manifest description equals landing meta description; each page has one `h1`, 9 intro anchors and 365–747 characters of no-JS intro text; each page's meta/OG/Twitter/WebPage description agrees with its own page and the landing shares one sentence across meta/OG/Twitter/JSON-LD/manifest |
| `npx tsc --noEmit` | 0 | PASS |
| `npm run -s lint:code` | 0 | PASS — 0 errors, 824 warnings across 1,750 files |
| `npx vitest run src/domain/__tests__/verifyIndexability.test.ts src/app/__tests__/routeHeadMetadata.test.ts src/domain/__tests__/modularLayerArchitecture.test.ts` | 0 | PASS — 27 tests passed across 3 files (8 in `verifyIndexability.test.ts`; route head metadata agrees with the shortened landing sentence) |
| `npm run -s verify:bundle-budget` | 0 | PASS both directions — dev preview 131 entries / 4,975 KiB against the 4,976 KiB ceiling, keeper 123 entries / 4,643 KiB; no ceiling changed |
| `npm run -s relock:boot` | 0 | PASS — `src/main.tsx`, `src/App.tsx`, `index.html` match their registered SHA-256 |
| `npm run -s verify:knowledge-base` | 0 | PASS — 10 chapters, 30 dependencies, 25 routes, 138 decisions synced |
| `npm run -s preflight:lint` | 0 | `PREFLIGHT_LINT_OK` |
| `node prompts/preflight/uni/scripts/gen-preflight.mjs --check` | 0 | Preflight manifest valid (31 steps); generated files in sync |
| `npm run -s verify:landing-tree` | 0 | PASS — no test-made file in tree or branch commits |
| `git diff --check` | 0 | Clean |
| Live cold `curl` (`https://askkim.github.io/A3-5/`) | 0 | `/A3-5/` 200, `/A3-5/herd/` 200, `/A3-5/import-export/` 200, `/A3-5/no-such-path-xyz` 404; `404.html` carries `noindex`; live robots is the dev-preview `Disallow: /` policy and the live sitemap has 0 `<loc>` entries |
| Playwright headless Chromium (`LD_LIBRARY_PATH` rootless libs) on local `dist/` at `/Pedigree/` and live A3-5 | 0 | After the documented Getting Started defaults: landing `anchors=9` (`pathAnchors=6`, `routeAnchors=0` by design — primary nav uses canonical path URLs), `?route=herd` → `H1 Herd`, URL `/Pedigree/herd/`; `?route=pedigree` → `H1 Pedigree`, URL `/Pedigree/pedigree/`; live A3-5 after setup same 9 anchors / 6 path anchors; 0 page errors (the 404 miss page logs the expected 404 resource) |
| Merge Train landing checks | 0 | Row 1 passed the Merge Train's `verify:gates --skip-build`, `preflight:lint`, `gen-preflight`, `verify:test-baseline`, `verify:audit-budget --build` and `verify:bundle-budget --reuse-keeper-dist` on the merged tree; row 2's first queue attempt was quarantined by `verify:bundle-budget` (256 bytes over the dev-preview precache ceiling) and corrected in `f60458b95`; a second attempt was quarantined by `verify:test-baseline` on `src/components/__tests__/eLegsScreen.render.test.tsx` (not on the known-red list); that focused test passes 14/14 on this branch and the merged tree passes both crawl gates and both bundle budgets, so the branch was synced to main and re-enqueued as `c629ffc19`; final row 2 merge `a23e73c33` |

### What was checked, with evidence

| Surface | Evidence |
| --- | --- |
| Build output and subpath references | `dist/robots.txt`, `dist/sitemap.xml`, `dist/404.html`, `dist/manifest.webmanifest` exist. `dist/manifest.webmanifest` keeps `id`, `scope`, `start_url` at `./`. `dist/index.html` canonical is `https://askkim.github.io/Pedigree/`, its manifest link is `/Pedigree/manifest.webmanifest` and its entry script is `/Pedigree/assets/index-*.js`; `verify:site-identity` exit 0 confirms all 10 canonicals and the sitemap agree on `/Pedigree/`. |
| `robots.txt` policy | `public/robots.txt:2` allows `/`; `:8` and `:25` disallow `%SITE_BASE%admin-quick-add-pack.json` in the `*` group and the named AI-crawler group; `assets/prompts-manifest.json`, `build.json` and `hidden-omitted.json` are disallowed in both groups (`public/robots.txt:6-11,24-27`). Built `dist/robots.txt:8,25` carries `/Pedigree/admin-quick-add-pack.json`. Sitemap line points at `https://askkim.github.io/Pedigree/sitemap.xml`. No `Disallow: /` on the product build. |
| Sitemap and URL space | Source `public/sitemap.xml:3` is pruned and its count rewritten by `scripts/hidden-omission-plan.ts:239-252`; built `dist/sitemap.xml` has 10 absolute `<loc>` entries (landing plus 9 visible deep-linkable screens), each with a real `<lastmod>2026-12-24</lastmod>`, no localhost or preview host. `ROUTE_TITLES` has 27 route keys: 16 deep-linkable, of which 9 are visible and 7 are hidden (no emitted page, pruned from the sitemap); the other 11 route keys are in-app-only screens with no deep-link URL. This matches `DEEP_LINKABLE_ROUTE_NAMES` in `src/domain/deepLinkRoutes.ts` and the built page list. |
| `404.html` | `public/404.html:1-2`; built `dist/404.html` carries `<meta name="robots" content="noindex">`, a phone viewport meta, the address explanation and the `click here` base link. It deliberately explains the miss instead of auto-redirecting; `scripts/verify-indexability.ts` fails any automatic redirect. The prompt §2 redirect-with-search/hash wording is older than that shipped design; the gate-asserted behavior is PASS. |
| Crawler view | `dist/index.html` body with scripts, styles and noscript stripped: before fix `text=442 h1=1`; after fix `text=763 h1=1` (previous report baseline `text=729 h1=1`). Copy source: `scripts/prerender.ts:210-215` and authored intro `index.html:304-310`. All 10 emitted pages have one `h1`, 9 static path anchors and 365–747 characters of no-JS intro text (floor 300, anchor floor 7). |
| Link graph and deep links | Rendered after Getting Started defaults: `anchors=9`, `pathAnchors=6`, `routeAnchors=0`; the 6 screen anchors are `/Pedigree/dashboard/`, `/Pedigree/herd/`, `/Pedigree/bench/`, `/Pedigree/breeding/`, `/Pedigree/pedigree/`, `/Pedigree/memo/`, plus the home link and skip link. `?route=` is the permanent alias, rewritten to the canonical path (`?route=herd` → `/Pedigree/herd/` and `H1 Herd`; `?route=pedigree` → `/Pedigree/pedigree/` and `H1 Pedigree`). The prompt's `routeAnchors=0` HIGH rule was written for the old query-anchor navigation; the current app serves canonical path anchors, so the crawler has a real edge graph and no finding. |
| Structured data | `index.html` has 4 JSON-LD blocks; `dist/index.html` parses all 4 with `TYPES=WebApplication,WebSite,WebPage,BreadcrumbList`; the `WebApplication` block has all six required keys (`name`, `url`, `description`, `applicationCategory`, `operatingSystem`, `offers`) and the rich-result keys (`softwareVersion`, `screenshot`, `isAccessibleForFree`, `inLanguage`, `offers.availability`, `publisher`). Each screen page has `WebSite`, its own `WebPage` and `BreadcrumbList`; no duplicate `@id` values. |
| Metadata agreement | Landing meta description, `og:description`, `twitter:description`, JSON-LD `WebApplication`/`WebPage` descriptions and manifest description are one 120-character sentence; `routeHeadMetadata` reuses the same sentence and `src/app/__tests__/routeHeadMetadata.test.ts` asserts it. Each of the 9 prerendered screen pages carries its own description consistently across meta, Open Graph, Twitter and its `WebPage` node; `verify:indexability` asserts that per-page agreement. |
| Crawl traps | `scripts/verify-indexability.ts:67,237,629-653` now fails any non-asset artifact above 50 KB in `dist/` that is not blocked in every `robots.txt` crawler group, closing the §5 gap that let `admin-quick-add-pack.json` (112,602 B) ship unblocked. Regression tests: `src/domain/__tests__/verifyIndexability.test.ts:98-127` (unblocked file is flagged; blocked in every group passes). |
| Human verification evidence | `dist/index.html` has no `google-site-verification` or `msvalidate.01` meta; `dist/BingSiteAuth.xml` is absent; no dated Search Console / Bing note exists under `docs/`. The owner row is `account-verification-strings` in `src/domain/humanAttentionRegister.ts:695-707` (it absorbed `account-search-console` and `account-bing`). Reported as `UNRESOLVED` HIGH, not counted as fixed. |
| Live A3-5 preview | Cold statuses: `/A3-5/` 200, `/A3-5/herd/` 200, `/A3-5/import-export/` 200, `/A3-5/no-such-path-xyz` 404 with `noindex` and title `Page not found`. Live title and JSON-LD `name` are `The Free Pedigree Project`, matching the build; canonical is `https://askkim.github.io/A3-5/` and robots is `Disallow: /` with a 0-`<loc>` sitemap because this is the dev preview (`robotsPolicy` in `scripts/siteIdentity.ts`), not the product origin. The product origin `https://askkim.github.io/Pedigree/` was not crawled: the owner excluded that release deploy from this step. The live preview still serves the pre-fix build; the new robots rule and restored copy are in the landed build and take effect after its next deploy. |

### Score rubric (final)

| Dimension | Weight | Score | Note |
| --- | ---: | ---: | --- |
| Access & status | 15 | 15 | Build emits the shell, robots allows it, sitemap is absolute, no auth wall |
| Indexable URL space & link graph | 15 | 15 | 10 emitted URLs = landing + 9 visible screens; 9 rendered anchors / 6 canonical path anchors |
| Crawler-visible content | 20 | 20 | `text=763 h1=1` on the landing page; 365–747 chars and `h1=1` on every screen page |
| Head metadata & social cards | 10 | 10 | Canonical, OG, Twitter and manifest agree |
| Structured data validity & richness | 10 | 10 | 4 types parse on landing; per-page `WebPage`/`BreadcrumbList`; all app keys and rich-result keys present |
| Duplicate & soft-404 control | 10 | 10 | 404 is `noindex` with viewport and address copy; worker/gate soft-404 wiring passes |
| Crawl traps & shipped artifacts | 10 | 10 | `admin-quick-add-pack.json` blocked in both robots groups; prompt corpus stays under `assets/`; gate now enforces >50 KB traps |
| Verification & monitoring evidence | 10 | 2 | Code plumbing present (`verify:indexability`, ownership meta/file emission); owner verification and sitemap submission still unevidenced |
| **Total** | **100** | **92** | The 8-point gap is the owner-only verification row |

## Findings

| # | Severity | Status | Finding, evidence and fix |
| ---: | --- | --- | --- |
| 1 | HIGH | FIXED | **A 112,602-byte data artifact shipped unblocked in `robots.txt`.** The §5 trap scan printed `admin-quick-add-pack.json 112602` (~110 KiB), and `public/robots.txt` had no `Disallow` for it in either the `*` group or the named AI-crawler group. `scripts/verify-indexability.ts` only checked *reachable* artifacts above 100 KB, so the pre-fix gate passed. Fix: `public/robots.txt:8,25` now disallows `%SITE_BASE%admin-quick-add-pack.json` in both groups (`dist/robots.txt:8,25` after build); `scripts/verify-indexability.ts:629-653` now fails any non-asset artifact above 50 KB that is not blocked in every crawler group; tests at `src/domain/__tests__/verifyIndexability.test.ts:98-127`. Landed: fix `a059e98df`, merge `9a73e26ae`. |
| 2 | HIGH | FIXED | **Crawler-visible landing text dropped from the previous 729-character baseline to 442.** The last report recorded `CRAWLER VIEW: text=729 h1=1` (`prompts/preflight/uni/reports/crawl-audit.md` prior run); current main before fix measured `text=442 h1=1`. The landing introduction lost its feature paragraph in `9daba4d87` and hidden screens removed nav labels, leaving the no-JS page 287 characters shorter. Fix: restored two truthful product paragraphs in `scripts/prerender.ts:213-214` and the authored intro in `index.html:309-310` (the reload-causing self-link stays removed), re-pinned the boot-entry lock in `src/domain/bootEntryLocks.ts:45` and `EXTRACTION_INVENTORY.md:18`, and updated the copy-parity test fixture in `src/domain/__tests__/verifyIndexability.test.ts`. The first queue attempt (`b415fdded` on merge `3a6e750a7`, queued as `queue-1798115208843-3a6e750`) was quarantined by `verify:bundle-budget`: the restored copy grew precached `index.html` by 421 bytes against 165 bytes of remaining room. Correction `f60458b95` compacted the two paragraphs to single lines and shortened the shared landing sentence to 120 characters across `index.html`, `vite.config.ts` (manifest), `scripts/prerender.ts`, and `src/app/routeHeadMetadata.ts`, keeping `CRAWLER_VIEW text=763 h1=1`; on the merged tree the dev-preview precache is 131 entries / 4,975 KiB against 4,976 KiB with no budget raised. A second queue attempt was quarantined by `verify:test-baseline` on `src/components/__tests__/eLegsScreen.render.test.tsx`; that focused test passes 14/14 on the branch, so the branch was synced to current main and re-enqueued at `c629ffc19`. Rebuilt result: `CRAWLER_VIEW text=763 h1=1`, above the 729 baseline. Landed: fixes `b415fdded` and `f60458b95`, merge `a23e73c33`. |
| 3 | HIGH | UNRESOLVED | **Search Console / Bing verification and sitemap submission are unevidenced.** `dist/index.html` has no `google-site-verification` or `msvalidate.01` meta, `dist/BingSiteAuth.xml` is absent, and no dated verification note exists under `docs/`. The owner row `account-verification-strings` is open at `src/domain/humanAttentionRegister.ts:695-707` (absorbing `account-search-console` and `account-bing`). `Explain it like I'm 5:` the site asks search engines to visit, but nobody has yet told Google and Bing “this site is mine, here is its map”. Owner action: save `GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION` and `INDEXNOW_KEY` under Settings → Secrets and variables → Actions; verify both properties with DNS or the build-emitted meta tags; submit the 10-URL sitemap; read both back as Success; record the verification date, submitted URL count and discovered URL count here. Cannot be fixed in code. |

## Unresolved

| # | Severity | Item | Owner action | Carried by |
| ---: | --- | --- | --- | --- |
| 1 | HIGH | Google Search Console / Bing verification and the 10-URL sitemap submission have no evidence in the tree | Set the three verification secrets, verify both properties, submit the sitemap, read back Success, record the date and URL counts in this report | `account-verification-strings` (`src/domain/humanAttentionRegister.ts:695-707`) |

## Files Changed

- `public/robots.txt`
- `scripts/verify-indexability.ts`
- `src/domain/__tests__/verifyIndexability.test.ts`
- `scripts/prerender.ts`
- `index.html`
- `vite.config.ts`
- `src/app/routeHeadMetadata.ts`
- `src/domain/bootEntryLocks.ts`
- `EXTRACTION_INVENTORY.md`
- `KNOWLEDGE_BASE.md` (regenerated by the commit/merge hooks)
- `prompts/preflight/uni/reports/crawl-audit.md`
- `prompts/preflight/uni/reports/_triage.md`

SEVERITY: crit=0 high=3 med=0 low=0 info=0

Estimated Crawlability: 92/100 — 10 emitted URLs with self-referential canonicals, 9 rendered path anchors, `text=763 h1=1` landing copy, valid per-page structured data, a `noindex` 404 and both 50 KB data artifacts blocked in every `robots.txt` group; the 8-point gap is the owner-only Google/Bing verification and sitemap submission (`account-verification-strings`).

## Re-check | 2026-12-24T20:38:00Z | freebuff | preflight-alpha4-sweep-2026-12-24 @ 0.1.0-alpha.4

SCORE: 92 -> 92 (0)
ISSUES: 3 (crit=0 high=3 med=0 low=0)
CRAWLER VIEW: text=763 h1=1
URL SPACE: sitemap=10 screens=10

## Verdict

FLAG (flagged=1 unresolved=1). Re-run at `origin/main` `6344e6f86` (alpha.4): nothing regressed since the 14:31Z round-2 report. The subpath build exits 0 (122 precache entries / 4,646.15 KiB); `verify:site-identity -- --base="/Pedigree/"` exit 0 (10 canonicals, 10 sitemap URLs, robots.txt and 404.html agree on `https://askkim.github.io/Pedigree/`); `verify:indexability` exit 0 (10 pages, 10 sitemap URLs, 300+ characters and 7+ anchors per page, structured data valid, every non-asset artifact above 50 KB blocked). Only the owner-only Search Console / Bing verification row remains unresolved.

## Inventory

- **Build and manifests:** `dist/robots.txt`, `sitemap.xml`, `404.html`, `manifest.webmanifest` emitted. Manifest keeps `id=./`, `scope=./`, `start_url=./`. Root build restored after the check (exit 0, 122 entries / 4,645.04 KiB, dist 8,136,746 bytes).
- **Crawler view:** `CRAWLER_VIEW text=763 h1=1`, same as the previous 763 baseline.
- **Trap scan:** `admin-quick-add-pack.json 112602`; blocked in `dist/robots.txt:8,25` in both crawler groups; `assets/prompts-manifest.json`, `build.json` and `hidden-omitted.json` also disallowed in both groups.
- **Structured data:** 4 blocks, all parse; `TYPES=WebApplication,WebSite,WebPage,BreadcrumbList`; `WebApplication` has all six required keys and no missing app key.
- **Metadata agreement:** landing meta description, `og:description`, `twitter:description`, JSON-LD descriptions and manifest description are the same one 120-character sentence: `Free, open-source, offline-first livestock registry and pedigree generator with Wright COI genetics. Works 100% offline.`
- **Live A3-5 preview:** cold `curl` gives `/A3-5/` 200, `/A3-5/herd/` 200, `/A3-5/no-such-path-xyz` 404; live robots is the dev-preview `Disallow: /` policy.
- **Human verification evidence:** `dist/index.html` has no `google-site-verification` or `msvalidate.01` meta; `dist/BingSiteAuth.xml` is absent; no dated Search Console / Bing note exists under `docs/`. Still the `account-verification-strings` owner row.

## Unresolved

| # | Severity | Item | Owner action | Carried by |
| --- | --- | --- | --- | --- |
| 1 | HIGH | Google Search Console / Bing verification and the 10-URL sitemap submission have no evidence in the tree | Set the three verification secrets, verify both properties, submit the sitemap, read back Success, record the date and URL counts in this report | `account-verification-strings` (`src/domain/humanAttentionRegister.ts:695-707`) |

## Files Changed

`prompts/preflight/uni/reports/crawl-audit.md`, `prompts/preflight/uni/reports/_triage.md`. No source, asset, gate, config or deploy file changed.

SEVERITY: crit=0 high=3 med=0 low=0 info=0

## Re-check | 2026-12-25T06:01:30Z | freebuff | sweep-alpha4-main-2026-12-25 @ 0.1.0-alpha.4

SCORE: 92 -> 92 (0)
ISSUES: 1 (crit=0 high=1 med=0 low=0)
CRAWLER VIEW: text=763 h1=1
URL SPACE: sitemap=10 screens=10

## Verdict

FLAG (flagged=1 unresolved=1). Re-run at `origin/main` `9bf8663c7` (alpha.4): nothing regressed since the 20:38Z re-check. Subpath build `npm run build -- --base="/A3-5/"` exit 0 (123 precache entries / 4,641.58 KiB); `verify:site-identity -- --base="/A3-5/"` exit 0 (10 canonicals, 10 sitemap URLs, robots.txt and 404.html agree on `https://askkim.github.io/A3-5/`); `verify:indexability` exit 0 (10 pages, 10 sitemap URLs, 300+ characters and 7+ anchors per page, structured data valid, every non-asset artifact above 50 KB blocked). Only the owner-only Search Console / Bing verification row remains unresolved.

## Inventory

- **Build and manifests:** `dist/robots.txt`, `sitemap.xml`, `404.html`, `manifest.webmanifest` emitted. Manifest keeps `id=./`, `scope=./`, `start_url=./`, description 120 chars. Root build restored after the check (exit 0, 123 entries / 4,640.95 KiB, 186 files, 8,143,712 bytes, entry `assets/index-BKHBEP0Z.js`).
- **Crawler view:** `CRAWLER_VIEW text=763 h1=1`, same as the 763 baseline.
- **Trap scan:** `admin-quick-add-pack.json 112602`; blocked in `dist/robots.txt:8,25` in both crawler groups; `assets/prompts-manifest.json`, `build.json` and `hidden-omitted.json` also disallowed in both groups.
- **Structured data:** 4 blocks, all parse; `TYPES=WebApplication,WebSite,WebPage,BreadcrumbList`; `WebApplication` has all six required keys and no missing app key.
- **Live A3-5 preview:** cold `curl` gives `/A3-5/` 200, `/A3-5/robots.txt` 200, `/A3-5/no-such-path-xyz` 404; live robots is the dev-preview `Disallow: /` policy.
- **Human verification evidence:** no `google-site-verification` or `msvalidate.01` meta, no `dist/BingSiteAuth.xml`, no dated Search Console / Bing note under `docs/`. Still the `account-verification-strings` owner row.

## Unresolved

| # | Severity | Item | Owner action | Carried by |
| --- | --- | --- | --- | --- |
| 1 | HIGH | Google Search Console / Bing verification and the 10-URL sitemap submission have no evidence in the tree | Set the three verification secrets, verify both properties, submit the sitemap, read back Success, record the date and URL counts in this report | `account-verification-strings` (`src/domain/humanAttentionRegister.ts:695-707`) |

## Files Changed

`prompts/preflight/uni/reports/crawl-audit.md`, `prompts/preflight/uni/reports/_triage.md`. No source, asset, gate, config or deploy file changed.

SEVERITY: crit=0 high=1 med=0 low=0 info=0
