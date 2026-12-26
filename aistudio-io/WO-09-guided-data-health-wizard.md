# WO-09: "Clean Up My Herd" Guided Data-Health Wizard

- **Bucket:** `Now` (keeper build — `dataHealthCheck.ts` & Diagnostics are `active`) | **Slices:** 3 (Slice C is optional/separate)
- **Baseline:** Read `WO-COMMON.md` once first. Below: WO-specific only.

## Goal
Wrap `dataHealthCheck.ts` in a calm, step-by-step **5-Minute Tidy Card** with grouped counts and inline quick-fix inputs so keepers fix missing birth dates, ear tags, and sex without hunting through profiles — plus (Slice C) ambiguity & orphan/cycle repair groups.

## Read first
1. `src/domain/dataHealthCheck.ts` (lines 55–115 — `HealthIssue`, `HealthIssueCode`, `HealthReport`, `HealthRepairResult`)
2. `src/components/diagnostics/useDiagnosticsBindings.ts` (lines 1–80 — how `HealthReport` is computed)
3. `src/components/SpeciesDashboardScreen.tsx` (grep `dataHealth` / `Diagnostics` — ±25 lines)

## Do NOT
- Do NOT rewrite `dataHealthCheck.ts` math or break its existing auto-repair contract.
- Do NOT touch hidden `ReportsScreen.tsx` (mount in active Diagnostics / Dashboard only).
- Do NOT silently "fix" a sample animal into a keeper animal, silently drop invalid inline input, or invent repairs for checks without a safe inline fix (`open-profile` fallback only).

## Spec
- **Pure pipeline `src/domain/dataHealthFixers.ts`** (zero React/DOM imports):
  ```ts
  export type QuickFixInputKind = 'date' | 'text' | 'select-sex' | 'open-profile';
  export interface DataHealthFixStep {
    code: string; groupTitle: string; explanation: string; inputKind: QuickFixInputKind;
    animalId?: string; animalName?: string; species: string;
  }
  export interface DataHealthStepGroup { code: string; groupTitle: string; explanation: string; items: DataHealthFixStep[]; }
  export function buildTidyGroups(report: HealthReport, activeSpecies: string): DataHealthStepGroup[];
  ```
  - Strict species isolation (`activeSpecies` only). Plain-English titles only (never raw codes like `MISSING_DOB_ERR`). Cap visible items per group at 10 + `"Show more"`.
- **Lazy modal `src/components/diagnostics/HerdTidyWizardModal.tsx`:**
  - Progress line: `"Step 1 of 3 · 4 quick items left"` (empty: `"All clear! Your herd records look tidy."`).
  - Per row: name + ear hint, inline input (`date`, `text`, or `Buck/Male · Doe/Female · Unknown`), **`Save`** (re-checks concurrent-edit guard; rejects invalid date/weight with visible error; drops row with message if resolved in another tab), **`Skip for now`** / **`Open full profile`**.
  - Footer: **`Back`** / **`Next group`**. Entry chip: **`Tidy Herd (N)`** in Diagnostics (and Dashboard if clean; hidden when `0`).
- **Slice C (Ambiguity & Orphan/Cycle Groups):**
  - **Ambiguity fixer:** list flagged weights/dates/parent links showing both readings so keeper chooses (record that it was a guess; never silently reinterpret).
  - **Orphan & cycle finder:** dangling parents, pedigree cycles, duplicate tags with choices (relink, clear link, merge, skip); block any relink that would create a pedigree cycle with plain explanation.

## Slices
- **Slice A:** Create `src/domain/dataHealthFixers.ts` + Vitest tests (grouping, species isolation, `open-profile` fallback, empty report, cycle-relink guard).
- **Slice B:** Create lazy `HerdTidyWizardModal.tsx` + mount **`Tidy Herd (N)`** in active Diagnostics/Dashboard.
- **Slice C (separate):** Add Ambiguity Fixer + Orphan/Cycle Finder check groups.

## A11y (delta from WO-COMMON)
- Modal: `role="dialog"` `aria-modal="true"` `aria-labelledby`, `Escape` closes, focus returns to opener.
- Each inline input has explicit `<label>` naming the animal (e.g. `"Birth date for Bramble"`). Save announces `"Saved birth date for Bramble. 3 left."` Stack vertically at `360px`.

## Verify & Acceptance
`npm run verify:fast && npm run verify:a11y-targets && npm run verify:a11y-keyboard && npm run verify:reflow && npm run verify:layers && npm run build`
Browser (`360px` + `1280px`): open **Tidy Herd** with 1 missing DOB + 1 missing ear #, fix inline, confirm count drops to `0` (`"All clear!"`).
- [ ] Species isolation  [ ] Invalid input errors visibly  [ ] Cycle-creating relink blocked  [ ] Live count updates.

## Stop if
A check has no safe inline fix — use `open-profile` fallback only; do not invent repairs.
