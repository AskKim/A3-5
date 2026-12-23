SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Airplane-mode mid-save walk — Animal, Import, Backup Copy, Download Database (2026-12-23)

**Last-Edited Timestamp:** 2026-12-23

**Job:** look job, `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` shape 46: "Airplane mode in the middle of a save. Done when the file says which action loses what was typed, and whether the app admits the save failed." No work order opened; no plan claimed. Docs only: no app code, copy, test, gate, ceiling, prompt, `AGENTS.md` or `AskKim/Pedigree` change.

**Base:** `AskKim/A3-5` `d8c8cd3bc6dba3d5c05edc5842f6db3884c8fa9` (`d8c8cd3bc`), keeper build `npm run build` on that tree. `dist/build.json`: entry `assets/index-BjR2dg1Q.js`, 378,759 B = 369.88 KiB; `appVersion 0.1.0-alpha.4`, `builtAt 2026-12-23T10:44:13.825Z`, `commit d8c8cd3b`, `dev false`; PWA precache 126 entries / 4,764,593 B = 4,652.92 KiB; base `/`.

**Merge timing:** the walk ran before the merge. It ran on `d8c8cd3bc` before merging the later `origin/main` (`b92e3ab14`) and before the landing merge.

**Browser and server:** the chat's cloud preview browser (Chromium, Chrome 158 user agent), viewport 1024 × 659, fresh empty workspace `Airplane Walk Farm`, Rabbit. `python3 -m http.server 3002 --bind 0.0.0.0 --directory dist` served the built `dist/` through the chat preview host. Not a phone, installed PWA, Firefox, Safari or WebView.

## PART 1 — FOR HUMANS

**Short answer: no action lost what was typed, and no save failed. All four actions finished locally while the network was cut mid-save, the typed or chosen data stayed, and the app claimed success — and each success was true.** No half row and no half file were left. The app never had to admit a failed save because none failed.

### What was walked

| Action (keeper name) | What was typed / chosen | When the network was cut | Screen after and exact words | Typed text kept? | Half row / half file? | App says failed or claims success? |
| --- | --- | --- | --- | --- | --- | --- |
| **Animal** (`Add Rabbit` → `Save Rabbit`) | Animal Name `Airplane Doe`, Ear Number `AIR-1`, Doe | Offline switch set 426 ms after pressing `Save Rabbit`, while the database file write was held open for 900 ms; offline stayed on through the result | Herd screen. Dialog closed. Status: `Airplane Doe (AIR-1) saved.` Herd shows `Active (1)` and the row `Airplane Doe` / `AIR-1` / `Doe · Active` | **Yes** — saved, not lost | **None** — one complete animal row | **Claims success** (`Airplane Doe (AIR-1) saved.`); the row is really there |
| **Import** (`Import Herd (.CSV)` → `Merge 1 Animal Into This App`) | File `f62-import.csv` with row Rabbit, Ear Number `IMP-9`, Name `Airplane Import`, Doe | Offline switch set 438 ms after pressing the merge button, while the database file write was held open for 900 ms; offline stayed on through the result | Import/Export screen. Top status: `Herd (.CSV) import complete: 1 new animal (0 parent links), 0 weights saved on the animals, 0 breedings, 0 care journal entries.` Hub line: `Import worked: 1 animal added from Herd (.CSV).` Receipt: `New animal added: 1.` Counts: `All Records 2 animals · 0 breedings` | **Yes** — the chosen file's row was saved as `Airplane Import` (`IMP-9`); no re-pick or re-typing needed | **None** — one complete animal row; no leftover file row | **Claims success** (`Herd (.CSV) import complete: 1 new animal …`); the second animal is really there |
| **Backup Copy** (`Save a backup` on the Herd banner, and `Save Local Backup Now` in Local Backups) | Hub note `Airplane note text` in `Optional Backup Copy note` (the Herd banner button takes no text) | Herd banner: offline switch set 451 ms after pressing `Save a backup`, while the backup write close was held 900 ms. Hub: offline switch set 388 ms after pressing `Save Local Backup Now`, same 900 ms hold | Herd banner: status `Saved Backup Copy (2 animals, 0 photos · 2.1 KB).`; new `/backups/manual-vault-202612231048445-2aa441.vault.zip` appeared; the banner cleared. Hub: status `Saved Backup Copy (2 animals, 0 photos · 2.2 KB).`; the note input cleared; a second manual vault ZIP appeared and the note text is in the backup list | **Yes** — the Hub note was saved with the Backup Copy; no typed note was lost | **None** — complete vault ZIP files; no 0-byte or `.crswap` leftover | **Claims success** (`Saved Backup Copy (2 animals, 0 photos · 2.1 KB).` / `… 2.2 KB).`); the Backup Copy files really exist |
| **Download Database** (`Download Database` raw `.SQLITE`) | Nothing typed | Offline switch set 450 ms after pressing `Download Database`, while the database file read was held 900 ms | Import/Export screen. Status: `Saved raw SQLite database to your browser's Downloads folder (pedigree-2026-12-23-054914.sqlite).` Backup Status updated to `Workspace data backed up externally` / `Last backup: Dec 23, 2026, 5:49 AM (.SQLITE)` | **Yes** — no typed text exists for this action; the export still ran | **None** — the saved blob was 323,584 B and began `SQLite format 3`; the button returned from `Preparing Database...` to `Download Database` | **Claims success** (`Saved raw SQLite database to your browser's Downloads folder …`); the file is a complete SQLite database |

