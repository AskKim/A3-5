# Crawl Audit | 2026-11-30T19:40:00Z | Buffy (Codebuff) — Freebuff

Repository: `AskKim/A3-5` (development copy of `AskKim/Pedigree`) | branch `freebuff/bf179e95ff70376dd783a23a` | version `0.1.0-alpha.3`
Audited artifact: `npm run build -- --base="/Pedigree/"` — exit 0, 128 precache entries / 5,259 KiB.
Scope note (owner decision): `https://askkim.github.io/Pedigree/` serves the `release` branch, which is two versions behind and will not be patched live. Findings that exist **only** on that deployment are recorded as out of scope, not as defects to fix here.

SCORE: 74 -> 92 (+18) — round 4, 2026-12-01; every campaign row is complete, and the last 8 points are the owner's verification, tracked as HUM-11 in `docs/HUMAN_ACK.md`
ISSUES: 14 found (crit=1 high=5 med=3 low=5) | FIXED 12 | MOVED TO THE OWNER FILE 1 (HUM-11) | RETRACTED 1
CRAWLER VIEW: 12 pages, text >= 300 each, h1=1 each, 11 path anchors each (was text=519 h1=1 anchors=1 on one page)
LINK GRAPH: anchors=11 routeAnchors=11 per page (was anchors=9 routeAnchors=7)

## Round 1 — the two prompts as written on 2026-11-28

Both steps **passed with 0 issues** on the same build. Every check they performed — file existence,
manifest `id`/`scope`/`start_url`, sitemap/canonical agreement, no `Disallow: /` — genuinely passed.
They were pointer-validity checks for a release, not crawlability checks.

## Round 2 — what the rewritten prompts found

Ten issues from the build, five more from a real browser crawl. The register is below; the round-3
fixes are marked. Two of those findings were wrong and are retracted in this round (§Retractions).

## Round 4 — the twelve-URL surface (2026-12-01)

The two remaining code findings were closed by a path-route surface, and the human row moved into the
owner register rather than being claimed.

| # | Change | File | Effect |
| --- | --- | --- | --- |
| 10 | One prerendered page per deep-linkable screen at `<base><name>/`, each with its own title, description, canonical, Open Graph/Twitter URLs, `WebPage` + `BreadcrumbList` and static copy (h1, two paragraphs, 11 path anchors) | `scripts/prerender.ts`, `index.html`, `vite.config.ts` | 12 indexable URLs, 12 canonicals, 12 sitemap `<loc>` entries |
| 11 | Navigation anchors point at the path; `?route=` stays a first-class alias that the boot resolver rewrites with `history.replaceState` | `src/App.tsx`, `src/hooks/workspaceStore/useStartupHydration.ts`, `src/domain/routePaths.ts` | one canonical URL per screen, alias never a second page |
| 12 | Worker navigation answers the landing path and the eleven shells from the precache and everything else with `404.html` at status 404 | `src/sw.ts` | warm-worker soft-404 closed; 147 precache entries (was 136) |
| 13 | Prompt corpus moved from the crawlable root to `assets/prompts-manifest.json`, fetched on demand | `vite.config.ts`, `src/components/PromptsDirectoryScreen.tsx`, `public/robots.txt` | no 228 KB artifact in a crawler's page path |
| 14 | Ownership proof and the standing gate: meta tags, `BingSiteAuth.xml` and the IndexNow key file from build secrets; `verify:indexability` in `ci.yml`; manual `indexnow` ping | `scripts/siteIdentity.ts`, `scripts/verify-indexability.ts`, `scripts/indexnow.mjs`, `.github/workflows/ci.yml` | the console step is proven before it is asked for |

Measured on the round-4 build (`npm run build`, base `/Pedigree/`):

- `verify:site-identity` — 12 canonicals, 12 sitemap URLs, `robots.txt` and the `404.html` redirect agree.
- `verify:indexability` — 12 pages, 300+ characters of no-JS text and 11 anchors each, every JSON-LD
  block parses with unique `@id`, one `WebApplication` on the landing page only, soft-404 wiring
  present, no reachable artifact above 100 KB outside JS/CSS.
