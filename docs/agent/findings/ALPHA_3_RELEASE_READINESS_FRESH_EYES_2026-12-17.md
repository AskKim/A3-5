SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Alpha 3 release readiness fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/rules/ALPHA_3_RELEASE_READINESS.md`](../rules/ALPHA_3_RELEASE_READINESS.md) on fresh
`origin/main` `e578e205b` (`e578e205bbedecc59b85018a6ebe4456cf13dd6c`). All 88 lines (65 non-blank)
were read and each path, command, quote, owner row and state was checked against the tree and the
public GitHub API. The source page was not edited; no code or copy changed.

**Result: 9 breaks.**

| Lines | What the page says | What the tree shows | Proposed wording |
| --- | --- | --- | --- |
| 8-9 | "The code is green. Nothing in the app stops a release now. What stops it is your four decisions, three refactors nobody has started, and an old sweep." | `docs/agent/V3_TAG.md` (Kim's decision 2026-12-14, Last-Edited 2026-12-15) sets a narrower V3 gate: CSV import, and reading records back from the Breeding month grid; Evans and Everbreed are out; the phone bar says the 2026-12-13 data-loss/database failures must be gone, and "The bar is not met on this record ... the tag call stays Kim's." `docs/agent/team/STATE_OF_PLAY.md` says the V3 gate is a friend importing CSV, using the app for a day without a dead end, and getting data out and back whole. The page content last changed in `2d73d20d1` on 2026-12-12, before that decision. | State the current V3 gate and the unmet device bar from `V3_TAG.md`, or mark this as the 2026-12-12 release reading. |
| 17 | "`npm run verify` exit 0: `verify:gates` PASS, 603 of 603 test files, coverage floor green." | `npx vitest list --filesOnly` on `e578e205b` lists **796 test files**; `docs/agent/state/tag-gates-at-tip-2026-12-16.md` recorded 764 files / 8,306 tests at `1909ebfbe`, and `docs/agent/state/coverage-weak-spots-2026-12-17.md` records 8,475 tests after rows 8-14. 603 was the count at `f90aff6c`. | Put the date on the count (`603 of 603 test files on f90aff6c`) or refresh it to the current run. |
| 20 | "`verify:versions` PASS (9 checks, `0.1.0-alpha.3`, schema 6, versionCode 2)." | `npm run -s verify:versions` on `e578e205b` prints `PASS — 12 checks`, adding the changelog note and the desktop `Cargo.toml` and WiX versions. | Change 9 checks to 12 and name the desktop checks, or drop the check count. |
| 31 | "12 rows, **9 distinct findings**: 4 yours, 3 unowned refactors, 1 stale sweep, 1 CI row awaiting a run's step list ..." | `npm run -s preflight:report` still gives `WART_TOTAL crit=0 high=12 med=28 low=20 info=38`, but `high=12` includes `click-through` high=1. `prompts/preflight/uni/reports/click-through.md` says fresh setup landed on All Species instead of Dashboard and needs one product decision from the owner; neither half was taken. The page's breakdown and "Red, and yours" list do not name it. | Add the first-run landing decision (All Species or Dashboard) to the owner list and Her order, or say why it is outside this list. |
| 38-40 | Closed-table evidence: "18 tests pass", "43 tests pass", "90 tests pass". | The same file groups on `e578e205b` now pass **20**, **52** and **115** tests: exporters (`exporterModuleMap.test.ts` plus `backupExportSurfaces.render.test.tsx`) 20; breeding (`useBreedingResiduals.test.ts` plus `careAndBreedingWritesResiduals.test.ts`) 52; the six door test files plus `snapshotRestoreRoundTrip.test.ts` 115 (the six door files alone are 109). The commit messages recorded 18, 43 and 90 at the time, so the counts are stale, not invented. | Drop the counts or refresh them to 20, 52 and 115. |
| 43-44 | "a custom junior age (a cavy at 5 months) to the 6-month rabbit default" | `src/domain/models/helpers.ts:899-903` returns `4` for `/cavy|guinea/i` and `6` otherwise; `src/domain/models/speciesPresets.ts:214` gives the cavy preset `juniorAgeMonths: 4`. A cavy whose custom 5-month age was lost would fall back to 4 months, not the 6-month rabbit default. | Say "a rabbit at 5 months to the 6-month default (or a cavy to its 4-month default)". |
| 52-62 | Four "Red, and yours" decisions plus two "Also still open" owner items, including "AI Studio key rotation (`settings-rotate-leaked-key`)". | `src/domain/humanAttentionRegister.ts` has 5 sections and **64 open items** (10 hard); the release section alone has 7 rows (`release-human-testing`, `release-post-merge-smoke`, `release-offline-reload`, `release-recovery-accepted`, `release-final-go-no-go`, `release-dispatch`, `release-branch`). The page names only 2 release rows and omits hard rows such as `release-branch`, `account-android-signing` and `account-verification-strings`. `settings-rotate-leaked-key` is "Rotate the leaked Google API key in the home repository"; its summary and note say the owner marked the Google Cloud project for deletion on 2026-12-10 and the row waits for a recheck on **2027-01-09**, not an AI Studio key rotation now. | Point to the owner register for the open release rows, and say the leaked-key row is deferred to the 2027-01-09 recheck. |
| 64-65, 79-81 | "13 files over 2,000 lines, 90 functions over 250 lines, the 1,375-line `useWorkspaceStore` body"; later "the store body is 1,436 lines ... every named file is now 24–897 lines, leaving two files over the line." | `npm run -s audit:long-functions` on `e578e205b` reports **143** function bodies over 250 lines across 736 files. Only **one** `src` file is over 2,000 lines: `src/components/__tests__/componentsBindingBacklogResiduals.test.tsx` at 2,113; `src/domain/pdfExporter.ts` is now 56 lines. Named files run 25–897 lines (`models.ts` 25, `JudgeNotebookScreen.tsx` 897), not 24. `src/hooks/useWorkspaceStore.ts` is 1,630 lines; the hook runs lines 174–1627, **1,453 lines** by the refactor plan's count, not 1,375 or 1,436. `REFACTOR_PLAN_WORKSPACE_STORE.md` also records "Cut 1, done" and the `pdfExporter.ts` split, so "nobody has started" is stale for those items. | Refresh the counts and status: 143 long functions, one file over 2,000 lines, 25–897 named range, 1,453-line store body, Cut 1 and the PDF split done; keep "no hook block over 80 lines" (max 68, `storeSliceBoundary` passes). |
| 68-72, 85-86 | "Pages run **49034192224** on **`952ddae17`** completed success, and the site answers 200 with the fresh bundle `assets/index-BXI_gtXb.js` ..."; "run the release dispatch on `main` — that unblocks the site, the APK and the installed-upgrade proof in one move." | Run 49034192224 on 952ddae17 is the **A3-5 preview** success from 2026-12-12. On 2026-12-17 the latest completed A3-5 Pages run is **50088864990** on **`cff50d4ea`** (success, 15:29 UTC), and `https://askkim.github.io/A3-5/` serves `assets/index-BgGyBN7y.js`; run 50092132130 on `e578e205b` was in progress. The public site is `AskKim/Pedigree`, `release` branch (`docs/DEPLOY_WHAT_PUBLISHES_WHAT.md:14-16`), and `https://askkim.github.io/Pedigree/` answers 200 with `assets/index-Gy6j0lg1.js`. `prompts/preflight/uni/reports/release-plan.md` puts **Press Deploy Pages in AskKim/Pedigree** after the dispatch, and the hard owner row `release-branch` says nothing is live until the release branch is promoted and published. | Name the A3-5 preview run and bundle with its date, separate the preview from the live `AskKim/Pedigree` release branch, and add the promote-plus-Dispatch-Pages step for live. |

