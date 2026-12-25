# WO-12: Memo Pad Templates & "Pin Top Note to Dashboard"

- **Brainstorm ID:** `#28` (Tier 1 Quick Win — #2 easiest in `brainstorm-challenge.md`)
- **Bucket:** `Now` (visible in keeper build — `memo` and `dashboard` are `active`)
- **Slices:** 2 tiny slices

> +`WO-COMMON.md` (read once). Below: WO-specific only.

## Goal
Add 4 starter templates (**Feed Mixing Ratio**, **Emergency Vet Contacts**, **Show Check-In Numbers**, **Barn Checklist**) inside `SpeciesMemoScreen` and a toggle to pin a compact, safe **read-only excerpt** of that species' memo onto `SpeciesDashboardScreen`.

## Read first only
1. `src/domain/speciesMemo.ts` (lines 20–50 and 95–120 — `MAX_SPECIES_MEMO_CHARS`, `sanitizeSpeciesMemo`, `parseMemoBlocks`)
2. `src/components/SpeciesMemoScreen.tsx` (lines 1–60 + search where toolbar buttons render)
3. `src/components/SpeciesDashboardScreen.tsx` (search `SpeciesHubBlocks` or top block area — read ±30 lines)

## Do NOT Touch
- **Security rule:** Render pinned dashboard excerpts ONLY through `parseMemoBlocks` / plain text React elements — **NEVER** `dangerouslySetInnerHTML`!
- Do NOT overwrite existing memo text silently when inserting a template — always **append** below a blank line (or ask inline if non-empty!).

## Design (copy exactly)

### 1. Templates & Pin Preference (`src/domain/memoTemplates.ts` — zero DOM/React imports)
```ts
export interface MemoTemplate {
  id: 'feed-ratio' | 'vet-contacts' | 'show-numbers' | 'barn-checklist';
  label: string;
  body: string; // Plain text / memo-checklist syntax (e.g. "- [ ] Check water")
}
export const MEMO_STARTER_TEMPLATES: readonly MemoTemplate[];
export const MEMO_PIN_STORAGE_PREFIX = 'pedigree.memoPinToDashboard.v1.'; // + speciesKey (strict isolation!)

export function appendMemoTemplate(currentText: string, templateBody: string, maxChars: number): {
  nextText: string;
  truncated: boolean;
};
export function buildPinnedMemoExcerpt(rawText: string, maxLines = 5, maxChars = 320): string;
```
- Safe `try/catch` around `localStorage` for the pin toggle (`'true'` / `'false'`), strictly scoped per species!
- Reuses `sanitizeSpeciesMemo` and `MAX_SPECIES_MEMO_CHARS` from `src/domain/speciesMemo.ts`.

### 2. UI Changes
- **`SpeciesMemoScreen.tsx`**:
  - Small **`Insert Template`** dropdown/popover button (4 plain-English choices; tapping appends cleanly via `appendMemoTemplate` and shows `"Added <label> template below your note."`).
  - Toggle switch: **`Pin excerpt to Dashboard`** (saves per active species).
- **`SpeciesDashboardScreen.tsx`**:
  - When pinned ON for the active species AND memo text is non-empty, render a compact calm card showing the first `5` lines (using plain-text `parseMemoBlocks`) + **`Open Memo`** link button.
  - When pinned OFF or memo is blank, render `null` (zero visual clutter!).

## Slices

### Slice A — Pure `memoTemplates.ts` + Unit Tests
1. Create `src/domain/memoTemplates.ts` + Vitest tests (append preserves existing text, respects `maxChars`, excerpt truncates cleanly at 5 lines / 320 chars).

### Slice B — UI in `SpeciesMemoScreen.tsx` & `SpeciesDashboardScreen.tsx`
1. Add **Insert Template** menu + **Pin excerpt to Dashboard** toggle in `SpeciesMemoScreen.tsx`.
2. Render read-only pinned excerpt card in `SpeciesDashboardScreen.tsx`.

## A11y (plus WO-COMMON baseline)
- Every button/toggle: `min-h-11` (`>= 44px`).
- Pin toggle uses `role="switch"` + `aria-checked` + explicit `<label>`.
- Template menu supports `Escape` to close and returns focus to `Insert Template` button.
- Announce template insert via `role="status"` `aria-live="polite"`.
- Zero horizontal overflow at `360px` width; excerpt text at least `text-sm`.

## Verify
```bash
npm run verify:fast && npm run verify:a11y-targets && npm run verify:a11y-keyboard && npm run verify:layers && npm run build
```
Visual check: at **360px** and **1280px**, insert a template into Rabbit memo, toggle **Pin excerpt to Dashboard**, check Rabbit Dashboard shows it safely, then switch to another species and confirm it does NOT bleed over.

Report per WO-COMMON; WO-specific: Reply in 3–5 short lines: files changed, species-isolation & XSS-safe check, browser result, `Verified: PASS/FAIL`, `Need from you:`.

## Addendum (2026-12-25)

- **Changed since creation:** print-sanitiser/XSS fixes landed — pinned excerpt rendering stays plain-text/React only, including template-inserted content; no HTML path even for 'trusted' templates.
- **Edge cases:** template insert at max-chars boundary (truncate template, never existing text; warn); pin excerpt of memo edited/deleted (dashboard updates or hides, never stale); species switch swaps pin; memo with only whitespace.
- **Acceptance:** [ ] append never overwrites [ ] excerpt plain-text proven by test with markup input [ ] per-species pin isolation [ ] max-chars respected.
- **Stop if:** memo storage shape changed — adapt sanitize reuse, don't fork memo parsing.