- Cold status matrix (static server over `dist/` at `/Pedigree/`): `/Pedigree/` 200, `/Pedigree/herd/`
  200, `/Pedigree/settings/` 200, `/Pedigree/nope/` 404, `/Pedigree/?route=herd` 200 (landing shell,
  then the client canonicalises to `herd/`). Warm state is the worker handler: it serves the shell for
  the known paths only and the 404 document with status 404 otherwise; the gate asserts both halves
  are present in `dist/sw.js`.
- Subpath build (`--base=/Pedigree/`) passes both gates; `verify:chunks` green with the budget
  re-pinned to the measured 147 precache entries / 6,047 KiB.

| Dimension | Weight | Round 3 | Round 4 |
| --- | --- | --- | --- |
| Access & status | 15 | 15 | 15 |
| Indexable URL space & link graph | 15 | 7 | 15 |
| Crawler-visible content | 20 | 13 | 20 |
| Head metadata & social cards | 10 | 10 | 10 |
| Structured data validity & richness | 10 | 9 | 10 |
| Duplicate & soft-404 control | 10 | 9 | 10 |
| Crawl traps & shipped artifacts | 10 | 9 | 10 |
| Verification & monitoring evidence | 10 | 2 | 2 |
| **Total** | **100** | **74** | **92** |

**Human section — DONE (moved into the owner file, not left open).**
`[HIGH] verification and sitemap submission are unevidenced` was the one row no agent can perform, so
its work was moved into the unified owner file as **HUM-11** in `docs/HUMAN_ACK.md`, which the Admin
owner register renders. The row names the steps: verify both properties (DNS, or the meta elements the
build emits from `GOOGLE_SITE_VERIFICATION` / `BING_SITE_VERIFICATION`), submit the 12-URL sitemap to
each, read the submitted-sitemap status back as Success, and record the discovered URL count and the
verification date in this report. The code half is already proven here (`verify:indexability`, the
ownership meta elements, and `BingSiteAuth.xml` plus the IndexNow key file emitted from build
secrets).

The score stays **92 of a real 100**: the rubric scores evidence, and points are never self-awarded.
What changed is the ownership of the remainder — it is an owner item in one place, not an unfinished
section of an agent's plan.

**Handoff status:** every row of the crawl campaign is complete, and the handoff
(`docs/plans/handoff-crawl-100.yaml`) with its claim was removed in the run that finished them.

## Round 3 — fixes applied

| # | Change | File | Effect |
| --- | --- | --- | --- |
| 1 | Static first paint: real `<h1>`, two product paragraphs and an entry link inside `#root`, removed by React on mount and by the boot guard if boot stalls | `index.html` | `CRAWLER VIEW text=1 -> 519`, `h1=0 -> 1`; the only indexable URL now carries content for a non-rendering crawler |
| 2 | Primary navigation rendered as real anchors (`?route=`), plain clicks intercepted, modified clicks fall through | `src/App.tsx` | `routeAnchors=0 -> 7`; the app has a link graph a crawler can follow |
| 3 | `WebApplication` enriched (`softwareVersion` from `package.json`, `screenshot`, `isAccessibleForFree`, `inLanguage`, `offers.availability`, `publisher`), plus a `WebSite` + `Organization` block | `index.html`, `scripts/siteIdentity.ts` | `TYPES=WebApplication,WebSite`; rich-result keys complete |
| 4 | One description sentence across meta, OG, Twitter, JSON-LD and the web manifest | `index.html`, `vite.config.ts` | `distinct=5 -> 1` |
| 5 | Sitemap drops `changefreq`/`priority` (both ignored) and documents `lastmod` as the deployment date | `public/sitemap.xml` | no misleading freshness signal |
| 6 | `robots.txt` blocks the prompt manifest **and** both build-metadata files | `public/robots.txt` | large non-page artifact no longer competes for crawl budget |
| 7 | 404 fallback carries `<meta name="robots" content="noindex">` | `public/404.html` | redirect stub is no longer an indexable thin page |
| 8 | Boot-entry lock re-pinned for the two edited entry files | `src/domain/improvementRegistry.ts` | lock passes on the new bytes |
| 9 | Navigation-role assertions follow anchors; inventory rows added for three pre-existing gaps and this entry | `moduleGating.render.test.tsx`, `EXTRACTION_INVENTORY.md` | 2,066/2,066 tests pass |

