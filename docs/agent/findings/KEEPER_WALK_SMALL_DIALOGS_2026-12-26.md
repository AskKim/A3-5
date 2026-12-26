SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Keeper walk: small dialogs — 2026-12-26

**Date:** 2026-12-26
**Base:** `AskKim/A3-5` `origin/main` `9bb6c74a7`, `packages/engine` at `c169fd134`.
**Author:** bo
**Scope:** three surfaces the tap-targets walk did not cover: the keyboard shortcuts dialog, the delete-animal ask, and the restore inspector (Import / Export Hub → 02 · Imports backup check).
**Build walked:** keeper build, `npm run build` (base `/`), entry `assets/index-CE3XGG7V.js`, commit `9bb6c74a`, then rebuilt after the two fixes as entry `assets/index-BKQPrUOx.js`, commit `87965fb9`, builtAt `2026-12-26T09:20:43.211Z`, served from `dist/` through the chat preview host. Playwright Chromium: 390 × 844 with touch media (`hover: none`, `pointer: coarse`) and 1280 × 800 pointer-fine. The keeper build ships `documentation`, `calendar`, `genetics`, `p2p-sync`, `cloud-sync` and `shows` hidden, so the shortcuts dialog and Settings show fewer rows than a dev build.
**Screenshots:** `docs/agent/state/keeper-walk-small-dialogs-2026-12-26/` (11 PNG files).
**Commits:** `5fc2f5927` (row 1), `87965fb93` (row 2). Rows 3–5 are left open and say why.

## PART 1 — FOR HUMANS

### Findings

| # | Surface | Width | What I saw | Screenshot | Outcome |
| --- | --- | --- | --- | --- | --- |
| 1 | Shortcuts dialog — copy | 390 × 844, 1280 × 800 | Four descriptions overstate or misstate the keeper build: Pedigree `Interactive 3–6 generation ancestry tree` while the Pedigree controls offer 3, 4, 5, 6, 7 and 8 Gen; Breeding `COI pairing check, Punnett predictions & births` while `genetics` is hidden; Import/Export `System backups, native restores, sync & external exporters` while `p2p-sync` and `cloud-sync` are hidden and the hub shows no Sync tab; Settings `App preferences, calendar sync, appearance & diagnostics` while `calendar` is hidden. | [before 390](../state/keeper-walk-small-dialogs-2026-12-26/01-shortcuts-390.png), [before 1280](../state/keeper-walk-small-dialogs-2026-12-26/02-shortcuts-1280.png), [after 390](../state/keeper-walk-small-dialogs-2026-12-26/10-shortcuts-after-390.png) | **Fixed** `5fc2f5927`: Pedigree says 3–8; Breeding, Import/Export and Settings descriptions follow the same `isRouteEnabled` switch the route rows already use. |
| 2 | Delete-animal ask — focus | 390 × 844 (same code at 1280) | Opening Delete Animal moves focus to `Keep it` (good). Clicking `Keep it` on either step closes the ask but focus falls to `BODY` inside the still-open editor, not to the `Delete Animal` button that opened it. | [confirm step 390](../state/keeper-walk-small-dialogs-2026-12-26/04-delete-confirm-390.png), [after fix 390](../state/keeper-walk-small-dialogs-2026-12-26/11-delete-keepit-focus-after-390.png) | **Fixed** `87965fb93`: the footer returns focus to `Delete Animal` when the ask closes in place. |
| 3 | Shortcuts dialog — visible door at 390 | 390 × 844 | No visible control opens the dialog at 390: the header `Keyboard shortcuts help` button is `display: none` below `sm`, and the footer `Shortcuts (?)` button is inside the `hidden md:flex` footer. Only the `?` key opens it, which a touch-only phone cannot press. Settings lists the shortcuts but has no door to this dialog. This is the same gap as `DESK-WALK-1`. | [dialog at 390, opened by `?`](../state/keeper-walk-small-dialogs-2026-12-26/01-shortcuts-390.png) | **Open** — layout/design call on where a phone door belongs, and the header button lives in boot-locked `src/App.tsx`; Left open. |
| 4 | All three surfaces — controls under 44 px at 1280 | 1280 × 800 (pointer-fine) | Shortcuts dialog Close button 38 × 38. Delete ask step 1: `Delete Animal` 113 × 42, `Keep it` 68.5 × 40, `Archive it (recommended)` 180.8 × 40, `Delete its details` 95.2 × 30. Delete ask confirm: `Keep it` 66.1 × 38, `Delete its details` 121.1 × 38. At 390 touch the shared floor makes every one of these 44 px high. Restore inspector Confirm and Cancel are 44 px high at both widths. | [shortcuts 1280](../state/keeper-walk-small-dialogs-2026-12-26/02-shortcuts-1280.png), [delete step 1 1280](../state/keeper-walk-small-dialogs-2026-12-26/05-delete-step1-1280.png), [confirm 1280](../state/keeper-walk-small-dialogs-2026-12-26/06-delete-confirm-1280.png) | **Open** — the pointer-fine 44 px floor is the owner decision noted by `TAP-TARGETS-1` and the desktop walks; not raised here. |
| 5 | Delete-animal ask — Escape and Cancel | 390 × 844, 1280 × 800 | Escape from the confirm step closes the whole editor, not back to the usage list; Cancel closes the editor; both return focus to the `Edit` button. `Keep it` is the only way back to the animal, and it closes the ask. With a clean form no unsaved-changes ask appears. | [step 1 390](../state/keeper-walk-small-dialogs-2026-12-26/03-delete-step1-390.png), [confirm 390](../state/keeper-walk-small-dialogs-2026-12-26/04-delete-confirm-390.png) | **Open** — whether Escape should step back to the first delete screen is a behaviour choice; left alone. |
| 6 | Restore inspector — replace and merge | 390 × 844, 1280 × 800 | Both doors show the `Backup check` region with true counts and copy. Confirm and Cancel are 44 px high at both widths; no clipped or off-edge text; page width stays 390 / 1280; the page scrolls the confirm row into view when the file is picked; Cancel returns focus to the `Restore / Replace (.JSON / .ZIP)` door; merge and replace texts match the backup. | [replace 390](../state/keeper-walk-small-dialogs-2026-12-26/07-restore-inspector-replace-390.png), [merge 390](../state/keeper-walk-small-dialogs-2026-12-26/08-restore-inspector-merge-390.png), [replace 1280](../state/keeper-walk-small-dialogs-2026-12-26/09-restore-inspector-replace-1280.png) | Pass — no change. |
| 7 | Shortcuts dialog — focus and Escape | 390 × 844, 1280 × 800 | Focus enters the Close button when the dialog opens. It is the only control, and Tab stays on it (trap holds). Escape closes the dialog. Opened from the footer at 1280, focus returns to `Shortcuts (?)`; opened by the `?` key at 390, focus returns to the previous element (`BODY`). Panel 374 × 732 at 390 and 448 × 645.6 at 1280; no clipped lines; page width stays 390 / 1280. | [390](../state/keeper-walk-small-dialogs-2026-12-26/01-shortcuts-390.png), [1280](../state/keeper-walk-small-dialogs-2026-12-26/02-shortcuts-1280.png) | Pass — no change. |
| 8 | Delete-animal ask — layout and copy | 390 × 844, 1280 × 800 | No clipped or off-edge text at either width; page width stays 390 / 1280. Step 1 shows the real usage rows (`Breeding records: 0`, `Active pedigrees: 3`, `Archived pedigrees: 0`, `Show legs: 2` on Cinnamon Hollow Ember). Focus moves to `Keep it` when the ask opens and when the confirm step opens. The confirm copy matches what the delete adapter clears (photos, care logs, wool harvests) and keeps (the marker fields and parent links). No silent failure seen: a failed delete returns false and shows the failure toast; a failed safety copy stops the delete with a message. | [step 1 390](../state/keeper-walk-small-dialogs-2026-12-26/03-delete-step1-390.png), [confirm 390](../state/keeper-walk-small-dialogs-2026-12-26/04-delete-confirm-390.png), [step 1 1280](../state/keeper-walk-small-dialogs-2026-12-26/05-delete-step1-1280.png), [confirm 1280](../state/keeper-walk-small-dialogs-2026-12-26/06-delete-confirm-1280.png) | Pass — no change. |

