# CI Health & Build Smoke | 2026-12-02 | freebuff | 0.1.0-alpha.3

SCORE: 84/100 (every local gate measured on the landed tree; remote conclusions unread, no browser)

## Verdict
FLAG (flagged=3 unresolved=3) — the local build, gates, chunk graph, hidden-module check and dist
smoke all pass; remote workflow conclusions are unread, the browser measurements could not run here,
and the shipped Prompt Library disagrees with this step's "only top-level prompts ship" rule.

## Inventory

**REMOTE: BLOCKED (no `GH_TOKEN`, private repository).** No workflow conclusion for `b935c9c0` could
be read. A green local run is not a substitute; `gh run list --commit b935c9c0 --json
name,conclusion,status,url` with a token unblocks it. No workflow failure is claimed either.

**DIST smoke (`dist/` built at `b935c9c0`, served with `python3 -m http.server 4173 --directory dist`):**

| Check | Result |
| --- | --- |
| `GET /` | 200, 21,184 bytes, `<div id="root">` present once |
| `<title>` | `The Free Pedigree Project — Free Offline-First Livestock Registry & Pedigree Generator` |
| `GET /sw.js` | 200 |
| `GET /version.json` | 200, `appVersion` `0.1.0-alpha.3` — matches `package.json` |
| `manifest.webmanifest` | `"start_url":"./"` (root build) |
| service-worker registration | not verified — needs a browser; `sw.js` is served and precached |

**CHUNKS: PASS.** `npm run -s verify:chunks` exit 0 — 120 chunks, 663 static edges, 0 distinct cycles;
largest code chunk 366 KiB (`index-*.js`); precache 151 entries / 6008.27 KiB; boot 31 chunks /
1274 KiB; prompts-prose 629 KiB of the 640 KiB derived ceiling.
`npm run -s verify:hidden-omission` exit 0 — no hidden module owns a screen; 1 hidden payload left in
`dist/` (6800 KiB `ocr`, deliberately precached); 1 module stub replaced code; 151/151 precache,
120/120 chunks.

**DIST delta vs the previous `reports/ci-health.md` (2026-12-02T05:15Z):** dist 8.6 MiB → 9.3 MiB
(+8.1%, under the 10% flag), top-level entries 38 → 39, precache 145 → 151 entries (+4.1%), chunks
114 → 120, edges 630 → 663. No jump above the ~10% threshold.

**REFLOW-BROWSER: BLOCKED (no Chromium).** `which chromium chromium-browser google-chrome` returned
nothing and `~/.cache/ms-playwright` is absent, so `npm run verify:reflow-browser` cannot run on this
runner; it is not reported as a pass. `ci.yml` installs Chromium and runs the same gate. The 05:15
report's 24/24 measurement describes a tree six chunks smaller and is history, not this build.

**PERF: UNVERIFIED (no browser).** LCP/TBT/CLS need a real navigation. Chromium plus
`npm run preview -- --host 0.0.0.0 --port <port>` unblocks it; the 05:15 baseline (LCP 160 ms, TBT
646 ms, CLS 0.041, median of 3 at 4x CPU throttle) is the number a later run compares against.

**External origins in `dist/` (grep over emitted JS/HTML/webmanifest/JSON):** `askkim.github.io` 210,
`schema.org` 38, `github.com` 31, `www.googleapis.com` 22, `graph.microsoft.com` 17,
`login.microsoftonline.com` 15, `oauth2.googleapis.com` 14, `geocoding-api.open-meteo.com` 14,
`api.open-meteo.com` 14, `www.merckvetmanual.com` 10, `www.fda.gov` 7, `x-access-token` 4,
`cdn.jsdelivr.net` 3, then one or two each of retailer/vet/university reference links. No font,
analytics, tag-manager or third-party script origin, and no active CDN fetch: the three
`cdn.jsdelivr.net` strings are the dormant tesseract defaults already recorded as vendored text, and
`x-access-token` appears in shipped prose about `reusable-repo-transfer.yml`, not in a fetch. Builder
origins match `docs/THREAT_MODEL.md` §4. `localhost:3000` appears only inside two prose/registry
assets (the package.json script text), never in `index.html` and never as a runtime URL.

**Deferred gates from Phase A:** none — `docs/handoff-state.json` holds 0 entries with
`deferred_gates`, so there is nothing this phase owes this step. `reports/hardening-audit.md` is
written by the `hardening-check` step in this same sweep; its conclusion is quoted there, not here.

## Unresolved

| Finding | Severity | Owner action that closes it |
| --- | --- | --- |
| `verify:reflow-browser` and the runtime performance baseline could not run on this runner (no Chromium / no Playwright browsers) | MED | Run them in CI or on a machine with Chromium; they are not passes here |
| The prompt library ships PreFlight prompts, while this step's rule says only files directly in `prompts/` are published: `dist/assets/prompts-manifest.json` holds 40 entries and 29 are PreFlight prompts, and `src/domain/promptsCatalog.ts` (`isCataloguedPromptPath`, the `prompts/preflight/uni/` branch in `whenToUse`) catalogues them deliberately. No secret ships; prompts-prose is 629 KiB of a 640 KiB ceiling | LOW | Decide which side is right: narrow the catalogue glob, or change this step's rule to say the Prompt Library intentionally publishes the preflight set |
| Remote workflow conclusions for `b935c9c0` are unread | INFO | `gh run list --commit b935c9c0` with a token, before tagging |

## Files Changed
`prompts/preflight/uni/reports/ci-health.md`, `prompts/preflight/uni/reports/_triage.md`.

SEVERITY: crit=0 high=0 med=1 low=1 info=1

## Prior measurement kept on record (not repeated in this sweep)

The 2026-12-02 browser pass measured the layout on this tree. This sweep could not repeat it — the
runner has no Chromium binary — so the measurement is kept verbatim rather than replaced by
`UNVERIFIED`. It is a dated record of that pass, not a claim about today's run:

REFLOW-BROWSER: PASS — 24/24 measurements in 21.2 s with 0 retries: 12 link-openable routes at
320x512@2x and 640x512@2x, every one rendered rather than blank, answered to its own `ROUTE_TITLES`
name.

PERF: baseline recorded — home, median of 3 runs at 1280x800 / devicePixelRatio 1 / 4x CPU
throttle: LCP 160 ms (one run 1,592 ms), TBT 646 ms, CLS 0.041, load 265 ms, 48 requests.
