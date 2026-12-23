SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# TWO-TAB-OVERWRITE-WALK-1 — `Overwrite With My Edits` and two tabs on different fields (2026-12-22)

**Last-Edited Timestamp:** 2026-12-22
**Job:** `TWO-TAB-OVERWRITE-WALK-1` from `AskKim/staging` `plans/workorder-two-tab-overwrite-walk.yaml`; it comes from `docs/agent/state/SHAPE-32-TWO-TABS-2026-12-22.md` "Next job". Look-only job: no app code, test, gate, cap, ceiling or deploy file changed.
**Base:** fresh `AskKim/A3-5` `origin/main` `3edc682cb`; the keeper build ran at tree tip `50b5cc561`, and the merge to `3edc682cb` changed only `docs/agent/state/CORRUPT-STRING-ACCEPTED-2026-12-22.md` and the wire files.
**Keeper build walked:** local `npm run build` (base `/`), entry `assets/index-CGgt-Yhn.js`, `builtAt` `2026-12-22T22:44:44.396Z`, `commit` `50b5cc56`, `appVersion` `0.1.0-alpha.4`, `dev` false, PWA precache 125 entries / 4646.03 KiB, served on loopback `http://127.0.0.1:3017/`. The walk ran on commit `50b5cc56` before merge `12531bcd6`.
**Browser:** Playwright 1.65.2, headless Chromium 159. At 390 × 844: Android phone UA, touch on, mobile on, DPR 2. At 1280 × 900: desktop viewport, DPR 1. Fresh persistent profile for each width and each run. Workspace started empty through Getting Started (`My Workspace`, Rabbit), then one rabbit `Maple Seed` `TT-1` was added in tab one. Two real tabs were opened in the same profile at `/herd/`, and both tabs opened `Edit` on that one animal. 0 console errors and 0 page errors in all four walks.
**Screenshots:** `docs/agent/state/TWO-TAB-OVERWRITE-2026-12-22/` (38 files: 19 per width).
**Outcome:** **No change was lost without a message in either run, at either width.** `Overwrite With My Edits` replaced tab one's saved name `Maple Seed TabOne` with tab two's typed name `Maple Seed TabTwo`; both tabs showed their messages, and the stored name became `Maple Seed TabTwo`. Two tabs on different fields merged: tab one's name `Maple Seed Renamed` and tab two's weight `7 lb 4 oz` both survived. **No defect found; no defect id.** The previously recorded `Reload This Animal` wording mismatch was not re-walked here.

## PART 1 — FOR HUMANS

### What each run showed, at both widths

Both widths, 390 × 844 and 1280 × 900, showed the same words and the same stored result.

| Run | What was typed and pressed | What is stored (after reloading both tabs) | Tab one showed | Tab two showed | Was any change lost without a message? |
| --- | --- | --- | --- | --- | --- |
| **a.** Tab one changes the name and saves; tab two types a name and presses `Overwrite With My Edits` | Tab one: name `Maple Seed TabOne`, pressed `Save Rabbit`. Tab two (opened before tab one saved): typed name `Maple Seed TabTwo`, pressed `Save Rabbit`, then pressed `Overwrite With My Edits`. | Name `Maple Seed TabTwo`; weight still `Unweighed`. | First toast `Maple Seed TabOne (TT-1) saved.`; profile title `Maple Seed TabOne`. After tab two overwrote: toast `Another tab changed the data.`, profile title `Maple Seed TabTwo`, `Unweighed`. | Toast `Another tab changed the data.`; behind the dialog the profile already read `Maple Seed TabOne`. Typed `Maple Seed TabTwo` stayed in the name field. `Save Rabbit` opened the conflict alert `This animal changed in another tab.` / `Reload This Animal throws away what you typed and loads the saved copy.` / `Overwrite With My Edits saves what you typed. Your typed entries are kept.` / `Changed here too: Name.` with buttons `Reload This Animal` and `Overwrite With My Edits`. Pressing `Overwrite With My Edits` closed the dialog with toast `Maple Seed TabTwo (TT-1) saved.` and profile title `Maple Seed TabTwo`, `Unweighed`. | **No.** Tab two was told the animal changed in another tab and what the overwrite button does before it wrote; tab one was told `Another tab changed the data.` and its profile changed to `Maple Seed TabTwo`. |
| **b.** Tab one changes the name and saves; tab two changes the weight and saves | Tab one: name `Maple Seed Renamed`, pressed `Save Rabbit`. Tab two (opened before tab one saved): weight `7.04`, pressed `Save Rabbit`. | Name `Maple Seed Renamed`; weight `7 lb 4 oz`. | First toast `Maple Seed Renamed (TT-1) saved.`; profile title `Maple Seed Renamed`, `Unweighed`. After tab two saved: toast `Another tab changed the data.`, profile title `Maple Seed Renamed`, weight `7 lb 4 oz`. | Toast `Maple Seed Renamed (TT-1) saved. Merged concurrent updates (Name).`; profile title `Maple Seed Renamed`, weight `7 lb 4 oz`. | **No.** Tab two's toast named the merged name change (`Merged concurrent updates (Name).`); tab one was told `Another tab changed the data.` and showed tab two's weight. Both edits stayed. |

