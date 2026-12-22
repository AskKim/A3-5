SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# WALK-GROWTH-1 — Weight and growth records keeper walk at 390 × 844 touch and 1280 × 900 — 2026-12-22

**Last-Edited Timestamp:** 2026-12-22
**Job:** `WALK-GROWTH-1`, a keeper walk of the weight and growth records on current `main` at 390 × 844 touch and 1280 × 900, on the Rabbit sample workspace: add one weight for one animal, correct it, delete it; read the growth chart and the average and gain figures and compare every number by hand against the weight list behind it; then look at the same animal's weight section with the Growth module off.
**Builds walked:**
- **Keeper build** — `npm run build` (base `/`) at `cbd98bd70` (`build.json`: `builtAt 2026-12-22T12:22:06.547Z`, `entry assets/index-CIpJsXG8.js`, `appVersion 0.1.0-alpha.4`, `dev false`), served locally at `http://127.0.0.1:3010/`. It hides `growth` (`MODULE_STATUS` hidden, HIDE-GROWTH-1): no Growth Screen chunk is emitted and `/growth/` answers "This page is not here — Growth is not switched on in this build." This is the build used for the hidden-module check of the animal weight section.
- **Growth walk build (before)** — because the keeper build hides the Growth screen and omits its chunk, the Growth & Survival Lab was walked on the all-modules audit build of the same commit (`npm run build:audit`, `entry assets/index-XZFQw9Gn.js`, `builtAt 2026-12-22T12:23:22.818Z`) served locally at `http://127.0.0.1:3011/`, with the browser-local sandbox override `pedigree.dev.moduleStatusOverrides.v1 = {"growth":"active"}` and the screen opened through Breeding Record → **Growth & Survival Lab**. No module status or keep-off row was changed.
- **After-fix checks** — audit build of the merged branch tree `ab77b8dd7` (`entry assets/index-83klFPqc.js`, `builtAt 2026-12-22T12:37:35.198Z`) served at `http://127.0.0.1:3012/`, same seed, same browser-local override and same viewports.
- **Browser:** local headless Chromium (Playwright) at 390 × 844 with touch/mobile on and 1280 × 900. The Cloud preview host was not used.
**Workspace used:** the Rabbit sample workspace seeded through Getting Started → sample mode: `My Workspace`, 327 records, Rabbit herd 11 active. Animal walked: **Cinnamon Hollow Ember (NZR-104)**, Doe, New Zealand — Broken Red, Birth Date Aug 7, 2025, initial Weight `10 lb 9 oz`, Weights & Care Journal 0 entries.
**Screenshots:** `docs/agent/findings/walk-growth-1-2026-12-22/` (38 PNG files; `before-*` from audit build `cbd98bd70`, `after-*` from audit build `ab77b8dd7`, `keeper-*` from the keeper build `cbd98bd70`).
**Commits:** fix 1 `ab77b8dd7` landed in merge `bbcfd79bb` (queue `queue-1797944057022-ab77b8dd7`); this findings page, screenshots, README rows, `LIVE_DOCS.txt` line and wire entry in a later docs landing.

## Before and after at a glance

| # | Before (audit build `cbd98bd70`) | After (audit build `ab77b8dd7`) |
| --- | --- | --- |
| 1 | ![390: journal Latest is 10 lb 4 oz while the Weight card still reads 10 lb 0 oz](walk-growth-1-2026-12-22/before-390-journal-corrected.webp) | ![390: Weight card follows the corrected weigh-in](walk-growth-1-2026-12-22/after-390-journal-corrected.webp) |
| 1 | ![1280: journal Latest is 10 lb 4 oz while the Weight card still reads 10 lb 0 oz](walk-growth-1-2026-12-22/before-1280-journal-corrected.webp) | ![1280: Weight card reads 10 lb 4 oz](walk-growth-1-2026-12-22/after-1280-journal-corrected.webp) |
| 1 | ![390: after deleting the Dec 1 entry the Weight card still reads 10 lb 0 oz](walk-growth-1-2026-12-22/before-390-journal-deleted.webp) | ![390: Weight card follows the remaining 8 lb 0 oz entry](walk-growth-1-2026-12-22/after-390-journal-deleted.webp) |
| 1 | ![1280: after deleting the Dec 1 entry the Weight card still reads 10 lb 0 oz](walk-growth-1-2026-12-22/before-1280-journal-deleted.webp) | ![1280: Weight card reads 8 lb 0 oz](walk-growth-1-2026-12-22/after-1280-journal-deleted.webp) |
| 1 | ![390: journal empty but growth still plots 502d · 10 lb 0 oz](walk-growth-1-2026-12-22/before-390-growth-deleted-all.webp) | ![390: journal empty and the growth row reads —](walk-growth-1-2026-12-22/after-390-growth-deleted-all.webp) |

