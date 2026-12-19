SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — help doc 2: Backups, Restore and Snapshots (2026-12-19)

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

This is the second drafted keeper help doc, **Backups, Restore and Snapshots**, requested by Bea on
2026-12-19 05:40 CST. It follows the first doc, `Active, Archived, and Retired`, and sits in the
same place: the documentation module data (`KEEPER_HELP_DOCS` in
`src/components/HelpDocumentationModal.tsx`). The documentation module still ships hidden, the
modal still shows its honest "still being written" notice and no guide content, and there is still
no doc list. No app screen changed.

The doc is written in keeper words from what the app does today, checked against the code and the
state pages. It covers:

- **Backups** — a full copy the keeper keeps in a file the app never locks; the files the app
  writes (Complete Archive `.ZIP`, Photos Folder Archive `.ZIP`, Timestamped Full Backup `.JSON`,
  Database Only `.JSON`, raw `.SQLITE`, and the `.CSV` roster which is not restorable), optional
  passphrase encryption of `.ZIP`/`.JSON`, and the files the app reads back (`.JSON`, complete and
  photos-only `.ZIP`, raw `.SQLITE` where SQLite is available).
- **Snapshots** — a fast internal rescue copy the app makes for stability; keepers do not manage
  it; it is no substitute for a backup; there is no instruction to rely on snapshots to get records
  back.
- **Restore** — what the keeper sees at Import / Export → 02 · Imports → 2A (Merge, Restore /
  Replace, Load `.SQLITE File`), the Pre-Restore Inspector and its counts, mode, Replace Impact
  Summary, dropped-animal names and safety-backup line, what a Replace does to current records,
  that the safety backup stays in this browser, the read-back check and rollback sentence, and the
  settings/bookkeeping and cold-store behaviour.
- **Files the app refuses** — the proved refusal sentences for an older backup, a newer backup, a
  file that is not an app backup, a foreign `.CSV` or Evans `.XPEDX` at a backup door, a foreign
  `.ZIP`, a SQLite database from another program, a cut-short or too-small `.SQLITE` backup, and an
  empty, half-written or empty-structure JSON backup; each refuses before anything changes and
  leaves records untouched.
- **A backup is a copy, not a promise** — Kim's rule, with the plain next step: keep your own copy
  outside this browser, more than one copy in more than one place.
- **Before a restore or an erase** — download a fresh `.ZIP`/`.JSON` first; check the Pre-Restore
  Inspector; know that the safety backup lives in this browser; and before Settings → `Start over:
  erase everything in this browser`, use `Download a backup first` and type `erase everything`.

### Where each claim comes from