### Exact words shown at both widths

- Adding the one animal (tab one): `Maple Seed (TT-1) saved.`
- Run a, tab one after its save: `Maple Seed TabOne (TT-1) saved.`
- Run a, tab two before and during the conflict: `Another tab changed the data.`
- Run a, conflict alert (tab two), in full: `This animal changed in another tab.` / `Reload This Animal throws away what you typed and loads the saved copy.` / `Overwrite With My Edits saves what you typed. Your typed entries are kept.` / `Changed here too: Name.`
- Run a, conflict buttons: `Reload This Animal`, `Overwrite With My Edits`.
- Run a, tab two after pressing `Overwrite With My Edits`: `Maple Seed TabTwo (TT-1) saved.`
- Run a, tab one after tab two overwrote: `Another tab changed the data.`
- Run b, tab one after its save: `Maple Seed Renamed (TT-1) saved.`
- Run b, tab two after its weight save: `Maple Seed Renamed (TT-1) saved. Merged concurrent updates (Name).`
- Run b, tab one after tab two saved: `Another tab changed the data.`
- Profile lines on both tabs after reload: `TT-1 · Rabbit · Active`, animal name (`Maple Seed TabTwo` in run a, `Maple Seed Renamed` in run b), `Doe · Birth Date Unset`, `Breeder: Not recorded · Owner: Not recorded`, and weight (`Unweighed` in run a, `7 lb 4 oz` in run b).
- Dialog heading while editing: `Edit Maple Seed` (it stayed `Maple Seed` because both tabs opened the dialog before either save).

### Plain answer: was any change lost without a message?

**No.** In run a, tab one's stored name `Maple Seed TabOne` was replaced by `Maple Seed TabTwo`, but that replacement was the named `Overwrite With My Edits` action that tab two chose after the conflict alert; tab one then showed `Another tab changed the data.` and its profile updated to `Maple Seed TabTwo`. In run b, no change was replaced: tab one's name and tab two's weight both survived, and tab two's toast named the merged field (`Merged concurrent updates (Name).`) while tab one showed `Another tab changed the data.` and the new weight. No silent loss was found in either run at either width, so there is no defect to name.

### Screenshots

All files are in `docs/agent/state/TWO-TAB-OVERWRITE-2026-12-22/`; each shot has a `-390` and a `-1280` file.

| File prefix | Shows |
| --- | --- |
| `run-a-01-tab1-after-add` | Tab one after adding `Maple Seed` `TT-1`: toast `Maple Seed (TT-1) saved.`, herd `Active (1)`. |
| `run-a-02-tab2-herd` | Tab two's herd list with the added animal before opening it. |
| `run-a-03-tab2-edit-open` | Tab two's edit dialog open on `Maple Seed` before tab one saves. |
| `run-a-04-tab1-after-save` | Tab one after saving `Maple Seed TabOne`: toast and profile title `Maple Seed TabOne`. |
| `run-a-05-tab2-conflict`, `run-a-05-tab2-conflict-full`, `run-a-05-tab2-conflict-alert` | Tab two's typed name `Maple Seed TabTwo` and the four-sentence conflict alert with both buttons (the `-alert` file scrolls the alert into view; the `-full` file shows `Another tab changed the data.`). |
| `run-a-06-tab2-after-overwrite` | Tab two after `Overwrite With My Edits`: toast `Maple Seed TabTwo (TT-1) saved.`, profile title `Maple Seed TabTwo`. |
| `run-a-07-tab1-after-tab2-overwrite` | Tab one after tab two overwrote: toast `Another tab changed the data.`, profile title `Maple Seed TabTwo`. |
| `run-a-08-truth-tab1-reloaded`, `run-a-09-truth-tab2-reloaded` | Both tabs after reload: stored name `Maple Seed TabTwo`, weight `Unweighed`. |
| `run-b-01-tab1-after-add` through `run-b-03-tab2-edit-open` | Same starting steps for run b on a fresh profile. |
| `run-b-04-tab1-after-save` | Tab one after saving `Maple Seed Renamed`: toast `Maple Seed Renamed (TT-1) saved.`, profile title `Maple Seed Renamed`. |
| `run-b-05-tab2-after-save` | Tab two after saving weight `7.04`: toast `Maple Seed Renamed (TT-1) saved. Merged concurrent updates (Name).`, profile title `Maple Seed Renamed`, weight `7 lb 4 oz`. |
| `run-b-06-tab1-after-tab2-save` | Tab one after tab two saved: toast `Another tab changed the data.`, profile title `Maple Seed Renamed`, weight `7 lb 4 oz`. |
| `run-b-07-truth-tab1-reloaded`, `run-b-08-truth-tab2-reloaded` | Both tabs after reload: stored name `Maple Seed Renamed`, weight `7 lb 4 oz`. |

