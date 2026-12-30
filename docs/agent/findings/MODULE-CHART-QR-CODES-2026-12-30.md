SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

**Last-Edited Timestamp:** 2026-12-30

# MODULE-CHART-QR-CODES — QR codes row omits the Herd and Bench Scan Card buttons, the hub subtitle words, and the cage card QR controls

**Status:** FIXED — row words corrected in commit `ef74bde3d`, merged as `a059403c2` (2026-12-30). Only the row words were fixed; the app itself was not changed.

## PART 1 — FOR HUMANS

Module-chart walk on the admin-on build from `origin/main` `1ef125e27` plus the binder status-line commit `b9f4fabd`. No app code, test, or gate changed.

**Row tested, in Admin → Hide Module Helper → Module reference:**

> `qr-codes` — `No route: the QR buttons leave the species hub and facility board, batch print loses its QR toggle and its QR Cards (8-Up) layout, and a cage card prints without its QR block; the cards themselves, the QR codec and the deep-link payload stay. OPEN — no decision needed today: the share card QR decodes to a local address with no pedigree and opens nothing on a buyer’s phone (card words fixed in 7c470ae21); qr-codes is not in the V3 tag. Three scope questions wait for Kim when qr-codes is next worked on: keep the share card QR, apply or retire PEDIGREE_QR_GENERATIONS = 3, and whether the pedigree QR is reachable in the keeper build.`

`qr-codes` ships hidden by default, so the walk used the all-modules audit build with dev preview on (`GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npm run build:audit`), like the earlier rows, then switched `qr-codes` with **Test Show** and **Test Hide**. The species hub cages card and the cage card print preview exist only while `cages` and `cage-cards` are also on, so those two stayed on for the hub and preview checks.

**Result: FAIL.** The row names the hub and facility board QR print buttons, batch print and the cage card QR block, and those hold, but it leaves out the Herd and Bench `Scan Card` scanner buttons and two named QR controls in single cage card previews, plus the hub subtitle word change.

- **`Scan Card` leaves the Herd and Bench toolbars.** At 1280 × 900 and 390 × 844, the Herd toolbar has `Scan Card` and the Bench header has `Scan Card` with `qr-codes` active. Both buttons are gone when `qr-codes` is hidden, so the QR Card Scanner has no in-app opener left. The row names only the species hub and facility board.
- **The species hub subtitle changes.** At 1280 × 900 and 390 × 844 the cages card reads `Visual hutch-row board & QR cage cards` with `qr-codes` active and `Visual hutch-row board` hidden. The `QR Cards` button leaves as claimed, but the `& QR cage cards` words also leave.
- **Single cage card previews lose named QR controls.** On `Herd` → `Copper Creek Firestorm` → `Cage Card` at 1280 × 900, the active preview shows `QR Profile Code` in the toolbar and `Label preset: Minimal Big-Print | QR Barn Card | Show Carrier Tag`. Hidden, the `Cage Card` button and preview still open, but `QR Profile Code` and the `QR Barn Card` preset are gone and the row is `Minimal Big-Print | Show Carrier Tag`. The row says the card prints without its QR block; it does not name these two controls.

**What goes that the row covers:** species hub `QR Cards` button and cages card `QR Cards`; full-screen facility board `Print All QR Cards` and each `Print Row QR Cards (N)` button; batch print layout `QR Cards (8-Up)` and toggle `QR Profile Codes`; the QR block on a printed cage card; and the `QR Cage Cards — Rabbit Facility (11)` preview with its note `Scanning any printed QR code with a phone camera opens that animal's local profile directly in this PWA.`

**What stays:** `Visual hutch-row board`, `Print All Cage Cards`, `Print Row Cards (N)`, batch layouts `Cage Cards (8-Up)`, `4-Up Mini Sheets`, `4×6 Photo Cards`, `Stacked Pedigrees`, and the `Cage Card` button and preview all stay. The QR codec and deep-link payload stay in the shared documents (`moduleSharedCode.ts:109-112`); `shareablePedigreeCard.ts` and `breederShowcase.ts` still import `renderQrSvg` without a `qr-codes` gate. Home, Settings, Import/Export and the animal page have no `QR` or `Scan Card` words before or after; the phone More sheet at 390 × 844 and the hub `Customize` slots at 390 × 844 are unchanged with no QR entry; Quick-Jump Finder returns `No matches for 'qr'` and `0 matches` either way; Shortcuts Help has no QR words either way. No route exists for `qr-codes`.

