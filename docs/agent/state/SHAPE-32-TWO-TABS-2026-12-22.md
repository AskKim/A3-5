SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 32 — the same workspace in two tabs, edited in both (2026-12-22)

**Last-Edited Timestamp:** 2026-12-22
**Job:** `SHAPE-32-TWO-TABS-1`, idle shape 32 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "The same workspace in two tabs, edited in both. Done when the file says what each tab shows and whether one silently wins." Look-only job: no app code, test or ceiling changed.
**Base:** fresh `AskKim/A3-5` `origin/main` `938a1269f`; this chat's branch held Merge Train merge `441c3c9d7` on top of it, which adds only the `b203afa7d` shape 35 wire entry.
**Keeper build walked:** local `npm run build` (base `/`), entry `assets/index-DeBcePwy.js`, `builtAt` `2026-12-22T17:42:48.705Z`, `commit` `441c3c9d`, `appVersion` `0.1.0-alpha.4`, `dev` false, PWA precache 125 entries / 4638.06 KiB, served on loopback `http://127.0.0.1:3001/`. The walk ran on commit `441c3c9d` before merge `b06a01825`.
**Browser:** Playwright 1.65.2, headless Chromium 159. At 390 × 844: Android phone UA, touch on, mobile on, DPR 2. At 1280 × 900: desktop viewport. Fresh browser context per width. Workspace started empty through Getting Started (`My Workspace`, Rabbit), then two real tabs opened at `/herd/` in the same context.
**Screenshots:** `docs/agent/state/SHAPE-32-TWO-TABS-2026-12-22/` (32 files, 16 per width).
**Outcome:** **No silent win in any of the three runs, at either width.** The stored data stayed whole: the added animal appeared in tab two, a same-field edit in both tabs stopped tab two with an explicit conflict message instead of overwriting tab one, and a weight in tab one plus a journal note saved from a form already open in tab two both survived. The one-database-owner lock protects the stored rows. One place can still cost a keeper their typed sentence: after the conflict message, pressing **Reload This Animal** replaced the same-field typed name `Maple Seed Two` with the stored `Maple Seed One`, although the message says `Your typed entries are kept.`

## PART 1 — FOR HUMANS

### The decision and the lock the app relies on

- **`2026-12-13-database-one-owner-opfs-db-lane`** (`docs/decisions/decisions.json`): the saved database has exactly one owner, `src/storage/databaseStore.ts`, and one save path. The image lives in OPFS at `/db/pedigree_master.sqlite`; every save is read back and compared byte for byte before it reports saved. Nothing in this job changed it.
- **`2026-12-21-multi-window-print-preview-single-owner`** (`docs/decisions/decisions.json`): the Windows shell offers no second full app window; the separate print preview window never opens the database. The store assumes one owner: SQLite WASM on OPFS and the Web Lock `pedigree_db_write_v1`. The decision says two full app windows are not offered until two real windows are proven against one database on Windows.
- **What the lock does here:** both tabs share one stored workspace. Each tab keeps its own loaded snapshot. `pedigree_db_write_v1` serializes database writes, and the workspace write queue syncs the newer stored copy before a save. That is why both tabs can write in turn and neither corrupted or silently replaced the stored rows in these three runs.

### What each tab showed

Both widths, 390 × 844 and 1280 × 900, showed the same words and the same result.