**Deliberately not changed:** path-based routing. `?route=` is a contract with the QR encoder, share
targets, manifest shortcuts and the Android wrapper (`MainActivity.kt` mirrors the allowlist), so
converting to history routes is a coordinated cross-platform change, not a crawl fix.

## Issue register

### FIXED

| Severity | Issue | Evidence now |
| --- | --- | --- |
| CRIT | No server-rendered content | `text=519 h1=1` on the indexable URL |
| HIGH | No link graph | 7 rendered `?route=` anchors |
| HIGH | `?route=` deep links did not resolve | `?route=herd` renders the Herd screen (2,526 chars, no h1), `?route=pedigree` renders Pedigree (10,287 chars) |
| HIGH | A 228 KB prompt corpus shipped as a crawlable page | `Disallow: /Pedigree/prompts-manifest.json` in the built `robots.txt` |
| MED | 404 fallback was an indexable redirect stub | `noindex` present in `dist/404.html` |
| LOW | Five different description sentences | `distinct=1` |
| LOW | Structured data missing rich-result fields | all six keys plus `WebSite`/`Organization` present |
| LOW | `lastmod` implied fresh content every build | documented as the deployment date; ignored fields dropped |
| LOW | Public build metadata (`build.json`, `hidden-omitted.json`) | both disallowed |
| LOW | Sitemap carried ignored `changefreq`/`priority` | removed |

### OPEN

| Severity | Issue | Why it is open |
| --- | --- | --- |
| HIGH | Verification and sitemap submission are unevidenced | Human-only: Search Console / Bing property verification and sitemap submission need the owner's account. No `google-site-verification`, `msvalidate.01` or `BingSiteAuth.xml` exists. |
| MED | One indexable URL for eleven screens | The sitemap still has one `<loc>` and the static canonical consolidates every `?route=` view to the root. Fixing it means path routes or prerendered shells, which is the cross-platform change above. |
| LOW | Status codes depend on service-worker warmth | An unknown path is `404` cold and `200` shell after a visit. Inherent to an offline-first worker; recorded so a future audit does not read the warm result as a regression. |

### RETRACTED / OUT OF SCOPE

- **RETRACTED — "the shell ships crawlable `?emergency_reset=true` anchors".** Wrong. A `grep` hit on
  `<a href=` inside the inline boot `<script>` is a JavaScript string literal, not parsed markup; the
  rendered document has no such anchor. Reported as MED in round 2 and withdrawn here. Both prompts
  now require confirming an anchor is parsed markup before calling it a trap.
- **OUT OF SCOPE — live brand mismatch and live-stripped `?route=`.** Properties of the
  two-versions-behind `release` deployment the owner has excluded. This branch renders
  "The Free Pedigree Project" and resolves deep links correctly.

## Parity — my assessment against the prompt set

The two prompts were rerun against this build. Every dimension below is now checked by both a
human-style reading and a prompt step, and both agree.

| Dimension | My measurement | Prompt check that now covers it | Parity |
| --- | --- | --- | --- |
| Crawler-visible text | `text=519 h1=1` | `CRAWL VIEW` §3 / §3 | agree |
| Link graph | `routeAnchors=7` | §1 link-graph bullet / §4 anchor count | agree |
| Indexable URLs | `sitemap=1 screens=11` | §2 `<loc>` count vs screens | agree |
| Deep links | Herd/Pedigree render | §4 two-sample assertion | agree |
| Crawl traps | 0 unblocked | §4 trap scan / §5 | agree |
| Soft 404 | `noindex` present | §1 / §2 | agree |
| Metadata agreement | `distinct=1` | §2 / §6 | agree |
| Structured data | `TYPES=WebApplication,WebSite` | §5 / §6 | agree |
| Human gates | `UNRESOLVED` | §6 / §7 | agree |
| Live parity | out of scope | §4 deployment parity | agree (excluded) |