## PART 1 — FOR HUMANS

### Findings

| # | Finding | 390 px y / where | Evidence | Status |
| --- | --- | --- | --- | --- |
| 1 | **GROWTH-WEIGHT-STALE-AFTER-EDIT** — The animal's **Weight** card did not follow a corrected or deleted weigh-in. After correcting the Dec 1 entry from `10 lb 0 oz` to `10 lb 4 oz`, the weight list and the Growth & Survival Lab Latest both read `10 lb 4 oz` and Overall ADG `+1.20 oz/d`, while the animal Weight card still read `10 lb 0 oz`. After deleting that entry the list held only `8 lb 0 oz` (`Nov 1, 2026`) and the growth table read `451d · 8 lb 0 oz`, while the Weight card still read `10 lb 0 oz`. After deleting the last entry too, the journal was empty but the Weight card still read `10 lb 0 oz` and the growth lab drew a point at `502d · 10 lb 0 oz` that is in no weight list. A backdated weigh-in also pulled the Weight card to the older weight (red-first test). `updateCareLogAction` and `deleteCareLogAction` never touched `Animal.weightGrams`, and `addCareLogAction` copied the new entry's weight unconditionally. | Animal record Weight card, y 410 (390) / y 241 (1280); Weights & Care Journal; Growth & Survival Lab Start / Latest / Overall ADG | Before `before-390-journal-corrected.webp`, `before-1280-journal-corrected.webp`, `before-390-journal-deleted.webp`, `before-1280-journal-deleted.webp`, `before-390-growth-deleted-all.webp`, `before-1280-growth-deleted-all.webp`; after `after-390-journal-corrected.webp`, `after-1280-journal-corrected.webp`, `after-390-journal-deleted.webp`, `after-1280-journal-deleted.webp`, `after-390-growth-deleted-all.webp`, `after-1280-growth-deleted-all.webp` | **Fixed** in `ab77b8dd7`, landed in `bbcfd79bb`. Seen in local browser at 390 and 1280. |

### What changed

- **Fix 1 — the animal Weight follows the weight list.** `src/hooks/workspaceStore/useCareLogActions.ts` gained `latestWeighInWeightGrams(logs, animalId, options)`, the weight in grams of the most recent dated weighed entry for one animal, or `0` when none remains. `addCareLogAction` now writes that value instead of the new draft's weight, so a backdated entry never pulls the card back. `updateCareLogAction` recomputes it whenever the previous or updated entry carried a weight and saves the animal with the corrected log in one `saveCareLogWithAnimal` write (falling back to `saveCareLog` + `saveAnimal`), with animal outbox ops and a snapshot patch. `deleteCareLogAction` recomputes it from the remaining logs after deleting a weighed entry, saves the animal, and records the animal outbox ops. When the last weighed entry is deleted the animal Weight becomes `Unweighed` (`weightGrams: 0`).
- **Red-first tests.** `src/hooks/__tests__/careLogActions.test.ts` has four new tests under `WALK-GROWTH-1 — the animal Weight follows the weight list`: edit of the latest weigh-in moves the Weight (`4536` → `4649`), delete restores the latest remaining weigh-in (`4536` → `3629`), delete of the only weigh-in clears to `0`, and a later backdated add keeps the newer weigh-in's weight (`4536` not `3629`). On the old code all four failed (12 passed, 4 failed); after the fix 16/16 pass.
- **Generated file.** `KNOWLEDGE_BASE.md` regenerated (`npm run knowledge:write`) because the INVENTORY block changed when `updateCareLogAction` was exported; no decision count changed.
- **No keeper wording, chart geometry, colours or layout changed.**

