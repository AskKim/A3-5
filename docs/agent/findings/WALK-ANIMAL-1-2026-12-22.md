SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# WALK-ANIMAL-1 — Animal page keeper walk at 390 × 844 touch and 1280 × 900 — 2026-12-22

**Last-Edited Timestamp:** 2026-12-22
**Job:** `WALK-ANIMAL-1`, a keeper walk of one animal's page on the published preview `https://askkim.github.io/A3-5/` at 390 × 844 touch and 1280 × 900. The keeper is a rabbit keeper three weeks in with about 20 animals. A show is coming. The keeper opens one animal to check its ear tattoo, its weight history and its pedigree, then goes back to the herd.
**Preview commit served:** the published preview served **`a42fcbef`** when the walk started. `https://askkim.github.io/A3-5/build.json` said `commit a42fcbef`, `entry assets/index-Bct6ty21.js`, `builtAt 2026-12-22T06:13:29.267Z`, `appVersion 0.1.0-alpha.4`, `dev false`. Before-fix measurements and screenshots were taken on that published build in a fresh headless Chromium context.
**Workspace used:** a 20-animal `Willow Bend Rabbitry` Rabbit herd: 18 Active and 2 Archived, 8 Bucks and 10 Does, 5 breeds (New Zealand, Californian, Rex, Dutch, Lionhead). It has a 3-generation family for the walk subject `Willow Bend Clover` (`NZR-201`, Doe): sire `Willow Bend Firestorm` (`NZR-101`) and dam `Willow Bend Ember` (`NZR-102`), plus Firestorm's parents `NZR-301` and `NZR-302`. Clover has 5 dated weight checks and 2 journal notes, a registration number and a memo. `Firestorm` has a show leg and one show result; `Hazel` has a Bred pairing; `Juniper` has no parents and no breeding, so the empty sections could be seen. The herd was loaded from a 20-animal backup JSON through the app's own Import / Export restore into a fresh Chromium profile.
**After-fix browser:** the published preview does not contain the fix. After-fix checks ran on the local keeper build (`npm run build`, base `/`, entry `assets/index-CZoxTjh6.js`, commit stamp `9fc2c5b3` plus the uncommitted fix) served at `http://127.0.0.1:3011/` and driven by headless Chromium at 390 × 844 touch and 1280 × 900 with the same 20-animal workspace.
**Screenshots:** `docs/agent/findings/walk-animal-1-2026-12-22/` (before from the published preview, after from the local keeper build).
**Commits:** fix 1 `0b57d4928` (code, test and `KNOWLEDGE_BASE.md` regen), landed in merge `ebf414f03`; this findings page, screenshots and wire entry in a later docs landing.

## Before and after at a glance

| # | Before (published `a42fcbef`) | After (local keeper build) |
| --- | --- | --- |
| 1 | ![390: record opens at the Weight and COI rows; the ear tattoo and name are above the screen](walk-animal-1-2026-12-22/before-390-open-from-herd.webp) | ![390: record opens at the top with NZR-201, the name and the actions in view](walk-animal-1-2026-12-22/after-390-open-from-herd.webp) |
| 1 | ![390: tapping Sire opens Firestorm at the same old scroll offset; its name is off the top](walk-animal-1-2026-12-22/before-390-sire-landing.webp) | ![390: tapping Sire opens Firestorm at the top with NZR-101 and the name in view](walk-animal-1-2026-12-22/after-390-sire-landing.webp) |

## PART 1 — FOR HUMANS

### Findings

