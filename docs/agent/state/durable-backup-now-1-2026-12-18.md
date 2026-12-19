SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# DURABLE-BACKUP-NOW-1 — Back Up Now rescue state page

**Last-Edited Timestamp:** 2026-12-18
**Chat:** Freebuff (branch `freebuff/76ea3e02d5a6ef96ebe83198`, one commit on fresh `origin/main`
`e41316a4c`, which carries the parallel `DURABLE-BACKUP-NOW-1` landing)
**Plan:** [`docs/plans/workorder-durable-backup-now-1.yaml`](../../plans/workorder-durable-backup-now-1.yaml)
(D1 done, D2 post-tag)

## PART 1 — FOR HUMANS

Bea ruled at 2026-12-17 18:04 CST, on Kim's tag bar line, that the one durable action before the V3
tag is **Back Up Now**: one press on the always-cached admin rescue area writes a full workspace
backup file from local data using the existing full-backup builder and the local file save, with no
network. Import and restore wait for after the tag.

**What it does.** The button sits on the Admin screen as a rescue card, in the same always-cached
rescue area as Admin and Developer, not the boot shell. Admin opens offline from the Herd header and
from the Settings quick launcher, so a keeper who cannot get past a broken page or a failed update
can still reach it. One press calls `saveBackupNowAction` (`src/app/backupNowAction.ts`): it hydrates
the snapshot for export when the store offers it, reads and merges OPFS cold-store bundles when
readable (counting an unreadable store instead of failing the rescue), blocks an empty export over a
non-empty live herd, names the file `pedigree-full-backup-<stamp>.json`, streams the existing
`generateWorkspaceBackupJsonChunks` output through the local `downloadTextChunks` save, and records
the export in Settings. No new backup format and no network call.