### What was not checked

- A real phone or touch hardware; touch media was emulated in Chromium.
- A failed restore commit or a damaged backup file on the restore inspector; only a valid keeper backup was inspected.
- A backup with more than 3 dropped animals or matched photos, so the `Show all N names` button was not seen.
- Hidden-module builds; only the keeper build was walked.

## PART 2 — FOR AI / DEVELOPERS

### Method

- `npm ci`, `git submodule update --init packages/engine`, `npm run build`, then `PREVIEW_PORT=3000 npx vite preview --bypass-lock` with `PREVIEW_ALLOWED_HOSTS` set to the chat preview host.
- Fresh profile: Getting Started step 3, `Explore with a sample herd`, `Finish setup` (293 sample animals, 11 active / 282 archived).
- Shortcuts at 390: `?` key; at 1280: footer `Shortcuts (?)` button. Delete ask: Herd → Cinnamon Hollow Ember → Edit → Delete Animal → Delete its details. Restore inspector: Import/Export Hub → `Timestamped Full Backup (.JSON)` download, then the downloaded file chosen through the `Restore / Replace (.JSON / .ZIP)` and `Merge (.JSON / .ZIP)` doors.
- Controls measured with `getBoundingClientRect()`; clipped text checked with `scrollWidth/clientWidth` and `scrollHeight/clientHeight`; off-edge checked against viewport and parent card; focus read from `document.activeElement`.

### Red-first tests

- Row 1: new test `describes the keeper build shortcuts truly: 3–8 generations and no hidden sync, Punnett or calendar features` in `src/components/__tests__/cagesHiddenModule.render.test.tsx` failed on the old copy then passed; 15/15 in that file and 10/10 in `shellModals.render.test.tsx` pass.
- Row 2: new test `returns focus to Delete Animal when Keep it closes the delete ask` in `src/components/__tests__/animalEditor.render.test.tsx` failed on `BODY` then passed; 13/13 in that file and 21/21 in `deleteAnimalInUse.test.tsx` pass.

### After-fix look in the built app

On entry `assets/index-BKQPrUOx.js` (commit `87965fb9`) at 390 × 844 touch: the shortcuts dialog shows `Log pairings, record births & schedule tasks`, `Interactive 3–8 generation ancestry tree`, `System backups, native restores & external exporters`, `App preferences, appearance & diagnostics`. After `Keep it`, `document.activeElement` is the `Delete Animal` button inside the open editor. Screenshots 10 and 11.

### Checks

- `npx tsc --noEmit` PASS.
- `npm run build` PASS.
- `npm run verify:gates` PASS.