| # | Finding | 390 px y | Evidence | Status |
| --- | --- | --- | --- | --- |
| 1 | **RECORD-OPEN-SCROLL** — Opening an animal record from a scrolled Herd list, or tapping a sire / dam / offspring link inside a record, kept the window's old scroll offset. From the Herd list (scrolled to y 827 to reach the row), tapping `Willow Bend Clover` opened the record at scrollY 461: the record line `NZR-201 · Rabbit · Active` (page y 406) sat 55 px above the viewport and the name `Willow Bend Clover` (page y 424) sat 37 px above it, so the keeper landed at the Weight / Wright COI rows and the top actions. Tapping `Willow Bend Firestorm (NZR-101)` from the record at scrollY 461 opened Firestorm at scrollY 476 with its name 52 px above the viewport. | Record line y 406; name y 424; landed scrollY 461 from herd scrollY 827; sire tap landed scrollY 476, name at viewport y −52 | Before `before-390-open-from-herd.webp`, `before-390-sire-landing.webp`, `before-390-record-top.webp`, `before-1280-open-from-herd.webp`; after `after-390-open-from-herd.webp`, `after-390-sire-landing.webp`, `after-390-record-top.webp`, `after-1280-open-from-herd.webp`, `after-1280-sire-landing.webp` | **Fixed** in `0b57d4928`, landed in `ebf414f03`. Seen in local keeper-build browser at 390 and 1280. |

### What changed

- **Fix 1 — start every animal record at the top.** `src/components/HerdScreen.tsx` now has a `useEffect` keyed on `selectedAnimalId`: when an animal is selected, it calls `scrollTo({ top: 0, left: 0, behavior: 'auto' })`. The Herd screen swaps the list for the record (and swaps one animal for another) on the same `/herd/` route, so `useRouteChrome`'s route-change scroll reset never ran. Returning to the list (`selectedAnimalId` becomes null) does not scroll. A new test in `src/components/__tests__/herdScreenBulkAndFilters.render.test.tsx` pins the scroll on first open and on a switch to another animal, and pins that closing the record does not scroll.

### What I saw in the browser after fix 1

Local keeper build, headless Chromium, same 20-animal workspace.

- **390, open from Herd list:** scrolled the Herd list to the Clover row at scrollY 827 and tapped it. The record opened at **scrollY 0**, with `NZR-201 · Rabbit · Active` at y 406 and `Willow Bend Clover` at y 424 in view, plus the `Pedigree`, `Print or save PDF`, `Birth Certificate` and `Edit` actions in the first screen. `after-390-open-from-herd.webp`.
- **390, tap Sire inside a record:** scrolled the Clover record to y 704 and tapped `Willow Bend Firestorm (NZR-101)`. Firestorm opened at **scrollY 0** with `NZR-101 · Rabbit · Active` at y 406 and `Willow Bend Firestorm` at y 424 in view. `after-390-sire-landing.webp`.
- **1280, open from Herd list:** the 20-animal list opened the record at scrollY 0 (name at y 345, record line at y 325). From a window scrolled to y 500, tapping a visible row now also lands at **scrollY 0** with the name 345 px down and the record line 325 px down. `after-1280-open-from-herd.webp`.
- **1280, tap Sire inside a record:** from scrollY 8, Firestorm opened at **scrollY 0** with the name at y 345 in view. `after-1280-sire-landing.webp`.
- **Back to the herd:** the bottom-nav `Herd` button at 390 returned to `/herd/` at scrollY 0, no sideways scroll (page 390 / 390), and 0 console errors.

### Checked and clean at both sizes (no defect reported)

