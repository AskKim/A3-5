# WO-03: Saved Herd Views & Remembered Filters

- **Bucket:** `Now` (keeper build) | **Slices:** 2
- **Baseline:** Read `WO-COMMON.md` once first. Below: WO-specific only.

## Goal
Remember the last active Herd filter/sort per species and let keepers save 1-tap named filter views (e.g., `"For Sale"`, `"Active Withdrawal"`) via a reusable persisted view-spec helper.

## Read first
1. `src/components/herd/useHerdFilterState.ts` (full file)
2. `src/components/HerdScreen.tsx` (grep `useHerdFilterState` — ±40 lines)
3. `src/components/herd/herdSelectors.ts` (lines 1–40 — filter field types)

## Do NOT
- Do NOT touch hidden modules (`shows`, `e-legs`, `crm`, `feed`).
- Do NOT persist `checkedIds` (bulk selection always starts empty on visit).
- Do NOT reintroduce per-keystroke full scans (applying a preset = one filter-state write).

## Spec
- **Pure helper `src/domain/savedViews.ts`** (zero livestock/DOM deps except optional storage adapter):
  ```ts
  export interface SavedViewRecord<TFilter> { id: string; name: string; filter: TFilter; createdAt: string; }
  export interface ScopedSavedViewsStore<TFilter> {
    version: 1; lastByScope: Record<string, TFilter>; presetsByScope: Record<string, SavedViewRecord<TFilter>[]>;
  }
  ```
  - Functions: `loadSavedViews<T>(key, sanitize)`, `saveLastView(store, scope, filter)`, `upsertPresetView(store, scope, name, filter, id?)` (trim name, max 40 chars, reject blank, cap 12/scope with plain message, allow duplicate names disambiguated by `id`), `deletePresetView(store, scope, id)`.
  - Storage key: `'pedigree.herd.savedViews.v1'`. Scope = `activeSpeciesId` (or normalized species key) + separate namespace for sample herd so sample views never leak into real herd.
  - Per-field sanitization: validate every enum/species/breed field against known allowed values; invalid/deleted field falls back to `INITIAL` per-field (never drops the whole preset). Corrupt JSON → empty defaults. Quota full → keep in-memory and warn once.
- **Hook `useHerdFilterState.ts`:**
  - Add optional `speciesScope?: string` (default `'default'`, backward-compatible).
  - On scope switch, restore `lastByScope[speciesScope]`, clear `checkedIds`, keep `searchQuery` empty unless saved inside a preset.
  - Expose: `savedPresets`, `activePresetId`, `saveCurrentAsPreset(name, includeSearch)`, `applyPreset(id)`, `deletePreset(id)`.
- **UI `src/components/herd/HerdSavedViewsBar.tsx`:**
  - Horizontally scrollable chip row above Herd filter tabs: saved preset chips + **`+ Save View`** button.
  - **`+ Save View`** opens inline form: Name input, `"Include search text"` checkbox (default OFF), **Save**, **Cancel**.
  - Delete preset: inline icon button (1-tap inline confirm, or Undo toast if WO-02 exists).

## Slices
- **Slice A:** Create `src/domain/savedViews.ts` + Vitest tests (corrupt JSON, per-field sanitize, species & sample isolation, 12-cap, upsert/delete); extend `useHerdFilterState.ts`.
- **Slice B:** Create `src/components/herd/HerdSavedViewsBar.tsx` and wire into `HerdScreen.tsx` with `activeSpecies` scope.

## A11y (delta from WO-COMMON)
- Active preset chip: `aria-pressed="true"` + visible border & checkmark.
- Delete button: `aria-label="Delete saved view <name>"`.
- Live announcements: `"Applied view: <name>"` / `"Saved view: <name>"`. Smooth keyboard focus scroll in chip row.

## Verify & Acceptance
`npm run verify:fast && npm run verify:a11y-targets && npm run verify:reflow && npm run verify:layers && npm run build`
Browser (`360px` + `1280px`): save `"For Sale"`, switch species (confirm isolation), reload (confirm last filter & preset persist).
- [ ] Species & sample isolation proven  [ ] `checkedIds` never persisted  [ ] Corrupt store → defaults  [ ] 12-cap enforced with message.

## Stop if
Filter state shape changed since writing — update `sanitize` mapping first; never cast.