### Numbers compared by hand against the weight list

Animal: Cinnamon Hollow Ember, Birth Date `2025-08-07`. Weights entered as `8 lb 0 oz` on `2026-11-01` and `10 lb 0 oz` on `2026-12-01`, then the Dec 1 entry corrected to `10 lb 4 oz`, then deleted, then the Nov 1 entry also deleted.

| Step | Weight list (Weights & Care Journal) | Animal Weight card (before → after) | Growth & Survival Lab (before → after) | Hand check | Result |
| --- | --- | --- | --- | --- | --- |
| Initial | 0 entries | `10 lb 9 oz` (sample worksheet weight) | Not on the chart list (no logs) | No weight entry exists to compare | Matches |
| Add Nov 1, `8 lb 0 oz` | 1 entry, newest `8 lb 0 oz`, `Nov 1, 2026 · Weight Check` | `8 lb 0 oz` → `8 lb 0 oz` | Start/Latest `451d · 8 lb 0 oz`; Overall ADG `—`; Peak Segment `—`; one plotted hit at 451 days | Aug 7 2025 → Nov 1 2026 = 451 days (24 + 30 + 31 + 1 after Aug 7 2026 = 86, plus 365). One point has no span, so no ADG | Matches |
| Add Dec 1, `10 lb 0 oz` | 2 entries, newest `10 lb 0 oz`, then `8 lb 0 oz` | `10 lb 0 oz` → `10 lb 0 oz` | Start `451d · 8 lb 0 oz`; Latest `481d · 10 lb 0 oz`; Overall ADG `+1.07 oz/d`; Peak Segment `+1.07 oz/d`; vs. Goal `—`; hits at `451 days: 8 lb 0 oz` (left 91.31%) and `481 days: 10 lb 0 oz` (left 96.84%); circles cx 693.96 and 736 | Dec 1 is 30 days after Nov 1 (481 − 451 = 30). 8 lb = 3629 g, 10 lb = 4536 g, gain 907 g ÷ 30 d = 30.2 g/d; 30.2 ÷ 28.3495 = 1.065 → `1.07 oz/d`. x-axis 0–481 d, plot 62–736: x(451) = 62 + 451/481 × 674 = 694, x(481) = 736 | Matches |
| Correct Dec 1 to `10 lb 4 oz` | 2 entries, newest `10 lb 4 oz`, then `8 lb 0 oz`; inline summary `Start: 8 lb 0 oz (2026-11-01)` / `Latest: 10 lb 4 oz (2026-12-01)` | **`10 lb 0 oz` (stale)** → `10 lb 4 oz` | Start `451d · 8 lb 0 oz`; Latest `481d · 10 lb 4 oz`; Overall ADG `+1.20 oz/d`; Peak Segment `+1.20 oz/d`; hits `481 days: 10 lb 4 oz` | 10 lb 4 oz = 4649 g; gain 1020 g ÷ 30 d = 34.0 g/d; 34.0 ÷ 28.3495 = 1.199 → `1.20 oz/d` | List and chart match; Weight card **mismatch before fix**, matches after fix |
| Delete Dec 1 entry | 1 entry, `8 lb 0 oz`, `Nov 1, 2026` | **`10 lb 0 oz` (stale)** → `8 lb 0 oz` | Start `451d · 8 lb 0 oz`; Latest `451d · 8 lb 0 oz`; Overall ADG `—`; Peak Segment `—`; one circle at cx 736 | One point left: span 0, so no ADG; Start and Latest are the same entry | List and chart match; Weight card **mismatch before fix**, matches after fix |
| Delete Nov 1 entry | 0 entries | **`10 lb 0 oz` (stale)** → `Unweighed` | Before: Start/Latest `502d · 10 lb 0 oz` from the stale profile weight; after: Start `—`, Latest `—`, Overall ADG `—`, Peak `—`, 0 plotted hits | Empty list has no weight; today (2026-12-22) − Aug 7 2025 = 502 days shows the stale value was the old profile weight | Chart showed a point not in the list **before fix**; all `—` after fix |

