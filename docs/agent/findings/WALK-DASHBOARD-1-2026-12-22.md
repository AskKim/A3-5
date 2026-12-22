SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# WALK-DASHBOARD-1 — Dashboard hub keeper walk at 390 × 844 touch and 1280 × 900 — 2026-12-22

**Last-Edited Timestamp:** 2026-12-22
**Job:** `WALK-DASHBOARD-1`, a keeper walk of the Dashboard hub on current `main` at 390 × 844 touch and 1280 × 900, with the Rabbit sample workspace. The keeper opens the Dashboard to read the counts at the top, see which breedings and tasks need work, then follow a door and come back.
**Build walked (before fix):** local keeper build from fresh `origin/main` `9419d128` (`npm run build`, base `/`), served from `dist/` at `http://127.0.0.1:3001/`. `dist/build.json` said `entry assets/index-C3DX7ZUx.js`, `commit 9419d128`, `builtAt 2026-12-22T10:54:39.244Z`, `appVersion 0.1.0-alpha.4`, `dev false`. The engine submodule `packages/engine` was initialised at `99f8df2` so the tree could build.
**Build walked (after fix):** rebuilt keeper build with the fix in the working tree (`entry assets/index-DN7Frj3U.js`, `builtAt 2026-12-22T11:09:15.270Z`, `commit` field still `9419d128` because the build ran before the commit), served from the same `dist/` folder.
**Workspace used:** Rabbit sample workspace loaded through Getting Started → `Continue` → `Continue` (Rabbit only) → `Finish setup` (`Explore with a sample herd`, 293 sample animals · 327 sample records). It starts with 2 active breeding records (1 Bred, 1 Kindled) and 3 breeding records in all, and 5 open + 2 done tasks. A second fresh context used the empty workspace for the empty check.
**Browser:** Playwright headless Chromium 159 with a fresh browser profile per width and per workspace; local `dist/` served on base `/`. Console warnings, errors and page errors were collected: none at either width.
**Cloud browser limit:** the chat's preview host `https://mgdxetk408-3001.agent37.app/dashboard/` answered `Sign-in required — This page requires an authorized link`, as in the other 2026-12-22 walks, so the walk ran on local headless Chromium with the same viewports, touch emulation and seed.
**Screenshots:** `docs/agent/findings/walk-dashboard-1-2026-12-22/`.
**Commits:** fix 1 `43ed61d1a`, landed in merge `bd03b27d4`; this findings page, screenshots and wire entry in a later docs landing.

## Before and after at a glance

| # | Before (local `9419d128`) | After (local keeper build with the fix) |
| --- | --- | --- |
| 1 | ![Summary strip at 1280: Herd count runs into the Kindlings label](walk-dashboard-1-2026-12-22/before-1280-dashboard-viewport.webp) | ![Summary strip at 1280: three tiles fit side by side](walk-dashboard-1-2026-12-22/after-1280-strip.webp) |
| 2 | ![Dashboard at 390 before](walk-dashboard-1-2026-12-22/before-390-dashboard.webp) | ![Dashboard at 390 after, layout unchanged](walk-dashboard-1-2026-12-22/after-390-dashboard.webp) |
| 3 | ![Empty workspace at 390](walk-dashboard-1-2026-12-22/before-390-empty-dashboard.webp) | ![Empty workspace at 1280](walk-dashboard-1-2026-12-22/before-1280-empty-dashboard.webp) |

## PART 1 — FOR HUMANS

### Findings

| # | Finding | 390 / 1280 | Evidence | Status |
| --- | --- | --- | --- | --- |
| 1 | **DASHBOARD-PULSE-CLIP** — At 1280 the summary strip reserved four equal columns even though the keeper build hides Shows and shows only three tiles (Herd, Kindlings, Open Tasks). Each tile was 127 px wide. The `Rabbit Herd 293 (11 active)` button measured `scrollWidth 164` against `clientWidth 127`; the count ran to x 195 while the next tile starts at x 162, so the screen read `293 (11 active)indlings 2 active`. `Kindlings 2 active` measured `129` against `127`. | 1280 only. At 390 the strip uses two columns of 174 px and both counts fit (`174 / 174`, `174 / 174`). | Before `before-1280-dashboard-viewport.webp`, `before-1280-dashboard.webp`; after `after-1280-strip.webp`, `after-1280-dashboard.webp` | **Fixed** in `43ed61d1a`, landed in `bd03b27d4`. Seen in local browser at 1280 and 390. |

### Count comparisons — what the Dashboard says against the screen it opens