**Row words can fix this:** the app hides the QR surfaces consistently; the row needs to name the Herd and Bench `Scan Card` buttons, the hub `& QR cage cards` subtitle words, and the single cage card `QR Profile Code` checkbox and `QR Barn Card` preset.

**Switch back on:** `qr-codes` returned with **Test Show** after the walk and has no saved override after the final **Test Hide**; the row reads `qr-codes Content Hidden — Test Show`, no sandbox banner.

## PART 2 — FOR AI / DEVELOPERS

**Build stamp:** admin-on all-modules audit build (`GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npm run build:audit`) from the branch tree at `b9f4fabd` (binder status-line commit on top of `origin/main` `1ef125e27`). `dist/build.json`: entry `assets/index-DVYpRiW4.js`, `appVersion` `0.1.0-alpha.4`, `builtAt` `2026-12-30T15:03:21.855Z`, `commit` `b9f4fabd`, `dev` false. `dist/hidden-omitted.json`: `omitted` `[]`, `auditBuild` true, `devPreview` true, `stubs` `[]`.

**Mode:** headless Chromium (Playwright) against the local preview on `http://127.0.0.1:3023/`; sample herd onboarding completed (`293 rabbits, 3 breedings, 7 tasks, 1 photo, 13 cages, 8 care logs, 2 shows`); desktop 1280 × 900 and phone 390 × 844. Switch state was checked in Admin → Hide Module Helper → `The switch`: `qr-codes Content Hidden — Test Show` → **Test Show** → `qr-codes Content Active sandbox — Test Hide` (banner `Sandbox preview active (1 override) — local to this browser only; source code is unchanged.`, override `{"qr-codes":"active"}`) → **Test Hide** → `qr-codes Content Hidden — Test Show`, no banner, override key removed. Active and hidden runs used browser-local overrides (`pedigree.dev.moduleStatusOverrides.v1`); the hub and cage card checks also kept `{"cages":"active","cage-cards":"active"}` on so those surfaces were visible in both runs.

**Row source:** `src/app/moduleReferenceTable.ts:551-552`; manifest route-less panel entry at `src/app/contentPluginManifest.ts:109`; shared-code note at `src/app/moduleSharedCode.ts:109-112`.

### Numbered walk results

