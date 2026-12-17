SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Worker update fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/rules/WORKER_UPDATE.md`](../rules/WORKER_UPDATE.md)
on fresh `origin/main` `bb85a5296` (`bb85a52961dfdaa9b8473be6e86c37c64da8e410`), fetched on
2026-12-17. All 54 lines were read in one pass; no part was skipped. Every path, file name, command,
gate, state, quoted word and pointer was checked against the current tree, and the reusable
fresh-eyes read shape in `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` was read (HTTP 200, 11,422
bytes). The source page was not edited; docs only. No code, copy, gate or workflow file changed. The
page names no bridge repository; it has no `AskKim/Misc` or `AskKim/staging` reference.

**Result: 5 breaks.**

| Lines | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 16-17 | "Does a normal reload pick up the new version? \| yes" and "Does a second reload? \| yes". | `scripts/lib/worker-update.ts:17-21` says one reload serving the old build is correct, not a defect, and the check fails only when the build is still old after the second reload. `updateRows` passes the first row on `secondReloadNew` (`:88,96-98`), and the healthy test has reload 1 old, reload 2 new, reload 3 new (`src/app/__tests__/workerUpdate.test.ts:19-25,77-80`). Commit `5c058577b` says reload 1 is still the old build and reloads 2 and 3 are new. | Say a normal reload may still show the old build; the check passes when the second reload is new. |
| 8, 14-21 | "It prints one table:" followed by six answers. | `updateRows` returns five rows (`scripts/lib/worker-update.ts:94-137`); the first row combines the normal reload and the second reload. `renderTable` prints a header, a separator and five rows, and the test expects 7 lines (`src/app/__tests__/workerUpdate.test.ts:128-131`). Commit `5c058577b` calls it a five-row table. | Say the check prints a five-row table, or split the first row in the check. |
| 37-38 | "`src/sw.ts` is built in `injectManifest` mode, so `dist/sw.js` carries `self.__WB_MANIFEST`, one `{ url, revision }` per precached file." | `src/sw.ts:188` calls `precacheAndRoute(self.__WB_MANIFEST)`, and `vite.config.ts:686-689` uses `strategies: 'injectManifest'` with `filename: 'sw.ts'`. The built `dist/sw.js` has no `__WB_MANIFEST` literal; Workbox inlines the precache manifest (`src/__tests__/builtServiceWorker.test.ts:15-17`), and the built worker carries `{"revision":...,"url":...}` entries (`:53-54`). | Say `src/sw.ts` passes `self.__WB_MANIFEST` to `precacheAndRoute`, and the build inlines one `{ url, revision }` entry per precached file into `dist/sw.js`. |
| 39-40 | "this worker calls `skipWaiting()` on install and `clients.claim()` on activate." | `src/sw.ts` has no install listener. `skipWaiting()` is called only when the page sends a `SKIP_WAITING` message (`src/sw.ts:402-410`); the worker waits after install until then. `clients.claim()` is called on activate (`:451-452`). The built-worker test asserts that no install listener calls `skipWaiting` (`src/__tests__/builtServiceWorker.test.ts:43-47`). | Say the worker waits after install until the page sends `SKIP_WAITING`, then calls `skipWaiting()`, and claims open pages on activate. |
| 20-23 | "The check exits non-zero when an answer is wrong." The table says the good offline answer is "all of them, on the new one" and the good first-visit answer is "the page still renders; the console names the failure". | `updateRows` passes the offline row when `offlineRoutesTried > 0` and every route opens (`scripts/lib/worker-update.ts:118-127`); it does not require `offlineOnSecondBuild`. It passes the first-visit row when `firstVisitRendered` is true (`:128-136`); it does not require a console error. `summary` fails only when a row's `pass` is false (`:152-163`). A probe with `offlineOnSecondBuild: false` and `firstVisitConsoleErrors: []` returned all five rows `pass: true` and `ok: true`. | Say the check reports which build opened the offline links and how many console errors were named, but only fails when a deep link does not open or the first visit does not render; or tighten the pass conditions. |

### Fix status (2026-12-17)

All five breaks still held on fresh `origin/main` `14462f2a3` when re-checked before the edit; none
was moot. The source page was fixed in commit `dd24af065`; no app code, copy, gate, script, test or
other rules page changed.

| Break (lines) | Status | Fix commit and result |
| --- | --- | --- |
| Normal reload answer (16-17) | Fixed | `dd24af065` — the table now says a normal reload may still show the old build and reload 2 is new. |
| Six answers vs five printed rows (8, 14-21) | Fixed | `dd24af065` — the page now says it prints a five-row table, and the table has five rows with the first row covering reload 1 and reload 2. |
| `dist/sw.js` wording (37-38) | Fixed | `dd24af065` — the page now says `src/sw.ts` passes `self.__WB_MANIFEST` to `precacheAndRoute`, and the build inlines one `{ url, revision }` entry per precached file into `dist/sw.js`. |
| `skipWaiting()` on install (39-40) | Fixed | `dd24af065` — the page now says the worker waits after install until the page sends `SKIP_WAITING`, then calls `skipWaiting()` and claims open pages on activate. |
| Pass/fail enforcement (20-23) | Fixed | `dd24af065` — the page now lists the five fail conditions and says the offline row reports the build and the first-visit row reports the console error count; neither is a pass condition. |

### What matched

- Page shape: title on line 1, both `PART 1 — FOR HUMANS` and `PART 2 — FOR AI / DEVELOPERS`
  headings on lines 3 and 32, 54 lines, no Markdown links, and no bridge-repo name. The page is
  indexed in `docs/README.md` lines 295 and 626 and `docs/agent/README.md` line 362; the existing
  rows match the page topic.
- Command and files: `npm run check:worker-update` is at `package.json:99` and maps to
  `tsx scripts/check-worker-update.ts`; `scripts/check-worker-update.ts`,
  `scripts/lib/worker-update.ts` and `src/app/__tests__/workerUpdate.test.ts` exist, and the test
  imports the lib.
- Gates: `scripts/gates.json` has no worker-update entry, and `scripts/README.md:132` says the
  check is not in the gates. The script comment also says it is not in the gates.
- Builds: version A is `npm run build` in this tree (`scripts/check-worker-update.ts:139`); version B
  is `git archive HEAD` unpacked in a temporary folder (`:79-93`), with `node_modules` symlinked in
  (`:85`) and the Getting Started heading marked ` (second build)` by `markSecondBuild` (`:87`,
  `scripts/lib/worker-update.ts:32-34`, `src/components/GettingStartedScreen.tsx:357-364`). Both are
  served by `serveDist` on `PORT = 47831` (`scripts/check-worker-update.ts:58,141,163`), and
  `serveDist` takes an optional `port` (`scripts/browser-harness.ts:49-51,81-83`).
- Page reads: `pageIdentity` reads the first `h1` and `page.title()` (`scripts/check-worker-update.ts:110-116`);
  `cacheEntries` reads `caches.keys()` and `caches.open()` inside `page.evaluate` (`:98-107`).
  `landingShellRevisions` compares the URL pathname with `/index.html` (`scripts/lib/worker-update.ts:60-72`),
  so `import-export/index.html` is not counted; `scripts/prerender.ts:176,222` has the
  `importExport` page, and `vite.config.ts:728-743` excludes both the route id and the slug from the
  precache.
- Limits: the check serves both builds from the local `serveDist`, not the host; it blocks
  `**/sw.js` in a fresh context (`scripts/check-worker-update.ts:215`); it does not test a tab left
  open for days, storage quota failures or data migration.
- Cache path: `src/sw.ts:188-189` calls `precacheAndRoute(self.__WB_MANIFEST)` and
  `cleanupOutdatedCaches()`; `clients.claim()` is on activate (`:451-452`).

### Notes

- The page has no SPDX header on lines 1-2. Seven of the 47 rule pages also lack one, so this is
  noted, not counted as a claim break.
- The page says "one word changed in the Getting Started heading" (line 6); the marker adds
  ` (second build)` (two words). Part 2 states the exact marker, so this is a wording note, not a
  separate break.
- The page says two builds and a browser run cost "about four minutes" and advises running the
  check "before a release" (lines 23-25). The tree records neither figure nor that release step;
  `scripts/README.md:132` names the same change triggers without the release advice. These are not
  counted as breaks.
- The page says `document.title` is the app's own (line 48); that matches `pageIdentity` reading
  `page.title()`, and the app sets the title through `useRouteChrome` from `ROUTE_TITLES`. The lib
  comment at `scripts/lib/worker-update.ts:13-15` says the marker reaches `document.title`, but the
  script patches only the Getting Started heading; this is outside the page.

## PART 2 — FOR AI / DEVELOPERS

**Base.** Fresh `origin/main` `bb85a52961dfdaa9b8473be6e86c37c64da8e410` (`bb85a5296`), fetched
2026-12-17. `docs/agent/rules/WORKER_UPDATE.md` is 54 lines; its content commit is `5c058577b`
(2026-12-13 12:04 UTC), and it moved to `rules/` in `ad82a13d3` (2026-12-14). Read-only on the
source page; docs only; no code, copy, gate or workflow changed.

**Evidence read.**
- `docs/agent/rules/WORKER_UPDATE.md` (54 lines).
- `scripts/check-worker-update.ts`, `scripts/lib/worker-update.ts`,
  `src/app/__tests__/workerUpdate.test.ts`, `src/__tests__/builtServiceWorker.test.ts`.
- `src/sw.ts`, `vite.config.ts`, `scripts/browser-harness.ts`, `scripts/prerender.ts`,
  `src/components/GettingStartedScreen.tsx`, `src/hooks/useRouteChrome.ts`.
- `package.json`, `scripts/gates.json`, `scripts/README.md`, `docs/README.md`,
  `docs/agent/README.md`, `dist/sw.js`.

**Probes run.**
- `npm run rules:load` PASS; receipt `/tmp/pf-rules-receipt.bb26a9e0ec59.json`.
- `git fetch origin main` and `git log -1` showed base
  `bb85a52961dfdaa9b8473be6e86c37c64da8e410`; `git log --follow` showed `5c058577b` and `ad82a13d3`.
- Work shape fetch: `https://raw.githubusercontent.com/AskKim/buffy/main/agent/IDLE_WORK_SHAPES.md`
  HTTP 200, 11,422 bytes.