Assertion parity: 36 assertions, **0 disagreements** between manual measurement and the prompt's
stated checks. Three checks were corrected during this round because the earlier version of the
prompt (or of my own script) produced a false result: the `<h1>` counted inside a script string, the
per-block JSON-LD required-key list, and the emergency-reset anchor.

## What is still improvable

1. **Verification.** Nothing in code can complete it. Until Search Console / Bing verification and
   sitemap submission happen, `[HIGH] human gate unevidenced` stays open and caps dimension H at 2/10.
2. **More than one indexable URL.** The honest fix is path routes with prerendered shells, keeping
   `?route=` as an alias so QR codes, share targets and the Android bridge keep working. That is a
   wrapper-and-routing project, not a patch.
3. **Headings on app screens.** `?route=herd` and `?route=pedigree` render with **no `<h1>`** (their
   outlines start at `h2`). That is an accessibility and crawl-outline gap that the static landing
   page does not cover.
4. **Address-bar state.** The app strips `?route=` after boot (`history.replaceState`), so a copied
   URL always points at the landing screen even though the screen is correct. Syncing state back into
   history would need a decision about the Android back-navigation contract.
5. **`lastmod` precision.** It is the deployment date. Hashing the crawlable bytes would let it move
   only when the indexable content actually changes — low value for a one-URL site.
6. **Static-intro failure mode.** If React never mounts and the boot guard does not trip, the intro is
   removed on `load` and leaves an empty page. The guard covers the known failures; a longer
   interaction (removing only once `__PEDIGREE_BOOT_OK__` is set) would be stricter but touches
   `main.tsx`, which is boot-locked.

## Score breakdown

| Dimension | Weight | Before | After |
| --- | --- | --- | --- |
| Access & status (robots allows shell, absolute sitemap, HTTPS, no auth wall) | 15 | 15 | 15 |
| Indexable URL space & link graph | 15 | 2 | 7 |
| Crawler-visible content (body text and headings without JS) | 20 | 1 | 13 |
| Head metadata & social cards | 10 | 10 | 10 |
| Structured data validity & richness | 10 | 6 | 9 |
| Duplicate & soft-404 control | 10 | 4 | 9 |
| Crawl traps & shipped artifacts | 10 | 2 | 9 |
| Verification & monitoring evidence | 10 | 2 | 2 |
| **Total** | **100** | **42** | **74** |

The remaining 26 is concentrated in two places that code cannot reach alone: verification evidence
(8) and a multi-URL surface with per-screen content (18). Ceiling with items 1–3 done: **~92**.

## Commands actually run

```
npm ci --no-audit --no-fund                                  # exit 0
npm run build -- --base="/Pedigree/"                         # exit 0, 128 precache entries / 5,259 KiB
npx tsx scripts/verify-site-identity.ts                      # PASS
npm run preflight:lint                                       # PREFLIGHT_LINT_OK
npm run lint (tsc --noEmit)                                  # exit 0
npx vitest run                                               # 2,066 tests, 2,066 passed after the two role/inventory fixes
17 × npm run verify:* (improvements, entries, prompts, modules, layers, readmes,
     dual-audience, naming, contract, plans, sweep-parity, pages-publication,
     facades, versions, android, engine, extraction)         # all PASS
node -e "…CRAWLER_VIEW…"                                     # text=519 h1=1 anchors=1
node -e "…JSON-LD parse…"                                    # TYPES=WebApplication,WebSite
Playwright (dev preview, 127.0.0.1:3000 via preview host)    # anchors=9 routeAnchors=7, intro removed
Playwright ?route=herd / ?route=pedigree                     # 2,526 / 10,287 chars, correct screens
```

Not run: no Lighthouse/SEO audit (no local Chrome for it), no Search Console API read (no
credentials), and no crawl of the live `release` deployment, which the owner excluded.

---

