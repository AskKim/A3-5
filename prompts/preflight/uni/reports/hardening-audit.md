# Hardening Audit | 2026-12-24T07:05:00Z | freebuff | dana-hardening-round2-2026-12-24 @ 0.1.0-alpha.4

**Base:** `1a9685afe` (fresh `origin/main`, 2026-12-24). **Mode:** round-2 `hardening-check`; report first, then one landing per row, report updated after each landing.

SCORE: 55/100 | DELTA: was 1 → now 12 | resolved none | new 11 | still open §5 drift

## Verdict

FLAG (flagged=12 unresolved=12)

The §9 controls hold on the current tree: no live third-party CDN load, no `unsafe-inline`/`unsafe-eval` added, CSP and both allowlists unchanged (`[]`), no skipped test or lowered coverage floor, advisory register still owned by §7. The 12 findings below are guard gaps in archive paths, import bounds, partial writes, swallowed storage/API failures and baseline drift; all are open until their landings below.

## Inventory

### Checks run (command — exit — result)

| Command | Exit | Result |
| --- | ---: | --- |
| `npm run rules:load` | 0 | Rules loaded, receipt written |
| Source host census (`src/`, `public/`, `index.html`) | 0 | 43 host strings: 13 §4 origins + reference/fixture hosts + `accounts.google.com` missing from §4 + vendored `ocr/worker.min.js` default (no live request) |
| Sink scan (`innerHTML`/`dangerouslySetInnerHTML`/`document.write`/`outerHTML`, non-test) | 0 | 9 occurrences across 6 files vs §5 budget 6 across 4 |
| Silent-catch gate / baseline | 0 | `verify:silent-catches` PASS; baseline `{}` |
| CSP / allowlist / skipped-test / coverage-floor read | 0 | `vite-plugin-csp.ts` intact; both allowlists `[]`; no new skip or floor change |

### Findings (one row per finding; status updated in later landings)