**Red-first tests.** `src/components/__tests__/adminBackupNow.render.test.tsx` failed 2 of 2 before
the implementation because the `Back Up Now` button was absent. Now its 2 tests pass: with
`navigator.onLine = false` and a throwing `fetch` tripwire, AdminScreen shows an enabled Back Up Now,
saves a valid full backup that parses back with the parked `Rescue Rabbit`, calls
`recordBackupExport('json', filename)`, shows the saved status, and never calls fetch; the second
test shows a plain alert and no download when the workspace is not ready.
`src/components/__tests__/adminRescueBackupNow.render.test.tsx` (the parallel landing's 2 tests) also
passes: an offline two-animal herd produces a valid file with zero fetch calls, and the Admin rescue
chunk stays out of `globIgnores`.

**Stale two-build offline walk at 390 × 844.** Build A is this merged feature tree (dev preview,
base `/A3-5/`, `DEV_PAGES_REPO=AskKim/A3-5-dev`, `GITHUB_REPOSITORY=AskKim/A3-5-dev`, entry
`assets/index-D0-DCN6K.js`, `AdminScreen-Dvt5xuw0.js`, precache 136 entries); build B added the
marker `SECOND BUILD MARKER.` in AdminScreen (`AdminScreen-BAoR2V3n.js`, entry
`assets/index-5biHJ0x2.js`). Build A was opened online once at 390 × 844, the sample Rabbit herd was
loaded (293 animals, 327 records), and its service worker controlled the page with Admin precached.
The server root then switched to build B, sockets were destroyed, `context.setOffline(true)` was
set, and the page reloaded offline against the stale A cache. Results: 31/31 checks passed.

- **From Herd:** offline reload kept the old A shell and the non-empty herd. Herd → header Admin
  opened cached build A (no B marker), showed an enabled Back Up Now, and saved
  `pedigree-full-backup-2026-12-17-185112.json` (593,684 bytes, 293 animals, 1 embedded photo) with
  status `Saved pedigree-full-backup-2026-12-17-185112.json (293 animals, 1 embedded photo).`
- **From Settings:** Settings → Admin quick launcher opened the same old A screen and saved
  `pedigree-full-backup-2026-12-17-185113.json` (593,941 bytes, 293 animals, 1 embedded photo) with
  its saved status.
- **No network:** 0 server hits, 0 external requests, 71/71 responses served from the cached service
  worker, 0 console errors and 0 page errors. No screenshot or backup stayed in the tree.

**Measured budgets.** Boot ceilings did not move: keeper boot cap 1,213 KiB (measured 25 chunks /
1,213 KiB), dev preview boot cap 1,217 KiB (keeper 1,213 KiB plus the 4 KiB `bootAllowanceKiB`).
Dev preview measured 25 chunks / 1,216 KiB, under that cap; the boot chunk ceiling is 29 in both
builds. The already-precached AdminScreen chunk grew by 3,072 B
(193,348 B to 196,420 B) inside the same 115 chunks / 673 static edges / 136 precache entries, so no
new chunk or entry joined. Dev preview (base `/A3-5/`) measured 136 entries / 4,923 KiB, +4 KiB over
the 4,919 KiB base, so the dev preview `precacheKiB` ceiling rose from 4,935 to 4,939 by that
measured amount at this landing. Later landings raised the scalar to 4,949 (`f4b4ea5e6`) and then to
4,955 (`567455ab2`), the current tip value; the reason text still repeats the 4,939 sentence.
Keeper (base `/`) measured 129 entries / 4,570 KiB unchanged and its ceilings stay
133 entries / 4,639 KiB because Admin is hidden there. Bea's ruling and both `BACKUP-NOW-1` /
`DURABLE-BACKUP-NOW-1` names are recorded in both build blocks of `scripts/chunk-budget.json`.

**Kim's installer-builds note.** Kim says the Admin panel is getting a page with links to the most
recent installer builds and how out of date they are, and linking the rescue entry and the backup
from there sounds good. That is recorded here, in the plan row and in `V3_TAG.md`; it is not built in
this job and `AdminInstallerBuildsPage.tsx` was not changed.

## PART 2 — FOR AI / DEVELOPERS

### Chat, base and parallel landing

- Chat branch `freebuff/76ea3e02d5a6ef96ebe83198`, final single commit on fresh `origin/main`
  `e41316a4c` (which already carried the parallel `DURABLE-BACKUP-NOW-1` landing from chat
  `freebuff/ada4e3bb5244d37fddb221a5`). An earlier merge commit on this branch was quarantined by
  `verify:merge-integrity` because its README conflict resolution replaced a line the parallel
  landing had added; the final tree was reapplied as one commit on current main, with no audited
  merge commit in the branch. The tree keeps one Admin rescue card and one feature: the parallel
  landing's card/tests/plan/state page are kept, while the handler now uses the hardened
  `saveBackupNowAction` helper; the duplicate rescue state page and transfer-plan row from the first
  pass were dropped. No live repository (`AskKim/Pedigree`), gate, boot ceiling or master prompt was
  changed.
- Durable plan row: D1 `[DONE]` in
  `docs/plans/workorder-durable-backup-now-1.yaml` (D2 import/restore `[TODO]` after the tag).
  Generated `docs/agent/state/REMAINING_WORK.md` and `src/app/adminPlanRunSummary.ts` were refreshed
  by the parallel landing `60d897728`, not by this commit; both rows are current at the tip
  (`verify:plan-freshness` passes).
  `workorder-mvp-transfer-importers-and-photos.yaml` was restored to main so only one plan row
  carries this work. Ruling recorded in `docs/agent/V3_TAG.md` and both build blocks.

### Code and test files

- `src/app/backupNowAction.ts` — `saveBackupNowAction` mirrors the Hub full-backup path:
  hydrate, read OPFS cold-store bundles via `loadOpfsColdBundlesForExport` (unreadable count instead
  of failure), `mergeColdStoreBundlesIntoExportSnapshot`, block an empty export over a non-empty
  live herd, `formatTimestampedBackupSlug`, `generateWorkspaceBackupJsonChunks`,
  `downloadTextChunks`. Static imports keep the chunk graph at 115 chunks, 673 static edges and 0
  cycles; no new edge. Catalog row added in `src/app/README.md`.
- `src/components/AdminScreen.tsx` — Back Up Now rescue card with busy state, saved status
  (`Saved <filename> (<n> animals, <n> embedded photos>)`), plain error alert, optional store
  hydration/export recording, and no network. The Admin header door and Settings Admin quick
  launcher are unchanged.
- `src/components/__tests__/adminBackupNow.render.test.tsx` — 2 red-first tests (failed with the
  button absent, now pass).
- `src/components/__tests__/adminRescueBackupNow.render.test.tsx` — 2 tests from the parallel
  landing, kept and passing against the merged handler.
- `src/app/__tests__/rescuePrecache.test.ts` — added guard that both build blocks record
  `BACKUP-NOW-1`, Bea, 2026-12-17 and Back Up Now in their precache reasons; 5 tests pass.
- `scripts/chunk-budget.json` — dev preview `precacheKiB` 4,935 to 4,939 at this landing (+4
  measured), later raised to 4,949 (`f4b4ea5e6`) and 4,955 (`567455ab2`) at the current tip; boot caps
  1,213 KiB keeper / 1,217 KiB dev unchanged (dev measured 25 chunks / 1,216 KiB, boot chunk cap 29);
  keeper ceilings 133 / 4,639 unchanged;
  `BACKUP-NOW-1` / `DURABLE-BACKUP-NOW-1` and Bea's ruling in all four precache reason fields.

### Measurements, checks and generated files

- `npm run verify:bundle-budget` final merged tree: dev preview 115 chunks, 673 edges, largest 372
  KiB, precache 136 entries / 4,923 KiB (+4 KiB over the 4,919 KiB base, +0 entries), boot 25
  chunks / 1,216 KiB; keeper 108 chunks, 630 edges, largest 371 KiB, precache 129 entries / 4,570
  KiB, boot 25 chunks / 1,213 KiB. Both directions pass.
- Focused tests: 7 files, 55 tests pass (the 2 new-backup test files, `adminScreen.render.test.tsx`,
  `rescuePrecache.test.ts`, `backupExports.test.ts`, `backupFileTransfers.test.ts`,
  `syncAndExports.test.ts`). The broader backup/export set (45 files matching backup/export under
  test folders) ran 452/452 tests passed after the merge.
- `npx tsc --noEmit` exit 0; `npm run verify:layers` PASS (0 new couplings, 0 cycles);
  `npm run verify:bundle-budget` PASS both directions; `npm run verify:gates` PASS; `npm run
  audit:docs -- --check`, `npm run verify:agent-doc-links`, `npm run verify:remaining-work`,
  `npm run verify:wire`, `npm run verify:wire-index`, `npm run verify:knowledge-base`,
  `npm run verify:landing-tree` and `git diff --check` pass before the commit.
- Generated files refreshed for the new helper/test and plan: `MODULES.md`,
  `EXTRACTION_INVENTORY.md`, `KNOWLEDGE_BASE.md`, `docs/agent/rules/AGENT_READING_MAP.md`,
  `docs/README.md` and `docs/agent/README.md` index rows, wire `chats.md`/`INDEX.md`.
  `REMAINING_WORK.md` and `src/app/adminPlanRunSummary.ts` were refreshed by the parallel landing
  `60d897728`, not by this commit.

### Stale two-build offline walk harness

- Scratch Node loopback server on `127.0.0.1` serving build A or B at `/A3-5/` with a request log
  and socket destroy; Playwright Chromium 159 headless shell, viewport 390 × 844, service workers
  allowed, downloads accepted, timezone America/Chicago, boot-guard localStorage keys cleared by
  init script. Builds used the dev preview repository name `AskKim/A3-5-dev` so Admin is active.
  Walk: sample Rabbit onboarding, SW control wait, switch server root to B, destroy sockets,
  `context.setOffline(true)`, offline reload, Herd → Admin → Back Up Now, header Settings → Admin
  → Back Up Now. Downloads parsed with JSON and checked for 293 animals each; files, builds,
  harness, libraries and results lived under `/tmp` and were removed in Housekeeping.

### Not done / limits

- Import and restore from the rescue area stay after the V3 tag (plan D2).
- No physical phone/install or real deploy/CDN run; the walk was headless Chromium on the loopback
  dev-preview build. The online-but-unreachable stale-refresh case stays covered by unit and
  service-worker tests, not by this walk.
- The keeper direction hides Admin, so the keeper build emits no Back Up Now button, the same as
  the rest of the Admin rescue cluster under `ADMIN-DEV-BULLETPROOF-1`.
- Kim's future Admin installer-builds page linking the rescue entry and backup is noted, not built.

## Housekeeping

- **Removed:** duplicated pass-1 state page `docs/agent/state/backup-now-rescue-2026-12-18.md`
  and its two README rows; duplicated T0 row edits in
  `docs/plans/workorder-mvp-transfer-importers-and-photos.yaml` (restored to main); scratch
  baseline `/tmp/a35-base`; stale two-build scratch `/tmp/backup-now-walk` (builds, harness, saved
  test backups, results, screenshots); temporary Playwright browser libraries `/tmp/pw-libs` and
  downloaded Chromium cache; `/tmp/backup-now-*.log` and `/tmp/a35-base-*.log`; temporary dynamic
  helper `/tmp/backupNowAction.dynamic.ts`; queue branch and local main reset after landing; no
  plan claim file was created (both plans were free and D1 completed in the same landing).
- **Kept:** the final code (`AdminScreen.tsx`, `backupNowAction.ts`), both rescue test files,
  `rescuePrecache.test.ts`, `scripts/chunk-budget.json`, `src/app/README.md` catalog row, the
  durable plan file, `V3_TAG.md`, `REMAINING_WORK.md`, generated docs (`MODULES.md`,
  `EXTRACTION_INVENTORY.md`, `KNOWLEDGE_BASE.md`, `AGENT_READING_MAP.md`), the merged state page
  and main README rows, and the wire entries. No backups, screenshots, scratch builds or test
  exports stayed in the tracked tree.
- **Why:** only files the job needs stay tracked; both parallel passes were merged into one
  feature and one plan/state record, and scratch walk outputs stay outside the repo. Kim's broad
  close/clean pass was not requested.
