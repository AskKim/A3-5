SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — an old v4 backup fixture now proves old files still restore

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

This is the state page for the legacy backup fixture job. Another agent can pick it up from this
page alone.

- **Which chat and plan.** The chat that owns working copy
  `freebuff/8ba98f9bc7f28e7f75061f15`. There is no `docs/plans/` file: the job came as a direct
  request, so the request is the plan. The finding is the "Old-format backup fixture" section
  after finding 6, in
  [`KEEPER_WALK_BACKUP_RESTORE_COLD_STORE_2026-12-15.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/KEEPER_WALK_BACKUP_RESTORE_COLD_STORE_2026-12-15.md).
- **What was wrong.** Every checked-in fixture on `main` was current `exportWorkspaceBackupJson()`
  shape, so nothing proved the app could still open a backup made by an earlier build.
- **What changed.** Added the small fixture `docs/fixtures/edge-cases/22-legacy-v4-herd.json` in the
  legacy Kotlin-demo v4 shape: three invented rabbits with ARBA numbers, one 1×1 PNG placeholder
  photo, one breeding and one task. Added the failing-first test
  `src/domain/__tests__/legacyV4FixtureRestore.test.ts`, which reads the file through the real
  reader, the pre-restore inspector and a replace restore, then asserts the herd that lands. Updated
  `AskKim/buffy` `fixtures/edge-cases/README.md` with the file's row and shape note.
- **Where the source came from.** No release tags exist (`git tag -l` is empty), there is no old-shape
  state page, and no old sample in the private samples repo is linked from the docs. The old shape is
  known from code history at commit `1345ef9c2` (`chore: standardize project rules and configuration`,
  `src/domain/syncAndExports.ts`), whose legacy v3/v4 reader now lives in
  `src/domain/workspaceBackupParsing.ts`.
- **What a keeper gets.** If a later change stops reading the old file, the test fails before the
  change lands. Nothing in the app's behaviour was changed.
- **What is in flight.** Nothing. The branch was queued as `queue-1797329382207-23dd3a4` and the
  Merge Train landed it on `main` as merge commit `9a05a7dbd` (`merge-train` status success,
  "Landed on main as 9a05a7d").
- **What waits on whom.** Nothing. The code, fixture, test, docs and wire entry are on `main`; no
  owner decision is needed.
- **The next exact step.** No further step for this job. To re-check the proof on `main`, run
  `npx vitest run src/domain/__tests__/legacyV4FixtureRestore.test.ts`.

## PART 2 — FOR AI / DEVELOPERS

**Chat and plan.** Branch `freebuff/8ba98f9bc7f28e7f75061f15`. No `docs/plans/` file: direct request.
Finding source:
`docs/agent/findings/KEEPER_WALK_BACKUP_RESTORE_COLD_STORE_2026-12-15.md`, the "Old-format backup
fixture" section after finding 6.

**Fixture shape source.** `git tag -l` is empty; no state page under `docs/agent/state/` documents an
older export; the samples repo `AskKim/registration-samples` is private. The shape comes from the
restore parser history at commit `1345ef9c2` (`chore: standardize project rules and configuration`,
`src/domain/syncAndExports.ts`), whose docstring names current v5 and legacy Kotlin demo v3/v4 JSON
backups with `earTag` → `tattoo`, epoch millis → ISO dates and `Buck`/`Doe` with strict species
scoping; `profile`/`speciesConfigs` support is in the parser code. That legacy handling now lives in
`src/domain/workspaceBackupParsing.ts`.

**Done.**

- `docs/fixtures/edge-cases/22-legacy-v4-herd.json` — legacy v4 root: `version: 4`,
  `exportedAtIsoUtc`, `profile.warrenName`, `speciesConfigs`, no `format`/`package`/`_schemaVersion`.
  Three invented animals (`legacy-buck`, `legacy-doe`, `legacy-kit`) with `earTag`, `Buck`/`Doe`,
  `birthDateMillis`, ARBA registration numbers (`ARBA-24-0111`, `ARBA-24-0112`, `ARBA-24-0120`) and
  sire/dam links; one 1×1 PNG data-URL photo placeholder; one breeding with `bredDateMillis`,
  `expectedDueDateMillis` and legacy status `Confirmed Pregnant`; one task with `dueDateMillis`,
  `linkedAnimalId` and `linkedBreedingId`. No real keeper data, no email address, no key. Filename
  avoids `backup`/`archive` so `verify-landing-tree` accepts it.
- `src/domain/__tests__/legacyV4FixtureRestore.test.ts` — reads the fixture from disk,
  `parseBackupArchiveInput(...)` (real JSON reader), `inspectParsedArchiveBeforeRestorePure(...)`,
  then `installImportedSnapshot(...)` in replace mode with the fake ports pattern. Asserts:
  `declaredSchemaVersion` and inspection schema are `4`; `readWarnings` is empty; inspection sees
  workspace name `Edge Legacy Rabbitry`, 3 animals, 1 breeding, 1 task, 1 photo; restored settings
  (workspace/breeder name, unit, default species) and Rabbit species profile; each animal's name,
  tattoo from `earTag`, breed, variety, normalized sex, status, birth date from millis, weight, ARBA
  number and kit parent links; photo id/species/animalId/isPrimary/caption/mime/size/PNG data URL;
  breeding inferred sire/dam names, converted dates and `Confirmed Pregnant` → `Palpated Positive`;
  task title/category/priority, converted due date, animal and breeding links, incomplete flag.
- `AskKim/buffy` `fixtures/edge-cases/README.md` — new table row for `22-legacy-v4-herd.json`, the intro now
  names it as the legacy exception, and the Part 2 shape note records the v4 shape, the commit
  citation and the test path.
- `KNOWLEDGE_BASE.md` — refreshed by the commit hook in `1feea833a`.

**Deliberately not changed.** No restore/import code, no prompts, scorecard, deploy files, `release`,
budget or keep-off list. No real keeper data, email address or key in the fixture.

**Proof.** Red first: `npx vitest run src/domain/__tests__/legacyV4FixtureRestore.test.ts` failed
with `ENOENT` on the missing fixture path (1 failed). Green after adding the fixture: 1 test passed.
Focused suites (`legacyV4FixtureRestore`, `importMessyFiles`, `backupVault`, `reportsPhase1`,
`backupArchive`, `backupArchiveBranches`, `backupArchiveGuards`, `archiveInspector`,
`schemaStampGuard`): 9 files / 94 tests passed. `npx tsc --noEmit` exit 0. `npm run build` exit 0.
`npm run verify:chunks` PASS. `npm run verify:gates` PASS. `npm run audit:docs -- --check` PASS.

**Branch and landing state.** Commit `1feea833a` holds the fixture, test, README update and
hook-refreshed `KNOWLEDGE_BASE.md`; `1ce5e6098` holds this state page, the docs index row and the
wire entry; `23dd3a401` merges `origin/main` `733f288cc` (all checks green on that tip) with the
`docs/README.md` row conflict resolved keeping both rows and `npm run wire:index` rebuilt; `d0ac9a277`
records the landing on this state page. The branch was queued as `queue-1797329382207-23dd3a4` and
landed on `main` as merge commit `9a05a7dbd`; `merge-train` status: `success — Landed on main as
9a05a7d`.

**Waits on whom.** Nothing. Landed on `main` as `9a05a7dbd`.