**How the cut was timed (test harness only, not app code):** for Animal, Import and Backup Copy the page temporarily delayed the OPFS writable `close()` by 900 ms; for Download Database it delayed `File.prototype.arrayBuffer()` by 900 ms. The network was set offline with the browser's offline switch while the write or read was still in flight, and stayed offline until the result text was read. No app source was edited. Each action made 0 failed network requests because none tried the network.

### Defects

**None observed.** Every tested save completed on this device, kept what was typed or chosen, and showed a success message that matched the stored data. There is no action in this walk that loses typed text, and no save failed silently or falsely claimed success.

For reference, these are the exact success words seen, the screen they sit on, and the file and line that produce them:

| Screen | Exact words seen | Produced at |
| --- | --- | --- |
| Herd, status toast after `Save Rabbit` | `Airplane Doe (AIR-1) saved.` | `src/hooks/workspaceStore/useAnimalsCrud.ts:339` |
| Import/Export, top status after `Merge 1 Animal Into This App` | `Herd (.CSV) import complete: 1 new animal (0 parent links), 0 weights saved on the animals, 0 breedings, 0 care journal entries.` | `src/domain/syncAndExports.ts:473` |
| Import/Export, Hub import line | `Import worked: 1 animal added from Herd (.CSV).` | `src/components/hub/HubImportsPanel.tsx:151` |
| Herd, status toast after `Save a backup` | `Saved Backup Copy (2 animals, 0 photos · 2.1 KB).` | `src/hooks/workspaceStore/useOpfsVaultActions.ts:150` |
| Import/Export, status toast after `Save Local Backup Now` | `Saved Backup Copy (2 animals, 0 photos · 2.2 KB).` | `src/hooks/workspaceStore/useOpfsVaultActions.ts:150` |
| Import/Export, status after `Download Database` | `Saved raw SQLite database to your browser's Downloads folder (pedigree-2026-12-23-054914.sqlite).` | `src/components/hub/useHubBackupActions.ts:522` |
| Import/Export, busy button label while exporting | `Preparing Database...` | `src/components/hub/HubBackupPanel.tsx:480` |
| Herd, banner button label | `Save a backup` (busy: `Saving...`) | `src/App.tsx:1290-1291` |

