SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — E-Legs typed judge or certificate number row (LEGS-CERT-ROW-1) (2026-12-23)

**Last-Edited Timestamp:** 2026-12-23
**Job:** `LEGS-CERT-ROW-1`, one row from the `LEGS-WALK-2026-12-23.md` findings (finding 1 only).
**Base:** fresh `AskKim/A3-5` `origin/main` `315b6f6c6`. One commit carries the code fix, the test, this page, the two screenshots and the docs index rows. No other finding from that walk changed. No gate, cap, ceiling, deploy file, prompt, `AGENTS.md` or `AskKim/Pedigree` changed.
**Code:** `src/components/ELegsScreen.tsx`. The label `Judge, club or certificate number (optional)`, the field position and the look of the row are unchanged.
**Keeper build walked:** `npm run build:audit` on the base tree plus this fix (`base /`; public entry `assets/index-CQp8XfYT.js` class of audit bundle, PWA precache 154 entries / 6461.82 KiB). The audit build is used because the keeper build omits the hidden `e-legs` chunk; the browser-local module override `pedigree.dev.moduleStatusOverrides.v1 = {"admin":"active","e-legs":"active"}` turned `e-legs` on and changed no source.
**Browser:** Playwright Chromium in the chat cloud browser at `390 × 844` and `1280 × 900`, Rabbit sample workspace (Getting Started → Sample). One animal row per width, typed, saved, then read.
**Screenshots (2 PNG):** `docs/agent/state/legs-cert-row-1-2026-12-23/390-after-save.png` and `1280-after-save.png`.

## PART 1 — FOR HUMANS

### What the row does now

The typed judge or certificate number stays on the leg entry the screen already writes, and the row now reads it back:

- `Save leg` writes the `Show / Leg` care entry with `showLegEarned: true` and the typed text as its title; its `notes` field is empty (no care-log note is written from that field).
- `buildLegRows` reads each `Show / Leg` leg entry for the animal as well as the show results, and splits the typed text: certificate-shaped words (`E-48219`, `LC-4412`, `#12`) go to `Certificates:`, the remaining words go to `Judges:`. A leg entry with the default `Show leg — <name>` title adds nothing.
- The row lines `Judges:` and `Certificates:` and the rest of the row look exactly as before.

### Browser proof — exact row words after the save

| Width | Animal | Typed in the field | Row before save | Row after save |
| --- | --- | --- | --- | --- |
| 390 × 844 touch | `Copper Creek Ruby Rose` | `E-48219 Judge Rivera` | `Judges: none yet` / `Certificates: none yet` | `Judges: Judge Rivera` / `Certificates: #E-48219` |
| 1280 × 900 | `Autumn Briar Scarlet` | `LC-9001 Judge Okafor` | `Judges: none yet` / `Certificates: none yet` | `Judges: Judge Okafor` / `Certificates: #LC-9001` |

![390 after Save leg: Judges Judge Rivera and Certificates #E-48219](./legs-cert-row-1-2026-12-23/390-after-save.png)
![1280 after Save leg: Judges Judge Okafor and Certificates #LC-9001](./legs-cert-row-1-2026-12-23/1280-after-save.png)

Both widths: the typed text was visible on the row straight after `Save leg`; no sideways page scroll (`scrollWidth` 380 at 390, 1280 at 1280); the field label, field position and row look did not change. Reloading the audit build on `/e-legs/` shows the known static hidden-route page; entering E-Legs again through the Herd `E-Legs` door kept the saved values on the rows.

**Console:** the preview host gives a `403` on `/manifest.webmanifest` and the Cloudflare beacon is blocked by the app CSP (both preview-host facts seen on the walk page); one `404` came from the direct `/e-legs/` reload static page. No app-origin console error and no page error.

### What this row leaves alone

Findings 2–8 from `LEGS-WALK-2026-12-23.md` are untouched: `Add certificate` panel placement, `Back to Home` destination, header vault count vs row count, blank certificate state, clipped `Show` select, overflowing file input and tiny `Remove` / file input. No certificate number is attached to a certificate photo, and no new field, storage column, module, gate or ceiling is added.

## PART 2 — FOR AI / DEVELOPERS

- **Change 1, `submitLeg` (`src/components/ELegsScreen.tsx`):** `notes: legNote.trim()` becomes `notes: ''`; `title` stays `legNote.trim() || \`Show leg — ${animal.name}\``. The leg entry is still the one `Show / Leg` care log with `showLegEarned: true`; `Animal.legsCount` is not rewritten.
- **Change 2, `buildLegRows` (`src/components/ELegsScreen.tsx`):** after reading show-result `judgeName` / `legCertificateNumber`, it also reads `careLogs` entries for the animal where `showLegEarned`, `type === 'Show / Leg'` and `title` is not empty / `Show leg` / `Show leg — <animal name>`. `splitJudgeOrCertificate` sends each word matching `/^#?[A-Za-z]{0,4}-?\d{1,}(?:-\d+)*$/` to `certificateNumbers` (leading `#` stripped) and the other words to `judgeName`; both are de-duplicated against the show-result lists. The row markup at the `Judges:` / `Certificates:` lines is unchanged.
- **Test:** `src/components/__tests__/eLegsScreen.render.test.tsx` — new case `shows the typed judge and certificate number on the row after saving a leg, with no care-log note`; the existing `logs one Show / Leg care entry with the leg flag...` case now expects `notes: ''`.
- **Red first:** on `HEAD` `ELegsScreen.tsx` with only the test file changed, `npx vitest run src/components/__tests__/eLegsScreen.render.test.tsx` → 2 failed / 8 passed (the new case failed on `expected 'E-48219 Judge Rivera' to be ''`; the updated care-entry case failed on `notes`). After restoring the fix: 10 passed (10).
- **Typecheck and build:** `npx tsc --noEmit` exit 0; `npm run build:audit` exit 0.
- **Gates:** `npm run verify:gates` PASS and `npm run verify:agent-doc-links` PASS on the final tree.
- **Landing:** one commit, landed through the Merge Train (`npm run land`).
