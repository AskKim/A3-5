SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Back Up Now rescue — state page (2026-12-18)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Bea ruled at 2026-12-17 18:04 CST, on Kim's tag bar line, that the one durable action before the V3
tag is **Back Up Now**: one press that writes a full workspace backup file from the data already on
this device, using the local file save and no network. Import and restore wait for after the tag.

The button sits on the Admin rescue screen, in the same always-cached rescue area as Admin and
Developer. Admin is reachable from the Herd header and from the Settings quick launchers, so a
keeper who cannot get past a broken page or a failed update can still open it offline. It calls the
existing full-backup builder and adds no new backup format. It blocks an empty export over a
non-empty live herd, merges the cold-store bundles when they can be read, records the backup export
in Settings, and shows the saved filename and counts.

At 390 × 844 on a stale two-build walk, build A stayed in the service worker precache while the
server changed to build B, network was cut, and the app reloaded offline. With the sample Rabbit
herd loaded (293 animals), Back Up Now opened from **Herd → header Admin** and from
**Settings → Admin** with the old build A screen, used cached responses for all 71 requests, made 0
server hits and 0 external network requests, and saved two valid files:
`pedigree-full-backup-2026-12-17-183733.json` (593,684 bytes, 293 animals, 1 embedded photo) and
`pedigree-full-backup-2026-12-17-183734.json` (593,941 bytes, 293 animals, 1 embedded photo).

The boot ceilings did not move: 1,213 KiB keeper and 1,216 KiB dev. The measured dev-preview
precache grew by 4 KiB (4,919 to 4,923 KiB) because the already-precached AdminScreen chunk grew by
3,072 bytes from the rescue card and action; no entry, chunk or static edge joined. The dev-preview
precache ceiling rose by that measured amount, 4,935 to 4,939 KiB, with Bea's ruling recorded in
both build blocks. The keeper build omits Admin, so its precache budget stayed unchanged.

Kim says the Admin panel is getting a page with links to the most recent installer builds and how
out of date they are, and linking the rescue entry and the backup from there sounds good. That is
noted here and in the plan row; it is not built in this job.

## PART 2 — FOR AI / DEVELOPERS

### Chat, base and landing

- Chat: `freebuff/76ea3e02d5a6ef96ebe83198`; fresh `origin/main` base `1113b2c70` in
  `AskKim/A3-5`; landing through the Merge Train from the queue branch. No live repository, gate
  or master prompt was changed.
- Durable plan row: T0 `[DONE]` in
  [`docs/plans/workorder-mvp-transfer-importers-and-photos.yaml`](../../plans/workorder-mvp-transfer-importers-and-photos.yaml),
  with the ruling in the goal and the measured precache ceiling exception in constraints; generated
  into [`REMAINING_WORK.md`](./REMAINING_WORK.md) (`3` open rows, `1` `[DONE]`) and
  `src/app/adminPlanRunSummary.ts`. Ruling also added to [`docs/agent/V3_TAG.md`](../V3_TAG.md).

### Code and test files

- `src/app/backupNowAction.ts` — `saveBackupNowAction` hydrates the snapshot for export when the
  store offers it, reads cold-store bundles through `loadOpfsColdBundlesForExport` (counting an
  unreadable store instead of failing the rescue), merges them with
  `mergeColdStoreBundlesIntoExportSnapshot`, refuses an empty export over a non-empty live herd,
  names the file `pedigree-full-backup-<stamp>.json` with `formatTimestampedBackupSlug`, and streams
  `generateWorkspaceBackupJsonChunks` into `downloadTextChunks` (`application/json`). Static imports
  keep the chunk graph at 115 chunks, 673 static edges and 0 cycles; no new edge was added.
- `src/components/AdminScreen.tsx` — Back Up Now rescue card after the header, with an enabled
  `Back Up Now` button, busy state, saved status (`Saved <filename> (<n> animals, <n> embedded
  photos>)`), plain error alert, and `recordBackupExport('json', filename)` on success. The store
  prop accepts optional `hydrateSnapshotForExport` and `recordBackupExport`; the Admin header
  button and Settings Admin quick launcher are the two existing offline doors.
- `src/components/__tests__/adminBackupNow.render.test.tsx` — red-first tests. Before the
  implementation the 2 tests failed because `Back Up Now` was absent; now 2 pass. With
  `navigator.onLine = false` and a `fetch` stub that throws if called, it renders AdminScreen with
  one live animal, clicks Back Up Now, asserts the saved filename and JSON parse with
  `parseWorkspaceBackupJson` (one animal named `Rescue Rabbit`), `recordBackupExport('json',
  filename)`, saved status, and `fetch` not called. The second test asserts a plain error alert
  and no download when the workspace is not ready.
- `src/app/__tests__/rescuePrecache.test.ts` — added one guard that both build blocks record
  `BACKUP-NOW-1`, Bea, 2026-12-17 and Back Up Now in their precache reasons; 5 tests pass.
- `scripts/chunk-budget.json` — dev-preview `precacheKiB` 4,935 to 4,939 (+4 measured); boot
  ceilings 1,213 KiB keeper and 1,216 KiB dev unchanged; keeper precache ceiling 4,639 KiB and
  entry ceilings unchanged. `BACKUP-NOW-1` ruling text appended to `precacheKiBReason`,
  `precacheEntriesReason`, `devPreview.reason` and `devPreview.precacheEntriesReason`; the older
  `ADMIN-DEV-BULLETPROOF-1` text and guards stay intact.

### Budget measurements and checks

- Official `npm run verify:bundle-budget` baseline on untouched base `/tmp/a35-base`: dev preview
  136 entries / 4,919 KiB, 115 chunks, 673 static edges, largest 372 KiB, boot 25 chunks /
  1,216 KiB; keeper 129 entries / 4,570 KiB, 108 chunks, 630 static edges, largest 371 KiB, boot
  25 chunks / 1,213 KiB.