### What the rest of the walk showed — clean

- **Add, correct and delete weigh-ins at 390 and 1280:** `Log weight or care` opens the form; Save Entry adds the entry (`WALK-GROWTH-1 A` on `Nov 1, 2026`, `WALK-GROWTH-1 B` on `Dec 1, 2026`), updates the inline `Start: … / Latest: …` summary and the Weight card; the pencil (`Edit Weight Check entry from Dec 1, 2026`) reopens the form with `10.00` (10 lb 0 oz in the dot unit), Save Entry accepts `10 lb 4 oz`; the trash asks `Delete this weight check entry from Dec 1, 2026? This cannot be undone.` with `Yes, delete` / `Keep`, and the entry leaves the list.
- **Growth chart placement:** plotted points sit at the right age and weight. On the 0–481 d axis the two circles were `cx 693.96` (451 d, 8 lb 0 oz) and `cx 736` (481 d, 10 lb 0 oz / corrected 10 lb 4 oz; the y value moved from 55.89 to 50.60 when the weight rose). Tapping the 451-day hit showed `Day 451 · Nov 1, 2026` with `WALK-GROWTH-1 A`; tapping switched between Weight at Age and Rate of Gain works and the hover text names 451 and 481 days.
- **Growth Chart door from the animal page:** `Growth Chart` (present only when `growth` is enabled) opens the Growth & Survival Lab with Ember already selected and the same table row (`451d · 8 lb 0 oz`, `481d · 10 lb 0 oz`, `+1.07 oz/d`) at both widths.
- **Layout:** no sideways scroll on the Growth & Survival Lab at 390 (`scrollWidth 390 = clientWidth 390`) or 1280 (`1280 = 1280`); presets, filters, chart mode chips, the overlay checkboxes and the phone ADG cards are reachable at 390. At 390 the comparative ADG summary is the phone card list (`Comparative average daily gain per animal`); at 1280 it is the six-column table.
- **Console:** 0 warnings, 0 errors and 0 page errors in every before and after run at 390 and 1280.

### What a keeper sees with Growth off (keeper build `cbd98bd70`)

- **Animal record, 390 and 1280:** `Weights & Care Journal (2 entries)` shows both weigh-ins (`KEEPER B`, `Dec 1, 2026 · Weight Check`; `KEEPER A`, `Nov 1, 2026 · Weight Check`), the `10 lb 0 oz` / `8 lb 0 oz` values are in the DOM and visible at 1280 (see the font limit below for 390), the Weight card reads `10 lb 0 oz`, and `Log weight or care` stays. There is **no `Growth Chart` button** and **no `Weight trend chart` image**. Screenshots: `keeper-390-journal.webp`, `keeper-1280-journal.webp`. So the animal's weight section still shows the weights with the Growth module off.
- **Growth route:** `/growth/` answers `This page is not here — Address /growth/. Growth is not switched on in this build.`; `?route=growth` lands on the same page. No module status was changed.

### Owner notes — design, wording and product choices, not changed