| Run | Tab one | Tab two | Did one silently win? | Was the keeper told? | Were the loser's words lost without a message? |
| --- | --- | --- | --- | --- | --- |
| **a.** Add `Maple Seed` (`TT-1`) in tab one, then look at tab two | Toast `Maple Seed (TT-1) saved.`; Herd `Active (1)`, row `Maple Seed`, `TT-1`, `Doe · Active`, `Unweighed`, `1 animal`. | Toast `Another tab changed the data.`; the row appeared without a reload: `Active (1)`, `Maple Seed`, `TT-1`, `Doe · Active`, `Unweighed`, `1 animal`. | **No.** Tab two caught up to the one added row. | **Yes.** Tab two showed `Another tab changed the data.` | **No.** Nothing was lost. |
| **b.** Edit the same animal in both tabs, saving tab two last (both typed in `Animal Name`) | Tab one saved `Maple Seed One`: toast `Maple Seed One (TT-1) saved.`, profile title `Maple Seed One`. | Tab two kept its typed field `Maple Seed Two` and stayed on the old title `Edit Maple Seed`. Saving showed toast `Another tab changed the data.` and the dialog alert `This animal changed in another tab.` / `Reload to see the newer version, then make your change again. Your typed entries are kept.` / `Changed here too: Name.` with buttons `Reload This Animal` and `Overwrite With My Edits`. The profile behind stayed `Maple Seed One`. | **No.** Tab two's save did not land; stored and displayed name on tab one stayed `Maple Seed One`. | **Yes.** Tab two showed the conflict alert and the `Changed here too: Name.` line. | **Not without a message.** However, pressing `Reload This Animal` changed the name field from `Maple Seed Two` to `Maple Seed One` (see below). |
| **c.** Add a weight in tab one while tab two has the same animal open with a Journal Note typed, then save the note in tab two | Tab one logged Weight Check `5 lb 4 oz` (`5.4` in `lb + oz (10.5)`): toast `Weight Check logged.`, profile `Weight` `5 lb 4 oz`, `Weights & Care Journal (1 entry)` with `Weight Check 5 lb 4 oz`, `Dec 22, 2026 · Weight Check`. Later, after tab two saved: toast `Another tab changed the data.`, `Weights & Care Journal (2 entries)`. | Before saving, on return to tab two: toast `Another tab changed the data.`, profile `Weight` `5 lb 4 oz`, journal already `(1 entry)`; the open form still held `Journal Note` and `Care Note B`. After `Save Entry`: toast `Journal Note logged.`, `Weights & Care Journal (2 entries)` with both `Weight Check 5 lb 4 oz` and `Care Note B`, `Dec 22, 2026 · Journal Note`; `Weight` stayed `5 lb 4 oz`. | **No.** Both the weight and the note survived; neither tab overwrote the other. | **Yes.** Tab two showed `Another tab changed the data.` before its save and tab one after tab two's save; each save showed its own toast. | **No.** Both entries survived, and reloading both tabs showed the same 2 entries and weight. |

### Exact words shown at both widths

- Add toast (tab one): `Maple Seed (TT-1) saved.`
- Cross-tab catch-up toast (tab two in run a; both directions in run c): `Another tab changed the data.`
- Same-field conflict alert (tab two in run b): `This animal changed in another tab.` / `Reload to see the newer version, then make your change again. Your typed entries are kept.` / `Changed here too: Name.`
- Conflict buttons: `Reload This Animal`, `Overwrite With My Edits`.
- After pressing `Reload This Animal`: the alert disappeared and the edit form's `Animal Name` field read `Maple Seed One`; the dialog stayed open. Before the click the field read `Maple Seed Two`.
- Cancel from the conflict dialog opened: `Close without saving? The changes to "Maple Seed One" will be lost.` with `Discard changes`, `Keep editing`, `Cancel`.
- Weight toast (tab one): `Weight Check logged.`
- Note toast (tab two): `Journal Note logged.`
- Journal entries after run c: `Weight Check 5 lb 4 oz` / `Dec 22, 2026 · Weight Check` and `Care Note B` / `Dec 22, 2026 · Journal Note`.

### Plain answer: does the lock protect the data, and where can a sentence still be lost?

**The lock protects the stored data.** In all three runs the saved workspace ended in a sensible, whole state at both widths. Tab two never overwrote a newer stored row in silence. Run c's two writes came from different forms and both stayed. Run b's second save was refused with a visible message, and the earlier save stayed.