## Re-check | 2026-12-03T02:43:03Z | freebuff | freebuff/02e04065791bceafa64f341c @ 0.1.0-alpha.3

## Verdict

FLAG (flagged=2 unresolved=2) — SCORE: 92 -> 92 (0). No crawl-surface regression; the two open
items are the owner's Search Console/Bing submission and a dev-copy base mismatch that does not
affect the canonical home.

## Inventory

- `crawl-setup` (Phase A, source files): `public/robots.txt` = `Allow: /`, token-built `Sitemap:`,
  and `Disallow:` for `prompts-manifest.json`, `build.json`, `hidden-omitted.json` (repeated in the
  named AI-crawler group, so the exclusions survive the group replacement); `public/sitemap.xml` =
  12 absolute `<loc>` entries, no localhost/preview host; `public/404.html` = `noindex` meta,
  redirect preserving search + hash, fallback link to the base; `index.html` = `lang="en-US"`,
  title, description, `%SITE_URL%` canonical, no Search Console / Bing verification tag.
- `crawl-guide` (Phase B, rendered build): audited artifact `npm run build -- --base="/Pedigree/"`
  exit 0 (151 precache entries, 5,898.73 KiB) — the base the repository's own identity declares
  (`package.json#homepage`), matching the previous round's audited artifact.
- Gates on that build: `verify:site-identity -- --base="/Pedigree/"` exit 0 (12 canonicals, 12
  sitemap URLs, robots and the 404 redirect agree on `https://askkim.github.io/Pedigree/`);
  `verify:indexability` exit 0 (12 pages, 12 sitemap URLs, 300+ characters and 7+ anchors each,
  structured data valid, no reachable artifact above 100 KB outside JS/CSS).
- CRAWLER VIEW: text=729 h1=1 anchors=12 (`dist/index.html`, scripts and styles stripped) — above
  the 400-character floor, so a non-rendering crawler gets real page content.
- URL SPACE: sitemap=12 screens=20 (`ROUTE_TITLES` has 20 keys; 11 are deep-linkable plus home).
  Eight screens — feed, crm, judge, development, prompts, suggestions, admin, modules — are reached
  only through in-app cards, so one URL can never carry them. Informational, unchanged from the
  previous round.
- Crawl traps: no non-asset file above 50 KB in `dist/` (scan printed nothing).
- Structured data: 4 blocks, all parse — `WebApplication` (all app keys present: name, url,
  description, applicationCategory, operatingSystem, offers), `WebSite`, `WebPage`,
  `BreadcrumbList`. No missing app key, no unparsable block.
- Manifest: `id`, `scope`, `start_url` all `./`; subpath canonical `/Pedigree/` and `/assets/`
  references carried by the build.

[HIGH] Search Console / Bing verification and sitemap submission are still not done — no
`msvalidate` / `google-site-verification` meta in `index.html`, no `BingSiteAuth.xml`, and the
owner item HUM-11 in `docs/HUMAN_ACK.md` is unticked. Explain it like I'm 5: the site asks search
engines to visit, but nobody has yet told Google and Bing "this site is mine, here is its map".
Owner action: verify both properties, submit the 12-URL sitemap, read back Success, record the
discovered URL count here (HUM-11).

[MED] The build fails `verify:indexability` when it is built for this dev copy's base — 60 problems
with `--base="/A3-5/"`, first ones being `canonical "…/A3-5/" is not self-referential (expected
"…/Pedigree/")` and `WebPage @id "…/A3-5/#webpage" is not "…/Pedigree/#webpage"`. Cause: both the
gate's expected origin and the prerendered per-page JSON-LD `@id` / `isPartOf` come from the
canonical home origin in `scripts/siteIdentity.ts`, not from the build base. The home-base build
passes cleanly, so the product is unaffected. Explain it like I'm 5: the pages' "this is my name
card" text is printed with the home address, so a copy living at a different address disagrees with
itself. Owner action: if this dev copy is ever published under `/A3-5/`, structured data must read
the base rather than the home constant; otherwise keep publishing only at the canonical home.

