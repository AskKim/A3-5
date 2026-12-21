SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — main red tests after Hub landing (MAIN-RED-AFTER-HUB-1), 2026-12-21

**Last-Edited Timestamp:** 2026-12-21
**Job:** `MAIN-RED-AFTER-HUB-1`, from Bea on 2026-12-21 01:04 CST, in `AskKim/A3-5`.
**Base:** fresh `origin/main` `63f8bbbb64f52bc75130e5e160ad2090dbbcff68`.
**Chat / branch:** Freebuff chat `1aa17a9200df7a3e06ea4b21`, branch `main-red-after-hub-1`.

**Row status.** Landed through the Merge Train as one row, `MAIN-RED-AFTER-HUB-1`. The merge SHA and queue branch are recorded in `AskKim/staging` `plans/completed/ROW-CLOSED-MAIN-RED-AFTER-HUB-1.md`. All five items are closed.

## PART 1 — FOR HUMANS

All five red tests from the round 12 audit are fixed without deleting a test or weakening an assertion. The app was right for each item; four tests pinned old values or old copy, and the Settings restore hints still named a hidden section. The `sampleDataNudges` test passed solo on fresh main and was made to wait for the scroll effect instead of checking too early.

- **1. Sample-data removal scroll** (`src/components/__tests__/sampleDataNudges.render.test.tsx`): the test now uses `await waitFor(...)` for the existing `scrollIntoView` assertion. The app still calls `scrollIntoView` from `SampleDataNotice`; no app behavior changed.
- **2. SQLite schema pin** (`src/storage/__tests__/schemaMigrations.test.ts`): the app intentionally moved to schema v19 to persist `deleted_at_iso` (commit `d15eea467`). The test now expects 19 and has a v18 legacy fixture that is missing the one new column, so the v18 → v19 migration is covered.
- **3. Kindling date label** (`src/components/__tests__/componentsBindingBacklogResiduals.test.tsx`): the app copy intentionally changed from `Actual Kindling Date` to plain `Kindling date` in `NEW-KEEPER-WALK-12-17-1` (commit `e329cc12a`). The test now finds `/Kindling date/` and keeps the same today-fill assertion.
- **4. Settings section name copy** (`src/app/pedigreeAppWiring.ts`, `src/domain/backupArchive.ts`, `src/domain/encryptedExport.ts`): Sync is hidden in this build, so Settings shows `Backup, Install & Shortcuts`, not `Backup, Sync, Install & Shortcuts`. All six keeper restore hints now name the section Settings actually shows. The Settings test stays as it was.
- **5. Terracotta backup badge copy** (`src/domain/__tests__/themeContrastPins.test.ts`): the badge copy intentionally changed from `Not recommended` to `Not needed for most keepers` in `NEW-KEEPER-WALK-12-17-1` (commit `e329cc12a`). The test now expects the new badge text and still checks the same pinned terracotta class pair.

### Checks

- The five focused test files passed: 5 files, 136 tests passed.
- `npx tsc --noEmit` PASS.
- `npm run knowledge:write` PASS; `KNOWLEDGE_BASE.md` updated (test line count 260,455 → 260,456).
- `npm run verify:gates` PASS after regeneration.
- `npm run verify:landing-tree` PASS.
- No browser walk: Chromium is not installed in this cloud workspace; the changed keeper copy is covered by the focused tests.

## PART 2 — FOR AI / DEVELOPERS

- **Test updates:** `sampleDataNudges.render.test.tsx` adds `async`/`waitFor` around the same assertion; `schemaMigrations.test.ts` expects 19 and adds `18: 1` to `LEGACY_FIXTURES` (plus comment updates); `componentsBindingBacklogResiduals.test.tsx` and `themeContrastPins.test.ts` update expected copy to the current app strings.
- **Copy updates:** six occurrences of `Settings -> Backup, Sync, Install & Shortcuts` became `Settings -> Backup, Install & Shortcuts`: one in `src/app/pedigreeAppWiring.ts`, four in `src/domain/backupArchive.ts`, one in `src/domain/encryptedExport.ts`. The heading builder in `src/components/settings-sync/settingsSyncTypes.tsx` is unchanged; `keeperSettingsSectionNames.test.ts` is unchanged.
- **Generated file:** `KNOWLEDGE_BASE.md` inventory test line count changed from 260,455 to 260,456.
- **No other changes:** no source data path, schema version, gate, ceiling, bundle budget, prompt, wire entry or live deploy changed. No test was deleted or loosened.