| Dashboard shows | Door opens | Screen shows | Verdict |
| --- | --- | --- | --- |
| `Rabbit Herd 293 (11 active)` | `/herd/` | Herd status `Active (11)`, `Archived (282)`, `All` 293; `Select All Shown (11)`; footer `Active hides 282 archived.` | Match. 11 active + 282 archived = 293. |
| `Kindlings 2 active` | `/breeding/` | `Rabbit Breeding & Kindling Ledger (3)`, `Showing 1–3 of 3 breeding records`: Bred (Nov 23, due Dec 24), Kindled (Nov 9, kindled Dec 10, 5 live), Weaned (Aug 18, kindled Sep 18, 2 kits in the herd) | **Partial — owner question.** The 2 on the strip are the Bred row and the already-kindled row; the ledger defaults to All Statuses and shows all 3. |
| `Open Tasks 5` | `/tasks/` | `5 open · 2 done. Overdue tasks first; tick one off or link it to an animal.` | Match. |
| Tasks card `Open (5)` / `Done (2)` | `/tasks/` | 5 open, 2 done | Match. |
| Settings badge `SAMPLE · 327`; `Remove sample data (293 rabbits, 3 breedings, 7 tasks, 1 photo, 13 cages, 8 care logs, 2 shows)` | `/breeding/` ledger (3), `/tasks/` (5 + 2 = 7) | Ledger 3; Tasks 5 open + 2 done | Match. Sum = 327. |
| No Pedigree or Calendar card on the Dashboard | Pedigree in the shared nav opens `/pedigree/` (`Choose a rabbit`); no Calendar door and no Calendar nav in the keeper build | `/pedigree/` opens; calendar module is hidden in the keeper build | **Note / owner question** (see below). |

### What changed

- **Fix 1 — summary tiles share the row without clipping.** `src/components/speciesDashboard/SpeciesPulseStrip.tsx`: the summary grid now uses `sm:grid-cols-[repeat(auto-fit,minmax(10.5rem,1fr))]` instead of `sm:grid-cols-4`, so empty tracks collapse when a tile is hidden and every tile keeps its count on one line. A test in `src/components/__tests__/speciesPulseStrip.render.test.tsx` first failed on the fixed four-column class, then passed. After the fix at 1280 the three tiles are 170 px each, `scrollWidth = clientWidth = 170`, no text ink outside any button, page `1280 = 1280`. At 390 the tiles stay 174 px each, `174 / 174`, page `390 = 390`. No keeper wording changed.

### Doors walked and return check

At 390 and 1280, from the sample Dashboard, each door was opened and then returned to with browser Back:

- `Rabbit Herd 293 (11 active)` → `/herd/`, `Herd` (Active (11), Archived (282)). Return: Dashboard, counts unchanged.
- `Kindlings 2 active` → `/breeding/`, `Breeding Record`, ledger `(3)`. Return: Dashboard, counts unchanged.
- `Open Tasks 5` → `/tasks/`, `5 open · 2 done`. Return: Dashboard, counts unchanged.
- `Open Breeding Record` → `/breeding/`. Return: Dashboard, counts unchanged.
- First pairing row and its `Edit` → `/breeding/` in editing mode (`Editing this pairing… Cancel edit`, sire/dam/date filled). Return: Dashboard, counts unchanged.
- `Bench Mode` → `/bench/`, `Bench · Rabbit`. Return: Dashboard, counts unchanged.
- `Rabbit Memo Pad` → `/memo/`, `Rabbit Memo Pad`. Return: Dashboard, counts unchanged.
- `Pedigree` (shared nav) → `/pedigree/`. Return: Dashboard.
- Empty workspace: shows `Rabbit Hub is Ready` with `No rabbit records are logged yet. Register your first buck or doe to start your own herd, or load a sample herd to look around.` and the buttons `Add Rabbit`, `Add sample data`, `Open Rabbit Memo Pad`, `Tasks`, then `Rabbit Hub Settings`. No sideways scroll (`390 / 390`, `1280 / 1280`), no clipped or overlapping text, no console errors.

On every return the Dashboard showed the same counts (`293 (11 active)`, `2 active`, `5`, `Open (5)` / `Done (2)`) and the same records. Focus landed on the `Species Hub` heading, not the page body. One small UI state was not kept: after switching the Tasks card to `Done (2)` before leaving, the Dashboard came back on `Open (5)` and at the top of the page. No record was lost.

### Checked and clean (no defect reported)

- **390 screen:** `documentElement.scrollWidth 390 = clientWidth 390`, `scrollHeight 3258`; only the visually hidden `Species Hub` `sr-only` heading is clipped; no leaf title clipped or overlapped; every visible button in `main` measured at least 44 × 44 px (e.g. reorder arrows 44 × 44, `Hide strip` 71 × 44, `Open Breeding Record` 161 × 44, `Open (5)` 70 × 44).
- **1280 screen after the fix:** `1280 = 1280`, `scrollHeight 1372`; no text ink outside any button. Desktop controls are 24–40 px high, the same hover-fine sizing that `WALK-TASKS-1` left as an owner call; not re-reported here.
- **Cards that look pressable:** every card-shaped control on the Dashboard is a button and opened its screen (summary tiles, both pairing rows, `Edit`, `Bench Mode`, `Rabbit Memo Pad`, the settings buttons). No dead card was found.
- **`Hide strip`:** it hides the summary strip and the two action tiles stay. There is no on-Dashboard undo; the restore switch is Settings → `Show condensed 4-square summary strip on Home and Species pages` (owner note below).
- **Console:** 0 warnings, 0 errors and 0 page errors in every before and after run at both widths.
- **Local font note:** in the first local headless runs the pairing badge `Bred · COI 12.50%` (weight 500) measured 0 × 0 at 390, the same local font-render quirk noted in `WALK-HERD-1`; the rebuilt after run shows both pairing badges at 390 and 1280. No app CSS was changed for it and it is not reported as an app defect.