1. **`growth` is hidden in the keeper build (`HIDE-GROWTH-1`).** The keeper build has no Growth screen chunk and `/growth/` says it is not switched on, so the Growth & Survival Lab walked on the audit build with the browser-local `{"growth":"active"}` override, as the cage walk did. Decide whether Growth stays hidden for this release or returns; unhiding is its own landing and keep-off row change.
2. **Deleting the last weigh-in clears the animal Weight to `Unweighed`.** The store keeps no earlier worksheet/profile weight once a weigh-in has overwritten it, so the original `10 lb 9 oz` on Ember's record is not restored after the added entries are deleted. Decide whether a deleted weigh-in should restore a previous worksheet weight or stay unweighed.
3. **Growth x-axis shows both `480d` and `481d` at the right end** when the oldest/latest point is not a multiple of the tick step (`maxAge` is appended after the last step tick). Chart design choice, not changed.
4. **`Cohort Benchmark (7-day mean)` buckets by rounding to the nearest 7 days** (`Math.round(ageDays / 7) * 7`), so a 3-day weight joins the 7-day bucket rather than the 0-day bucket. The sample shows `(8 pts)`. Decide if the mean should use floor buckets or say how it is bucketed.
5. **At 390 the comparative ADG summary is phone cards**, not the table; the table is `sm:block` and the card list `sm:hidden`. Both read the same numbers; design choice, not changed.
6. **At 390 the Growth chart is compact** inside the narrow card and the dashed `Farm Cohort Avg` overlay is on by default when cohort points exist. Chart design choice, not changed.
7. **Not walked:** the Litter Survival & Parent Curves tab, Goal Curve editor, cohort benchmark point values by hand, Rate of Gain chart mode numbers, Bench weigh-in entry, editing a non-weight care entry, the survivor/archived animal list, and the published preview site `https://askkim.github.io/A3-5/` (not rebuilt or walked).

## PART 2 — FOR AI / DEVELOPERS

**Scope:** weight and growth files only (`src/hooks/workspaceStore/useCareLogActions.ts`, its test, and generated `KNOWLEDGE_BASE.md`). No change to `src/components/GrowthAndSurvivalLab.tsx`, `src/domain/growthAnalytics.ts`, chart geometry, `MODULE_STATUS`, `MODULE_KEEP_OFF.md`, boot-locked files, `prompts/master_system_prompt.md`, budget or ceiling files, deploy files, `AskKim/Pedigree`, or the register file. The Growth screen was walked on an audit build with a browser-local sandbox override because the keeper build hides it; no module status was changed.

**Code anchors:**
- `src/hooks/workspaceStore/useCareLogActions.ts`: `latestWeighInWeightGrams(logs, animalId, { includeLog?, excludeLogId? })` returns the newest dated `weightGrams > 0` log for the animal, or `0`. `addCareLogAction` writes it into `nextAnimal.weightGrams`; `updateCareLogAction` (now exported) recomputes it when `prev.weightGrams > 0 || log.weightGrams > 0` and writes the log and animal together via `adapter.saveCareLogWithAnimal` with `applySnapshotWritePatch` fallback; `deleteCareLogAction` recomputes it from the remaining logs after `deleteCareLog` and saves the animal, adding animal diff ops to the outbox.
- `src/hooks/__tests__/careLogActions.test.ts`: `HarnessOptions` gained `initialAnimalWeightGrams` and `initialLogs`; `makeWeighIn` helper; four `WALK-GROWTH-1 — the animal Weight follows the weight list` tests (red first: 4 failed, 12 passed; green after: 16/16).
- `KNOWLEDGE_BASE.md`: regenerated with `npm run knowledge:write` (INVENTORY block only).

**Reproduction of before state (audit build `cbd98bd70`, port 3011, Rabbit sample, 390 × 844 touch and 1280 × 900):**
- Set `localStorage['pedigree.dev.moduleStatusOverrides.v1'] = '{"growth":"active"}'`, open Breeding Record → Growth & Survival Lab.
- Herd → Cinnamon Hollow Ember → `Log weight or care`: `2026-11-01` `8 lb 0 oz` note `WALK-GROWTH-1 A`; `2026-12-01` `10 lb 0 oz` note `WALK-GROWTH-1 B`.
- Growth lab (Ember selected only): table/card row `451d · 8 lb 0 oz` / `481d · 10 lb 0 oz` / `+1.07 oz/d` / `+1.07 oz/d` / `—`.
- Animal page: edit `Dec 1, 2026` entry to `10 lb 4 oz` → journal and growth Latest read `10 lb 4 oz`, ADG `+1.20 oz/d`, but the Weight card stayed `10 lb 0 oz`. Delete the Dec 1 entry → list has only `8 lb 0 oz`, growth row `451d · 8 lb 0 oz` / `451d · 8 lb 0 oz` / `—`, Weight card still `10 lb 0 oz`. Delete the Nov 1 entry → list empty, Weight card still `10 lb 0 oz`, growth row `502d · 10 lb 0 oz` / `502d · 10 lb 0 oz` / `—`.
- Same before/after results at both widths; console clean.