![390 × 844: tab two conflict alert with both buttons](./TWO-TAB-OVERWRITE-2026-12-22/run-a-390-05-tab2-conflict-alert.webp)

![1280 × 900: tab two conflict alert with both buttons](./TWO-TAB-OVERWRITE-2026-12-22/run-a-1280-05-tab2-conflict-alert.webp)

![390 × 844: tab two merge toast naming the merged Name field](./TWO-TAB-OVERWRITE-2026-12-22/run-b-390-05-tab2-after-save.webp)

![1280 × 900: tab two merge toast naming the merged Name field](./TWO-TAB-OVERWRITE-2026-12-22/run-b-1280-05-tab2-after-save.webp)

### Not checked

- `Reload This Animal` was not pressed in this walk; the earlier shape 32 page already walked it. `Cancel` and the unsaved-changes prompt were not opened here.
- Tabs were on the same device and profile only; two devices, private windows, a third tab and other browsers were not walked.
- The Windows desktop shell and the app's dev build were not run; this is the keeper browser build on Linux.
- No stress or large herd was used: one animal, two runs, two widths.

## PART 2 — FOR AI / DEVELOPERS

- **No app code, tests, ceilings or deploy files changed.** This is a look-only work order; the changes are this page, its 38 screenshots, the docs rows and state index line, the `LIVE_DOCS.txt` line and the `chats` wire entry.
- **Preview source anchors:** same-animal field merge/conflict is `saveAnimalAction` in `src/hooks/workspaceStore/useAnimalsCrud.ts` (conflict throw around lines 224-240; merge toast around lines 330-340; `_forceConcurrentOverwrite` bypass at line 224). The three-way merge and `ConcurrentEditConflictError` live in `src/domain/animalConflicts.ts` (`mergeConcurrentAnimalEdit` around lines 940-1004; conflict message default at line 866). The alert with `Overwrite With My Edits` and `executeSave(true)` is in `src/components/AnimalEditorModal.tsx` lines 1862-1943. The catch-up toast `Another tab changed the data.` comes from the snapshot reload path (`src/hooks/workspaceStore/useSnapshotReload.ts`).
- **Why each run ended as it did:** in run a, tab two saved with a different name from the opened base while the stored row had tab one's name, so `mergeConcurrentAnimalEdit` returned `conflict` for `name` (label `Name`), the editor showed the alert, and `Overwrite With My Edits` called `executeSave(true)`, passing `_forceConcurrentOverwrite: true`, which skipped the merge and wrote tab two's copy. In run b, tab one changed `name` and tab two changed `weightGrams` from the same base; neither field conflicted, the merge returned `merged` with `mergedRemoteFields: [Name]`, and the save notice appended `Merged concurrent updates (Name).`.
- **Build and checks:** see the report; `npm run verify:gates`, `npm run build` and `npm run verify:landing-tree` were run on the landed tree. The keeper build line is at the top of this page. Scratch files `/tmp/8284/*` and the loopback server on port 3017 were stopped and removed.
- **Not touched:** no `src/`, no tests, no ceilings, no `prompts/master_system_prompt.md`, no `AskKim/Pedigree` change.

**Next job:** none from this walk; both questions this order carried are answered with no silent loss.