**A keeper can still lose a sentence in the open form, after a message:**

1. **`Reload This Animal` replaces the same-field text despite the kept-words line.** Tab two typed `Maple Seed Two`, was told `Your typed entries are kept.`, then pressed `Reload This Animal`. The field changed to `Maple Seed One`. The typed words for that field were gone. The panel's sentence is misleading for the field that conflicted.
2. **`Overwrite With My Edits` is the offered way to make tab two win.** The button was present at both widths, inside the same conflict alert. It was not pressed in this walk; the code check `twoTabsSameAnimal.test.ts` says it writes the keeper's copy. Choosing it knowingly replaces tab one's `Maple Seed One` with `Maple Seed Two`.
3. **Cancel asks before discarding the draft.** Pressing `Cancel` showed `Close without saving? The changes to "Maple Seed One" will be lost.` with `Discard changes` and `Keep editing`. That loss is confirmed, not silent.
4. **Only the same field was tested in run b.** Different-field merges in the unit checks are not re-walked here; this page records what the browser showed in these three runs only.

### Screenshots

All files are in `docs/agent/state/SHAPE-32-TWO-TABS-2026-12-22/`; each shot has a `-390.webp` and a `-1280.webp`.

| File prefix | Shows |
| --- | --- |
| `a-tab1-after-add` | Tab one after adding `Maple Seed`: `Maple Seed (TT-1) saved.`, `Active (1)`, the row. |
| `a-tab2-look`, `a-tab2-look-full` | Tab two after looking: `Another tab changed the data.` and the same row. |
| `b-tab1-after-save`, `b-tab1-after-tab2-save` | Tab one profile `Maple Seed One`, before and after tab two's refused save. |
| `b-tab2-conflict`, `b-tab2-conflict-full` | Tab two's edit dialog with the conflict alert, `Changed here too: Name.`, and the two buttons. |
| `b-tab2-after-reload` | Edit form after `Reload This Animal`. |
| `c-tab1-after-weight`, `c-tab1-after-weight-full` | Tab one after logging `5 lb 4 oz`: `Weight Check logged.`, `(1 entry)`. |
| `c-tab2-after-note`, `c-tab2-after-note-full` | Tab two after saving `Care Note B`: `Journal Note logged.`, `(2 entries)`, weight `5 lb 4 oz`. |
| `c-tab1-after-tab2-note`, `c-tab1-after-tab2-note-full` | Tab one after tab two's note: `Another tab changed the data.`, `(2 entries)`. |
| `c-truth-tab2-reloaded`, `c-truth-tab1-reloaded` | Both tabs after reload and reopening the animal: weight `5 lb 4 oz`, both journal entries. |

![390 × 844: tab two catches up after the animal is added in tab one](./SHAPE-32-TWO-TABS-2026-12-22/a-tab2-look-390.webp)

![1280 × 900: tab two catches up after the animal is added in tab one](./SHAPE-32-TWO-TABS-2026-12-22/a-tab2-look-1280.webp)

