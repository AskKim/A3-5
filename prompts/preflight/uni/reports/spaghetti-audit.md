# Spaghetti Audit | 2026-12-30T02:13:07Z | freebuff | main @ be91a4c9d

## Verdict

FLAG (flagged=2 unresolved=2)

## Inventory

SCOPE: static scan of `src/`, `public/`, `scripts`, `android-wrapper`; `verify:layers` 0 circular imports; `scan:duplicate-helpers` COUNT 65.

[HIGH] `src/components/HerdScreen.tsx`, `src/components/AnimalEditorModal.tsx`, `src/hooks/useWorkspaceStore.ts` — bloat: large screens and long function bodies remain (carried from prior sweep; no source change this run). Fix hint: split along feature boundaries in a dedicated work order.
[MED] 65 duplicate-helper matches (up from 53), including `handleKeyDown` across 6 files, `onKeyDown` across 7 files, and `handleFile` / `handleFileChange` across multiple files. Fix hint: triage and consolidate in a dedicated cleanup landing.

## Unresolved

| Finding | Why | Owner action |
| --- | --- | --- |
| Large component/function bloat | Report-only audit; fixes need a source work order | Open a refactor work order |
| 65 duplicate-helper matches | Report-only audit; `scan:duplicate-helpers` grew from 53 | Triage the list and consolidate in a dedicated landing |

## Files Changed

`prompts/preflight/uni/reports/spaghetti-audit.md`, `prompts/preflight/uni/reports/_triage.md`

SEVERITY: crit=0 high=1 med=1 low=0 info=0
