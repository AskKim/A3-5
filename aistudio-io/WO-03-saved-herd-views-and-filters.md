# WO-03: Saved Herd Views & Remembered Filters

- **Brainstorm ID:** `#8` (Rank #3 in `brainstorm-biggestwins.md`)
- **Bucket:** `Now` (visible in keeper build)
- **Slices:** 2 small slices

> +`WO-COMMON.md` (read once). Below: WO-specific only.

## Goal
Remember the last active Herd filter/sort per species and let keepers save 1-tap named filter views (e.g., `"For Sale"`, `"Active Withdrawal"`, `"Needs Fix"`) using a **reusable persisted view-spec pattern** that other list screens can adopt later.

## Read first only
1. `src/components/herd/useHerdFilterState.ts` (full file, 152 lines)
2. `src/components/HerdScreen.tsx` (search `useHerdFilterState` — read ±40 lines around usage)
3. `src/components/herd/herdSelectors.ts` (top 40 lines to confirm filter field types)

## Do NOT Touch
- Do NOT touch hidden modules (`shows`, `e-legs`, `crm`, `feed`).
- Do NOT persist `checkedIds` (bulk selection checkboxes must always start empty on visit!).

## Design (copy exactly)

### 1. Reusable Generic Helper (`src/domain/savedViews.ts` — zero livestock/DOM deps except optional storage adapter)
```ts
export interface SavedViewRecord<TFilter> {
  id: string;
  name: string;         // Trimmed, max 40 chars
  filter: TFilter;
  createdAt: string;    // ISO timestamp
}
export interface ScopedSavedViewsStore<TFilter> {
  version: 1;
  lastByScope: Record<string, TFilter>;
  presetsByScope: Record<string, SavedViewRecord<TFilter>[]>;
}
```
- Pure functions:
  - `loadSavedViews<T>(key: string, sanitize: (raw: unknown) => T | null): ScopedSavedViewsStore<T>`
  - `saveLastView<T>(store, scope, filter): ScopedSavedViewsStore<T>`
  - `upsertPresetView<T>(store, scope, name, filter, id?): ScopedSavedViewsStore<T>` (cap 12 presets per scope; reject blank name)
  - `deletePresetView<T>(store, scope, id): ScopedSavedViewsStore<T>`
- Storage key for Herd: `'pedigree.herd.savedViews.v1'` (scope = `activeSpeciesId` or normalized species name).
- Every `localStorage` call wrapped in `try/catch` with safe fallback (quota / private mode never crashes).
- **Important:** When `sanitize` runs on load, validate every enum field against known allowed values (fall back to `INITIAL` if a future version drops a tab).

### 2. Wire Into `useHerdFilterState.ts`
- Accept optional `speciesScope?: string` parameter (default `'default'`, backward-compatible so existing callers/tests still compile!).
- On species switch, restore `lastByScope[speciesScope]` (clearing `checkedIds` and keeping `searchQuery` empty unless user explicitly saved it inside a preset — wait: make **searchQuery optional** inside preset save with checkbox `"Include search text"`, default OFF so presets stay evergreen).
- Expose: `savedPresets`, `activePresetId`, `saveCurrentAsPreset(name, includeSearch)`, `applyPreset(id)`, `deletePreset(id)`.

### 3. Compact UI Strip (`src/components/herd/HerdSavedViewsBar.tsx`)
- Single horizontally scrollable chip row above the Herd filter tabs (clean on `360px` phone).
- Chips: each saved preset (tap to apply, shows active border + checkmark) + **`+ Save View`** button.
- Clicking **`+ Save View`** opens a tiny inline form (NO `window.prompt`!) with name input, `"Include search text"` checkbox, **Save**, and **Cancel**.
- Deleting a preset uses a small inline **Delete** icon button with a clear `aria-label` (and 1-tap confirm OR calls Undo if WO-02 exists).
- When active filters match a preset, visually mark that chip active (`aria-pressed="true"`).

## Slices

### Slice A — Pure `savedViews.ts` + Hook + Unit Tests
1. Create `src/domain/savedViews.ts` + unit tests (sanitize invalid JSON, species isolation, cap 12, delete, update).
2. Extend `src/components/herd/useHerdFilterState.ts` with `speciesScope` + preset actions.

### Slice B — `HerdSavedViewsBar.tsx` + Wire in `HerdScreen.tsx`
1. Create `src/components/herd/HerdSavedViewsBar.tsx`.
2. Pass `activeSpecies` into `useHerdFilterState` in `HerdScreen.tsx` and render `<HerdSavedViewsBar />`.

## A11y (plus WO-COMMON baseline)
- Every chip and button: `min-h-11` (`>= 44px` tall).
- Name input has an explicit `<label htmlFor>` (placeholder alone is NOT enough).
- Active preset chip: `aria-pressed="true"` + visible border/checkmark (not color alone).
- Delete button: `aria-label="Delete saved view <name>"`.
- Horizontal chip row uses smooth keyboard focus scrolling and zero trapped overflow at `360px`.
- Announce `"Applied view: <name>"` / `"Saved view: <name>"` via `role="status"` `aria-live="polite"`.

## Verify
```bash
npm run verify:fast && npm run verify:a11y-targets && npm run verify:reflow && npm run verify:layers && npm run build
```
Visual check: at **360px** and **1280px**, save `"For Sale"`, switch species (confirm preset list is isolated to its species!), reload page, confirm last filter & preset persist.

Report per WO-COMMON; WO-specific: Reply in 3–5 short lines: files changed, species-isolation check result, browser check result, `Verified: PASS/FAIL`, `Need from you:`.

## Addendum (2026-12-25)

- **Changed since creation:** performance batch landed (COI cache, one-pass facets, search fields). Saved views must not reintroduce per-keystroke full scans; applying a preset is one filter-state write.
- **Edge cases:** preset referencing deleted species/breed values sanitizes to INITIAL per-field, not whole-preset loss; duplicate preset names (allow, disambiguate by id); storage quota full → keep in-memory, warn once; sample-herd views don't leak into real herd scope.
- **Acceptance:** [ ] species isolation proven [ ] checkedIds never persisted [ ] corrupt store → defaults, no crash [ ] 12-cap enforced with message.
- **Stop if:** filter state shape changed since writing — update sanitize mapping first, don't cast.
