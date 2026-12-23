SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — TWO-TAB-OVERWRITE-GAP-1: overwrite names every replaced field (2026-12-22)

**Last-Edited Timestamp:** 2026-12-22
**Job:** `TWO-TAB-OVERWRITE-GAP-1` from `AskKim/staging` `plans/workorder-two-tab-overwrite-gap.yaml`; claim `freebuff/b817bfa267a888f20c373f7a` in `AskKim/staging` `claims/freebuff-b817bfa267a888f20c373f7a.md`.
**Base:** fresh `AskKim/A3-5` `origin/main` `a117584e4`; fix code commit `94422da08`.
**Build walked:** local keeper build (`npm run build`, base `/`), entry `assets/index-CmZFoC-k.js`, `builtAt` `2026-12-23T00:26:05.694Z`, `commit` `94422da0`, `appVersion` `0.1.0-alpha.4`, `dev` false, PWA precache 125 entries / 4647.21 KiB, served on loopback `http://127.0.0.1:3028/` (`npm run preview`). The walk ran on commit `94422da0` before merge `ead9f1526`.
**Browser:** Playwright 1.65.2, headless Chromium 159. Fresh browser context for each width and each run. At 390 × 844: Android phone UA, touch on, mobile on, DPR 2. At 1280 × 900: desktop viewport, DPR 1. Workspace started empty through Getting Started (`My Workspace`, Rabbit), then one rabbit `Maple Seed` `TT-1` was added in tab one. Two real tabs were opened at `/herd/`, and both opened `Edit` on that animal. 0 console errors and 0 page errors in all four walks.
**Outcome:** **The conflict alert now names every field the overwrite replaces before it writes, and a disjoint field still saves with no warning.** In run A the alert reads `Changed here too: Name, Weight.`; pressing `Overwrite With My Edits` then replaces tab one's `7 lb 4 oz` with tab two's older `Unweighed`. In run B, tab one changes Weight and tab two types only Name: no alert, no warning, toast `Maple Seed Renamed (TT-1) saved. Merged concurrent updates (Weight).`, and both changes survive. No keeper sentence is new or reworded; the existing `Changed here too:` line now carries all replaced field labels. No new screen, setting, gate, cap, ceiling or deploy file changed.

## PART 1 — FOR HUMANS

### How run A reached the conflict alert

The order's first wording had tab one change only Weight and tab two type only Name. That is disjoint field work: at both widths it opened no alert and no `Overwrite With My Edits` button, showed toast `Maple Seed Renamed (TT-1) saved. Merged concurrent updates (Weight).`, and kept both changes. To reach the conflict alert and the overwrite, run A below has tab one also change Name to `Maple Seed One` while tab two changes Name to `Maple Seed Two`. Run B keeps the ordered disjoint-field case.

Before the fix, run A on `a117584e4` showed only `Changed here too: Name.` and pressing `Overwrite With My Edits` stored Weight `Unweighed`; after the fix the same run shows `Changed here too: Name, Weight.` before the overwrite.

### Run A — Name collides, Weight is only in tab one; both widths

Tab one changed Name to `Maple Seed One` and Weight to `7.04`, then pressed `Save Rabbit`. Tab two (opened before tab one saved) typed Name `Maple Seed Two` and pressed `Save Rabbit`.

- **Tab one after its save:** toast `Maple Seed One (TT-1) saved.`; profile `TT-1 · Rabbit · Active`, `Maple Seed One`, `Doe · Birth Date Unset`, Weight `7 lb 4 oz`.
- **Tab two after tab one saved, before typing:** toast `Another tab changed the data.`; profile behind the dialog `Maple Seed One`, Weight `7 lb 4 oz`.
- **Tab two conflict alert, in full:** `This animal changed in another tab.` / `Reload This Animal throws away what you typed and loads the saved copy.` / `Overwrite With My Edits saves what you typed. Your typed entries are kept.` / `Changed here too: Name, Weight.` with buttons `Reload This Animal` and `Overwrite With My Edits`.
- **Tab two after pressing `Overwrite With My Edits`:** toast `Maple Seed Two (TT-1) saved.`; profile `TT-1 · Rabbit · Active`, `Maple Seed Two`, `Doe · Birth Date Unset`, Weight `Unweighed`.
- **Tab one after tab two overwrote:** toast `Another tab changed the data.`; profile `TT-1 · Rabbit · Active`, `Maple Seed Two`, `Doe · Birth Date Unset`, Weight `Unweighed`.
- **Both tabs after reload:** `TT-1 · Rabbit · Active`, `Maple Seed Two`, `Doe · Birth Date Unset`, Weight `Unweighed`.

Counts per width: 1 conflict alert, 1 `Overwrite With My Edits` press, 0 console errors, 0 page errors.

### Run B — tab two types only a field tab one did not touch; both widths

Tab one changed Weight to `7.04` and pressed `Save Rabbit`. Tab two (opened before tab one saved) typed Name `Maple Seed Renamed` and pressed `Save Rabbit`.

