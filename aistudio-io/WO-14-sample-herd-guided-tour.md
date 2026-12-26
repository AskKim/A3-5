# WO-14: "First-Time Visitor" Guided Tour on Sample Herd

- **Bucket:** `Now` (keeper build — `home` & `dashboard` are `active`) | **Slices:** 1
- **Baseline:** Read `WO-COMMON.md` once first. Below: WO-specific only.

## Goal
Add an optional, calm, **4-card dismissible inline walkthrough** on `SpeciesDashboardScreen` in sample-herd mode so new users try Herd, Bench, and Breeding in 60 seconds without a manual.

## Read first
1. `src/components/GettingStartedScreen.tsx` (lines 85–120 — how sample mode is launched)
2. `src/components/SpeciesDashboardScreen.tsx` (lines 118–160 + grep `sample` / `sampleManaged` for the real sample-mode flag)

## Do NOT
- Do NOT link any step to **hidden** modules (`genetics`, `shows`, `crm`, `feed`, `cages`, `reports`) — active routes only (`herd`, `bench`, `breeding`, `pedigree`, `tasks`, `settings`), and skip any step whose route is hidden by the keeper's module choices.
- Do NOT use a full-screen blocking overlay or trap focus.
- Do NOT promise tour edits are kept (sample animals stay sample even if edited; offspring with a sample parent are sample and removed with the sample set).
- Do NOT infer sample mode from animal count — use the real `sampleManaged` / sample-mode flag.

## Spec
- **Component `src/components/speciesDashboard/SampleHerdTourCard.tsx`:**
  - Storage key: `'pedigree.sampleTour.v1'` (`{ dismissed: boolean; step: number }`).
  - **Pre-decided reload rule:** once dismissed, tour **stays dismissed** even if sample herd is reloaded later (test this).
  - Render **ONLY** when active workspace is in sample-herd mode AND `!dismissed`. If sample herd is removed mid-tour, card disappears cleanly with no dead buttons.
  - **4 static cards** (plain English, 1 sentence each):
    1. **Meet your sample animals** — *"Tap Herd to open an animal's card, photo, and pedigree."* → `Open Herd` (`herd`)
    2. **Walk the barn with Bench** — *"Bench lets you log weights, nail trims, and quick notes down a row."* → `Try Bench` (`bench`)
    3. **Check a breeding pair** — *"See estimated due dates and inbreeding (COI) before pairing two animals."* → `Open Breeding` (`breeding`)
    4. **Ready for your real herd?** — *"Sample animals (and any edits or offspring from them) clear together when you remove the sample herd in Settings or Getting Started."* → `Got it, close tour` (`dismissed: true`)
  - Controls: `Quick Tour · Step X of N`, **`Back`**, **`Next`**, route action button, **`Dismiss tour`** (easy to skip on Step 1). Persist `step` so returning from Bench resumes cleanly. Keep compact on small-height phones so primary actions stay visible.

## Slices
- **Slice A:** Create `SampleHerdTourCard.tsx`, mount at top of `SpeciesDashboardScreen.tsx`, and add Vitest tests (active-route filtering, dismiss persists across sample reload, sample removal hides card).

## A11y (delta from WO-COMMON)
- Container: `role="region"` `aria-label="Sample herd quick tour"`.
- Dismiss button: clear text or `aria-label="Dismiss quick tour"`.
- Step changes announce `"Step 2 of 4: Walk the barn with Bench"` via `aria-live="polite"`. Body `>= text-sm`.

## Verify & Acceptance
`npm run verify:fast && npm run verify:a11y-targets && npm run verify:reflow && npm run verify:layers && npm run build`
Browser (`360px` + `1280px`): open sample dashboard, step cards 1–4, verify every route opens an active screen, dismiss, reload → stays dismissed.
- [ ] Only active routes linked  [ ] Dismiss persists  [ ] Copy matches sample rules  [ ] No focus trap.

## Stop if
Sample-mode flag is not found — search `sampleManaged` helpers; never infer from animal count.
