SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

**Last-Edited Timestamp:** 2026-12-30

# MODULE-CHART-E-LEGS — E-Legs row omits the animal-profile certificate thumbnail and caption it hides

**Status:** FIXED — row words corrected in commit `93301e268`, merged as `37508e53b` (2026-12-30). Only the row words were fixed; the app itself was not changed.

## PART 1 — FOR HUMANS

Module-chart walk on the admin-on build from `origin/main` `309fe59a` (the status-line commit; the `shows` close-out). No app code, test, or gate changed.

**Row tested, in Admin → Hide Module Helper → Module reference:**

> `e-legs` — `Hidden by Kim’s ruling (2026-12-13): E-Legs is hidden and the legs an animal earned stay on the animal; the screen returns with legs and judges. Hides the E-Legs screen and its screen chunk plus the E-Legs button on the herd screen (stubbed out of the build); show records and certificate photos stay in shows, the animal profile keeps its read-only leg summary, and no leg count changes.`

`e-legs` ships hidden by default and its screen and herd button are also build-stubbed in the plain dev-preview build, so **Test Show** could not bring them back there (`/e-legs/` stayed `This page is not here` and the Herd toolbar had no `E-Legs` button). To compare active against hidden, the walk used the all-modules audit build with dev preview on (`GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npm run build:audit`), then switched `e-legs` with **Test Hide**.

**Result: FAIL.** The row has one unnamed removal on the animal profile.

- The row says the animal profile keeps its read-only leg summary and that certificate photos stay in `shows`. Both are true. But with one E-Leg certificate attached to `Copper Creek Firestorm`, the profile's **`E-Leg Certificates (1)`** block keeps its heading and count while the certificate thumbnail and its caption **`Pacific Northwest ARBA All-Breed Show`** leave when `e-legs` is hidden. Seen at 1280 × 900 and 390 × 844. `src/components/herd/animalProfile/AnimalProfileShows.tsx:143-184` wraps only the thumbnail buttons in `ModuleOwned` (`e-legs`, label `E-Leg certificate viewer`), not the heading (`:143-146`).
- No other mismatch seen. Hiding `e-legs` removes the `E-Legs` button on the Herd toolbar at both widths, removes the E-Legs screen in-app, and leaves the leg counts, show honors, awards line, show entries, and the shows-screen `E-Leg Certificate Vault (1/6)` photo (`1×1 · 1 KB`, `cert.png`) unchanged.

**What stays that the row does not mention:** the animal profile's `Show Honors, GC Progress & E-Leg Certificates` block with `Grand Champion GC-NZR-201 (3 legs)`, `Shows: 2 · Awards: BOB · BOV`, `100% toward 3-leg GC`, the two show entries, `Show Legs / GC`, `3 legs`, and the empty-looking `E-Leg Certificates (1)` heading with no thumbnail. The Pedigree screen's `Show Honors: 2 legs` line also stays.

**Switch back on:** `e-legs` returned with **Test Show** after the walk and has no saved override after the final **Test Hide**; the row reads `e-legs Content Hidden — Test Show`, no sandbox banner.

## PART 2 — FOR AI / DEVELOPERS

**Build stamp:** admin-on all-modules audit build (`GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npm run build:audit`) from `origin/main` `309fe59a`. `dist/build.json`: entry `assets/index-6RFERRm9.js`, `appVersion` `0.1.0-alpha.4`, `builtAt` `2026-12-30T10:50:04.467Z`, `commit` `309fe59a`, `dev` false. `dist/hidden-omitted.json`: `omitted` `[]`, `auditBuild` true, `devPreview` true, `stubs` `[]`. A plain dev-preview build (`npm run build`, entry `assets/index-DRA3zft0.js`, same commit) was also built first and confirmed the build-time stubs: with the sandbox override active, the Herd `E-Legs` button was absent and `/e-legs/` showed `This page is not here — E Legs is not switched on in this build`.

**Mode:** headless Chromium (Playwright) against the local preview on `http://127.0.0.1:3023/`; sample herd onboarding completed (`293 rabbits, 3 breedings, 7 tasks, 1 photo, 13 cages, 8 care logs, 2 shows`); desktop 1280 × 900 and phone 390 × 844. Switch used: Admin → Hide Module Helper → `The switch` → row `e-legs Content Hidden — Test Show` → **Test Show** → row `e-legs Content Active — sandbox — Test Hide` (banner `Sandbox preview active (1 override) — local to this browser only; source code is unchanged.`) → **Test Hide**. For the certificate photo check, `shows` was also switched on with **Test Show**, one 1×1 PNG was attached to `Copper Creek Firestorm`'s Dec 9, 2026 show result in Shows & Events → `Results` → `Attach E-Leg Photo` → `Save Show & Results`, then `e-legs` was hidden while `shows` stayed active.

**Row source:** `src/app/moduleReferenceTable.ts:499-509`; the exact `hideNote` is at line 508.

### Numbered walk results

