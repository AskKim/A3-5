# Shows transfer review (audit 306)

## PART 1 — FOR HUMANS

Read-only review of the shows transfer file and backup restore after the show transfer fix. It
lists twelve findings in the export file shape, import handling, backup restore, round trip, and
half-write or stale view.

The fix pass on this landing adds plain messages, counts real duplicates by id, keeps failed rows
visible with their names, adds per-row notes and strips the internal revision field from the export.
Six rows are listed to fix first. Kim's answers are needed on three points: the wording for skip
reasons, whether import updates a row with the same id, and whether a partial failure rolls back or
continues.

## PART 2 — FOR AI / DEVELOPERS

Scope: read-only review of commit 1681e2e4b / merge 652d579e3. Files reviewed: src/domain/showsTransfer.ts, src/components/shows/ShowsTransferCard.tsx, src/domain/workspaceBackupParsing/herdRecords.ts (show + care-log restore), src/domain/showResults.ts.

## 1. Export file shape

- src/domain/showsTransfer.ts:88 kind check is strict (`!== 'shows'`) and throws a plain message.
- src/domain/showsTransfer.ts:91 version check is strict (`!== 1`) and throws a plain message.
- src/domain/showsTransfer.ts:94 missing or non-array `shows` silently becomes `[]` (no error). A foreign file with kind `shows` and version 1 but no `shows` field imports zero rows with no warning.
- src/domain/showsTransfer.ts:70-82 export spreads the whole show and normalizes results; `_rev` is carried into the file.

## 2. Import handling

- src/domain/showsTransfer.ts:102-106 duplicate show ids are skipped with no per-row message; only aggregate counts are reported.
- src/domain/showsTransfer.ts:96-108 missing animal link does not skip the row: species falls back to 'Rabbit' and entered ids are filtered to safe keys; no warning is emitted.
- src/domain/showsTransfer.ts:96 (via normalizeShowResults) unknown award codes are silently dropped; no warning is emitted.
- src/domain/showsTransfer.ts:231 blank show name becomes 'Show Event' with no warning.
- src/domain/showsTransfer.ts:111-113 `existing` is computed as `rawShows.length - shows.length`; if the parser drops a malformed row, the count is inflated and mislabeled as "already here".
- src/components/shows/ShowsTransferCard.tsx:64-67 a failed `onSaveShow` (returns false) does not stop the loop; partial import can leave half the rows saved.
- src/components/shows/ShowsTransferCard.tsx:68-70 `kept = rowsRead - added` labels failed or dropped rows as "already here".

## 3. Restore (backup)

- src/domain/workspaceBackupParsing/herdRecords.ts:228-258 show fields are mapped; `_rev` is not set in the mapper, but src/domain/syncAndExports/parseBackup.ts:... keepUnknownRawFields copies `_rev` back from the raw row, so `_rev` survives restore.
- src/domain/workspaceBackupParsing/herdRecords.ts:189-227 care-log fields are mapped; `_rev` survives the same way.
- src/domain/workspaceBackupParsing/herdRecords.ts:201 care-log `dateIso` goes through readRestoredDate, which accepts a declared ISO date or falls back to millis; a date-time string is validated by validIsoDateOrBlank and may drop the time portion (test expects 2026-06-03 from 2026-06-03T14:30:00.000Z).
- src/domain/showResults.ts:160-200 normalizeShowResults preserves importShowName, importShowAward, awardNotes, eLegAttachments.
- Backup made before this change: shows/careLogs arrays still parse through the same mapper; old fields not present stay at defaults.

## 4. Round trip

- src/domain/__tests__/showsTransfer.test.ts: round trip of export then import yields plan.shows[0] equal to the original show, including ids, dates and notes.
- src/domain/showsTransfer.ts:52-67 export sets `results: undefined` when empty; JSON omits it; import yields undefined results. Matches.
- src/domain/showsTransfer.ts:70 `_rev` is carried through export/import; keepUnknownRawFields restores it on backup restore.

## 5. Half-write / stale view

- src/components/shows/ShowsTransferCard.tsx:64-67 partial save failure leaves some rows persisted and some not; the view reloads per successful save via onSaveShow, but a mid-loop failure leaves the final state inconsistent.
- src/components/shows/ShowsTransferCard.tsx:62 plan is computed once from the file text; if the file changes on disk mid-import, no re-read occurs (minor).
- src/domain/showsTransfer.ts:105-106 duplicate detection is by id only; a show with a changed payload but same id is dropped, so an update never lands through import.

## Rows to fix first

1. Per-row skip reporting (showsTransfer.ts:96-108, ShowsTransferCard.tsx:64-70) - needs Kim (UX wording).
2. Half-import on partial save failure (ShowsTransferCard.tsx:64-67) - risky.
3. Inflated `existing` count mislabeled as "already here" (showsTransfer.ts:113, ShowsTransferCard.tsx:68) - safe.
4. Missing animal link / unknown award / blank name silently normalized (showsTransfer.ts:231, showResults normalize) - safe to warn, needs Kim on policy.
5. Duplicate id drops updates (showsTransfer.ts:105) - risky (could overwrite edits).
6. `_rev` staleness on import when a backup carries a stale rev (entityCrudController isStaleRecord) - risky.

Row count: 12 findings. Need from Kim: wording for skip reasons, whether import should update same-id rows, and whether partial failure should roll back or continue.
## Fix pass (this landing)

- Missing `shows` array now throws "Shows file has no shows array." instead of importing zero rows.
- `existing` counts real duplicates by id; import loop tracks added/already-here/failed separately.
- Failed `onSaveShow` rows are counted as failed, the loop continues, and their names are listed.
- Per-row notes added for blank name, duplicate, missing animal link, unknown award; notes shown after counts.
- `_rev` stripped from the export file.
- Export/import round trip and backup restore tests still pass.
