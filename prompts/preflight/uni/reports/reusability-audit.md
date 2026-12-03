# Reusability Audit | 2026-12-03T02:46:25Z | freebuff

## Verdict
FLAG (flagged=3 unresolved=3)

## Inventory
Checks run: `npm run verify:layers` exit 0 (0 allowlist violations, 0 cycles), `npm run verify:engine` exit 0, `npm run verify:extraction` exit 0 (engine+features+utils compile with zero domain/app/storage imports), `npm run verify:facades` exit 0 (139 components through facades), `npm run lint` exit 0.
Static:
- Domain leakage in shared layers: `grep -rilE "breed|animal|pedigree|herd|litter|sire|dam|ear ?tag|barn" src/engine src/utils src/features` → 8 files, all `__tests__` or `README.md`; zero portable source files carry domain terms.
- Host lock-in: extraction gate proves `src/engine`, `src/features`, `src/utils` compile without `src/storage`, `src/domain` or `src/app`; no `window`/`indexedDB` import in shared primitives was found.
- Duplication:
  - [MED] `escapeHtml` implemented four times — `src/domain/syncAndExports/thermalCageCard.ts:39`, `src/domain/syncAndExports.ts:762`, `src/domain/batchPrint.ts:278`, `src/domain/binderSections.ts:139` (all four differ only in the `undefined`/`null` guard) → export one canonical escaper and point the four callers at it.
  - [MED] `toUint8Array` implemented three times — `src/engine/bridge/platformBridge.ts:222`, `src/engine/bridge/desktopBridgeAdapter.ts:68`, `src/native/pedigreeBridge.ts:139` → one engine-owned helper (the native copy is the one that cannot import the engine; wrap it).
  - [LOW] 35 helper names are defined in more than one file (e.g. `resolveStorage` ×3, `parseDollarsToCents` ×2, `renderInlineTokens` ×2, `diffCalendarDaysIso` ×2) → triage per name; not every one is a genuine duplicate.
- Duplicated line count removed this run: 0 (read-only step; fixes are owner work).
Estimated Reusability: 88% — engine/features/utils are domain-free and gate-proven portable, facades isolate the store, and the remaining 12% is helper duplication and the app-coupled domain/storage layers by design.

## Unresolved
- `escapeHtml` ×4 — owner action: one canonical escaper.
- `toUint8Array` ×3 — owner action: one engine helper + native wrapper.
- 35 same-named helpers — owner action: triage, then consolidate the real duplicates.

## Files Changed
`prompts/preflight/uni/reports/reusability-audit.md`

SEVERITY: crit=0 high=0 med=2 low=1 info=0
