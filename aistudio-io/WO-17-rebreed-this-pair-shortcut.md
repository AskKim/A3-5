# WO-17: One-Tap "Copy Last Litter's Sire/Dam" Rebreed Shortcut

- **Brainstorm ID:** `#63` (Tier 1 Quick Win — #7 easiest in `brainstorm-challenge.md`)
- **Bucket:** `Now` (visible in keeper build — `breeding` is `active`)
- **Slices:** 1 small slice

> +`WO-COMMON.md` (read once). Below: WO-specific only.

## Goal
Add a **`Rebreed This Pair`** button on past breeding/litter rows in `BreedingLedgerSection` that pre-fills the same **sire**, **dam**, and **today's date** inside `PairingLoggerSection` — so repeating a proven mating takes one tap and immediately shows updated COI and rest-window checks.

## Read first only
1. `src/components/breeding/BreedingLedgerSection.tsx` (lines 70–120 and 185–230 — row actions)
2. `src/components/breeding/PairingLoggerSection.tsx` (lines 35–80 — `setDamId`, `setSireId`, `editingPairing` props)
3. Grep `<BreedingLedgerSection` in `src/components/` to read ±25 lines of the parent wiring callback.

## Do NOT Touch
- Do NOT auto-save the new breeding! **Prefill only** — keeper must review COI/rest days and tap Save.
- Do NOT allow rebreeding silently if either parent is **archived, deceased, or from a different species** — show a clear inline notice explaining why that parent wasn't selected!

## Design (copy exactly)

### Callback Contract
Add **optional** prop on `BreedingLedgerSectionProps`:
```ts
onRebreedPair?: (pairing: { sireId?: string; damId?: string; sireName: string; damName: string }) => void;
```
In the parent Breeding screen handler:
1. Verify `sireId` and `damId` still exist in the **active species** and are not archived/deceased.
2. Set `sireId` (if valid active) and `damId` (if valid active), set `bredDateIso` to **today's local `YYYY-MM-DD`** (NOT UTC `.toISOString()`!), and clear `editingPairing` so it creates a **new** record instead of editing the old row!
3. Scroll smoothly (`behavior: 'auto'` when `prefers-reduced-motion`) to `PairingLoggerSection` and focus its heading or Save/Date input.
4. If one parent is archived/deceased/missing, prefill the valid parent and show a clear inline message: *"Loaded Dam Bramble. Previous sire is archived — please pick a current sire."*

### Button in `BreedingLedgerSection.tsx`
- Show **`Rebreed`** button only when `onRebreedPair` is provided and row status is NOT currently open/active-pending.
- Never alter existing Delete / Edit / Litter Outcome buttons.

## A11y (plus WO-COMMON baseline)
- **`Rebreed`** button: `min-h-11` (`>= 44px`), specific `aria-label="Rebreed <damName> and <sireName>"`.
- Live status notice via `role="status"` `aria-live="polite"` confirming what was pre-filled (and any missing/archived parent warning).
- Respect `prefers-reduced-motion: reduce` when scrolling to the Pairing Logger form.
- Zero horizontal overflow at `360px` phone width.

## Verify
```bash
npm run verify:fast && npm run verify:a11y-targets && npm run verify:a11y-keyboard && npm run verify:reflow && npm run build
```
Visual check: at **360px** and **1280px**, tap `Rebreed` on a past successful litter; confirm Pairing Logger fills sire/dam + today's date as a *new* pairing (old litter row stays untouched!), and test once with an archived sire to confirm the warning appears.

Report per WO-COMMON; WO-specific: Reply in 3–5 short lines: files changed, archived-parent guard check, browser result, `Verified: PASS/FAIL`, `Need from you:`.

## Addendum (2026-12-25)

- **Changed since creation:** sample-parent warnings landed on pairing/kindling doors — rebreed prefill must trigger the same warning if either parent is sample-managed; genetics honesty: COI shown is recomputed for the new pairing, never copied from the old litter.
- **Edge cases:** same pair currently bred/pending (warn, don't duplicate silently); dam within rest window (show rest indicator, keeper decides); parent sex changed since litter (validate sire/dam roles); editingPairing cleared proven by test (save creates new record).
- **Acceptance:** [ ] prefill only, never auto-save [ ] archived/deceased/sample parents messaged [ ] new record, old untouched [ ] local date.
- **Stop if:** pairing form state ownership moved — wire callback at current owner, don't lift state wholesale.