- **Headings:** the record has `Willow Bend Clover` (h2) and the h3 headings `Animal Photos (0)`, `Parents and Offspring`, `Breeding` (doe only), `Show Honors, GC Progress & E-Leg Certificates` (when shows or legs exist) and `Weights & Care Journal (7 entries)`. `Memo Pad:` is a bold inline label on one line at the end of the card, not a separate empty section. No two sections read the same.
- **Text clip and overlap:** no visible leaf text is clipped or overlaps. Only the sr-only skip link and the sr-only h1 `Herd` sit outside their box. Long lines wrap: `4/14 3-gen ancestors named (29%) · incomplete pedigree` and `Show Honors, GC Progress & E-Leg Certificates` (two lines at 390).
- **Tap targets at 390:** every visible button and link is at least 44 px high and wide. Examples: `Pedigree` 98 × 44 at y 694, `Print or save PDF` 141 × 44, `Birth Certificate` 136 × 44, `Edit` 71 × 44, `+ Add Photos` 122 × 44 at y 860, journal edit/delete buttons 44 × 44, bottom-nav buttons 78 × 55. At 1280 the journal edit/delete icon buttons are 34 × 34; the 44 px phone floor does not apply to a mouse on desktop and they were 44 × 44 at 390.
- **Tab order:** at 390 it runs down the page with no backward jump and no skipped control: `Back` 341 → `Move to Archived` → `Move to Species` → `Pedigree` 694 → `Print or save PDF` → `Birth Certificate` 746 → `Edit` → `+ Add Photos` 860 → photo drop zone 916 → sire 1115 → dam 1215 → `Start a breeding` 1309 → `Log weight or care` 1418 → each journal `Edit`/`Delete` 1486 to 1876 → bottom nav 2005. At 1280: `Back` 240 → … → `Shortcuts (?)` 1550, also top-down.
- **Tables:** there is no table on the animal page; the weight history is a list. No element scrolls sideways and the page width equals the viewport at 390 (390 / 390) and 1280 (1280 / 1280).
- **Way back to the herd:** the fixed bottom nav keeps `Herd` (active) at 390; the header nav keeps `Herd` at 1280; the `Back` button returns to the list. At the bottom of the 390 page the last line (`Memo Pad: …`) clears the bottom nav.
- **Photo and pedigree actions:** `Pedigree` (y 694) opens `/pedigree/` with subject `Willow Bend Clover`; `+ Add Photos` (y 860) opens the file chooser; `Log weight or care` (y 1418) opens the date, weight, unit and note fields. All are reachable by scrolling.
- **Empty sections give a next step:** `Parents and Offspring` with no parents says `No sire is recorded yet. One parent is missing — use Edit Details or Pedigree to add or link one.`; `Breeding` on a doe with none has `Start a breeding` and `No breeding recorded for … yet.`; `Weights & Care Journal (0 entries)` says `No care or weight entries yet. Use Log weight or care above to add the first entry.`; `Animal Photos (0)` offers `+ Add Photos` and the drop zone.
- **Records with values:** Clover shows 5 dated weight checks with weights and 2 journal notes; Firestorm shows `Shows: 1 · Awards: BOB · 67% toward 3-leg GC` and the show result `1st · BOB · +1 leg`; Hazel shows the `Bred` pairing card with `Open breeding`; `Old Cedar` (Archived) shows the archived notice and `Move to Species` (`before-390-record-top.webp` etc. are the clean top-of-page reference).

### Not re-reported

- The empty-parent sentence says `Edit Details` while the record's edit button says `Edit`: wording only, left for the owner (`EMPTY-STATES-WALK` passed the earlier wording; `TERMS-TWO-NAMES` settled `Pedigree Tree` → `Pedigree`).
- `Due` vs `Expected Kindling` on the breeding card, COI decimal places and the `Memo Pad` label seams are listed as open owner calls in `docs/agent/state/ONE-RECORD-END-TO-END-2026-12-21.md`; not re-reported and not changed.
- The Herd list's nested scroll box at 390 is open finding 1 in `docs/agent/state/KEEPER_SCALE_LISTS_2026-12-21.md`; not re-reported.

### Notes for the owner (left alone)

- **Wording:** the empty parent card tells the keeper to `use Edit Details or Pedigree`, but the record's button reads `Edit`. One label call for the owner; no wording changed here.
- **Backup reminder banner:** the `No copy saved off this device yet` banner above the record pushes the name to y 424 at 390 on a workspace with no saved backup copy. It was left as is (copy and product call).
- **Heading structure:** the page's h1 is the sr-only route title `Herd`; the animal's name is an h2. Left as is.
- No keyboard, ceiling, budget, prompt, deploy or boot-locked file changed.