- Current tree: dev preview 136 entries / 4,923 KiB (+4 KiB, +0 entries), 115 chunks, 673 static
  edges, largest 372 KiB, boot 25 chunks / 1,216 KiB; keeper 129 entries / 4,570 KiB unchanged,
  108 chunks, 630 static edges, largest 371 KiB, boot 25 chunks / 1,213 KiB. AdminScreen chunk in
  dev preview 193,348 to 196,420 bytes (+3,072 B); no new chunk, entry or edge.
- Focused tests after the change:
  `npx vitest run src/components/__tests__/adminBackupNow.render.test.tsx
  src/components/__tests__/adminScreen.render.test.tsx src/app/__tests__/rescuePrecache.test.ts
  src/hooks/__tests__/backupExports.test.ts src/hooks/__tests__/backupFileTransfers.test.ts` —
  5 files, 30 tests passed. The broader existing backup/export suites (44 files matching
  backup/export under test folders) ran 449/450 tests passed; the one failure,
  `src/domain/__tests__/syncAndExports.test.ts` `purges non-testing species records...`
  (`countSpeciesTestingRecords` expected 1, received 2), reproduces identically on untouched base
  `/tmp/a35-base`, so it is pre-existing and not caused by this change.
- `npx tsc --noEmit` exit 0; `npm run verify:layers` PASS (0 new couplings, 0 cycles);
  `npm run verify:plans` PASS; `npm run verify:bundle-budget` PASS both directions;
  `npm run verify:gates` PASS; `npm run audit:docs -- --check`,
  `npm run verify:agent-doc-links`, `npm run verify:remaining-work`, `npm run verify:wire`,
  `npm run verify:wire-index`, `npm run verify:knowledge-base` and `git diff --check` passed before
  the commit. Generated files refreshed for the new helper: `MODULES.md`, `EXTRACTION_INVENTORY.md`,
  `KNOWLEDGE_BASE.md` and `docs/agent/rules/AGENT_READING_MAP.md`.

### Stale two-build offline walk (390 × 844)

- Harness (scratch under `/tmp/backup-now-walk`, removed in Housekeeping): Node loopback server on
  `127.0.0.1`, dev-preview build base `/A3-5/` with `GITHUB_REPOSITORY=AskKim/A3-5-dev` and
  `DEV_PAGES_REPO=AskKim/A3-5-dev` so Admin is active (the live repo name would compile Admin
  hidden). Build A entry `assets/index-BwTlYto_.js`, precache 136 entries including
  `assets/AdminScreen-C368NEPw.js`; build B had a visible `SECOND BUILD MARKER` in AdminScreen
  (`assets/AdminScreen-DltlX_6V.js`, entry `assets/index-DvxuF4dR.js`). Playwright Chromium 159,
  viewport 390 × 844, service workers allowed, downloads accepted, timezone America/Chicago,
  boot-guard localStorage keys cleared by init script. The page finished sample Rabbit onboarding
  (293 animals, 327 records), the A worker controlled the page, then the server root switched to
  build B, sockets were destroyed, `context.setOffline(true)` was set, and the page reloaded
  offline against the stale A cache.
- Results: 31/31 checks passed. Offline reload loaded the old A shell and kept the non-empty herd.
  Herd → header Admin opened the cached old A Admin screen with no B marker, showed an enabled Back
  Up Now, saved and parsed the first file (293 animals, 1 photo) and showed `Saved
  pedigree-full-backup-2026-12-17-183733.json (293 animals, 1 embedded photo).` Settings → Admin
  opened the same old A screen, saved and parsed the second file (293 animals, 1 photo) and showed
  its saved status. During the offline walk: 0 server hits, 0 external requests, 71/71 responses
  served from the cached service worker, 0 console errors, 0 page errors. A screenshot of the
  offline Admin screen was inspected in `/tmp` and removed; nothing image-like was committed.

### Not done / limits

- Import and restore from Back Up Now are after the tag; only the local backup write exists.
- Kim's future Admin installer-builds page linking the rescue entry and backup is noted, not built;
  `AdminInstallerBuildsPage.tsx` was not changed.
- No physical phone/install or real deploy/CDN run; the browser walk was headless Chromium on the
  loopback dev-preview build. The online-but-unreachable stale-refresh case stays covered by the
  unit tests and the existing service-worker tests, not by this walk.

## Housekeeping

- **Removed:** scratch baseline copy `/tmp/a35-base`; stale two-build scratch
  `/tmp/backup-now-walk` (builds, harness, saved test backups, screenshot, results); temporary
  Playwright browser libraries `/tmp/pw-libs` and downloaded Chromium cache; `/tmp/backup-now-*.log`
  and `/tmp/a35-base-*.log`; temporary dynamic helper `/tmp/backupNowAction.dynamic.ts`; queue
  branch and local main reset after landing; no plan claim file was created (the plan was free and
  the T0 row was completed in the same landing).
- **Kept:** the code, test, budget and docs changes listed above (including the helper's
  `src/app/README.md` catalog row), the new state page, its two README index rows, the regenerated
  plan summary/`REMAINING_WORK.md`, the refreshed generated docs (`MODULES.md`,
  `EXTRACTION_INVENTORY.md`, `KNOWLEDGE_BASE.md`, `AGENT_READING_MAP.md`), and the wire entry. No
  backups, screenshots, scratch builds or test exports were kept in the tracked tree.
- **Why:** the job needs only those source, test, budget and record files; all walk outputs and
  temporary build copies are scratch and stay out of the repo, and Kim's broad close/clean pass was
  not requested.
