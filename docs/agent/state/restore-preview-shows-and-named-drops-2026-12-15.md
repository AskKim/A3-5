SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — restore preview Shows and named replace drops

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

Two restore-truth defects from the 2026-12-15 cold-store keeper walk
(`docs/agent/findings/KEEPER_WALK_BACKUP_RESTORE_COLD_STORE_2026-12-15.md`, findings 2 and 3) are
fixed on a clean branch:

1. **The restore preview now lists Shows.** Restoring a ZIP into a clean second profile brought
   back a show, but the preview list had no Shows row. The preview grid now has a `Shows` tile that
   shows the count, or `No shows` when the file holds none.
2. **The replace warning now names each dropped animal.** With 6 animals on the device and 5 in the
   file, the warning said only `1 existing local animal(s) are not in this backup.` It now keeps the
   count and lists each dropped animal by name and ARBA registration number where the record has
   one, for example `1 existing local animal(s) are not in this backup: Willow (NZR-504).`

Both fixes were test-first: the Shows preview test failed before the Shows tile, and the replace
warning test failed before the names were added. The first fix landed on `main` in `4a6f1cc87`
(commit `ed1650a88`). The second fix is commit `1c370fd04` on
`freebuff/35bd0958b8409838d6857fde`; it lands separately.

I also viewed the changed screens in the chat browser at 390 × 844 and 1280 × 900 on the dev
build: a file holding one show, a file with no shows, and a replace preview on a workspace with
one local animal the file lacks. The `Shows` tile fits the 390 row with no overflow or bad wrap,
and the replace warning reads cleanly at both widths. The screenshots are in
[`walk-restore-preview-2026-12-15/`](./walk-restore-preview-2026-12-15/). No copy or layout fault
was found in those views, so there was no further code change.

## PART 2 — FOR AI / DEVELOPERS

### Defect 1 — Shows in the restore preview

- Commit: `ed1650a88` (`fix(hub): list Shows with its count in the restore preview`), landed on
  `main` in queue merge `4a6f1cc87`.
- Code: `src/components/hub/HubImportsPanel.tsx` adds a `Shows` tile to the pre-restore preview
  grid. A positive `showCount` renders the number; zero renders `No shows`.
- Tests: `src/components/__tests__/hubImportsPanel.render.test.tsx` adds
  `lists Shows with its count in the dry-run inspector` and
  `says No shows in the dry-run inspector when the file holds none`. Both failed before the tile.
- Focused file: 7/7 passing.

### Defect 2 — named animals in the replace warning

- Commit: `1c370fd04` (`fix(hub): name each animal a replace will drop`) on
  `freebuff/35bd0958b8409838d6857fde`.
- Domain: `src/domain/archiveInspector.ts` adds `RestoreDroppedAnimal`
  (`{ id, name, registrationNumber }`) and `replaceImpact.droppedAnimals`, computed from current
  workspace animals whose id is not in the incoming installable animals, in workspace order,
  deduplicated by id. Name falls back to tattoo, then `Unnamed animal`; registration number is
  trimmed.
- UI: `src/components/hub/HubImportsPanel.tsx` appends the dropped animals to the existing replace
  sentence when present: `N existing local animal(s) are not in this backup: Name (ARBA#), Name2.`
  Animals without a registration number render without empty parentheses.
- Tests:
  - `src/components/__tests__/importExportHubBackupRestore.render.test.tsx` adds
    `names each local animal a replace would drop, with its ARBA number when it has one`; it was
    red before the source change.
  - `src/domain/__tests__/archiveInspectorBranches.test.ts` and
    `src/domain/__tests__/stageBResilience.test.ts` assert `droppedAnimals`; both were red before
    the source change.
  - Fixtures in `hubImportsPanel.render.test.tsx`, `importExportHubModes.render.test.tsx` and
    `importExportHubBackupRestore.render.test.tsx` carry `droppedAnimals: []`.

### Proof

- Failing-first run (before fix 2 source change): 3 failed, 51 passed across the three focused
  files.
- Focused suites after both fixes: 5 files, 97 tests passed.
- `npx tsc --noEmit`: exit 0.
- `npm run build`: exit 0; precache 128 entries (4,403.63 KiB).
- `npm run verify:chunks`: PASS — 108 chunks, 618 static edges, 0 cycles, largest code chunk
  372 KiB, boot 25 chunks / 1202 KiB.
- `npm run verify:gates`: PASS.
- `npm run audit:docs -- --check`: PASS.

### Browser walk, 2026-12-15

Dev server on port 3008, viewed in the chat browser at 390 × 844 and 1280 × 900. The restore files
were `pedigree-backup-with-show.json` (the `reflow-seed.json` fixture with the workspace name set)
and `pedigree-backup-no-show.json` (the same file with `shows: []`). The workspace had two Reflow
animals from the first restore, then `Willow` (`NZR-504`, Registration # `NZR-504`) added through
the Herd form.

Screenshots under `docs/agent/state/walk-restore-preview-2026-12-15/`:

- `01-preview-with-show-390.png` — Shows tile reads `Shows` / `1`; grid is 2 columns, tile
  `135 × 51`, no overflow (`scrollWidth` equals `clientWidth`), page `scrollWidth` equals
  `clientWidth`.
- `02-preview-with-show-1280.png` — Shows tile reads `Shows` / `1` in the 4-column grid.
- `03-preview-no-show-390.png` — Shows tile reads `Shows` / `No shows` on one line at 390; no
  overflow.
- `04-preview-no-show-1280.png` — Shows tile reads `Shows` / `No shows` at 1280.
- `05-replace-warning-390.png` — warning reads `Current workspace (3 animals) → Incoming (2
  animals, net -1). 1 existing local animal(s) are not in this backup: Willow (NZR-504). A safety
  backup of your current workspace is saved first.` It wraps on word boundaries inside the card.
- `06-replace-warning-1280.png` — the same warning sits on one line at 1280.

### Branch and chat

- Branch: `freebuff/35bd0958b8409838d6857fde`
- Finding page: `docs/agent/findings/KEEPER_WALK_BACKUP_RESTORE_COLD_STORE_2026-12-15.md`
