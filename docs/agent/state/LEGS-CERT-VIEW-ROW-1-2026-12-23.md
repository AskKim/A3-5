SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — E-Legs Add certificate panel view and focus return (LEGS-CERT-VIEW-ROW-1) (2026-12-23)

**Last-Edited Timestamp:** 2026-12-23
**Job:** `LEGS-CERT-VIEW-ROW-1`, one row from the `LEGS-WALK-2026-12-23.md` findings (finding 2 only).
**Base:** fresh `AskKim/A3-5` `origin/main` `a636e57d2` at the build; `origin/main` `c20e4ec4f` merged in before the commit (that merge adds wire docs only). One commit carries the code fix, the test, this page, the two screenshots and the docs index rows. No other finding from that walk changed. No gate, cap, ceiling, deploy file, prompt, `AGENTS.md` or `AskKim/Pedigree` changed.
**Code:** `src/components/ELegsScreen.tsx`. The upload panel stays after the ledger; the row look and words are unchanged.
**Build walked:** `npm run build:audit` on `a636e57d2` plus this fix (`base /`; public entry `assets/index-BF_0lt7g.js`, `builtAt` `2026-12-23T06:07:13.422Z`, commit `a636e57d`, `appVersion` `0.1.0-alpha.4`, `dev: false`; PWA precache 154 entries / 6462.29 KiB). The audit build is used because the keeper build omits the hidden `e-legs` chunk; the browser-local module override `pedigree.dev.moduleStatusOverrides.v1 = {"admin":"active","e-legs":"active"}` turned `e-legs` on and changed no source.
**Browser:** Playwright Chromium in the chat cloud browser at `390 × 844` and `1280 × 900`, Rabbit sample workspace (Getting Started → Sample, 293 animal rows), Herd → `E-Legs` door. Row 3 `Copper Creek Firestorm`, `Add certificate` pressed, one certificate photo uploaded and saved.
**Screenshots (2 PNG):** `docs/agent/state/legs-cert-view-row-1-2026-12-23/390-after-press.png` and `1280-after-press.png`.

## PART 1 — FOR HUMANS

### What the row does now

Pressing `Add certificate` now brings its panel into view and puts focus in the first field, `Show`:

- The panel is still the one card after the ledger; `openUpload` sets the same state as before.
- A `useEffect` on `uploadAnimalId` focuses the `Show` select with `preventScroll: true` and calls `scrollIntoView({ block: 'center' })` on the panel. The select and the panel carry refs for this.
- `saveCertificates`, after a successful save and `closeUpload()`, focuses the row's own `Add certificate` button with `preventScroll: true` and calls `scrollIntoView({ block: 'center' })` on that button. Each row's `Add certificate` button stores its node in a ref map keyed by animal id.
- No dialog helper was used because this panel is inline, not a modal; `useAccessibleDialog` stays for the existing lightbox only. No new dependency and no global behaviour was added.

### Browser proof — measured scroll and focus

| Width | `scrollY` before press | `scrollY` after press | Panel on screen after press | Focus after press | `scrollY` after save | Focus after save | Row on screen after save |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 390 × 844 | 569 | **60,865** | top 454, bottom 780, whole panel inside 390 × 844 | `SELECT` `Show` (`Pacific Northwest ARBA All-Breed Sh…`) | **569** | `Add certificate` button | `Copper Creek Firestorm` row top 318, bottom 534 |
| 1280 × 900 | 0 | **43,637** | top 582, bottom 827, whole panel inside 1280 × 900 | `SELECT` `Show` | **211** | `Add certificate` button | `Copper Creek Firestorm` row top 380, bottom 554 |

Before the fix, the walk measured the panel 66,713 px below at 390 and 44,279 px below at 1280 with focus left on the `Add certificate` button, and a save left the page at the bottom (`scrollY` 66,695 / 43,522). After the fix both widths show the panel with the focus ring on `Show`, and after a save the keeper is back at the animal's own row with focus on its `Add certificate` button.

![390 after pressing Add certificate: panel in view with focus on Show](./legs-cert-view-row-1-2026-12-23/390-after-press.png)
![1280 after pressing Add certificate: panel in view with focus on Show](./legs-cert-view-row-1-2026-12-23/1280-after-press.png)

**Console:** the preview host gives a `403` on `/manifest.webmanifest` and the Cloudflare beacon is blocked by the app CSP (both preview-host facts seen on the walk page); one `401` came from opening the direct unsigned hostname before the signed preview tab. No app-origin console error and no page error.

### What this row leaves alone

Findings 1 and 3–8 from `LEGS-WALK-2026-12-23.md` are untouched: typed judge/certificate number (already settled), `Back to Home` destination, header vault count vs row count, blank certificate state, clipped `Show` select, overflowing file input and tiny `Remove` / file input. No new field, storage column, module, gate or ceiling is added.

## PART 2 — FOR AI / DEVELOPERS

- **Change 1 (`src/components/ELegsScreen.tsx`):** imports `useEffect`; adds `uploadPanelRef`, `uploadShowSelectRef` and `addCertButtonRefs` (a per-animal-id `Record<string, HTMLButtonElement | null>` ref map). A `useEffect` keyed on `uploadAnimalId` focuses `uploadShowSelectRef` and scrolls `uploadPanelRef` into the centre of the viewport. `openUpload` is unchanged.
- **Change 2 (`saveCertificates`):** on a successful save, after `closeUpload()`, reads `addCertButtonRefs.current[animalId]`, focuses it with `preventScroll: true` and calls `scrollIntoView({ block: 'center' })`. On a failed save the panel stays open and the error line shows as before.
- **Markup:** the `Add certificate` row button stores its ref; the upload `<section aria-label="Add an E-Leg certificate">` has `ref={uploadPanelRef}`; the `Show` `<select>` has `ref={uploadShowSelectRef}`. No class, label or sentence changed.
- **Test:** `src/components/__tests__/eLegsScreen.render.test.tsx` — new case `brings the Add certificate panel into view, focuses its first field, and returns to the row after saving`; it stubs `Element.prototype.scrollIntoView`, checks the `Show` select has focus and the panel was scrolled into view, saves one photo, then checks the row's `Add certificate` button has focus and was scrolled into view while the panel is gone.
- **Red first:** on `HEAD` `ELegsScreen.tsx` with only the test file changed, `npx vitest run src/components/__tests__/eLegsScreen.render.test.tsx -t "brings the Add certificate panel into view"` → 1 failed / 10 skipped (failed on focus not moving to `Show`). After restoring the fix: `npx vitest run src/components/__tests__/eLegsScreen.render.test.tsx` → 11 passed (11).
- **Typecheck and build:** `npx tsc --noEmit` exit 0; `npm run build:audit` exit 0.
- **Gates:** `npm run verify:gates` PASS and `npm run verify:agent-doc-links` PASS on the final tree.
- **Landing:** one commit, landed through the Merge Train (`npm run land`).
