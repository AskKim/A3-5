SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — export destination and cold-store keeper copy

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

Two copy defects from the 2026-12-15 cold-store keeper walk
(`docs/agent/findings/KEEPER_WALK_BACKUP_RESTORE_COLD_STORE_2026-12-15.md`, walk sections 1 and 5)
are fixed on branch commit `31ab4995c`:

1. **Export destination.** The Import / Export Hub section is now headed
   `Downloadable System Archives` and says: `Each file goes to your browser's Downloads folder. On
   a phone, open Files → Downloads to find it. Copy the file to another device or drive for a copy
   off this phone.` Every hub export toast now starts
   `Saved <file> to your browser's Downloads folder (...)` for the complete ZIP, timestamped JSON,
   records-only JSON, photos ZIP, raw SQLite and CSV. The old `Off-Device Storage` heading and the
   `Downloaded` verb are gone.
2. **Cold store as offloaded animals.** The offload prompt now asks `Offload Flint?` with the card
   heading `Offload full photos and care logs?`; its paragraph says offloaded animals leave the
   active herd and gives the path back. The offload toast says `Offloaded 1 animal from your herd.
   To get it back, open Import / Export Hub → Offloaded animals, then press Restore to Active.` The
   hub button is `Offloaded animals (1 · 1 animal)`. The modal is titled `Offloaded animals` and its
   subtitle says where the bundles live, how to restore one, and that clearing browser site data
   removes them. The per-bundle download now has visible `Download` text.

I looked at each changed screen on the dev build in the chat browser at 390 × 844 and 1280 × 900.
No sideways scroll appeared (`scrollWidth` equal to `clientWidth` at both widths), and the copy
wrapped on word boundaries. Screenshots are in
[`backup-destination-and-cold-store-2026-12-15/`](./backup-destination-and-cold-store-2026-12-15/):

- `01-backup-destination-before-export-390.png` — phone width: System Backup section with the new
  `Downloadable System Archives` heading and the plain Downloads/Files note above the export
  buttons.
- `02-backup-destination-before-export-1280.png` — desktop width: same note on one line; the
  vault row shows `Offloaded animals (0)` before any offload.
- `03-export-saved-toast-390.png` — phone width after Complete Archive (.ZIP): the green status card
  says `Saved pedigree-archive-2026-12-15-042344.zip to your browser's Downloads folder (1 animals ·
  0 photo files · 3.5 KB).`
- `04-export-saved-toast-1280.png` — desktop width: the same saved sentence on one line under the
  backup status card.
- `05-offload-prompt-390.png` — phone width: the offload dialog titled `Offload Flint?` with
  `Offload full photos and care logs?`, the path back through Import / Export Hub → Offloaded
  animals, and buttons `Keep in Archived Tab` / `Offload photos and logs`.
- `06-offload-prompt-1280.png` — desktop width: the same offload dialog centered.
- `07-offload-toast-390.png` — phone width after offloading Flint: the toast says `Offloaded 1
  animal from your herd. To get it back, open Import / Export Hub → Offloaded animals, then press
  Restore to Active.` with a `Dismiss` link.
- `08-offload-toast-1280.png` — desktop width: the same toast on one line.
- `09-hub-offloaded-button-390.png` — phone width: the hub vault row shows the button `Offloaded
  animals (1 · 1 animal)`.
- `10-hub-offloaded-button-1280.png` — desktop width: the same button at the right of the vault
  row, with the Downloads note above the archive buttons.
- `11-offloaded-modal-390.png` — phone width: the `Offloaded animals` dialog with the subtitle
  naming the cold store, browser storage and site-data clear; the bundle shows `Offloaded
  12/15/2026, 4:24:34 AM`, `Restore to Active`, `Restore as Archived`, a visible `Download` button
  and `Flint (NZR-501) · Sold`.
- `12-offloaded-modal-1280.png` — desktop width: the same dialog centered with the search field and
  species filter on one row.

## PART 2 — FOR AI / DEVELOPERS

### Defect 1 — export destination copy

- Commit: `31ab4995c` (`fix(copy): name export Downloads and call the cold store offloaded
  animals`).
- Hub section: `src/components/hub/HubBackupPanel.tsx` replaces the
  `Downloadable System Archives (Off-Device Storage)` heading with `Downloadable System Archives`
  and adds the paragraph with id `${baseId}-download-destination`.
