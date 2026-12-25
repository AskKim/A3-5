# WO-14: "First-Time Visitor" Guided Tour on Sample Herd

- **Brainstorm ID:** `#46` (Tier 1 Quick Win — #4 easiest in `brainstorm-challenge.md`)
- **Bucket:** `Now` (visible in keeper build — `home` & `dashboard` are `active`)
- **Slices:** 1 small slice

> +`WO-COMMON.md` (read once). Below: WO-specific only.

## Goal
Offer an optional, calm, **4-card dismissible walkthrough** on `SpeciesDashboardScreen` when a keeper explores the sample herd (*1. Open an animal → 2. Try Bench → 3. Plan a breeding → 4. Remove sample herd when ready*) so brand-new users see the app's best tools in 60 seconds without reading manuals.

## Read first only
1. `src/components/GettingStartedScreen.tsx` (lines 85–120 — understand how sample mode is launched)
2. `src/components/SpeciesDashboardScreen.tsx` (lines 118–160 + search `sample` to find the existing boolean/flag for sample herd mode!)

## Do NOT Touch
- Do NOT point tour steps at **hidden** modules (`genetics`, `shows`, `crm`, `feed`, `cages`, `reports`)! Every step MUST link only to **active** keeper-build routes (`herd`, `bench`, `breeding`, `pedigree`, `tasks`, `settings`).
- Do NOT trap focus in a full-screen blocking overlay — make it a calm, inline dismissible card at the top of the dashboard!

## Design (copy exactly)

### Storage & Pure Steps (`src/components/speciesDashboard/SampleHerdTourCard.tsx`)
Storage key: `'pedigree.sampleTour.v1'` (JSON `{ dismissed: boolean; step: number }`, wrapped in `try/catch`).
Render **ONLY** when:
1. Active workspace is in **sample herd** mode (use the real repo flag found in `SpeciesDashboardScreen.tsx`), AND
2. `!dismissed`.

4 static cards (plain English, 1 sentence each):
1. **Meet your sample animals** — *"Tap Herd to open an animal's card, photo, and pedigree."* → button `Open Herd` (`herd`)
2. **Walk the barn with Bench** — *"Bench lets you log weights, nail trims, and quick notes down a row."* → button `Try Bench` (`bench`)
3. **Check a breeding pair** — *"See estimated due dates and inbreeding (COI) before pairing two animals."* → button `Open Breeding` (`breeding`)
4. **Ready for your real herd?** — *"When you're done exploring, clear the sample herd in Settings or Getting Started."* → button `Got it, close tour` (sets `dismissed: true`)

Controls on card:
- Step label: `Quick Tour · Step X of 4`
- **`Back`**, **`Next`**, route action button, and **`Dismiss tour`** (`×` / text button — always easy to skip on Step 1!).
- Remember current step in `localStorage` so navigating to `Bench` and coming back lands on the next step cleanly.

## A11y (plus WO-COMMON baseline)
- Card container: `role="region"` with `aria-label="Sample herd quick tour"`.
- Every button: `min-h-11` (`>= 44px`).
- Dismiss button has clear text or `aria-label="Dismiss quick tour"`.
- Step changes announce `"Step 2 of 4: Walk the barn with Bench"` via `aria-live="polite"`.
- Text size >= `text-sm` for body copy, strong contrast, zero horizontal overflow at `360px`.
- Respect `prefers-reduced-motion: reduce` (no sliding transitions).

## Verify
```bash
npm run verify:fast && npm run verify:a11y-targets && npm run verify:reflow && npm run verify:layers && npm run build
```
Visual check: at **360px** and **1280px**, open a sample herd dashboard, step through cards 1–4, verify every route button opens an active screen, dismiss tour, reload page, and verify it stays dismissed.

Report per WO-COMMON; WO-specific: Reply in 3–5 short lines: files changed, sample-flag reused, browser check result, `Verified: PASS/FAIL`, `Need from you:`.

## Addendum (2026-12-25)

- **Changed since creation:** sample fixes landed — tour copy must match current truth: sample animals stay sample even if edited, animals with a sample parent are sample and removed with the set; removal warnings exist on creation doors. Don't promise tour edits are kept.
- **Edge cases:** sample herd removed mid-tour (card disappears, no dead buttons); tour dismissed then sample reloaded (stays dismissed or reappears — pick one, test it); step route hidden by keeper's module choices (skip step); small-height phone card doesn't cover primary actions.
- **Acceptance:** [ ] only active routes linked [ ] dismiss persists [ ] copy matches sample rules [ ] no focus trap.
- **Stop if:** sample-mode flag not found — search sampleManaged helpers; don't infer from animal count.
