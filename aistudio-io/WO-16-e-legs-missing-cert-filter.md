# WO-16: E-Legs "Missing Certificate Photo" & "Missing Cert #" Quick Filter

- **Bucket:** `Later` (`e-legs` is currently `hidden` in `src/app/contentPluginManifest.ts` — verify first; do NOT flip) | **Slices:** 1
- **Baseline:** Read `WO-COMMON.md` once first. Below: WO-specific only.

## Goal
Add three filter chips on `ELegsScreen` — **`All (N)`**, **`Missing Photo (M)`**, and **`Missing Cert # (K)`** — so exhibitors catch incomplete championship proof before a deadline without opening every leg row.

## Read first
1. `src/components/ELegsScreen.tsx` (lines 1–60 + grep `eLegAttachments` / leg row rendering)
2. `src/app/contentPluginManifest.ts` (grep `e-legs` — confirm status only; read-only)

## Do NOT
- Do NOT edit `src/app/contentPluginManifest.ts` or `src/app/moduleHiderIds.ts` (keep `e-legs` hidden in keeper build; test in `npm run dev` or `build:audit`).
- Do NOT rewrite `src/domain/showResults.ts`, alter `effectiveLegs`, or add a parallel photo flag if attachment state already exists.

## Spec
- **Pure helper `src/domain/eLegFilters.ts`** (zero DOM/React imports):
  ```ts
  export type ELegVaultFilter = 'all' | 'missing-photo' | 'missing-cert';
  export interface ELegCheckable { certificateNumber?: string | null; hasValidPhoto: boolean; }
  export function matchesELegVaultFilter(item: ELegCheckable, mode: ELegVaultFilter): boolean {
    if (mode === 'missing-photo') return !item.hasValidPhoto;
    if (mode === 'missing-cert') return !(item.certificateNumber ?? '').trim();
    return true;
  }
  ```
  - **Per-leg & integrity rules:**
    - Evaluate strictly **per leg** (a photo on another leg of the same animal does NOT satisfy this leg).
    - Whitespace-only `certificateNumber` counts as missing.
    - `hasValidPhoto` must reflect post-fix attachment integrity (MIME/magic checks): a refused or corrupt attachment counts as **missing** and labels why.
- **UI (`ELegsScreen.tsx`):**
  - Render `flex-wrap` filter chips above the E-Legs list with live counts (`All (N)`, `Missing Photo (M)`, `Missing Cert # (K)`), updating immediately after editing a leg without reload.
  - Empty states: `missing-photo` → *"All logged legs have a certificate photo attached."* | `missing-cert` → *"All logged legs have a certificate number."* + 1-tap **`Show all`** button.

## Slices
- **Slice A:** Create `src/domain/eLegFilters.ts` + Vitest tests (per-leg check, refused/corrupt attachment = missing, whitespace cert # = missing, live counts) + wire chips & empty states in `ELegsScreen.tsx`.

## A11y (delta from WO-COMMON)
- Chip group: `role="group"` `aria-label="Filter legs by missing details"`.
- Each chip: `aria-pressed={active}` + visible border/checkmark. Live count on filter change via `role="status"` `aria-live="polite"`.

## Verify & Acceptance
`npm run verify:fast && npm run verify:a11y-targets && npm run verify:hidden-omission && npm run verify:layers && npm run build`
Browser (`360px` + `1280px`, dev/audit build): verify all 3 chips filter accurately, counts match list, empty states render, and `e-legs` stays hidden in keeper build.
- [ ] Counts match list  [ ] Empty states calm  [ ] Manifest untouched  [ ] `aria-pressed` + live count.

## Stop if
Attachment model changed — map `hasValidPhoto` from the current type; do not add a parallel flag.