| Doc part | Comes from code and state pages |
| --- | --- |
| Backup is a full copy in a file the app never locks; writes to Downloads | `src/components/hub/HubBackupPanel.tsx:166-168,314-316` (self-contained archives go to Downloads); backup files are browser downloads (`handleDownload*` in `src/components/hub/useHubBackupActions.ts`), not locked app data. |
| Backup formats written | `src/components/hub/HubBackupPanel.tsx:343-450` (`Complete Archive (.ZIP)`, `Timestamped Full Backup (.JSON)`, `Database Only (.JSON, Skip Photos)`, `Herd (.CSV)`, `Photos Folder Archive (.ZIP)`, `Download Raw .SQLITE DB`); `src/domain/backupArchive.ts` contents (`pedigree-backup.json`, `records/animals.csv`, `photos/manifest.json`, `binder/*.htm`, `README.txt`); `.SQLITE` keeps full database even with sample exclusion (`HubBackupPanel.tsx:331-332`). |
| Passphrase encryption and prompt | `HubBackupPanel.tsx:254`; `HubImportsPanel.tsx:442-493` (Unlock Encrypted Backup prompt). |
| Formats read back | `HubBackupPanel.tsx:168` (`.JSON` and `.ZIP` restorable, `.CSV` not); `hub/HubImportsPanel.tsx:243-248,357-380` (`.JSON`, `.ZIP`, `.SQLITE`); `HubBackupPanel.tsx:561-563` (raw `.SQLITE` disabled when WebAssembly SQLite unavailable); `docs/agent/state/refuse-old-and-foreign-backups-2026-12-19.md` (legacy v4 restores); `src/domain/backupArchive.ts` (photos-only ZIP merged onto matching animals). |
| Snapshot is an internal rescue copy; no substitute for a backup | Brief wording from Bea 2026-12-19 05:40; internals in `src/storage/storageProtection.ts:88-91,294-388` (rolling IndexedDB snapshots, `MAX_ROLLING_BACKUPS = 3`), `src/components/UnifiedBackupVaultPanel.tsx:10-13` (monthly auto, pre-upgrade, pre-reset, manual vault snapshots + rolling fallback), `src/components/FactoryResetPanel.tsx:185-190` (erase removes rolling and internal backups). |
| Restore doors and Pre-Restore Inspector | `src/components/hub/HubImportsPanel.tsx:315-380` (Merge / Restore-Replace / Load `.SQLITE File`), `:501-660` (inspector tiles, Replace Impact Summary, dropped animals, safety-backup line, Merge Impact Summary, confirm/cancel buttons). |
| Replace effect, safety backup, read-back check and rollback | `src/hooks/workspaceStore/restoreOrchestrator.ts:142-226` (safety rolling/OPFS/native copy first, replace, checksum/row-count read-back, rollback with `Restore verification failed`); `src/hooks/workspaceStore/useBackupExports.ts:191-207` (pre-reset safety copy); `docs/agent/state/restore-preview-shows-and-named-drops-2026-12-15.md` (named drops). |
| Settings and backup history after restore; cold-store animals land in the herd | `docs/agent/state/two-device-handoff-2026-12-19.md` (backup-history keys cleared/replaced; workspace name from backup); `src/domain/backupStatus.ts` (`stripRestoredBackupBookkeeping`, `releaseRestoredColdStoreFlags`); `restoreOrchestrator.ts`. |
| Refusal sentences | `src/components/hub/backupSentences.ts` (`describeOlderSchemaRefusal`, `describeNewerSchemaRefusal`, `describeEmptyBackupStructureRefusal`, `describeWrongFileRefusal` including the `OLD-FILE-5` foreign SQLite branch, `describeCutShortSqliteRefusal` for `OLD-FILE-6`, CSV and `.XPEDX` branches, half-backup sentence); `src/storage/webSqliteSchema.ts` (`assertDatabaseIsAppBackup`); `src/domain/workspaceBackupParsing.ts`; `docs/agent/state/old-backup-and-other-product-files-2026-12-18.md`; `docs/agent/state/refuse-old-and-foreign-backups-2026-12-19.md`. |
| A backup is a copy, not a promise | `docs/agent/team/DECISIONS.md:19` (Kim's rule, folded); brief. |
| Before restore or erase | `src/components/hub/HubImportsPanel.tsx:640-644` (safety backup line), `:628-631` (Merge rule); `src/components/FactoryResetPanel.tsx:121-128,185-190,197-243` (`Download a backup first`, typed `erase everything`, erase list, cannot be undone); `docs/agent/state/settings-erase-all-position-1-2026-12-18.md` (panel is last on Settings). |

### Fresh main merge and SQLite refusal fixes

This branch started on fresh main `076a7576f`. While the doc was written, `origin/main` moved to
`afb2dfabf` and the two SQLite refusal fix jobs landed: `OLD-FILE-5` in `adef66204` (foreign SQLite
refused before the Pre-Restore Inspector) and `OLD-FILE-6` in `74a76bfb2` (cut-short or too-small
SQLite gets a cut-short sentence). The branch merged `afb2dfabf` in `3a70396c8`, and the doc now
includes both refusal sentences: `"file.sqlite" is a SQLite database from another program, not a
backup from this app. Nothing in your records were changed.` and the two cut-short/too-small
sentences. `docs/agent/state/refuse-old-and-foreign-backups-2026-12-19.md` records both fixes closed.

### Open cases noted

- **Snapshot management wording — open.** The brief says "Keepers do not manage it" and the doc
  uses that sentence. The current Import / Export hub still shows a `Local Backups` list with
  `Save Snapshot Now`, `Restore` and `Delete` for local and rolling snapshots
  (`src/components/UnifiedBackupVaultPanel.tsx:335-355,390-559`), and the Welcome Back door lists
  browser-held backups (`docs/agent/state/welcome-back-2026-12-15.md`). If keepers should not have
  those controls when the guides show, that needs its own job; the doc does not tell keepers to
  rely on snapshots.
- **Guides screen and doc display** — still not built; the modal keeps its notice and never renders
  `KEEPER_HELP_DOCS`; `documentation` is still `HIDDEN` in `src/app/moduleHiderIds.ts:170` and
  stubbed out in the keeper build.

### Checks

Focused tests: `npx vitest run src/components/__tests__/HelpDocumentationModal.test.tsx src/components/__tests__/shellModals.render.test.tsx src/app/__tests__/hiddenOmissionPlan.test.ts`
— results are in the landing hand-off. `npx tsc --noEmit`, `npm run lint`, `npm run verify:gates`,
`npm run audit:docs -- --check`, `npm run verify:readmes`, `npm run verify:wire`,
`npm run verify:wire-index`, `npm run verify:landing-tree` — results are in the landing hand-off.
The documentation module's own checks are the modal tests, `shellModals.render.test.tsx` (the
gated doors) and `hiddenOmissionPlan.test.ts` (the keeper-build stub).

## PART 2 — FOR AI / DEVELOPERS

- **Code:** `src/components/HelpDocumentationModal.tsx` adds a second frozen entry to
  `KEEPER_HELP_DOCS`: `id: 'backups-restore-and-snapshots'`,
  `title: 'Backups, Restore and Snapshots'`, Markdown body starting
  `# Backups, Restore and Snapshots`. The modal component, `DOCS_SECTION_NOTICE` and the hidden
  module switches are unchanged.
- **Tests:** `src/components/__tests__/HelpDocumentationModal.test.tsx` adds
  `keeps the backups, restore and snapshots doc in the module data`, pinning the two doc ids in
  order, the title, first heading line, the copy rule, the snapshot rule, the safety-backup line,
  the rollback sentence, the erase confirmation and two refusal sentences.
- **README rows:** `src/components/README.md` row for `HelpDocumentationModal.tsx`; new state page
  rows in `docs/README.md` and `docs/agent/README.md`.
- **Wire:** one `chats` entry via `npm run wire:append` with `docs/agent/team/wire/INDEX.md`
  regenerated.
- **Fresh main merge:** `3a70396c8` merges `origin/main` `afb2dfabf` (includes `OLD-FILE-5`
  `adef66204`, `OLD-FILE-6` `74a76bfb2` and the docs state updates); the doc and its test now pin
  the foreign/cut-short SQLite refusal sentences.
- **Not changed:** app screens, modal copy, module hider switches, gates, ceilings, bundle budget,
  `release.yml`, live deploy, master prompt, boot-locked files (`src/main.tsx`, `src/App.tsx`,
  `index.html`) and `AskKim/Pedigree`. `KNOWLEDGE_BASE.md` refreshed by the repo hook and
  `knowledge:write`.
