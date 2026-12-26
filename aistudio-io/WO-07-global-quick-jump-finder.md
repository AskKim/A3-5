# WO-07: Global Quick-Jump Finder (`/` or Single Tap)

- **Bucket:** `Now` (keeper build — shell + active routes) | **Slices:** 2
- **Baseline:** Read `WO-COMMON.md` once first. Below: WO-specific only.

## Goal
Add a fast, offline **Quick-Jump Finder** (`/` or `Ctrl/Cmd+K` on desktop, **Find** button on mobile) searching active screens, animals (name, ear #, tattoo), open tasks, and memo notes — contributing zero bytes for hidden modules.

## Read first
1. `src/components/ShortcutsHelpDialog.tsx` (full file — mirror lazy-chunk mount & `isRouteEnabled` check)
2. `src/components/PrimaryNav.tsx` (grep header buttons/icons — ±40 lines)
3. `src/components/MobileBottomNav.tsx` (lines 1–100)
4. `src/app/moduleHiderIds.ts` (grep `isRouteVisibleWithHidden` — read only)

## Do NOT
- Do NOT import hidden modules (`shows`, `crm`, `feed`, `cages`, `journal`, `economics`, `genetics`); respect `isRouteEnabled`.
- Do NOT trigger `/` or `Ctrl/Cmd+K` while typing in `<input>`, `<textarea>`, `<select>`, or `contentEditable`.
- Do NOT run background indexing on every keystroke outside the dialog or full-scan 25k herds per keystroke.

## Spec
- **Pure ranker `src/domain/quickJumpIndex.ts`** (zero DOM/React/fuzzy-lib deps):
  ```ts
  export type QuickJumpGroup = 'screen' | 'animal' | 'task' | 'note';
  export interface QuickJumpItem {
    id: string; group: QuickJumpGroup; title: string; subtitle?: string; keywords: string; species?: string;
  }
  export function rankQuickJumpItems(items: readonly QuickJumpItem[], query: string, limit = 25): QuickJumpItem[];
  ```
  - Deterministic scoring (treat `#`/regex chars literally, case-insensitive): exact prefix on `title` = `100`, word-boundary/tattoo in `keywords` = `70`, substring on `title` = `50`, substring on `keywords` = `25`. Blank query → active **Screens** first. Cap results at `25`.
- **Lazy dialog `src/components/QuickJumpDialog.tsx`:**
  - Build active-only items lazily when opening (active routes via `isRouteEnabled`, current/other species animals, open tasks, memo titles).
  - Disambiguate duplicate names/tattoos in `subtitle` (e.g. `"Rabbit · Active · Ear #4B"`); label sample animals `"Sample"`; exclude or label deleted/archived animals; make species switch on cross-species jump explicit.
  - Jumping to an animal MUST use the same navigation path as Herd list so **Back** returns to Herd and focus lands predictably.
  - Auto-focus search input (`min-h-12`, clear `×`), position near top so Android keyboard doesn't cover results. Empty state: `"No matches for '<query>'. Try an ear #, name, or screen."`
- **Triggers:** `/` (outside inputs), `Ctrl/Cmd+K`, and header/mobile magnifier button (`aria-label="Quick jump search"`). Mount alongside `ShortcutsHelpDialog` (optionally add `/` / `Ctrl+K` row there).

## Slices
- **Slice A:** Create `src/domain/quickJumpIndex.ts` + Vitest tests (exact ear # beats substring, literal `#`/regex chars, blank → screens, cap 25, case-insensitive).
- **Slice B:** Create lazy `src/components/QuickJumpDialog.tsx` + wire triggers & active-only providers in shell nav wrapper.

## A11y (delta from WO-COMMON)
- Dialog: `role="dialog"` `aria-modal="true"` `aria-label="Quick jump finder"`.
- Input: `role="combobox"` `aria-expanded="true"` `aria-controls` `aria-activedescendant` `aria-label="Search animals, tasks, and screens"`.
- Keyboard: `ArrowDown`/`ArrowUp` highlight, `Enter` opens, `Escape` closes & restores focus to trigger. Result rows `min-h-12` (`>=48px`).

## Verify & Acceptance
`npm run verify:fast && npm run verify:a11y-keyboard && npm run verify:a11y-targets && npm run verify:hidden-omission && npm run verify:chunks && npm run build`
Browser (`360px` + `1280px`): test `/` and `Ctrl+K`, verify form inputs ignore `/`, jump to an ear # and press Back, confirm hidden routes absent.
- [ ] Hidden routes never appear  [ ] Typing in inputs never triggers  [ ] Exact ear # beats substring  [ ] Back matches Herd list.

## Stop if
Shell mount point moved — locate `ShortcutsHelpDialog`'s current home; never touch boot files.
