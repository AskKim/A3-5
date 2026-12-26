SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 46 — airplane mode in the middle of a save (2026-12-26)

**Last-Edited Timestamp:** 2026-12-26

**Job:** idle-work shape 46, `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "Airplane mode in the middle of a save. Done when the file says which action loses what was typed, and whether the app admits the save failed." One page; docs only; no app code, copy, test, gate, budget, ceiling, prompt, workflow, `AGENTS.md` or live-site change.

**Base and build stamps:** `AskKim/A3-5` `main` at **`31eb0c8f3`** (fetched first). `npm run build` passed on that tree: entry **`assets/index-ByMXh7II.js`**, `builtAt` **`2026-12-26T14:42:54.928Z`**, `commit` `31eb0c8f`, `dev: false`. The browser walk ran on the **local Vite dev preview** (`npm run preview:restart`, port 3004), whose page header read **"dev build · uncommitted changes · repo 31eb0c8f3 · page 31eb0c8f"**, app version `0.1.0-alpha.4`.

**Browser and screen:** the chat's cloud preview browser (Chromium), phone viewport **390 × 844**. Fresh empty workspace `Airplane Walk 46`, species Rabbit; walked from Getting Started step 1 to 3 with `Add your first animal`.

**Network cut:** this browser has no true airplane mode. The cut was the **browser network-offline toggle** (`context.setOffline(true)`), not a phone's airplane mode. In each run the toggle was set **400 ms after pressing the save/export/import button** and stayed on through the result, then was turned off. A test-harness delay of 900 ms was put on the in-flight local storage write close (or on `File`/`Blob` `arrayBuffer` reads for backup exports) so the cut fell inside the action. No app source was edited. The app's own **Manual Offline Mode** switch was also tried; its result is in its own section below.

## PART 1 — FOR HUMANS

### Short answer and verdict

**Which action loses what was typed: none.** Every action that takes keeper text or a chosen file kept it, across the network cut. **0 silent-loss defects** were found.

**Does the app admit the save failed?** The app never had to admit a failed local save: the animal add, animal edit, care log, photo, JSON backup export and CSV import all finished locally and showed a success sentence that matched the stored data. The one action that failed under the browser offline cut was the **Complete Backup (.ZIP)** export; it did **not** claim success — it showed `Could not build the complete archive (.ZIP), so use Timestamped Full Backup (.JSON) instead.` and the JSON backup then succeeded offline.

### What was walked

| Action (keeper name) | Screen | What the keeper typed / chose | When the cut was made | What was lost | What was kept | Exact sentence the app showed | App admits failure or claims success? |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Add a new animal and save** (`Add Rabbit` → `Save Rabbit`) | Herd → `Add Rabbit` dialog → Herd | Animal Name `Airplane Doe`, Ear Number `AIR-1`, Sex `Doe` | Offline toggled 400 ms after pressing `Save Rabbit`, while the storage write close was held 900 ms; offline through the result | **Nothing** | One complete animal: Herd `Active (1)`, row `Airplane Doe` / `AIR-1` / `Doe · Active`; still there after reload | `Airplane Doe (AIR-1) saved.` | **Claims success**, and the row is really there |
| **Edit an existing animal and save** (`Edit` → `Save Rabbit`) | Animal profile `Airplane Doe` → `Edit Airplane Doe` dialog → profile | Animal Name changed from `Airplane Doe` to `Airplane Doe Edited` (later returned to `Airplane Doe`, then edited again to `Airplane Doe Edited`) | Offline toggled 400 ms after pressing `Save Rabbit`, while the storage write close was held 900 ms; offline through the result | **Nothing** | New name `Airplane Doe Edited` on the profile; the saved change survived reload | `Airplane Doe Edited (AIR-1) saved.` | **Claims success**, and the profile shows the new name |
| **Add a care log row and save** (`Log weight or care` → `Save Entry`) | Animal profile → `Weights & Care Journal` | Type `Journal Note`, Entry date `2026-12-26`, Short note `Ears checked, clear`, details `Care by Kim` | Offline toggled 400 ms after pressing `Save Entry`, while the storage write close was held 900 ms; offline through the result | **Nothing** | `Weights & Care Journal (1 entry)` with row `Ears checked, clear` / `Dec 26, 2026 · Journal Note · Care by Kim`; still there after reload | `Journal Note logged.` | **Claims success**, and the entry is really there |
| **Add a photo to an animal** (`+ Add Photos` file picker) | Animal profile → `Animal Photos` | Chosen file `airplane-photo.png` (1 × 1 PNG) | Offline toggled 400 ms after choosing the file, while the storage write close was held 900 ms; offline through the result | **Nothing** | `Animal Photos (1)`, `Stored footprint: 528 B`, `Cover Photo 1×1 · 528 B`; still there after reload | `Added 1 photo to Airplane Doe.` | **Claims success**, and the photo is really there |
| **Run a backup export** — Complete Backup (.ZIP) | Import / Export → System Backup | No typed text; pressed `Complete Backup (.ZIP)` | Offline toggled 400 ms after pressing the button; offline through the result | **Nothing typed**; no backup file was produced by this offline attempt | No file; Backup Status stayed `Off-device backup recommended` / `No copy saved off this device yet`. Online retry made `pedigree-archive-2026-12-26-095246.zip` and status `Protected & Current` | `Could not build the complete archive (.ZIP), so use Timestamped Full Backup (.JSON) instead.` | **Admits failure** — it does not claim the ZIP worked, and names the JSON fallback |
| **Run a backup export** — Timestamped Full Backup (.JSON) | Import / Export → System Backup | No typed text; pressed `Timestamped Full Backup (.JSON)` | Offline toggled 400 ms after pressing the button, while the file read was held 900 ms; offline through the result | **Nothing** | Download `pedigree-full-backup-2026-12-26-095316.json` (1 animal, 1 embedded photo); Backup Status recorded the JSON backup | `Saved pedigree-full-backup-2026-12-26-095316.json to your browser's Downloads folder (1 animals, 1 embedded photo).` | **Claims success**, and the download was delivered |
| **Run an import** (`Import from a file` 2B → `Merge 1 Animal Into This App`) | Import / Export → 2B · Other Platform Spreadsheets & JSON | Chosen file `shape46-import.csv` with row `Airplane Import`, `IMP-9`, `Doe`, `Rabbit`, note `Imported during offline walk` (1 row, 15-column starter shape) | Offline toggled 400 ms after pressing `Merge 1 Animal Into This App`, while the storage write close was held 900 ms; offline through the result | **Nothing** | `All Records` went from 1 to `2 animals`; animal `Airplane Import` (`IMP-9`) added; a pre-import Backup Copy was also recorded (`Backup Copy before Spreadsheet or backup file merge import`) | Hub line: `Import worked: 1 animal added from Spreadsheet or backup file.` Receipt: `Came in: 1 animal row from a 1-row file.` / `Already in your herd: 0 matched existing animals.` / `New animal added: 1.` / `Left out: 0 rows — every row had an animal name or ear tag.` | **Claims success**, and the second animal is really there |

