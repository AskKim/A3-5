# Reusability Audit | 2026-12-03T05:14:00Z | freebuff | freebuff/c6d4b256055330dd8245c665 @ 114da462

## Verdict
FLAG (flagged=4 unresolved=4)

## Inventory
Checks run: `npm run lint` exit 0 (`tsc --noEmit`), `npm run verify:layers` exit 0 (0 allowlisted legacy violations, 0 new, 0 circular imports), `npm run verify:engine` exit 0, `npm run verify:extraction` exit 0 (engine+features+utils compile with zero domain/app/storage files), `npm run verify:facades` exit 0 (139 component files reach the store through the facades).
Static:
- Domain leakage in shared layers: `grep -rilE "breed|animal|pedigree|herd|litter|sire|dam|ear ?tag|barn" src/engine src/utils src/features` → 8 files, all `__tests__` or `README.md`; zero portable source files carry domain terms.
- Host lock-in: the extraction gate proves `src/engine`, `src/features` and `src/utils` compile without `src/storage`, `src/domain` or `src/app`; no `window`/`indexedDB` import in a shared primitive was found.
- Duplication:
  - [MED] `escapeHtml` implemented four times — `src/domain/batchPrint.ts`, `src/domain/binderSections.ts`, `src/domain/syncAndExports.ts`, `src/domain/syncAndExports/thermalCageCard.ts` (all four differ only in the `null`/`undefined` guard) → export one canonical escaper and point the four callers at it.
  - [MED] `toUint8Array` implemented three times — `src/engine/bridge/platformBridge.ts`, `src/engine/bridge/desktopBridgeAdapter.ts`, `src/native/pedigreeBridge.ts` → one engine-owned helper (the native copy cannot import the engine; wrap it).
  - [MED] the species backup/migration actions are written twice — `exportTimestampedSpeciesBackupAction` and `migrateAnimalsSpeciesAction` exist in both `src/hooks/workspaceStore/useSpeciesBackupAndMigration.ts:63,96` and `src/hooks/workspaceStore/useSpeciesDataActions.ts:93,126` → keep one module and have the other re-export it.
  - [LOW] three more helpers are re-implemented rather than shared: `sha256HexPure` (`src/domain/backupVault.ts` vs `src/engine/primitives/crypto.ts`), `diffCalendarDaysIso` (`src/domain/alerts.ts` vs `src/domain/facilityBoard.ts`), `isValidYmdIso` (`src/domain/breedingCalendar.ts` vs `src/domain/scheduler.ts`) → point at the canonical module.
- Facades are deliberate, not duplication: of the 20 exported helper names defined in more than one module, 14 are documented re-export facades — `src/storage/storageProbes.ts` (8, engine `browserProbes`), `src/storage/opfsTempStream.ts` (5, engine `opfsStream`), `src/features/csv-exporter/csvExporter.ts` (`escapeCsvCell` over engine `escapeCsvCellWithLimit`), plus the two `withCrossTabLock`/`supportsLanWebRtcP2p` wrappers — the extraction boundary is holding.
- Duplicated line count removed this run: 0 (read-only step; fixes are owner work).
Estimated Reusability: 88% — engine/features/utils are domain-free and gate-proven portable, facades isolate the store, and the remaining 12% is helper duplication and the app-coupled domain/storage layers by design.

## Unresolved
- `escapeHtml` ×4 — owner action: one canonical escaper.
- `toUint8Array` ×3 — owner action: one engine helper + native wrapper.
- species backup/migration actions ×2 modules — owner action: single owner module, re-export from the other.
- `sha256HexPure`, `diffCalendarDaysIso`, `isValidYmdIso` ×2 each — owner action: point at the canonical module.

## Files Changed
`prompts/preflight/uni/reports/reusability-audit.md`

SEVERITY: crit=0 high=0 med=3 low=1 info=0
