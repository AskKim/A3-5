# WO-13: Auto-Sequential Tattoo / Ear-Tag Numbering Helper

- **Bucket:** `Now` (keeper build — `AnimalEditorModal` & `BenchQuickAddModal` are `active`) | **Slices:** 2
- **Baseline:** Read `WO-COMMON.md` once first. Below: WO-specific only.

## Goal
Store an optional per-species ID pattern (e.g. `WC26-01`) and show a 1-tap **`Use next: WC26-04`** chip beside the tattoo/ear-tag input in `AnimalEditorModal` and `BenchQuickAddModal`, skipping IDs already used in that species.

## Read first
1. `src/components/bench/BenchQuickAddModal.tsx` (lines 100–145 + grep `setTattoo`)
2. `src/components/AnimalEditorModal.tsx` (grep `findAllSpeciesDuplicateTattooPeers` / `tattoo` — ±30 lines)

## Do NOT
- Do NOT auto-fill or overwrite a tattoo field when editing an existing animal or when the keeper already typed text (and never re-suggest after keeper edits the suggested value).
- Do NOT share patterns or collision checks across species, or write a second duplicate-peer checker (reuse `findAllSpeciesDuplicateTattooPeers` semantics).

## Spec
- **Pure helper `src/domain/sequentialTattooId.ts`** (zero DOM/React imports except storage wrapper):
  ```ts
  export interface TattooPatternConfig {
    prefix: string;       // Max 10 chars, trimmed, treated literally (escape regex/special chars)
    includeYear: boolean; // Appends 2-digit year, e.g. "26"
    separator: '-' | '';  // Default '-'
    minDigits: 2 | 3;     // Zero-pad counter, e.g. 01 or 001
  }
  export const DEFAULT_TATTOO_PATTERN_PREFIX = 'pedigree.tattooPattern.v1.'; // + speciesKey
  export function formatTattooCandidate(config: TattooPatternConfig, yearFull: number, seq: number): string;
  export function suggestNextAvailableTattoo(
    config: TattooPatternConfig, existingSpeciesTattoos: readonly string[], yearFull: number
  ): string;
  ```
  - **Pre-decided gap rule:** scan from `seq = 1` and pick the **first available gap** (state *"fills first unused number"* in pattern helper copy and test it). Cap scan at `existing.length + 500` (loop-safe).
  - **Collision set:** case-insensitive & trimmed within **species + tattoo namespace**, including **archived** AND **sample** animals of that species.
  - Storage load returns `null` when unset (zero default clutter). Handles Dec→Jan year rollover cleanly.
- **Shared UI `src/components/common/NextTattooChip.tsx`** (`src/components/common/` is a new dir):
  - Render ONLY in **new-animal mode** when `tattoo.trim() === ''`.
  - Pattern set → quiet **`Use next: WC26-03`** chip + **`Edit pattern`** link.
  - Unset → **`Set ID pattern`** opening compact 3-field inline row (`Prefix`, `Include 2-digit year`, `Digits 2/3`) + **`Save pattern`**.
  - Tapping **`Use next`** prefills the input only (keeper still taps **Save**).

## Slices
- **Slice A:** Create `src/domain/sequentialTattooId.ts` + Vitest tests (archived + sample tags skipped, first-gap rule, case-insensitive, literal special-char prefix, year rollover, empty prefix, loop cap).
- **Slice B:** Create `NextTattooChip.tsx` and mount below tattoo input in `BenchQuickAddModal.tsx` and `AnimalEditorModal.tsx`.

## A11y (delta from WO-COMMON)
- Announce `"Filled tattoo WC26-03"` via `role="status"` `aria-live="polite"`. Inline pattern editor collapsible at `360px`.

## Verify & Acceptance
`npm run verify:fast && npm run verify:a11y-targets && npm run verify:reflow && npm run verify:layers && npm run build`
Browser (`360px` + `1280px`): set pattern `AB` + year, tap `Use next`, save `AB26-01`, reopen Quick Add → suggests `AB26-02`.
- [ ] Archived + sample tags skipped  [ ] Case-insensitive  [ ] Never overwrites typed input  [ ] Loop cap proven.

## Stop if
Duplicate-peer helper semantics differ — reuse it; do not write a parallel collision check.