**Note on Import Herd (.CSV) in 2A:** the 15-column starter-shaped file was first put in the 2A `Import Herd (.CSV)` input. The app refused it with `"shape46-import.csv" belongs in section 2B below if it is the 15-column starter template or another program's spreadsheet. Import Herd (.CSV) in 2A takes only the 41-column Herd export this app writes in 01 · System Backup. Nothing in your records was changed.` Then the same file was put in 2B where the walk above continued. This refusal was honest and changed no record.

### The app's own offline switch (Manual Offline Mode)

The app has its own switch: **Settings → Developer → Runtime & Sync → Connectivity Governor & Clock Causality → `Enable Manual Offline Mode`**. Turning it on showed `Status: Manual App Offline Mode`, the header button `Manual Offline — work saved here`, and the hub line `Manual Offline · …`; it also printed its own notice that it holds the app's own checks and that some network paths (for example a newer offline helper download) still use the network. It does **not** cut the browser's network.

How the result differs from the browser offline toggle:

| Action with Manual Offline Mode on | Exact sentence seen | Difference from the browser offline cut |
| --- | --- | --- |
| Add animal `Offline Switch Doe`, ear `OFF-1`, `Doe` | `Offline Switch Doe (OFF-1) saved on this device only. Not sent.` | The typed data is kept and the local save succeeds, but the message says it was saved on this device only and not sent instead of the plain `… saved.` seen under the browser offline toggle. Herd went to `Active (3)` (two earlier animals plus this one). |
| Complete Backup (.ZIP) | `Saved pedigree-archive-2026-12-26-095738.zip to your browser's Downloads folder (3 animals · 1 photo file · 5.5 KB).` | It **succeeded**. Manual Offline Mode leaves the browser network up, so the background worker file the dev preview fetches on first ZIP use could still load. Under the browser offline toggle the same button failed honestly with the ZIP error sentence above. |