**After state (audit build `ab77b8dd7`, port 3012, same seed and viewports):**
- After correct: Weight card `10 lb 4 oz`, journal list `10 lb 4 oz`, growth Latest `481d · 10 lb 4 oz`, ADG `+1.20 oz/d`; hits/circles unchanged in x (693.96 / 736) and the corrected latest y moves 55.89 → 50.60.
- After delete Dec 1: Weight card `8 lb 0 oz`, journal `8 lb 0 oz`, growth `451d · 8 lb 0 oz` / `451d · 8 lb 0 oz` / `—`, one point.
- After delete all: Weight card `Unweighed`, journal 0 entries, growth Start/Latest `—`, 0 hits; `scrollWidth 390 = clientWidth 390` / `1280 = 1280`.
- Keeper build `cbd98bd70`: journal shows both entries and their weights at 1280; no `Growth Chart` button and no `Weight trend chart` image at either width; `/growth/` says not switched on.

**Checks:**
- Focused tests: red first `careLogActions.test.ts` 4 failed / 12 passed; after fix 16/16; `loadedStoreSaveWrites.test.ts`, `taskAndCareLogWrites.test.tsx`, `offlineSaveTruth.test.ts` together 32/32 passed.
- `npx tsc --noEmit` PASS, `npm run build` PASS, `npm run verify:gates` PASS (53 gates; coverage floor not run locally), `node prompts/preflight/uni/scripts/gen-preflight.mjs --check` PASS, `npm run verify:landing-tree` PASS.
- Landed through the Merge Train on current `main`: queue `queue-1797944057022-ab77b8dd7` → merge `bbcfd79bb` (workflow run 51062636518 success); confirmed `git merge-base --is-ancestor ab77b8dd7 fc460bf64` (remote `main` at the check).

**Screenshot index (`docs/agent/findings/walk-growth-1-2026-12-22/`):**
- Before audit `cbd98bd70`: `before-390-animal.webp`, `before-390-journal-added.webp`, `before-390-journal-corrected.webp`, `before-390-journal-deleted.webp`, `before-390-journal-deleted-all.webp`, `before-390-growth.webp`, `before-390-growth-corrected.webp`, `before-390-growth-deleted.webp`, `before-390-growth-deleted-all.webp`, and the same nine at 1280 (`before-1280-*.webp`).
- After audit `ab77b8dd7`: `after-390-animal.webp`, `after-390-journal-added.webp`, `after-390-journal-corrected.webp`, `after-390-journal-deleted.webp`, `after-390-journal-deleted-all.webp`, `after-390-growth.webp`, `after-390-growth-corrected.webp`, `after-390-growth-deleted.webp`, `after-390-growth-deleted-all.webp`, and the same nine at 1280 (`after-1280-*.webp`).
- Keeper build `cbd98bd70` hidden state: `keeper-390-journal.webp`, `keeper-1280-journal.webp`.

**Limits:**
- The keeper build hides `growth`, so the Growth & Survival Lab was walked on the audit build with the `growth` browser-local override; the keeper build was used for the hidden-module check and the build note.
- **Font detail in this sandbox:** headless Chromium reports the JetBrains Mono webfont as `error`, and a 12 px monospace span at `font-weight: 500` measures 0 px wide, so the green grade weight value next to a journal entry is not visible in the 390 screenshots (the value is in the DOM `textContent` and was read from there; it is visible at 1280 and in the 1280 screenshot). This reproduces for a plain synthetic span at both widths and is treated as a sandbox font-environment detail, not changed here; check the journal weight value on a real phone.
- One animal (Cinnamon Hollow Ember) and one Rabbit sample workspace were used. Survival tab, Goal Curve editor, cohort-benchmark hand check, Bench weigh-in entry and the published preview site were not walked.