![390 × 844: tab two's same-field save is stopped with the conflict alert](./SHAPE-32-TWO-TABS-2026-12-22/b-tab2-conflict-390.webp)

![1280 × 900: tab two's same-field save is stopped with the conflict alert](./SHAPE-32-TWO-TABS-2026-12-22/b-tab2-conflict-1280.webp)

![390 × 844: tab two after saving the note, with both weight and note entries](./SHAPE-32-TWO-TABS-2026-12-22/c-tab2-after-note-full-390.webp)

![1280 × 900: tab two after saving the note, with both weight and note entries](./SHAPE-32-TWO-TABS-2026-12-22/c-tab2-after-note-full-1280.webp)

![390 × 844: tab one after tab two's note, showing both entries survive](./SHAPE-32-TWO-TABS-2026-12-22/c-tab1-after-tab2-note-390.webp)

![1280 × 900: tab one after tab two's note, showing both entries survive](./SHAPE-32-TWO-TABS-2026-12-22/c-tab1-after-tab2-note-1280.webp)

### Not checked

- `Overwrite With My Edits` was not pressed in the browser; only its presence and label were observed. The unit test `twoTabsSameAnimal.test.ts` covers it.
- Two tabs editing different fields of the same animal in the browser, two tabs adding animals at the same moment, a third tab, private windows, and different browsers were not walked.
- The Windows desktop shell and its print preview window were not run; this is the browser keeper build on Linux.
- Only one animal and one journal entry per run were used; no large herd or stress run was measured.

## PART 2 — FOR AI / DEVELOPERS

- **No app code, tests, ceilings or deploy files changed.** This is a look-only shape 32 job; the changes are this page, its 32 screenshots, the docs rows, the `LIVE_DOCS.txt` line and the wire entry.
- **Preview source anchors:** saved DB owner `src/storage/databaseStore.ts`; Web Lock name `DB_WRITE_LOCK_NAME` in `src/storage/sqliteIdbPersistence.ts:28` (`pedigree_db_write_v1`); logical counter lock `LOGICAL_COUNTER_LOCK_NAME` in `src/storage/localSyncChannels.ts:81` (`pedigree_logical_counter_v1`); decision rows `2026-12-13-database-one-owner-opfs-db-lane` and `2026-12-21-multi-window-print-preview-single-owner` in `docs/decisions/decisions.json`.
- **Two-tab sync and conflict anchors:** the catch-up toast `Another tab changed the data.` comes from the snapshot reload path (`src/hooks/workspaceStore/useSnapshotReload.ts`); same-animal field merge/conflict lives in `src/hooks/workspaceStore/useAnimalsCrud.ts` `saveAnimalAction` with `ConcurrentEditConflictError` / labels in `src/domain/animalConflicts.ts`; the editor alert and `Reload This Animal` / `Overwrite With My Edits` buttons render in `src/components/AnimalEditorModal.tsx`. The `Your typed entries are kept.` sentence conflicts with the observed reload behavior for the conflicting field; recorded as the exact shown words and observed value change, no code change made.
- **Build and checks:** `npm run build` PASS (keeper base `/`, entry `assets/index-DeBcePwy.js`, `builtAt` `2026-12-22T17:42:48.705Z`, 125 precache entries / 4638.06 KiB); `git submodule update --init --recursive` needed once because `packages/engine` was not checked out in this fresh worktree; browser walks 2 widths × 3 runs with 0 console errors and 0 page errors; screenshots 32 files. Docs-only gates: `npm run verify:gates` PASS, `npm run audit:docs -- --check` PASS (3,794 files, 67 READMEs, 0 findings), `npm run verify:agent-doc-links` PASS (1,270 links across 298 files), `npm run verify:live-docs` PASS (316 pages), `npm run verify:agent-index` PASS (134 state pages, 58 findings pages, 37 rule files, 0 findings), `npm run verify:landing-tree` PASS, `npm run verify:wire` / `verify:wire-index` PASS, `npm run preflight:lint` PASS, `node prompts/preflight/uni/scripts/gen-preflight.mjs --check` PASS, `git diff --check` PASS. `npm run check:doc-claims` FAILs on 11 pre-existing stale claims in other pages (naming deleted `docs/agent/MEMORY_JOGGER.md` and removed `verify:import-copy`); 0 claims on this page, its screenshots or its docs rows, and `verify:gates` still PASSes.
- **Not touched:** no `src/`, no tests, no ceilings, no `prompts/master_system_prompt.md`, no `AskKim/Pedigree` change.
- **Scratch cleanup:** `/tmp/shape32-*` run scripts, logs and results were removed; the local HTTP server on port 3001 was stopped.

**Next job:** walk the `Overwrite With My Edits` choice and a different-field same-animal edit in the browser, and check whether `Your typed entries are kept.` should say which fields survive `Reload This Animal`.