- `npx tsx -e` probe of `updateRows` with `offlineOnSecondBuild: false` and
  `firstVisitConsoleErrors: []` returned all five rows `pass: true` and `summary(rows).ok: true`.
- `grep` of `dist/sw.js`: no `__WB_MANIFEST` literal; `SKIP_WAITING` and `skipWaiting` present;
  `revision` and `url:` entries present.
- `grep` of `scripts/gates.json`: no worker-update entry.
- Standing checks on this findings branch: `npm run audit:docs -- --check`,
  `npm run verify:agent-doc-links`, `git diff --check`; results are in the landing report.

**Coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-13 | Title, Part 1 promise, two builds, one-word marker, command | command and builds match; marker wording note; no SPDX header note |
| 14-21 | Six-answer table and good answers | normal reload break; six vs five rows break; offline build and console pass/fail break |
| 23-25 | Exit code, cost, not in gates, run triggers | exit code and not-in-gates match; four-minute and before-release claims not tree-proven |
| 27-30 | What the check cannot check | local harness, blocked `sw.js`, days-open, quota and migration limits match |
| 32-35 | Part 2 command, script, lib, test paths | match |
| 37-41 | `injectManifest`, `self.__WB_MANIFEST`, `skipWaiting`, `clients.claim`, cleanup | manifest wording break; `skipWaiting` on install break; cleanup and `clients.claim` match |
| 43-46 | Version A/B builds, `node_modules`, heading marker, `serveDist` port | match |
| 48-51 | Heading marker, `document.title`, cache reads, shell path count | match; title marker comment outside page |
| 53-54 | Failing answer as a plan row | guidance; no tree claim |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. The read changed no source page, code, copy, gate or workflow.
