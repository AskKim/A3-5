# WO-12: Memo Pad Templates & "Pin Top Note to Dashboard"

- **Bucket:** `Now` (keeper build — `memo` & `dashboard` are `active`) | **Slices:** 2
- **Baseline:** Read `WO-COMMON.md` once first. Below: WO-specific only.

## Goal
Add 4 starter templates (**Feed Mixing Ratio**, **Emergency Vet Contacts**, **Show Check-In Numbers**, **Barn Checklist**) in `SpeciesMemoScreen` and a per-species toggle to pin a safe read-only excerpt onto `SpeciesDashboardScreen`.

## Read first
1. `src/domain/speciesMemo.ts` (lines 20–50, 95–120 — `MAX_SPECIES_MEMO_CHARS`, `sanitizeSpeciesMemo`, `parseMemoBlocks`)
2. `src/components/SpeciesMemoScreen.tsx` (lines 1–60 + grep toolbar buttons)
3. `src/components/SpeciesDashboardScreen.tsx` (grep `SpeciesHubBlocks` / top block — ±30 lines)

## Do NOT
- **XSS rule:** Render pinned excerpts ONLY via `parseMemoBlocks` / plain-text React elements (no HTML path even for starter templates).
- Do NOT overwrite existing memo text when inserting a template — always **append** below a blank line.
- Do NOT fork memo parsing if `speciesMemo.ts` changed — reuse its helpers.

## Spec
- **Pure module `src/domain/memoTemplates.ts`** (zero DOM/React imports):
  ```ts
  export interface MemoTemplate {
    id: 'feed-ratio' | 'vet-contacts' | 'show-numbers' | 'barn-checklist';
    label: string; body: string; // Plain text / "- [ ] ..." checklist syntax
  }
  export const MEMO_STARTER_TEMPLATES: readonly MemoTemplate[];
  export const MEMO_PIN_STORAGE_PREFIX = 'pedigree.memoPinToDashboard.v1.'; // + speciesKey
  export function appendMemoTemplate(currentText: string, templateBody: string, maxChars: number): {
    nextText: string; truncated: boolean;
  };
  export function buildPinnedMemoExcerpt(rawText: string, maxLines = 5, maxChars = 320): string;
  ```
  - Reuse `sanitizeSpeciesMemo` and `MAX_SPECIES_MEMO_CHARS`.
  - **Boundary rule:** at `maxChars`, truncate only the *inserted template* (never existing text) and return `truncated: true` so UI warns the keeper. Whitespace-only memo returns `""` (hides pinned card).
  - Per-species pin preference in `localStorage` (`'true'`/`'false'`).
- **UI:**
  - `SpeciesMemoScreen.tsx`: **`Insert Template`** menu (4 choices; appends and announces `"Added <label> template below your note."`, or warns if truncated) + **`Pin excerpt to Dashboard`** switch (per active species).
  - `SpeciesDashboardScreen.tsx`: when pinned ON and non-empty (trimmed), render compact plain-text excerpt (`parseMemoBlocks`, first 5 lines) + **`Open Memo`** button; auto-updates/hides when memo is edited/cleared or species switches; returns `null` when OFF/blank.

## Slices
- **Slice A:** Create `src/domain/memoTemplates.ts` + Vitest tests (append preserves existing text, truncates template only at `maxChars`, markup input renders plain text, 5-line/320-char excerpt, whitespace-only → empty, species pin isolation).
- **Slice B:** Wire **Insert Template** + **Pin** toggle in `SpeciesMemoScreen.tsx` and read-only card in `SpeciesDashboardScreen.tsx`.

## A11y (delta from WO-COMMON)
- Pin toggle: `role="switch"` `aria-checked`. Template menu: `Escape` closes and returns focus to `Insert Template`. Excerpt `>= text-sm`.

## Verify & Acceptance
`npm run verify:fast && npm run verify:a11y-targets && npm run verify:a11y-keyboard && npm run verify:layers && npm run build`
Browser (`360px` + `1280px`): insert template in Rabbit memo, toggle Pin ON, verify Rabbit Dashboard shows it, switch species to confirm zero bleed.
- [ ] Append never overwrites  [ ] Markup input stays plain text (tested)  [ ] Per-species pin isolation  [ ] `maxChars` respected.

## Stop if
Memo storage shape changed — adapt `sanitizeSpeciesMemo` reuse; do not fork memo parsing.
