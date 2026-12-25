# WO-09: "Clean Up My Herd" Guided Data-Health Wizard

- **Brainstorm ID:** `#44` (Rank #9 in `brainstorm-biggestwins.md`)
- **Bucket:** `Now` (visible in keeper build — `dataHealthCheck.ts` and Diagnostics are `active`; `ReportsScreen` door waits until `reports` is active)
- **Slices:** 2 small slices

> +`WO-COMMON.md` (read once). Below: WO-specific only.

## Goal
Wrap the existing `dataHealthCheck.ts` checks in a calm, step-by-step **5-Minute Tidy Card** showing grouped counts (e.g., *"3 animals missing birth dates · 2 missing ear # · 4 missing sex"*) with **inline quick-fix inputs** so keepers fix messy records right inside one screen without hunting through profiles one by one.

## Read first only
1. `src/domain/dataHealthCheck.ts` (lines 55–115 — `HealthIssue`, `HealthIssueCode`, `HealthReport`, `HealthRepairResult`)
2. `src/components/diagnostics/useDiagnosticsBindings.ts` (top 80 lines — see how `HealthReport` is already computed and consumed!)
3. `src/components/SpeciesDashboardScreen.tsx` (search `dataHealth` or `Diagnostics` — read ±25 lines only)

## Do NOT Touch
- Do NOT rewrite existing `dataHealthCheck.ts` math or break its existing auto-repair contract!
- Do NOT touch hidden `ReportsScreen.tsx` (mount the entry card/button in an **active** screen: `SpeciesDashboardScreen` or Diagnostics!).

## Design (copy exactly)

### 1. Reusable Rule → Quick-Fix Pipeline (`src/domain/dataHealthFixers.ts`)
Pure logic — zero React/DOM imports! Turns `HealthReport` issues into grouped plain-English wizard steps that future checks (import receipts, pre-show checks) can reuse:
```ts
export type QuickFixInputKind = 'date' | 'text' | 'select-sex' | 'open-profile';

export interface DataHealthFixStep {
  code: string;               // Matches HealthIssueCode
  groupTitle: string;         // Plain English, e.g. "Missing Birth Dates"
  explanation: string;        // 1 calm sentence why it matters
  inputKind: QuickFixInputKind;
  animalId?: string;
  animalName?: string;
  species: string;
}

export interface DataHealthStepGroup {
  code: string;
  groupTitle: string;
  explanation: string;
  items: DataHealthFixStep[];
}

export function buildTidyGroups(
  report: HealthReport,
  activeSpecies: string
): DataHealthStepGroup[];
```
Rules:
- **Strict species isolation:** filter wizard items to `activeSpecies` so a keeper tidying Rabbits never accidentally edits Goats!
- Only include issues that map to a known safe inline fix (`date`, `text` for tattoo/name, `select-sex`) OR `open-profile` fallback for complex structural issues.
- Re-use existing plain-English labels (no internal error codes like `MISSING_DOB_ERR` shown to users!).
- Cap each group preview at 10 visible items with `"Show more"` so huge herds stay fast on phones.

### 2. Guided Card Component (`src/components/diagnostics/HerdTidyWizardModal.tsx`)
- Calm progress line at top: *"Step 1 of 3 · 4 quick items left"* (or celebrating empty state: *"All clear! Your herd records look tidy."*).
- For each animal row inside the active step:
  - Name + species/ear hint
  - One inline input matching `inputKind` (date picker, short text box, or `Buck/Male · Doe/Female · Unknown` select)
  - **`Save`** button (`min-h-11`) — updates that single animal immediately and removes it from the list!
  - **`Skip for now`** / **`Open full profile`** secondary button.
- Footer: **`Back`** and **`Next group`** buttons.
- Entry door: compact **`Tidy Herd (N)`** chip/button inside Diagnostics / active Dashboard when `totalItems > 0` (quiet/hidden when `0`!).

## Slices

### Slice A — Pure `dataHealthFixers.ts` + Unit Tests
1. Create `src/domain/dataHealthFixers.ts` + Vitest tests (groups cleanly by code, strict species isolation, unknown issue falls back to `open-profile`, zero issues returns `[]`).

### Slice B — `HerdTidyWizardModal.tsx` + Active Entry Button
1. Create `src/components/diagnostics/HerdTidyWizardModal.tsx` (lazy-loaded!).
2. Mount a compact **`Tidy Herd (N)`** button in the active Diagnostics view (and optionally in `SpeciesDashboardScreen` health area only if clean and non-intrusive).

## A11y (plus WO-COMMON baseline)
- Modal: `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, Escape closes, focus returns to opener.
- Every inline input has an explicit `<label>` (visually paired with animal name, e.g. `Birth date for Bramble`).
- Every button (`Save`, `Skip`, `Back`, `Next`, `Open full profile`): `min-h-11`.
- Saving an item announces `"Saved birth date for Bramble. 3 left."` via `role="status"` `aria-live="polite"`.
- Zero horizontal overflow at `360px` phone width; stack label → input → Save button vertically on small screens.

## Verify
```bash
npm run verify:fast && npm run verify:a11y-targets && npm run verify:a11y-keyboard && npm run verify:reflow && npm run verify:layers && npm run build
```
Visual check: at **360px** and **1280px**, open **Tidy Herd** on a herd with at least 1 missing DOB and 1 missing ear #, fix both inline, verify count drops to `0` and shows the *"All clear!"* message.

Report per WO-COMMON; WO-specific: Reply in 3–5 short lines: files changed, species-isolation check, browser result, `Verified: PASS/FAIL`, `Need from you:`.

## Muse addition — Ambiguity Fixer + Orphan/Cycle Finder Check Groups

Slotted in from Muse's developer-page rescue list as extra check groups inside this wizard (same screen shape, hand-the-keeper-their-choices):

- **Ambiguity fixer:** one group listing flagged weights, dates, and parent links whose reading is uncertain (e.g. legacy dot-notation weights), showing both readings and letting the keeper pick; record that it was a guess. Never silently reinterpret.
- **Orphan & cycle finder:** dangling parent links, pedigree cycles, and duplicate tags, each with repair choices (relink, clear link, merge, skip) instead of silent cleanup.

## Addendum (2026-12-25)

- **Changed since creation:** genetics-honesty and sample fixes landed — wizard must never 'fix' a sample animal into a keeper animal, and ambiguity group shows both readings (weight/date/parent) with keeper choice recorded as a guess. Concurrent-edit guard: saving a quick-fix re-checks the record hasn't changed under the wizard.
- **Edge cases:** issue resolved in another tab (row drops with message, no overwrite); invalid inline date/weight rejected with error, not silently dropped (a11y batch honesty rule); group count changes while open; orphan repair that would create a pedigree cycle is blocked with explanation.
- **Acceptance:** [ ] species isolation [ ] invalid input errors visibly [ ] cycle-creating relink blocked [ ] counts live-update.
- **Stop if:** a check has no safe inline fix — open-profile fallback only; don't invent repairs.