### Fix status (2026-12-17)

All 9 breaks are fixed in
[`ALPHA_3_RELEASE_READINESS.md`](../rules/ALPHA_3_RELEASE_READINESS.md) in commit
`c2447c141` (`c2447c14133ea30907646f28e0ac170e2beea309`), on fresh `main` `fa6d51ea8`. Numbers were
re-measured right before the edit:

| Break | Status | What changed |
| --- | --- | --- |
| 1 (lines 8-9) | Fixed in `c2447c141` | Current V3 gate and unmet phone bar stated from `V3_TAG.md`; tag call stays Kim's. |
| 2 (line 17) | Fixed in `c2447c141` | Test files re-measured at **796**; measured tip is `fa6d51ea8`, 2026-12-17. |
| 3 (line 20) | Fixed in `c2447c141` | `verify:versions` now lists **12 checks**, including changelog, Cargo.toml and WiX. |
| 4 (line 31) | Fixed in `c2447c141` | First-run landing decision added as a yours item and to Her order; breakdown now 5 yours, 10 distinct. |
| 5 (lines 38-40) | Fixed in `c2447c141` | Focused runs re-measured and pass **20**, **52** and **115** tests. |
| 6 (lines 43-44) | Fixed in `c2447c141` | Wording now says rabbit to 6-month default or cavy to its 4-month default. |
| 7 (lines 52-62) | Fixed in `c2447c141` | Points to owner register (64 open, 10 hard, 7 release rows), names omitted hard rows, and says leaked-key row waits for the 2027-01-09 recheck. |
| 8 (lines 64-65, 79-81) | Fixed in `c2447c141` | Re-measured: **143** long functions, one file over 2,000 lines (2,113), named files 25–897, store 1,630 lines and hook 174–1627 (1,454), Cut 1 and PDF split done. |
| 9 (lines 68-72, 85-86) | Fixed in `c2447c141` | Names A3-5 preview run **50092840417** on `b259edcda` with bundle `assets/index-DlnRFTw0.js`, separates live `AskKim/Pedigree` `release` (`index-Gy6j0lg1.js`), and adds promote plus Deploy Pages. |

