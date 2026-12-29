# Spaghetti Audit | 2026-12-29T00:00:00Z | freebuff | main @ 234b35186

## Verdict

FLAG (flagged=2 unresolved=2)

## Inventory

SCOPE: static scan of `src/`, `public/`, `scripts`, `android-wrapper`; `verify:layers` 0 cycles; `scan:duplicate-helpers` COUNT 53.

[HIGH] `src/components/HerdScreen.tsx`, `src/components/AnimalEditorModal.tsx`, `src/hooks/useWorkspaceStore.ts` — bloat: large screens and long function bodies remain (carried from prior sweep; no source change this run). Fix hint: split along feature boundaries in a dedicated work order.
[MED] `src/domain/linebreedingMap.ts:98` and 52 other helper matches — `scan:duplicate-helpers` reports 53 duplicate-helper matches. Fix hint: triage and consolidate in a dedicated cleanup landing.

## Unresolved

| Finding | Why | Owner action |
| --- | --- | --- |
| Large component/function bloat | Report-only audit; fixes need a source work order | Open a refactor work order |
| 53 duplicate-helper matches | Report-only audit; triage needed | Triage `scan:duplicate-helpers` output |

## Files Changed

`prompts/preflight/uni/reports/spaghetti-audit.md`, `prompts/preflight/uni/reports/_triage.md`

SEVERITY: crit=0 high=1 med=1 low=0 info=0