- Complete archive toast: `src/components/hub/backupSavedSentence.ts` appends
  `to your browser's Downloads folder` to both plain and encrypted complete-archive saved lines.
- Other hub export toasts: `src/components/hub/useHubBackupActions.ts` uses the same `Saved … to
  your browser's Downloads folder` wording for timestamped JSON (plain and encrypted), records-only
  JSON (plain and encrypted), photos-only ZIP (plain and encrypted), raw SQLite and CSV.
- Tests updated in the same landing: `backupSavedSentence.test.ts`,
  `importExportHubBackupRestore.render.test.tsx`, `hubPanelsAndActions.render.test.tsx`; new
  assertions for the heading, the Downloads note and the removed `Off-Device Storage` wording in
  `hubBackupPanel.render.test.tsx`.

### Defect 2 — cold store as offloaded animals

- Offload toast and browser-unsupported notice: `src/hooks/workspaceStore/useOpfsColdOffload.ts`
  now says the pure count and the path back (`Offloaded N animal(s) from your herd. To get it back,
  open Import / Export Hub → Offloaded animals, then press Restore to Active.`), progress is
  `Offloading N animal(s)…`, and the fallback is `This browser cannot store offloaded animals.
  Animals remain in the local Archived tab.` The stub count is removed from the toast.
- Offload prompt: `src/components/animalEditor/AnimalEditorOffloadPrompt.tsx` and
  `src/components/AnimalEditorModal.tsx` remove the `OPFS /cold`, `.cold.zip` and stale
  `Pedigree Reference stub` wording; the dialog title is `Offload <name>?`, heading `Offload full
  photos and care logs?`, and the button `Offload photos and logs`.
- Hub button: `src/components/UnifiedBackupVaultPanel.tsx` renders `Offloaded animals (<bundles> ·
  <n> animal[s])` with correct singular/plural.
- Modal: `src/components/ColdStoreModal.tsx` title `Offloaded animals`, subtitle naming the cold
  store, browser storage, `Restore to Active` and site-data clear; auto-offload label, search,
  filter, empty state, unsupported state, bundle timestamp (`Offloaded …`), delete prompt and
  aria-labels use plain offloaded-animal words; the download button has visible `Download` text.
- Tests updated in the same landing: `opfsColdOffload.test.ts`,
  `entityAdaptersAndPhotoResiduals.test.ts`, `animalEditor.deep.render.test.tsx`,
  `importExportHubModes.render.test.tsx`, `tierARecoveryAndEditor.render.test.tsx`,
  `componentsModalBacklogResiduals.test.tsx`, `herdScreenModalsAndBatchPrint.render.test.tsx`,
  `herdScreenPrintAndColdStore.render.test.tsx`.

### Proof

- Touched suites: 13 focused files, 318 tests passed before the main merge; after merging `main`, the same 13 plus main's `backupColdStoreExport.test.ts` and `backupImportController.test.ts` passed 15 files / 331 tests.
- `npx tsc --noEmit`: exit 0.
- `npm run build`: exit 0.
- `npm run verify:chunks`: PASS.
- `npm run verify:gates`: PASS.
- `npm run audit:docs -- --check`: PASS.

### Browser walk, 2026-12-15

Dev server on port 3009, preview host `pv-d22dbb5a3ea1-agent37-20777550-e33a-4bcd-a247-c8c8ddf50c5a.freebuff.site`.
Fresh workspace `Willow Walk Rabbitry`, one rabbit `Flint` (`NZR-501`, Buck), one Complete Archive
(.ZIP) export, then Flint saved as `Sold` and offloaded through the prompt, then the hub dialog
opened. Each screenshot is at 390 × 844 or 1280 × 900 as named in Part 1.

### Branch and chat

- Branch: `freebuff/d22dbb5a3ea1db88b1d9cc19`
- Landing commit: `31ab4995c`
- Merged `main` on 2026-12-15 also brought the cold-store export fix for finding 1 (state page
  `docs/agent/state/backup-cold-store-export-2026-12-15.md`); the export toasts keep that fix's
  unreadable-cold-store note beside the Downloads wording.
- Finding page updated: `docs/agent/findings/KEEPER_WALK_BACKUP_RESTORE_COLD_STORE_2026-12-15.md`
