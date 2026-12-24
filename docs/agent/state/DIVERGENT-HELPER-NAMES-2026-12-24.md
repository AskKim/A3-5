SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Divergent helper names — state page

**Last-Edited Timestamp:** 2026-12-24
**Branch:** `spaghetti/divergent-helper-names-2026-12-24` from fresh `origin/main` `561d65faa`
**Job:** open [LOW] row in `prompts/preflight/uni/reports/spaghetti-audit.md`: helper names defined in two files with different bodies.

## PART 1 — FOR HUMANS

The audit reported 34 helper names with two behaviours. On fresh `main` the scan found 31. Every app-side pair now has one name for one behaviour, or one shared implementation behind a thin facade. Three engine-only pairs stay open for the engine repo. All proofs pass and no budget number was edited.

## PART 2 — FOR AI / DEVELOPERS

## What changed

- `docs/agent/findings/DIVERGENT_HELPER_NAMES_2026-12-24.md` lists every divergent helper group on fresh `main` with file:line and bodies. Fresh scan found **31** groups, not 34 (the audit was on `f44dddfa3`).
- Different-behaviour helpers renamed so one name means one thing (callers and tests updated; public entry points kept):
  - `KeeperActionField` → `RecoveryKeeperActionField`, `readKeeperAction` → `readRecoveryKeeperAction` (Wiped recovery dialog; also uses `safeUnzipArchiveStrict`).
  - `addDaysIso` → `compactDayOffsetIso`; `animalLabel` → `evansAnimalRecordLabel` / `formatCalendarAnimalLabel`; `diffCalendarDaysIso` → `calendarDaysBetweenOrNaN`; `canonicalize` (backupStatus) → `canonicalizeFingerprintValue`; `formatBytes` (StorageStressPage) → `formatStressBytes`.
  - `createDefaultSubunitOpenMap` → `createDefaultSettingsSectionOpenMap`; `deterministicEntityId` → `herdBossEntityId` / `pedigreeImportEntityId`.
  - `markOfflineHelperDownloaded` → `cacheOfflineHelperMarker` / `markOfflineHelperStateDownloaded`; `notify` → `notifyPwaUpdateSubscribers` / `notifyPdfPrintWarningSubscribers`; `publish` → `publishSimulatedFaults`.
  - `resolveStorage` → `resolveRouteStorage` / `resolveOpfsVaultStorage` / `resolveRollingBackupStorage` (a merge from main removed `useOpfsColdOffload`'s `resolveStorage` before landing).
  - `safeUnzipArchive` domain wrapper → `safeUnzipArchiveStrict`; `resetOpfsProbesForTests` app wrapper → `resetPedigreeOpfsProbesForTests`; lazy `logBreedingAction` export → `lazyBreeding` (public `useBreeding.logBreedingAction` unchanged).
- Same-behaviour pairs stay as one name over one implementation: app facades delegate to the shared engine/lazy helper (`detectCurrentDeviceTier`, `getSafeLocalStorage`, `getSafeSessionStorage`, `probeBroadcastChannelSupport`, `purgeOpfsTmp`, `readTempOpfsFileAsBlob`, `registerIndexedDbOpfsDumper`, `supportsLanWebRtcP2p`, `triggerIndexedDbOpfsDump`, `withCrossTabLock`, `writeTempOpfsFile`, `writeTempOpfsFileStreamed`, `logBreedingAction`). `src/app/__tests__/imageOptimizerTierParity.test.ts` pins the tier delegation.
- Re-scan after edits: **15** names remain — the same-behaviour facades above plus 3 engine-internal pairs.

## Left open (engine submodule)

`packages/engine` is `AskKim/offline-pwa-engine`; this workspace has no push credentials for it. These engine-only pairs are documented in the findings page and need an engine repo change:
- `escapeCsvCell` (csvCells 20k cap vs csvExporter 32k cap)
- `gfMultiply` (bitwise vs log/exp, equivalent GF(256))
- `shouldMaskFlip` (same 8 masks)

## Proof

- `npx tsc --noEmit`: PASS.
- Focused tests (including `imageOptimizerTierParity`, `duplicateCodeSingletons`, `herdBossNormalization`, `domainImporterBacklogResiduals`, `backupArchiveGuards`, `opfsTempStream`, `identitySection.render`): PASS.
- Full unit suite (`npx vitest run`, after merging main `9e0d66e05`): PASS.
- `npm run verify:gates`: PASS.
- `npm run verify:bundle-budget`: PASS both directions after merging main `9e0d66e05`; dev preview base `/A3-5/` 130 entries / 4979 KiB of 4982, largest code chunk 370 KiB of 371; keeper base `/` 122 entries / 4647 KiB of 4655, largest 369 KiB. The entry was first trimmed by renaming the lazy breeding export to `lazyBreeding`; no budget number edited.
