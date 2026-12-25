# WO-07: Global Quick-Jump Finder (`/` or Single Tap)

- **Brainstorm ID:** `#3` (Rank #7 in `brainstorm-biggestwins.md`)
- **Bucket:** `Now` (visible in keeper build — shell + active routes)
- **Slices:** 2 small slices (Slice A pure index, Slice B lazy modal + triggers)

> +`WO-COMMON.md` (read once). Below: WO-specific only.

## Goal
Add a fast, 100% offline **Quick-Jump Finder** triggered by `/` or `Ctrl+K` on desktop, or a **Search** magnifier button on mobile — searching **animals** (name, ear #, tattoo), **open tasks**, **memo notes**, and **active screens** in one clean list. Built around a reusable provider contract so hidden modules contribute **zero bytes** when off and plug in automatically when enabled.

## Read first only
1. `src/components/ShortcutsHelpDialog.tsx` (full file, 135 lines — mirror its lazy-chunk pattern & `isRouteEnabled` check!)
2. `src/components/PrimaryNav.tsx` (search header buttons / icons — read ±40 lines)
3. `src/components/MobileBottomNav.tsx` (full or top 100 lines — see mobile bar layout)
4. `src/app/moduleHiderIds.ts` (search `isRouteVisibleWithHidden` — do NOT edit!)

## Do NOT Touch
- Do NOT import hidden modules (`shows`, `crm`, `feed`, `cages`, `journal`, `economics`, `genetics`) directly — respect `isRouteEnabled`!
- Do NOT fire `/` or `Ctrl+K` shortcut while the user is typing inside `<input>`, `<textarea>`, `<select>`, or `contentEditable`!

## Design (copy exactly)

### 1. Reusable Pure Search Contract (`src/domain/quickJumpIndex.ts`)
Zero livestock terms required in core ranking — clean and tiny!
```ts
export type QuickJumpGroup = 'screen' | 'animal' | 'task' | 'note';
export interface QuickJumpItem {
  id: string;
  group: QuickJumpGroup;
  title: string;           // e.g. "Bramble (4B)"
  subtitle?: string;       // e.g. "Rabbit · Active · Ear #4B"
  keywords: string;        // Lowercase searchable blob (name, tattoo, ear#, route)
  species?: string;
}
export function rankQuickJumpItems(
  items: readonly QuickJumpItem[],
  query: string,
  limit = 25
): QuickJumpItem[];
```
Scoring (simple & deterministic, zero fuzzy-lib dependencies needed!):
1. Exact prefix match on `title` → highest score (`100`)
2. Word-boundary / tattoo match inside `keywords` → (`70`)
3. Substring match on `title` → (`50`)
4. Substring match on `keywords` → (`25`)
5. Blank query → return top active **Screens** first (quick jump hub!).

### 2. Lazy Dialog (`src/components/QuickJumpDialog.tsx`)
- Lazy-loaded chunk (same pattern as `ShortcutsHelpDialog` so boot bytes stay tiny!).
- Single search input at top (auto-focused on open, generous `min-h-12`, clear `×` button for voice/phone users!).
- Grouped result buttons showing plain text type badge (`Animal`, `Task`, `Screen`, `Memo`), title, and subtitle.
- Clicking/pressing Enter navigates to the item's route/animal/task and closes cleanly.
- Empty state: `"No matches for '<query>'. Try an ear #, name, or screen."`
- Cap at `25` results so phones stay snappy even with 500+ animals.

### 3. Triggers
- Desktop keyboard: `/` (when not typing in a field) and `Ctrl+K` / `Cmd+K`.
- Header / Mobile button: labeled **Find** / magnifier button (`aria-label="Quick jump search"`, `min-h-11 min-w-11`).
- Keep `ShortcutsHelpDialog` untouched except optionally listing `/` / `Ctrl+K` in its table.

## Slices

### Slice A — Pure `quickJumpIndex.ts` + Unit Tests
1. Create `src/domain/quickJumpIndex.ts` + Vitest tests (exact ear # beats substring, blank query returns screens, cap 25, case-insensitive).

### Slice B — `QuickJumpDialog.tsx` + Active Providers + Triggers
1. Create `src/components/QuickJumpDialog.tsx` (lazy-loaded).
2. Compose active-only items (active screens via `isRouteEnabled`, current species' animals, open tasks, memo titles) right before opening so zero background indexing cost runs while typing elsewhere!
3. Wire `/` / `Ctrl+K` + magnifier button inside the existing shell nav wrapper (same mount home as `ShortcutsHelpDialog`).

## A11y (plus WO-COMMON baseline)
- Dialog: `role="dialog"`, `aria-modal="true"`, `aria-label="Quick jump finder"`.
- Input: `role="combobox"`, `aria-expanded="true"`, `aria-controls`, `aria-activedescendant`, `aria-label="Search animals, tasks, and screens"`.
- Full keyboard support: `ArrowDown` / `ArrowUp` move active highlight, `Enter` opens, `Escape` closes and restores focus to trigger button.
- Result rows: `min-h-12` (`>= 48px` tall) for thumb-friendly barn tapping.
- Zero horizontal overflow at `360px` width; keep dialog near top of screen so Android soft keyboard doesn't cover results!
- Respect `prefers-reduced-motion: reduce`.

## Verify
```bash
npm run verify:fast && npm run verify:a11y-keyboard && npm run verify:a11y-targets && npm run verify:hidden-omission && npm run verify:chunks && npm run build
```
Visual check: at **360px** (with small-height keyboard simulation) and **1280px**, press `/` and `Ctrl+K`, verify typing inside a form input does NOT trigger it, verify jumping to an ear # opens the right animal, and confirm hidden routes never appear in results.

Report per WO-COMMON; WO-specific: Reply in 3–5 short lines: files changed, keyboard & hidden-route check, browser result, `Verified: PASS/FAIL`, `Need from you:`.

## Addendum (2026-12-25)

- **Changed since creation:** back-button/herd-detail navigation and focus/live-region fixes landed in a11y batch — jumping to an animal must use the same navigation path as herd list (Back returns to herd), and focus lands predictably.
- **Edge cases:** duplicate names/tattoos across species (subtitle disambiguates, species switch on jump is explicit); sample animals labelled Sample in results; deleted/archived animals excluded or labelled; query with `#`/regex chars treated literally; 25k herd — index built lazily, capped, no per-keystroke full scan.
- **Acceptance:** [ ] hidden routes never appear [ ] typing in fields never triggers [ ] ear-# exact beats substring [ ] Back behaviour matches herd list.
- **Stop if:** shell mount point moved — find ShortcutsHelpDialog's current home; don't touch boot files.