| # | Module | Place checked | Width | Exact words with `qr-codes` active | Exact words after hiding `qr-codes` | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `qr-codes` | Admin → Hide Module Helper → `The switch` | 1280 × 900 | Row `qr-codes Content Active sandbox — Test Hide`; banner `Sandbox preview active (1 override) — local to this browser only; source code is unchanged.` | Row `qr-codes Content Hidden — Test Show`; overrides cleared; no banner. | PASS — switch state. |
| 2 | `qr-codes` | Species hub → Cages & Pens card header | 1280 × 900 and 390 × 844 | `Visual hutch-row board & QR cage cards`; button `QR Cards`. | `Visual hutch-row board`; button `QR Cards` absent. | PASS button / **FAIL** unnamed subtitle word loss (`& QR cage cards`); `SpeciesCagesHeader.tsx:123`. |
| 3 | `qr-codes` | Species hub → Expand → full-screen facility board | 1280 × 900 | `Print All QR Cards`; `Print Row QR Cards (2)` / `(1)` per section; `Print All Cage Cards`; `Print Row Cards (N)`. | `Print All QR Cards` and every `Print Row QR Cards` absent; `Print All Cage Cards` and `Print Row Cards (N)` stay. | PASS — QR buttons leave as claimed (`FacilityPenBoard.tsx:411-424, 627-633`). |
| 4 | `qr-codes` | Herd toolbar | 1280 × 900 and 390 × 844 | `Scan Card`. | No `Scan Card`. | **FAIL** — unnamed QR Card Scanner opener (`HerdToolbarActions.tsx:198-208`). |
| 5 | `qr-codes` | Bench header | 1280 × 900 and 390 × 844 | `Scan Card`. | No `Scan Card`. | **FAIL** — unnamed QR Card Scanner opener (`BenchHeaderSection.tsx:174-183`). |
| 6 | `qr-codes` | Facility board → `Print All Cage Cards` batch print preview | 1280 × 900 | Layouts `Cage Cards (8-Up)`, `QR Cards (8-Up)`, `4-Up Mini Sheets`, `4×6 Photo Cards`, `Stacked Pedigrees`; checkbox `QR Profile Codes`; `11 animals · 2 pages`. | `QR Cards (8-Up)` and `QR Profile Codes` absent; other layouts, `Include Photos`, `Show Weights`, `Cut Guides` stay. | PASS — QR layout and toggle leave as claimed (`BatchPrintPanel.tsx:53-56, 215-218`). |
| 7 | `qr-codes` | Facility board → `Print All QR Cards` preview | 1280 × 900 | Dialog `QR Cage Cards — Rabbit Facility (11)`; layouts include `QR Cards (8-Up)`; note `Scanning any printed QR code with a phone camera opens that animal's local profile directly in this PWA.` | `Print All QR Cards` button absent; no QR preview opens. | PASS — QR sheet opener leaves (`SpeciesDashboardHandlers.ts:117-134`). |
| 8 | `qr-codes` | Herd → `Copper Creek Firestorm` → `Cage Card` single preview | 1280 × 900 | `Cage Card — Copper Creek Firestorm`; toolbar checkbox `QR Profile Code`; `Label preset: Minimal Big-Print | QR Barn Card | Show Carrier Tag`. | Preview still opens; no `QR Profile Code` checkbox; `Label preset: Minimal Big-Print | Show Carrier Tag`; no `QR Barn Card`. | PASS QR block leaves / **FAIL** unnamed `QR Profile Code` and `QR Barn Card` control loss (`PreviewToolbar.tsx:110-119`; `ThermalLabelPresetChips.tsx:33-36`). |
| 9 | `qr-codes` | Home, Settings, Import/Export, animal page (outside preview) | 1280 × 900 | No `QR` or `Scan Card` words. | No `QR` or `Scan Card` words. | PASS / no change. |
| 10 | `qr-codes` | Phone More sheet | 390 × 844 | `More screens`; `Find (quick jump search)`; `All Species`; `Tasks`; `Bench`; `Memo`; `Import`; `Settings`; `Customize bar`; `Reset to default`. No QR entry. | Same sheet; no QR entry. | PASS / no change. |
| 11 | `qr-codes` | Rabbit hub QUICK ACTIONS → `Customize` | 390 × 844 | Slots 1–4 each list `Bench`, `Herd`, `Breeding`, `Pedigree`, `Tasks`, `Memo`. No QR entry. | Same slot lists; no QR entry. | PASS / no change. |
| 12 | `qr-codes` | Quick-Jump Finder and Shortcuts Help | 1280 × 900 | Search `qr`: `No matches for 'qr'. Try an ear #, name, or screen.`; `0 matches`. Shortcuts Help has no QR words. | Same no-match result and no QR words in Shortcuts Help. | PASS / no change. |

### Why the `qr-codes` row fails

The row says the QR buttons leave the species hub and facility board, batch print loses its QR toggle and `QR Cards (8-Up)` layout, a cage card prints without its QR block, and the cards, codec and payload stay. Those claims hold, but the row omits the `Scan Card` buttons on the Herd and Bench toolbars that also leave, the `& QR cage cards` words that leave the hub cages-card subtitle, and the `QR Profile Code` checkbox and `QR Barn Card` label preset that leave single cage card previews. No app code change is needed for the row-words fix; the row can name these losses.

**Row words corrected:** the `qr-codes` row now names the herd toolbar and Bench header `Scan Card` buttons, the hub cages card subtitle change from `Visual hutch-row board & QR cage cards` to `Visual hutch-row board`, the hub `QR Cards` button, the facility board `Print All QR Cards` and `Print Row QR Cards (N)` buttons, the batch print `QR Cards (8-Up)` layout and `QR Profile Codes` checkbox, the `QR Cage Cards — Rabbit Facility (11)` preview and phone-scan note, and the single cage card `QR Profile Code` checkbox and `QR Barn Card` preset (follow-up docs commit).
