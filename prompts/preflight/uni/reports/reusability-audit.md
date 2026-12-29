# Reusability Audit — 2026-12-29 — freebuff — main @ 234b35186

## Verdict

FLAG (flagged=1 unresolved=1). `scan:duplicate-helpers` exits 0 with COUNT 53; the list is a carried triage item, no source edited.

## Inventory

| Check | Result |
| --- | --- |
| `npm run scan:duplicate-helpers` | exit 0 — COUNT 53, includes `src/domain/linebreedingMap.ts:98` |
| `npm run verify:layers` | exit 0 — 0 cycles, 0 new boundary violations |
| `npm run verify:extraction` | exit 0 — engine extraction rehearsal passes 80 test files / 972 tests |

## Unresolved

| Finding | Why | Owner action |
| --- | --- | --- |
| 53 duplicate-helper matches reported by the gate | Read-only audit; consolidation needs a source work order | Triage the list and consolidate in a dedicated landing |

## Files Changed

`prompts/preflight/uni/reports/reusability-audit.md`

SEVERITY: crit=0 high=0 med=1 low=0 info=0