The app does carry failure wording for these paths, but none of it appeared because no save failed: `src/components/AnimalEditorModal.tsx:1073` and `:1080` for a refused save, `src/hooks/workspaceStore/useOpfsVaultActions.ts:139-147` for a refused Backup Copy (reported through `reportPersistenceFailure`, fixed in `b9d9060d3` on this tree), and `src/components/hub/useHubBackupActions.ts:526` for a refused database export.

### Done-when verdict

**Shape 46: MET.** The file says plainly: **none** of the three keeper-named actions — **Animal**, **Backup Copy**, **Download Database** — or the import loses what was typed when airplane mode/offline is switched on mid-save. None of them failed, so the app never had to admit a failed save; each one claimed success and the stored row or file confirmed it.

### Limits

- One desktop cloud browser (Chromium 158) at 1024 × 659; no phone width, installed PWA, Firefox, Safari or Android WebView.
- The network cut was the browser's offline switch, not a real phone's airplane mode or OS network kill.
- The mid-save window was made long enough to cut reliably by temporarily holding an OPFS write or file read 900 ms in the page; this is a harness delay, not normal save timing. The cut was always inside an in-flight local save.
- Because every one of these actions is local-first and used no network, the walk did not reach a save-failure path. The failure wording above was read from source only, not triggered.
- No screenshots were taken for this walk.

## PART 2 — FOR AI / DEVELOPERS

- **Reset and seed:** fresh cloud preview profile; finished Getting Started with `Airplane Walk Farm`, Rabbit, empty workspace; added `Airplane Doe` (`AIR-1`) through `Add Rabbit` → `Save Rabbit`; exported the one-animal Herd CSV through `Herd (.CSV)` by hooking `URL.createObjectURL` to read the blob, changed its row to `IMP-9, Airplane Import`, and re-imported it through the 2A `.csv` input (`Import Herd (.CSV)`).
- **Cut harness:** `FileSystemFileHandle.prototype.createWritable` wrapped so the returned writable's `close()` waits 900 ms before the real close (Animal, Import, Backup Copy); `File.prototype.arrayBuffer` wrapped with a 900 ms delay (Download Database). Playwright `context.setOffline(true)` was called 388–451 ms after the button press and stayed on through the result; `context.setOffline(false)` was restored after reading state. No app code changed.
- **Observed state:** Animal: `Active (1)`, row `Airplane Doe` / `AIR-1` / `Doe · Active`; Import: `All Records 2 animals`, row `Airplane Import` / `IMP-9`; Backup Copy: OPFS `/backups` went from `vault-index.json` + monthly ZIP to plus `manual-vault-202612231048445-2aa441.vault.zip`, then plus the second manual ZIP with note `Airplane note text`; Download Database: captured blob 323,584 B beginning `SQLite format 3` and status line quoted above. 0 failed requests, 0 console or page errors reported by the page during the runs.
- **Source anchors:** Animal save notify `src/hooks/workspaceStore/useAnimalsCrud.ts:339`; import platform complete sentence `src/domain/syncAndExports.ts:473`; Hub import line `src/components/hub/HubImportsPanel.tsx:151`; Backup Copy success `src/hooks/workspaceStore/useOpfsVaultActions.ts:150`, refusal report `:139-147`; Download Database busy label `src/components/hub/HubBackupPanel.tsx:480`, success `src/components/hub/useHubBackupActions.ts:522`, catch `:526`; Herd banner `Save a backup` label `src/App.tsx:1290-1291`.
- **Index note:** the brief named `docs/agent/state/INDEX.md`, which does not exist in this repo; the repo's state-page index rows are in `docs/README.md`, `docs/agent/README.md` and `docs/agent/LIVE_DOCS.txt`, and the chat row is in `docs/agent/team/wire/chats.md` with `docs/agent/team/wire/INDEX.md` regenerated by `npm run wire:index`.
- **Docs only:** this page, its three docs index rows, and the chats wire entry. No `src/` or `scripts/` file changed by this walk.
