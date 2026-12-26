# WO-15: Quick "Switch Species" Pill With Live Due-Today Badges

- **Bucket:** `Now` (keeper build — `ActiveSpeciesSwitcher` is `active`) | **Slices:** 1
- **Baseline:** Read `WO-COMMON.md` once first. Below: WO-specific only.

## Goal
Show accurate **due-today / overdue task counts** per species inside `ActiveSpeciesSwitcher` (e.g., `Rabbit (1 overdue, 2 due)`) plus a quiet `"Other species: N overdue"` note so multi-species keepers see which barn needs attention first.

## Read first
1. `src/components/ActiveSpeciesSwitcher.tsx` (full file — uses native `<select>`, NOT custom pills)
2. Grep `<ActiveSpeciesSwitcher` in `src/` (±25 lines at caller to pass memoized counts)

## Do NOT
- Do NOT replace the accessible native `<select>` with custom JS dropdown divs.
- Do NOT include completed tasks, add per-render herd scans, or fetch tasks inside `ActiveSpeciesSwitcher`.

## Spec
- **Pure helper `src/domain/speciesDueCounts.ts`** (zero DOM/React imports):
  ```ts
  export interface SpeciesDueSummary { dueToday: number; overdue: number; totalAttention: number; }
  export function computeDueCountsBySpecies(
    tasks: ReadonlyArray<{ speciesId?: string; species?: string; dueDateIso?: string; completed?: boolean }>,
    todayIso: string
  ): Record<string, SpeciesDueSummary>;
  export function formatSpeciesOptionLabel(speciesName: string, summary?: SpeciesDueSummary): string;
  ```
  - **One-pass & rename-safe:** compute in a single pass over `tasks` (caller wraps in `useMemo([tasks, todayIso])`). Key by `speciesId` where available, falling back to trimmed lowercase `species` name (safe if a species is renamed). Skip tasks with no species or `completed === true`.
  - **Label rules:** `0` → `"Rabbit"` (zero noise); due only → `"Rabbit (2 due)"`; overdue only → `"Goat (1 overdue)"`; both → `"Rabbit (1 overdue, 2 due)"`.
  - **Local-midnight boundary:** compare `dueDateIso < todayIso` (overdue) and `dueDateIso === todayIso` (due today).
- **UI (`ActiveSpeciesSwitcher.tsx`):**
  - Add optional prop `dueCountsBySpecies?: Readonly<Record<string, SpeciesDueSummary>>` (backward-compatible).
  - Format each `<option>` with `formatSpeciesOptionLabel(sp.name, dueCountsBySpecies?.[sp.id] ?? dueCountsBySpecies?.[normName])`.
  - If any **other** species has `totalAttention > 0`, show quiet note beside switcher (below on narrow phone): e.g. `"Other species: 2 overdue"`. Truncate long species names at `360px`, **never** the counts.

## Slices
- **Slice A:** Create `src/domain/speciesDueCounts.ts` + Vitest tests (completed excluded, rename-safe ID lookup, no-species skipped, midnight boundary, formatting) + wire into `ActiveSpeciesSwitcher.tsx` and caller.

## A11y (delta from WO-COMMON)
- Keep native `<select>` and its `<label>`. Always include words `"overdue"`/`"due"` (never red color alone); note contrast `>= 4.5:1`.

## Verify & Acceptance
`npm run verify:fast && npm run verify:a11y-targets && npm run verify:reflow && npm run verify:layers && npm run build`
Browser (`360px` + `1280px`): add 1 overdue task in a second species + 1 due-today in active species; verify counts show and drop immediately when completed.
- [ ] Completed excluded  [ ] Rename-safe (ID lookup)  [ ] Native `<select>` retained  [ ] Zero-count = clean label.

## Stop if
Caller does not own `tasks` — pass counts from nearest owner; never fetch inside `ActiveSpeciesSwitcher`.