### Defects

**No action silently lost what was typed.** No idle-shape defect is raised for silent data loss.

One honest failure was seen and is recorded plainly, not fixed: under the browser offline toggle the **dev preview**'s `Complete Backup (.ZIP)` button could not build the archive. The screen said `Could not build the complete archive (.ZIP), so use Timestamped Full Backup (.JSON) instead.` and no file was produced. The same button succeeded online and with Manual Offline Mode on, and the JSON backup succeeded with the browser offline toggle on. The app admitted the failure and named a fallback that worked. This was on the Vite dev preview, where the archive worker is fetched as a module on first use; whether a built or installed PWA (with its offline cache) has the same result was **not checked in this walk**. No app code was changed; the fix would be larger than a few lines in the walked save code and is left for a decision.

### Limits and what was not checked

- No true airplane mode, no phone, no installed PWA, no Firefox/Safari/WebView. The network cut was the browser's offline toggle.
- The in-flight window was widened by a 900 ms test-harness hold on local write close or file read; the cut always fell inside the action.
- The walk used the Vite dev preview at 390 × 844; the built `dist/` was not served for this walk.
- No screenshots. Files chosen for photo and import were synthetic test inputs in the page; no test files were left in the tracked tree.

## PART 2 — FOR AI / DEVELOPERS

- **Reset and seed:** fresh cloud preview profile; finished Getting Started with `Airplane Walk 46`, Rabbit, `Add your first animal` (empty workspace). Added `Airplane Doe` (`AIR-1`), edited the name, logged `Journal Note` / `Ears checked, clear` / `Care by Kim`, added `airplane-photo.png` via the hidden `input[type=file]`, exported backups and imported `shape46-import.csv` through the 2B `Choose files to import` file input.
- **Cut harness:** for save actions, `FileSystemFileHandle.prototype.createWritable` was wrapped so the returned writable's `close()` waits 900 ms before the real close. For backup exports, `File.prototype.arrayBuffer` and `Blob.prototype.arrayBuffer` waited 900 ms. `context.setOffline(true)` was called 400 ms after the button press and kept on through the result; `context.setOffline(false)` restored afterwards. No app source was changed.
- **Observed state after reload:** Herd `Active (3)` with `Airplane Doe Edited` (`AIR-1`), `Airplane Import` (`IMP-9`) and `Offline Switch Doe` (`OFF-1`); `Airplane Doe Edited` profile showed `Animal Photos (1)` (`Stored footprint: 528 B`, `Cover Photo 1×1 · 528 B`) and `Weights & Care Journal (1 entry)` (`Ears checked, clear` / `Dec 26, 2026 · Journal Note · Care by Kim`).
- **Source anchors:** animal add/edit notify `src/hooks/workspaceStore/useAnimalsCrud.ts:341-352`; local offline save sentence form in `src/app/localSaveNotice.ts:34-38`; Complete Backup ZIP failure sentence `src/components/hub/hubBackupArchiveActions.ts:140-146`; off-thread worker created on demand at `src/storage/offThreadWorkerClient.ts:152-154`; Manual Offline Mode button and notice `src/components/development/RuntimeSyncWorkspace.tsx:189-211`.
- **Docs only:** this page plus its index rows in `docs/README.md` and `docs/agent/LIVE_DOCS.txt`. No `src/`, `scripts/`, test, gate, budget, ceiling, prompt, workflow, `AGENTS.md`, deploy file or live-site change. No staging plan or claim opened.