- **Tab one after its save:** toast `Maple Seed (TT-1) saved.`; profile `TT-1 · Rabbit · Active`, `Maple Seed`, `Doe · Birth Date Unset`, Weight `7 lb 4 oz`.
- **Tab two after `Save Rabbit`:** no conflict alert and no warning; toast `Maple Seed Renamed (TT-1) saved. Merged concurrent updates (Weight).`; profile `TT-1 · Rabbit · Active`, `Maple Seed Renamed`, `Doe · Birth Date Unset`, Weight `7 lb 4 oz`.
- **Tab one after tab two saved:** toast `Another tab changed the data.`; profile `TT-1 · Rabbit · Active`, `Maple Seed Renamed`, `Doe · Birth Date Unset`, Weight `7 lb 4 oz`.
- **Both tabs after reload:** `TT-1 · Rabbit · Active`, `Maple Seed Renamed`, `Doe · Birth Date Unset`, Weight `7 lb 4 oz`.

Counts per width: 0 conflict alerts, 0 `Overwrite With My Edits` buttons, 0 console errors, 0 page errors.

### Screenshots (all under `TWO-TAB-OVERWRITE-GAP-2026-12-22/`)

| File | Width | Shows |
| --- | --- | --- |
| `run-a-390-conflict-alert.png` | 390 × 844 | Run A conflict alert with `Changed here too: Name, Weight.` and both buttons |
| `run-a-390-after-overwrite.png` | 390 × 844 | Run A profile after overwrite: `Maple Seed Two`, Weight `Unweighed` |
| `run-a-390-stored.png` | 390 × 844 | Run A stored profile after reload |
| `run-a-1280-conflict-alert.png` | 1280 × 900 | Run A conflict alert with `Changed here too: Name, Weight.` and both buttons |
| `run-a-1280-after-overwrite.png` | 1280 × 900 | Run A profile after overwrite: `Maple Seed Two`, Weight `Unweighed` |
| `run-a-1280-stored.png` | 1280 × 900 | Run A stored profile after reload |
| `run-b-390-after-save.png` | 390 × 844 | Run B merge toast `Merged concurrent updates (Weight).` and Weight `7 lb 4 oz` |
| `run-b-390-stored.png` | 390 × 844 | Run B stored profile after reload: `Maple Seed Renamed`, Weight `7 lb 4 oz` |
| `run-b-1280-after-save.png` | 1280 × 900 | Run B merge toast `Merged concurrent updates (Weight).` and Weight `7 lb 4 oz` |
| `run-b-1280-stored.png` | 1280 × 900 | Run B stored profile after reload: `Maple Seed Renamed`, Weight `7 lb 4 oz` |

![390 × 844: run A conflict alert names Name and Weight](TWO-TAB-OVERWRITE-GAP-2026-12-22/run-a-390-conflict-alert.png)

![1280 × 900: run A conflict alert names Name and Weight](TWO-TAB-OVERWRITE-GAP-2026-12-22/run-a-1280-conflict-alert.png)

![390 × 844: run B merge toast keeps both changes with no warning](TWO-TAB-OVERWRITE-GAP-2026-12-22/run-b-390-after-save.png)

![1280 × 900: run B merge toast keeps both changes with no warning](TWO-TAB-OVERWRITE-GAP-2026-12-22/run-b-1280-after-save.png)

## PART 2 — FOR AI / DEVELOPERS

- **Fix:** `ConcurrentEditConflictError` now carries `mergedRemoteFields` (`src/domain/animalConflicts.ts:857-877`, set from options at `:874`). `saveAnimalAction` passes `mergeResult.mergedRemoteFields` into the conflict error (`src/hooks/workspaceStore/useAnimalsCrud.ts:239-241`); that is the array `mergeConcurrentAnimalEdit` already builds at `src/domain/animalConflicts.ts:983-985`, not a second field list. `AnimalEditorModal` stores it (`src/components/AnimalEditorModal.tsx:448-454,1060-1067`) and renders the existing `Changed here too:` line with the conflicting labels followed by the merged-remote labels (`:1916-1924`). The sentence shape and every existing keeper sentence are unchanged.
- **Overwrite path unchanged:** `executeSave(true)` still sets `_forceConcurrentOverwrite` (`src/components/AnimalEditorModal.tsx:1935,999`), which still skips the merge (`src/hooks/workspaceStore/useAnimalsCrud.ts:224`) and writes the local copy (`:250`). Only the alert now names all fields it replaces.
- **Tests:** added `src/hooks/__tests__/twoTabsSameAnimal.test.ts:196-222` (conflict error carries Name as conflict and Weight as remote-only); extended `src/components/__tests__/animalEditor.deep.render.test.tsx:574-603` (alert reads `Changed here too: Tattoo / Ear Tag, Weight.`). Focused run: 2 files / 34 tests PASS.
- **Checks:** `npm run verify:gates` PASS; `npm run build` PASS (keeper base `/`, entry `assets/index-CmZFoC-k.js`, 125 precache entries / 4647.21 KiB); `npm run verify:landing-tree` PASS; `git diff --check` PASS.
- **Not touched:** no gate, cap, ceiling, boot lock, dependency, deploy file, screen or setting; plan closure and claim release are in `AskKim/staging`.
