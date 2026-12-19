SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# RESTORE-DROP-LIST-LONG-1 — cap the dropped-animal list in the Pre-Restore Inspector

**Last-Edited Timestamp:** 2026-12-19
**Job:** Fix job from Bea, 2026-12-19 07:31 CST: open and fix defect `RESTORE-DROP-LIST-LONG-1` found in the 07:09 browser walk ([`backup-restore-browser-walk-2026-12-19.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/backup-restore-browser-walk-2026-12-19.md)).
**Base:** fresh `origin/main` tip `766fc1625`, local branch fast-forwarded to it, clean tree before the fix; fresh main merged again during landing (`86918e8e3`, then `58f149d2b`). Work only in `AskKim/A3-5`. No `AskKim/Pedigree`, `release.yml`, live deploy, gate, ceiling, bundle budget or master prompt touched.

## Defect and fix

- **`RESTORE-DROP-LIST-LONG-1` — Medium — FIXED in this job.** When a small backup replaces a big herd, the Pre-Restore Inspector printed every dropped animal name inline in the Replace Impact Summary. With the 3440-animal `Copper Creek` sample and the 293-animal `Friend Barn` file, the inspector text was 90,401 characters, 33,043 px tall at 390 wide, Confirm sat at y 23,356, and at 1280 wide it was 7,383 px tall. The words were right; the list made the panel unusable.
- **Fix in `src/components/hub/HubImportsPanel.tsx`:** the count stays first (`N existing local animal(s) are not in this backup`), followed by the first 3 names with their registration numbers and `, and N more`. A `Show all N names` button (with `aria-expanded`) sits beside it; one tap reveals the full name list, with `Show fewer names` at the top so the keeper can collapse it again. Lists of 3 or fewer names still read inline as before. The Confirm and Cancel buttons moved to the inspector's top action row directly under the file/workspace header, so they stay near the top and are reachable without scrolling past the impact summary. All warning text stays: the replace counts and net change, the dropped count, the safety-backup sentence, the mode line, and every inspector tile.
- **No warning text removed.** The full 3147-name list remains one tap away, and the safety-backup sentence remains in both collapsed and expanded states.

## Red first

- Added `RESTORE-DROP-LIST-LONG-1: caps a large dropped-animal list and keeps every name one tap away` in `src/components/__tests__/importExportHubBackupRestore.render.test.tsx`, using a 3440-animal dropped list. It asserts the count, the first 3 names, `3437 more`, no 4th name before expansion, the Confirm/Cancel buttons and their order before the Replace Impact Summary, the `Show all 3440 names` / `Show fewer names` toggle, and that the full list (including `Dropped Animal 3440`) is revealed on one tap with the safety sentence kept.
- **Red on `766fc1625` before the fix:** `npx vitest run src/components/__tests__/importExportHubBackupRestore.render.test.tsx` → **1 failed / 46 passed**. The new check failed: `AssertionError: expected 'Pre-Restore Inspector: small-herd-bac…' not to contain 'Dropped Animal 4'` at `importExportHubBackupRestore.render.test.tsx:612`.
- **Green after the fix:** the same file passed 47 tests; the focused four files `importExportHubBackupRestore.render.test.tsx`, `hubImportsPanel.render.test.tsx`, `hubImportsPanel.states.render.test.tsx`, `importExportHubModes.render.test.tsx` passed **104 tests** (4 files).
- `npm run lint` (tsc --noEmit) exit 0.

## Real browser proof after the fix

Built the keeper direction from this tree (`npm run verify:bundle-budget` leaves the built `dist/`), served it on the chat preview port 3016, and measured the same sample setup at both widths: local `Copper Creek` 3440 animals across 11 species, incoming `Friend Barn` SQLite export with 293 Rabbit animals, so 3147 local animals are not in the incoming backup.

| Width | Before (07:09 walk) | After (this fix) |
| --- | --- | --- |
| 390 × 844 | Inspector 33,043 px tall; text 90,401 chars; Confirm top 23,356 | Collapsed inspector **632 px** tall; text **713 chars**; count line `3147 existing local animal(s) are not in this backup: Acorn Hollow Major (REG-BRK-8902), Acorn Hollow Pearl (REG-BRK-8919), Altiplano Paloma (REG-ALP-8919), and 3144 more.`; `Show all 3147 names` button visible below the impact; Confirm left 51, right 233, top 397–439 and Cancel left 241, right 304, top 397–439 (both inside the 844 px viewport, in the inspector's top action row); `Show all 3147 names` at top 876–912, one tap expands to the full list (`Show fewer names` at top 356–392), one tap collapses back to 632 px; safety-backup sentence present in both states; page `scrollWidth 380 = clientWidth 380`, inspector `scrollWidth 310 = clientWidth 310`, no sideways scroll or clipped button. |
| 1280 × 800 | Inspector 7,383 px tall; Confirm top 377 | Collapsed inspector **430 px** tall; same 713-char text and count line; `Show all 3147 names` present; Confirm left 67, right 249 and Cancel left 257, right 320 inside the 1270 px page; page `scrollWidth 1270 = clientWidth 1270`, inspector `scrollWidth 1168 = clientWidth 1168`; no sideways scroll or clipped button. |

## Checks

- Focused tests: 4 files / 104 tests pass after the fix; red-first was 1 failed / 46 passed in the main hub file.
- `npm run lint`: exit 0.
- `npm run verify:bundle-budget`: PASS both directions with no ceiling raised — dev preview `134 entries / 4955 KiB`, largest code chunk `372 KiB`, boot `25 chunks / 1215 KiB`; keeper `127 entries / 4589 KiB`, largest code chunk `371 KiB`, boot `25 chunks / 1212 KiB`.
- **Budget compaction after fresh main:** merging `58f149d2b` added code and tipped the dev preview to **4956 KiB** (110 bytes over 4955 KiB). Five identical stat-card class strings in `HubImportsPanel.tsx` were folded into one module constant `STAT_CARD_CLASS` with no visual or behavior change; dev preview returned to **4955 KiB** and keeper measured **4589 KiB**. No ceiling, budget file or gate changed.
- `npm run verify:gates`: PASS on the fix tree and again after the main merge; the final compacted tree is recorded in the landing hand-off.
- Docs checks after this page, README rows, plan row and wire entry: `knowledge:write` / `verify:knowledge-base`, `verify:wire`, `verify:wire-index`, `audit:docs -- --check`, `verify:agent-doc-links`, `verify:plans`, `verify:plan-freshness` (landing hand-off).

## Files changed

- `src/components/hub/HubImportsPanel.tsx` — capped dropped-name list, Show all / Show fewer control, top action row for Confirm/Cancel, and the repeated stat-card class folded into `STAT_CARD_CLASS` to hold the dev precache budget.
- `src/components/__tests__/importExportHubBackupRestore.render.test.tsx` — new `RESTORE-DROP-LIST-LONG-1` large-herd check (red first, then green).
- `docs/plans/workorder-durable-backup-now-1.yaml` — DONE row for `RESTORE-DROP-LIST-LONG-1` beside the backup-plan rows; D2 rescue-area import/restore still waits for the V3 tag.
- `docs/agent/state/restore-drop-list-long-1-2026-12-19.md` — this page.
- `docs/README.md`, `docs/agent/README.md` — state page rows.
- `docs/agent/team/wire/chats.md`, `docs/agent/team/wire/INDEX.md` — wire entry.
- `KNOWLEDGE_BASE.md` — regenerated if the new test/page changes the render.

## PART 1 — FOR HUMANS

### ALIGNED check

- Yes. Work stayed in `AskKim/A3-5` on fresh `origin/main`; tied to defect `RESTORE-DROP-LIST-LONG-1`; red-first large-herd check failed, then passed after the fix; focused tests, lint, budget and gates run; no gate, ceiling, bundle budget, `release.yml`, live deploy, master prompt or `AskKim/Pedigree` touched; lands through the Merge Train.

### Housekeeping

- Stopped the preview server; removed `browser-fixtures/` (the downloaded Friend Barn export), `dist/`, `/tmp/rdll-*` logs and `/tmp/freebuff-browser-upload-*` temp upload copies; removed the local queue branch after landing; no worktree added; `git status` clean. Kept only the committed code, test, state page, plan row, README rows, wire entry and generated receipt/knowledge files.

## PART 2 — FOR AI / DEVELOPERS

- Source anchors: `src/components/hub/HubImportsPanel.tsx` `STAT_CARD_CLASS`, `droppedAnimals`, `droppedAnimalNames`, `droppedPreview`, `droppedRestCount`, `showAllDroppedAnimals`, the top `confirmRowRef` action row, and the Replace Impact Summary. The old full `droppedAnimalList` join was removed.
- Test: `src/components/__tests__/importExportHubBackupRestore.render.test.tsx` → `RESTORE-DROP-LIST-LONG-1: caps a large dropped-animal list and keeps every name one tap away`.
- The earlier check page [`backup-restore-browser-walk-2026-12-19.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/backup-restore-browser-walk-2026-12-19.md) keeps its original observation as history; this page records the fix and after-fix measurements.