### Checks run

On the fix landing tree:

- `npx tsc --noEmit` — PASS (exit 0).
- `npm run verify:gates` — PASS after `npm run rules:load` and `npm run knowledge:write`; the coverage floor is not part of this half.
- `npm run build` — PASS.
- `npm run verify:chunks` — PASS. 106 chunks, 601 static edges, 125 precache entries, boot 21 chunks; warnings only, no ceiling was raised.
- `git diff --check` — PASS (exit 0).
- `npm run verify:landing-tree` — PASS; `node prompts/preflight/uni/scripts/gen-preflight.mjs --check` — valid, generated files in sync.
- Focused test file `src/components/__tests__/herdScreenBulkAndFilters.render.test.tsx` — 43 / 43 passed (42 before this walk, plus the new scroll-position test).

## PART 2 — FOR AI / DEVELOPERS

**Scope:** animal page only (`/herd/` with an animal open). No change to boot-locked files (`src/main.tsx`, `src/App.tsx`, `index.html`), prompts, deploy files, budgets or ceilings. One finding, one code landing through the Merge Train.

**Reproduction of the before state (fresh Chromium context, published `a42fcbef`, 20-animal seed, 390 × 844 touch):**
- Finding 1 from the Herd list: scroll the window until the `Willow Bend Clover` row is visible (`window.scrollY` 827), tap the row, wait for the record. Observed `window.scrollY` 461; `h2` `Willow Bend Clover` top −37, the record line `NZR-201 · Rabbit · Active` top −55 (visible false). Screenshot `before-390-open-from-herd.webp`.
- Finding 1 from a provider link: in the opened record scroll to the sire link (`window.scrollY` 461) and tap `Willow Bend Firestorm (NZR-101)`. Observed `window.scrollY` 476 and `h2` `Willow Bend Firestorm` top −52. Screenshot `before-390-sire-landing.webp`.
- At 1280 with the same 20-animal herd the list needs no window scroll, so the record opened at scrollY 0 with the name at 345 and record line at 325; a window scroll of 500 before a row tap kept a non-zero offset (clamped to 192 on the shorter record).

**After state (local keeper build from the fix tree, base `/`, entry `assets/index-CZoxTjh6.js`, same seed and viewports):**
- 390: Herd list scrolled to 827, row tap → `window.scrollY` 0, record line top 406, `h2` top 424, both in view; sire tap from scrollY 704 → `window.scrollY` 0, Firestorm record line 406 and `h2` 424 in view.
- 1280: Herd list (scrollY 0 or window scrolled to 500) row tap → `window.scrollY` 0, record line 325, `h2` 345; sire tap → `window.scrollY` 0, `h2` 345. Bottom-nav `Herd` at 390 returns to `/herd/` at scrollY 0; page scrollWidth = clientWidth at 390 and 1280; console errors 0.

**Code anchors:**
- `src/components/HerdScreen.tsx`: added `useEffect(() => { if (!selectedAnimalId) return; scrollTo({ top: 0, left: 0, behavior: 'auto' }); }, [selectedAnimalId]);` beside the existing reset effect. The record and the list share the `/herd/` route, so `useRouteChrome`'s route-change `scrollTo` does not run.
- `src/components/__tests__/herdScreenBulkAndFilters.render.test.tsx`: `renderHerd` returns `rerenderWithAnimal(id)`; new test `starts an opened animal record at the top of the page` spies on `window.scrollTo` for no-selection → animal (open), animal → other animal (parent/offspring tap), and animal → null (close, must not scroll).

**Limits:** the published preview was not rebuilt during this walk, so after-state browser proof is from the local keeper build at both sizes and the same seed, not from `https://askkim.github.io/A3-5/`. The walk used one 20-animal workspace; the offloaded-animal banner state and a large care journal (over 30 entries, Show All) were not walked.
