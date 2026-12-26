# WO-17: One-Tap "Copy Last Litter's Sire/Dam" Rebreed Shortcut

- **Bucket:** `Now` (keeper build — `breeding` is `active`) | **Slices:** 1
- **Baseline:** Read `WO-COMMON.md` once first. Below: WO-specific only.

## Goal
Add a **`Rebreed`** button on past breeding/litter rows in `BreedingLedgerSection` that prefills the same sire, dam, and today's local date in `PairingLoggerSection` so keepers see fresh COI and rest-window checks in one tap.

## Read first
1. `src/components/breeding/BreedingLedgerSection.tsx` (lines 70–120, 185–230 — row actions)
2. `src/components/breeding/PairingLoggerSection.tsx` (lines 35–80 — `setDamId`, `setSireId`, `editingPairing`)
3. Grep `<BreedingLedgerSection` in `src/components/` (±25 lines at parent owner)

## Do NOT
- Do NOT auto-save the new breeding (**prefill only** — keeper reviews COI/rest days and taps Save).
- Do NOT silently select an archived, deceased, wrong-species, or wrong-sex parent.
- Do NOT copy COI from the old litter (COI must recompute fresh for the new pairing).
- Do NOT alter existing Delete / Edit / Litter Outcome buttons or lift pairing state wholesale.

## Spec
- **Optional callback on `BreedingLedgerSectionProps`:**
  ```ts
  onRebreedPair?: (pairing: { sireId?: string; damId?: string; sireName: string; damName: string }) => void;
  ```
- **Button (`BreedingLedgerSection.tsx`):** render **`Rebreed`** only when `onRebreedPair` is provided and row status is NOT currently open/active-pending.
- **Parent handler rules:**
  1. Validate `sireId` and `damId` exist in the **active species**, are not archived/deceased, and still match expected sire/dam sex roles.
  2. Prefill valid parent(s), set `bredDateIso` to **today's local `YYYY-MM-DD`** (no UTC `.toISOString()`), and **clear `editingPairing`** so saving creates a **new** record (old litter stays untouched).
  3. Trigger the existing **sample-parent warning** if either parent is sample-managed; warn if the same pair is already bred/pending (never silently duplicate); show dam rest-window indicator if inside rest period (keeper decides).
  4. If one parent is unavailable, prefill the valid one and show inline notice: *"Loaded Dam Bramble. Previous sire is archived — please pick a current sire."*
  5. Scroll (`behavior: 'auto'` under `prefers-reduced-motion`) to `PairingLoggerSection` and focus its heading or date/save control.

## Slices
- **Slice A:** Add `onRebreedPair` prop + button in `BreedingLedgerSection.tsx`, wire validated prefill handler at parent owner, and add Vitest tests (`editingPairing` cleared, archived/deceased/sample/sex-change guards, local date).

## A11y (delta from WO-COMMON)
- **`Rebreed`** button: `aria-label="Rebreed <damName> and <sireName>"`.
- Live announcement via `role="status"` `aria-live="polite"` confirming prefilled parents and any warnings.

## Verify & Acceptance
`npm run verify:fast && npm run verify:a11y-targets && npm run verify:a11y-keyboard && npm run verify:reflow && npm run build`
Browser (`360px` + `1280px`): tap `Rebreed` on a past litter (confirm new pairing prefill, old row untouched) and on a litter with an archived sire (confirm warning).
- [ ] Prefill only, never auto-save  [ ] Archived/deceased/sample parents messaged  [ ] New record, old untouched  [ ] Local date.

## Stop if
Pairing form state ownership moved — wire callback at the current owner; do not lift state wholesale.