### What matched

- Header, title, measured tip `f90aff6c` (`2026-12-12T22:22:49Z`) and the link
  [`REFACTOR_PLAN_WORKSPACE_STORE.md`](../rules/REFACTOR_PLAN_WORKSPACE_STORE.md) resolve.
- Every named path exists: `scripts/chunk-budget.json`, `src/storage/sqliteSchema.ts` (the
  `junior_age_months` column at line 42), `src/storage/webSqliteSchema.ts` (the forward-only
  `ALTER TABLE species_profiles ADD COLUMN junior_age_months` at line 42),
  `src/storage/sqliteRowWriters.ts` (`upsertSpeciesRow` at line 168, write at 186),
  `src/storage/sqliteRowMappers.ts` (`mapSpeciesProfileRow` at line 376, read at 382),
  `src/storage/__tests__/snapshotRestoreRoundTrip.test.ts`, `MODULE_STATUS` in
  `src/app/moduleHiderIds.ts`, and the Kits chip in `src/components/herd/herdSelectors.ts:98`.
- The exporters fix is present: `kindling-records-csv` maps to `csv-exporter` in
  `src/components/ImportExportHubScreen.tsx:93`, and `exporterModuleMap.test.ts` guards the map.
- The four restored storage places and `snapshotRestoreRoundTrip` match; the seven-file focused
  run that includes it passes 115 tests.
- `lightningcss` matches: `package-lock.json` holds 12 `lightningcss` packages, all `MPL-2.0`,
  and `THIRD_PARTY_NOTICES.md:71-82` lists the same 12; `attribution-audit.md` leaves the licence
  call open.
- The chunk ceiling is still **4488** in `scripts/chunk-budget.json`; the 2026-12-16 state page
  records `verify:chunks` PASS at 4,397 KiB. `npm run -s preflight:lint` passes on `e578e205b`.
- `npm run -s preflight:report` prints the exact quoted `WART_TOTAL` line. The
  `agent-optimization-audit` row is now high=0, med=2, info=5, and its report carries the
  2026-12-12 record correction.
- The named owner rows `release-dispatch`, `release-final-go-no-go`, `account-search-console`,
  `account-bing`, `account-oauth-two-device-proofs`, `device-apk-upgrade` and
  `settings-rotate-leaked-key` all exist. No tag exists yet in the A3-5 tags API, matching the
  page's un-dispatched release.
- The `release-dispatch` summary says the release run creates the tag; the page's "tag and
  dispatch are yours" matches owner control, though the tag is made by the run, not typed by hand.
- The page names no old `AskKim/Misc` reference, so the `AskKim/staging` rename note changes
  nothing here.

### Notes (not counted as breaks)

- GitHub API checks on `f90aff6c`: Preflight CI run 2406 and Repo Guardrails run 2672 both
  completed success; CI run 2594 was created at the same time and later completed **cancelled**.
  The page's "still queued when this was read" is historical only. CI run 2592 on `1ed4120` was
  not located in the public API pages queried; not counted.
- `release-check-p2` still records two highs from 2026-12-12; the two breeding tests were fixed in
  `d48e0c55b`, and the preflight total still reads the report's old numbers. The page's quoted
  `WART_TOTAL` is accurate to `preflight:report`, not proof the gate was rerun after the fixes.
- Full `npm run verify` and `npm run build` were not rerun by this read. Counts and pass states
  come from the fresh tree, focused tests, and the dated state pages named above.
- The sentence "None of them can break the release if left alone" is a judgment, not counted;
  its supporting measurements are break 8.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `e578e205bbedecc59b85018a6ebe4456cf13dd6c` (`e578e205b`), fetched