| # | Module | Place checked | Width | Exact words with `e-legs` active | Exact words after hiding `e-legs` | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `e-legs` | Admin → Hide Module Helper → `The switch` | 1280 × 900 | Row `e-legs Content Active — sandbox — Test Hide`; banner `Sandbox preview active (1 override) — local to this browser only; source code is unchanged.` | Row `e-legs Content Hidden — Test Show`; overrides cleared; no banner. | PASS — switch state. |
| 2 | `e-legs` | Herd toolbar | 1280 × 900 and 390 × 844 | Buttons `Herd breed view` / `Herd view: All breeds together` / `Herd view: One breed at a time` / `Bench` / `E-Legs` / `Add Rabbit`. | Same toolbar without `E-Legs`: `... / Bench / Add Rabbit`. | PASS — removes the `E-Legs` button as claimed. Plain dev-preview build showed the button stubbed out too. |
| 3 | `e-legs` | E-Legs screen (`/e-legs/`, opened from the Herd `E-Legs` button) | 1280 × 900 and 390 × 844 | Heading `E-Legs — Rabbit`; description `293 animals · 3 at 3 legs or more · 0 certificates in the vault. Legs are the highest of the imported count, show legs and logged legs.`; `Back to Home`; filters `All (293)`, `Missing Photo (27)`, `Missing Cert # (27)`; rows with `Grand Champion GC-NZR-101 (4 legs)`, `4 legs`, `Log a leg`, `Judges: none yet`, `Certificates: none yet`, `No E-Leg certificates stored.`, `Add certificate`. | No `E-Legs` button to open it; direct `/e-legs/` shows `This page is not here | Address /e-legs/. E Legs is not switched on in this build.`. Direct `/e-legs/` showed the same page even with the sandbox override active, so the active screen was checked through the in-app button. | PASS — screen gone as claimed. |
| 4 | `e-legs` | Top nav, Menu, Home, phone More sheet, Rabbit hub, Settings | 1280 × 900 and 390 × 844 | Top nav `All Species`, `Dashboard`, `Herd`, `Bench`, `Breeding Record`, `Pedigree`, `Memo Pad`; Menu `Settings`, `Developer`, `Import / Export`, `Admin`, `Memo Pad`, `Refresh app`, `Search (coming soon)`, `Documentation (coming soon)`; phone More sheet `Dashboard`, `Herd`, `Breeding`, `Pedigree`, `More`, `Bench`, `Memo Pad`. No `E-Legs` entry on any of them. | Same nav, Menu, Home, phone More sheet and hub; no `E-Legs` entry before or after. | PASS / no change. |
| 5 | `e-legs` | Herd → `Copper Creek Firestorm` profile | 1280 × 900 and 390 × 844 | `Show Legs / GC`; `3 legs`; `Grand Champion GC-NZR-201 (3 legs)`; `Show Honors, GC Progress & E-Leg Certificates`; `Shows: 2 · Awards: BOB · BOV`; `100% toward 3-leg GC`; entries `Pacific Northwest ARBA All-Breed Show · ARBA · Jan 17, 2027 · County Fairgrounds Pavilion` and `· Dec 9, 2026`; `1st`, `BOB`, `BOV`, `+1 leg`. | Same show honors, leg count `3 legs`, awards line and entry lines stayed. | PASS — read-only leg summary and counts stay as claimed. |
| 6 | `e-legs` | Herd → `Copper Creek Firestorm` profile, `E-Leg Certificates` block with one attached certificate | 1280 × 900 and 390 × 844 | `E-Leg Certificates (1)` and one thumbnail button with caption `Pacific Northwest ARBA All-Breed Show` (image alt `cert.png`). | `E-Leg Certificates (1)` heading stays, but the thumbnail button and its `Pacific Northwest ARBA All-Breed Show` caption leave; no certificate button remains (only `Birth Certificate` elsewhere on the profile). | **FAIL** — unnamed removal. `AnimalProfileShows.tsx:143-184` gates only the thumbnail buttons on `e-legs`. |
| 7 | `e-legs` | Shows & Events screen → show `Results` dialog, with `shows` active and one certificate attached | 1280 × 900 | `E-Leg Certificate Vault (1/6)`; `Attach E-Leg Photo`; `1×1 · 1 KB`; image `cert.png`. | Same `E-Leg Certificate Vault (1/6)`, `Attach E-Leg Photo`, `1×1 · 1 KB`, `cert.png`; shows list still shows `E-Leg Vault`. | PASS — certificate photos and show records stay in `shows`. |
| 8 | `e-legs` | Records and counts, active vs hidden | 1280 × 900 and 390 × 844 | Profile `3 legs`, `Shows: 2`; Shows & Events `Show total: 2 legs`, `E-Leg Certificate Vault (1/6)`; Pedigree `Show Honors: 2 legs`. | Same `3 legs`, `Shows: 2`, `Show total: 2 legs`, vault `(1/6)` and `Show Honors: 2 legs`. | PASS — no leg count or show record changes. |

### Why the `e-legs` row fails

The row names the E-Legs screen, its chunk, the Herd `E-Legs` button, the leg summary on the profile, the show records and certificate photos in `shows`, and stable leg counts. It does not name that the animal profile's E-Leg certificate thumbnail viewer is owned by `e-legs` (`src/components/herd/animalProfile/AnimalProfileShows.tsx:148`, `ModuleOwned moduleId="e-legs" label="E-Leg certificate viewer"`). With a certificate attached, hiding `e-legs` leaves the `E-Leg Certificates (1)` heading and count but removes the thumbnail and its `Pacific Northwest ARBA All-Breed Show` caption at both widths.

**Row words corrected:** the `e-legs` row now names the animal-profile E-Leg certificate thumbnails and captions that leave while the `E-Leg Certificates` heading and its count stay (follow-up docs commit).