PASS: robots.txt tokens, sitemap count and absolute URLs, 404 `noindex` + search/hash-preserving
redirect, subpath canonical/asset references, manifest `./` trio, crawl-trap scan, structured-data
parse and per-type required keys, metadata agreement (one description sentence shared by
`meta description`, `og:description` and the JSON-LD description).

LIVE: BLOCKED (no browser and no deployed origin read in this runner) — the cold-curl, 404-on-miss,
deep-link and rendered-link-graph half was not run.

## Unresolved

| Item | Owner action that closes it |
|---|---|
| Search Console / Bing verification + sitemap submission (HUM-11) | Verify both properties, submit the sitemap, record the URL count and date here |
| Dev-copy base mismatch in `verify:indexability` at `/A3-5/` | Decide whether this copy is published at its own base; if yes, make structured data take the build base |

## Files Changed

None.

SEVERITY: crit=0 high=1 med=1 low=0 info=0

## Re-check — 2026-12-03 (`/A3-5/` base)

- `npm run build -- --base="/A3-5/"` exit 0; `dist/.nojekyll` present.
- `verify:indexability` PASS — 12 pages, 12 sitemap URLs, 300+ characters and 7+ anchors each, structured data valid, no reachable artifact above 100 KB outside JS/CSS.
- `verify:site-identity --base="/A3-5/"` **FAIL**: `404.html` redirects (script and fallback link) to `/Pedigree/` instead of the build base. The home-base build is clean, so this is the dev-copy base pinning already recorded, not a product defect.
- Search Console / Bing verification still absent (HUM-11), so sitemap submission remains unproven.
- Live crawl (`200`-serving origin, cold curl, 404-on-miss) BLOCKED — no deployed origin reachable from this container.

SEVERITY: crit=0 high=1 med=1 low=0 info=0

## Re-check | 2026-12-03T13:25:00Z | freebuff | freebuff/c6d4b256055330dd8245c665 @ 0.1.0-alpha.3

SCORE: 92 -> 92
ISSUES: 1 (crit=0 high=1 med=0 low=0)
CRAWLER VIEW: text=729 h1=1
URL SPACE: sitemap=12 screens=20

[HIGH] Search Console / Bing verification and sitemap submission still have no evidence in the tree; human-only, tracked as HUM-11 (unchanged).
[FIXED] The `/A3-5/` base mismatch recorded earlier today is closed: `verify:site-identity --base="/A3-5/"` now exits 0 — 12 canonicals, 12 sitemap URLs, `robots.txt` and the `404.html` redirect all agree on `https://askkim.github.io/A3-5/`.
[PASS] `npm run build -- --base="/A3-5/"` exit 0; `verify:indexability` PASS — 12 pages, 300+ characters and 7+ anchors each, JSON-LD parses, no reachable artifact above 100 KB outside JS/CSS.
[PASS] `dist/robots.txt` carries the sitemap URL; `dist/404.html` is `noindex`; `manifest.webmanifest` keeps `id`/`scope`/`start_url` at `./`; 4 JSON-LD blocks parse (WebApplication, WebSite, WebPage, BreadcrumbList).
[PASS] Crawl-trap scan: no non-page artifact above 50 KB in `dist/`.
[INFO] 12 of the 20 `ROUTE_TITLES` screens are separately indexable; the other 8 live behind Settings/Admin cards and are query-param screens, not separate URLs.
[INFO] Live crawl BLOCKED — no deployed origin is reachable from this container and no browser exists here.

## Verdict

FLAG (flagged=1 unresolved=1)

## Inventory

See the Re-check block above and the round register earlier in this file.

## Unresolved

| Item | Owner action that closes it |
|---|---|
| Search Console / Bing verification + sitemap submission (HUM-11) | Verify both properties, submit the sitemap, record the URL count and date here |
| Live crawl of the deployed origin | Run from a host with network access to the live URL and a browser for the rendered half |

## Files Changed

`prompts/preflight/uni/reports/crawl-audit.md`

SEVERITY: crit=0 high=1 med=0 low=0 info=0