| # | Sev | Finding and evidence (file:line) | Smallest honest fix | Status |
| ---: | --- | --- | --- | --- |
| 1 | [CRIT] | ZIP archive path rule missing: `src/domain/inputSanitization.ts:85` re-exports engine `safeUnzipArchive`; `packages/engine/src/engine/primitives/sanitization.ts:247-255` keeps only safe record keys and never rejects `..`/absolute entries; readers at `src/domain/backupArchive.ts:1064`, `src/domain/backupVault.ts:411,457`, `src/domain/backupVaultMerge.ts:551,674`, `src/components/WipedStorageRecoveryModal.tsx:87` accept them (in-memory only, but §6 rule is explicit) | Validate every extracted entry path in an app-side wrapper (reject absolute, drive-letter, `..` and backslash escapes) and add a zip-slip test | Open |
| 2 | [HIGH] | Kindling CSV import is unbounded, unlisted in §6, swallows save failures and leaves partial rows: `src/domain/importers/kindlingCsvImport.ts:68-89,90-176,191-238` reads any size/rows; `src/components/breeding/KindlingCsvImportCard.tsx:48-64` calls unbounded `file.text()` with only `try/finally` (rejected `onSave` is unhandled and old success stays); `src/hooks/workspaceStore/useBreeding.ts:841-848` saves one row at a time so a mid-import failure leaves earlier rows committed although `saveBreedingsBatch` exists (`src/storage/webSqliteEntityWrites.ts:431-439`) | Cap bytes/rows with `MAX_CSV_TEXT_BYTES`/`MAX_CSV_ROWS`, show a real error, verify file size before reading, save through one batch write; add kindling row to §6 | Open |
| 3 | [HIGH] | Import readers lack bounds: Evans XML recurses with no depth or element cap (`src/domain/importers/evans/evansXml.ts:71-76,171-249`) and maps every animal with no count cap (`src/domain/importers/evans/evansPreview.ts:80-105`), relying only on staging's 50 MB limit (`src/hooks/workspaceStore/useExternalImporterBindings.tsx:475-489`); HerdBoss JSON tables bypass the `MAX_CSV_ROWS` cap used by its CSV branch (`src/domain/importers/herdBossNormalization.ts:444-492` vs `:505`) | Add Evans depth/node caps that return a plain `malformed-xml` problem, cap Evans preview animals, and cap HerdBoss JSON rows; add focused tests and list Evans in §6 | Open |
| 4 | [MED] | Backup integrity accepts a half-stripped seal: `src/domain/backupIntegrity.ts:57-65` returns `unsealed` when either `_backupByteLength` or `_backupSha256` is missing, so `syncAndExports.ts:967-977` restores an edited sealed backup with only a warning after one field is removed; test `src/domain/__tests__/backupArchiveGuards.test.ts:128-140` deletes both only | Treat only both fields absent as `unsealed`; one field present is `mismatch`; add a one-field-removed test | Open |
| 5 | [MED] | Share intake leaves half-written slots on a mid-share failure: `src/domain/shareTargetIntake.ts:302-326` writes slots with `Promise.all`; if a later `cache.put` fails it returns `storage-failure` but earlier slots remain in CacheStorage | Write slots in order; on failure delete already-written slots best-effort before returning `storage-failure`; add a failing-second-write test | Open |
| 6 | [MED] | Snapshot replacement has no rollback on failed disk persist: `src/storage/webSqliteAdapter.ts:1192-1303` mutates `this.db` (or fallback at `:1200-1208`) before `persistToDiskLocked`; a quota/failed write leaves the new snapshot in memory and the next successful save can commit the snapshot the user was told failed | Capture DB image / fallback copy before mutation and restore both on persist failure; add a failing-persist replacement test | Open |
| 7 | [MED] | IndexedDB delete swallows abort/error: `src/storage/sqliteIdbPersistence.ts:247-265` calls `runTrackedTx` with `{ settleOnFailure: () => undefined }`; `databaseStore.ts:414-417` then emits `clear` and callers assume rows/files are gone although the delete transaction failed (test `sqliteIdbPersistenceDumps.test.ts:268-273` codifies this) | Remove `settleOnFailure` so `idbDelete` rejects on failed transaction; update the delete tests to expect honest rejection | Open |
| 8 | [MED] | Swallowed storage/actions failures show success: manual backup ignores a rejected rolling write when OPFS is absent (`src/hooks/workspaceStore/useOpfsVaultActions.ts:124-155` clears storage-full and toasts success); delete actions ignore false delete results (`useOpfsVaultActions.ts:244-251`, `useRollingBackupActions.ts:93-100`) and `deleteOpfsVaultBackup` rewrites the index even when removal failed (`src/storage/opfsStorage.ts:336-346`); diagnostics reset catches and resolves while the card shows success (`useDiagnosticsMaintenance.ts:283-310`, `DiagnosticsCacheRecoveryCard.tsx:84-95`), and a failed pre-purge backup is logged then reported as a clean purge (`useDiagnosticsMaintenance.ts:323-339`, `DiagnosticsCacheRecoveryCard.tsx:117-131`) | Report rolling failure and return failure when it is the only destination; make delete actions check the boolean and keep the index on failed removal; rethrow reset failure so the card error wins; mark `backupFailed` in the purge result/feedback; update focused tests | Open |
| 9 | [MED] | Install prompt rejection is unhandled: `src/storage/storageProtection.ts:1098-1107` awaits `deferredPrompt.prompt()` and `userChoice` with no catch; callers `src/App.tsx:1161` and `src/components/settings-sync/BackupInstallShortcutsSection.tsx:201` discard the returned promise with `void`, so a refusal becomes an unhandled rejection | Catch both awaits and return `'unavailable'`; add a rejecting-prompt test | Open |
| 10 | [LOW] | §5 sink budget drift/over budget: `docs/THREAT_MODEL.md` §5 records 6 occurrences across 4 files naming 3, while the tree has 9 occurrences across 6 files (`public/boot/guard.js:160`; `public/desktop-print.js:65,87`; `public/desktop-sandbox-chooser.js:79`; `src/components/PrintPreviewModal.tsx:691` ×2, `:740`; comments `src/components/MarkdownLite.tsx:11`, `src/domain/suggestionsBacklog.ts:348`) | Replace the guard DOM-string write and the two clears with DOM APIs, keeping `desktop-print.js:65` as the one sanitised template parse; update §5 to the exact measured 6 occurrences / 4 files with escaping named | Open |
| 11 | [LOW] | Baseline inventory drift: §4 omits `accounts.google.com` OAuth authorize navigation (`src/storage/cloudAppFolderSync.ts:727`); §6 still names `universalPedigreeImporter.ts` (now a re-export; live reader is `csvPedigreeImporter.ts`, registry imports it at `src/domain/importers/registry.ts:22,40-46`), omits HerdBoss normalization, ZIP readers `backupVaultMerge.ts:551,674` / `WipedStorageRecoveryModal.tsx:87`, and misnames `supportBundle.ts` as a reader | Add the OAuth row to §4 and correct the §6 inventory to the live readers and bounds | Open |
| 12 | [LOW] | Fallback snapshot clone calls `structuredClone` unconditionally: `src/storage/webSqliteEntityWrites.ts:103-105` throws `ReferenceError` on older browsers the boot guard still accepts, making fallback saves fail before mutation | Clone with `structuredClone` when present, else JSON round-trip; add a no-`structuredClone` fallback test | Open |

SCOPE: 26 source/doc files read (importers, storage, backup, share intake, hooks, public scripts, threat model, tests) + preflight prompt/lint/manifest | origins 13 declared / 43 found | sinks 9 / budget 6 | parsers 17 / listed 11. Not inspected: `dist/` (deferred to `ci-guide`), dependency advisories (security step), live device/browser quota behavior.

## Unresolved

| # | Finding | Why open | Owner |
| ---: | --- | --- | --- |
| 1–12 | Rows above | Report landed first per round-2 rule; each row is fixed in its own landing and this table is updated as landings complete | hardening round 2 |

**Process note:** `preflight.manifest.json` has no `HARDENING` triage family. To keep `preflight:lint` green without editing the manifest, the `_triage.md` line uses the lowercase `hardening:` form used by `engine-hygiene:`; it is not treated as an orphan family. Owner action: add `"HARDENING": ["hardening-check"]` in a separate manifest change.

## Files Changed

`prompts/preflight/uni/reports/hardening-audit.md`, `prompts/preflight/uni/reports/_triage.md` — report-only; no source, test, gate, manifest, prompt-rule, `AGENTS.md`, master prompt, deploy file or live repo change.

SEVERITY: crit=1 high=2 med=6 low=3 info=0