at read start after an earlier fetch at `f6421636d`. `docs/agent/rules/ALPHA_3_RELEASE_READINESS.md`
was unchanged between the two tips: blob `cb10742067720eb3df4cc826a4e9508c8fb2de01`. It is 88 lines
(65 non-blank); last content commit `2d73d20d1` on 2026-12-12, rename commit `ad82a13d3` on
2026-12-14. Docs only; the source page was not edited.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `git fetch origin +refs/heads/main:refs/remotes/origin/main` and `git log -1 origin/main` | `e578e205bbedecc59b85018a6ebe4456cf13dd6c`, 2026-12-17T15:38:47Z |
| `wc -l` and non-blank count on `ALPHA_3_RELEASE_READINESS.md` | 88 lines, 65 non-blank |
| `npm run -s verify:versions` | PASS — 12 checks: version, schema, Android versionCode, changelog, Cargo.toml, WiX |
| `npm run -s audit:long-functions` | 143 function bodies > 250 lines (35 `.ts`, 108 `.tsx`) across 736 files |
| `find src` + `wc -l` for files > 2,000 lines | only `src/components/__tests__/componentsBindingBacklogResiduals.test.tsx` (2,113) |
| `wc -l src/hooks/useWorkspaceStore.ts`; hook span | 1,630 lines; hook starts 174, ends 1627 (1,453 lines by the plan's count) |
| `npx vitest list --filesOnly \| wc -l` | 796 test files |
| Focused `npx vitest run` | exporters 20 tests; breeding 52 tests; doors plus snapshot 115 tests, all pass |
| `npm run -s preflight:report` | exact `WART_TOTAL crit=0 high=12 med=28 low=20 info=38`; `WARTS_BLOCKERS=9` |
| `npm run -s preflight:lint` | `PREFLIGHT_LINT_OK` |
| Register probe on `src/domain/humanAttentionRegister.ts` | 5 sections, 64 items, 7 release items, 10 hard tiers |
| GitHub API: Actions runs on `f90aff6c` | Preflight CI 2406 success; Repo Guardrails 2672 success; CI 2594 cancelled |
| GitHub API: latest A3-5 Pages runs | 50088864990 `cff50d4ea` success; 50092132130 `e578e205b` in progress |
| `curl https://askkim.github.io/A3-5/` and `/Pedigree/` | 200; A3-5 HTML references `assets/index-BgGyBN7y.js`; Pedigree references `assets/index-Gy6j0lg1.js` |
| File probes | all paths in the page exist; `lightningcss` 12 packages all MPL-2.0; `storeSliceBoundary` max hook block 68 lines; `snapshotRestoreRoundTrip` passes |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-2 | SPDX header | match |
| 4-6 | title and PART 1 heading | match |
| 8-9 | release position: green code, four decisions, three refactors, old sweep | break 1: current `V3_TAG` gate and unmet device bar are missing; page predates the 2026-12-14 decision |
| 11-13 | PART 2 heading and measured tip `f90aff6c`, 2026-12-12 | match: tip is real (2026-12-12T22:22:49Z), reading is dated |
| 15-16 | "Passes today" heading | break 2: counts are from `f90aff6c`, not today |
| 17 | `npm run verify`, 603 of 603 test files, coverage floor | break 2: test-file count is now 796; code state not rerun with full `verify` |
| 18-19 | build exit 0, `verify:chunks` PASS, ceiling 4488 | match: ceiling 4488 unchanged; state page records chunks PASS at 4,397 KiB |
| 20 | `verify:versions` 9 checks | break 3: now 12 checks |
| 21 | `preflight:lint` OK, `audit:docs` 0 findings | match: preflight lint passes; docs audit checked after this page |
| 22 | Preflight CI and Repo Guardrails on `f90aff6c`; CI #2594 queued | match for the two named checks; CI #2594 later cancelled; historical queued note |
| 24-29 | WART quote and gate failure | match: `preflight:report` prints the exact totals and failure condition |
| 31-32 | 12 rows / 9 distinct: 4 yours, 3 refactors, 1 sweep, 1 CI; duplicate rows | break 4: `click-through` first-run decision is omitted; `crawl-setup` and `crawl-guide` share one crawl report |
| 34-41 | closed table: exporter fix, breeding tests, door tests, agent-opt ledger row | fixes and names match; break 5 on counts 18/43/90; agent-opt row now high=0 |
| 43-48 | `juniorAgeMonths` data-loss fault and four storage places; `snapshotRestoreRoundTrip` | four places and passing test match; break 6 on the cavy fallback |
| 50-62 | Red-and-yours list and also-still-open rows | named rows exist; break 7 on missing current rows and the deferred/misnamed key row |
| 64-65 | 13 files, 90 long functions, 1,375-line store, stale 17-step sweep | break 8 on all three counts and started status; sweep is still stale in `release-check-p2` |
| 68-72 | deploy run 49034192224, `952ddae17`, bundle `index-BXI_gtXb.js`, first green after ten reds | break 9: historical A3-5 preview run, not current or live |
| 74-81 | refactor highs judged; plan link; 1,436 body, 24–897 range, two files over line | plan link exists; break 8 on current counts/status; no-block-over-80 matches |
| 83-88 | Her order: lightningcss + release dispatch unblocks site/APK; Search Console + sitemap + OAuth proofs | lightningcss, Search Console and OAuth rows match; break 9 on dispatch not publishing live and missing promote/press |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. No source-page edit, code or copy change.