### Needs the owner — wording or product choices, not changed

1. **Kindlings active count.** `Kindlings 2 active` counts the Bred pairing (due Dec 24) and the Kindled litter (kindled Dec 10), and the card heading `Upcoming Kindlings & Breeding Record` lists both; the Breeding screen ledger shows `(3)` because it defaults to All Statuses. Decide whether a kindled litter should still count as active/upcoming, or whether the label should say how many are still due, or whether the Breeding screen should open filtered to active pairings.
2. **Task filter on return.** The Dashboard's `Open (5)` / `Done (2)` choice resets to Open and scroll returns to top after visiting a door and coming back. Decide whether the Dashboard should remember that choice.
3. **No restore button for `Hide strip`.** The strip can be hidden with one tap but comes back only through `Settings → Appearance → Show condensed 4-square summary strip on Home and Species pages`. Decide whether the Dashboard needs a visible `Show strip` control.
4. **No Pedigree or Calendar door on the Dashboard.** Pedigree is reachable only from the shared nav (top bar at 1280, bottom bar at 390); the Calendar module is hidden in the keeper build. Decide whether the hub should carry those doors.

**Tracked (2026-12-22):** these four calls are rows `decision-dashboard-kindlings-active-count`, `decision-dashboard-task-filter-remember`, `decision-dashboard-hide-strip-restore` and `decision-dashboard-pedigree-calendar-doors` in `src/domain/humanAttentionRegister.ts`.

## PART 2 — FOR AI / DEVELOPERS

**Scope:** Dashboard hub only (`/dashboard/`). No change to boot-locked files (`src/main.tsx`, `src/App.tsx`, `index.html`), `prompts/master_system_prompt.md`, rule pages, memory or bundle ceilings, deploy files, the keep-off list or the folders `export/`, `import/`, `upload/` and `old/`. One finding, one commit, through the Merge Train.

**Code anchors:**
- `src/components/speciesDashboard/SpeciesPulseStrip.tsx`: summary section class `grid grid-cols-2 sm:grid-cols-[repeat(auto-fit,minmax(10.5rem,1fr))] gap-1`; count spans keep `whitespace-nowrap`.
- `src/components/__tests__/speciesPulseStrip.render.test.tsx`: new test "lets the summary tiles share the row without clipping the count at desktop width" asserts the grid carries `auto-fit` and `minmax(10.5rem,1fr)` and no longer `sm:grid-cols-4`.
- `KNOWLEDGE_BASE.md`: regenerated with `npm run knowledge:write` for the added test lines.

**Before state (local `9419d128`, base `/`, 390 × 844 touch and 1280 × 900):**
- 1280 summary strip: `grid grid-cols-2 sm:grid-cols-4 gap-1`; tiles 127 px wide; `Rabbit Herd 293 (11 active)` `scrollWidth 164 / clientWidth 127`, ink right 195 against button right 158 and next tile left 162; `Kindlings 2 active` `129 / 127`.
- 390 summary strip: tiles 174 px; `174 / 174`; no overflow.

**After state (local build `assets/index-DN7Frj3U.js`, same seed and viewports):**
- 1280: tiles 170 px (`x` 31, 205, 380), `scrollWidth = clientWidth = 170`, 0 buttons with ink outside their box, page `1280 / 1280`, `scrollHeight 1372`, console clean.
- 390: tiles 174 px, `174 / 174`, page `390 / 390`, `scrollHeight 3258`, console clean.

**Checks:**
- Focused test `src/components/__tests__/speciesPulseStrip.render.test.tsx`: red first (1 failed / 10 passed on `auto-fit`), then 11/11 passed.
- `npx tsc --noEmit` PASS, `npm run build` PASS, `npm run verify:gates` PASS, `node prompts/preflight/uni/scripts/gen-preflight.mjs --check` PASS, `npm run verify:landing-tree` PASS.
- Branch `queue-1797937925897-43ed61d1a` (commit `43ed61d1a`) pushed with the connected GitHub push and landed as merge `bd03b27d4`, confirmed with `git merge-base --is-ancestor 43ed61d1a FETCH_HEAD`.
- Coverage floor is CI-owned and was not run locally.

**Limits:** the Cloud browser could not open the local keeper build (sign-in wall on the preview host), so all before and after measurements and screenshots came from local headless Chromium with the same viewports, touch emulation and seed. The published preview was not used or rebuilt. Local headless Chromium showed a weight-500 0 × 0 text quirk at 390 in the first runs (pairing COI badge); the rebuilt after run rendered it and no app code was changed for it.
