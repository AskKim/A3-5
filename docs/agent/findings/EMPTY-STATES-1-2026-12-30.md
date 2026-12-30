SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

**Last-Edited Timestamp:** 2026-12-30

# EMPTY-STATES-1 — Empty states a keeper can reach

## PART 1 — FOR HUMANS

Shape 4 finding page: every reachable empty state in the keeper build, worst first, with the exact words the keeper sees. The walk used the production keeper build (`npm run build`, commit `8ac9ec947`) served from `dist/`, with a fresh browser profile, one Rabbit species, no animals, and then one animal for the animal-profile states. Routes opened: `/`, `/dashboard/`, `/herd/`, `/breeding/`, `/tasks/`, `/bench/`, `/memo/`, `/pedigree/`, `/import-export/`, `/settings/`, and the Herd animal profile.

A screen is marked **fail** when the empty words do not say why the screen is empty and what to do next. A screen with no empty state at all says so, and names what the keeper sees instead.

## PART 2 — FOR AI / DEVELOPERS

**Build:** keeper `npm run build` at commit `8ac9ec947`, 2026-12-30.
**Mode:** fresh profile; Rabbit species; 0 animals; 0 breedings; 0 tasks; 0 photos. Animal profile checked on one active Rabbit.

### Findings — worst first

| # | Screen | Exact empty words | Why empty | Next step |
| --- | --- | --- | --- | --- |
| 1 | Herd → animal profile → Animal Photos (0) | `No photos yet. Use the button below to add photos of this rabbit.` | Says there are no photos. | **FAIL.** The `+ Add Photos` button is above this sentence, not below; the separate drop zone below says `Add 1 or multiple photos for Willow` / `Drop images or tap to browse · Resized & compressed (~85–150 KB / photo)`. The sentence also says `this rabbit` for every species. |
| 2 | Herd → animal profile → Lifetime Highlights | `No dated milestones recorded yet.` | Says no milestones exist. | **FAIL.** Names no next step and shows no control for adding one. |
| 3 | Import/Export → Export Subset (Breed / Selection) | `No animals match this breed.` | Says the selected breed has no animals. | **FAIL.** Does not name the way out: add an animal in Herd or change the breed (`Breed` shows `All breeds (0)`). No button or link sits beside the sentence. |
| 4 | Home → Week Ahead — Next 7 Days | `Nothing in the next 7 days. Expand for Next 14 Days.` | Says nothing is scheduled in the window. | **FAIL.** Offers only a wider window; no path to add a task or breeding from the panel, and no reason the window is empty. |
| 5 | Home with no species | No empty state reachable. | The app requires at least one species. On first run the Getting Started wizard shows `Choose your species` and `1 of 11 selected. At least one species is required.` After deleting the last records, the Dashboard shows the note `Note: Only empty species can be fully removed, and at least one species must remain in this app.` and its `Remove Empty Rabbit Species` button is disabled. The source fallback `No species yet; add one.` never renders. | **NOT REACHABLE.** Keeper sees the Getting Started wizard or the Dashboard note and disabled button instead. |
| 6 | Import/Export → Photos Folder Backup (0) | No empty state. Keeper sees the button `Photos Folder Backup (0) (.ZIP)` and no sentence beside it. | The count `(0)` is the only hint that no photos exist. | **FAIL.** No sentence explains why there is nothing to put in the photos archive or what to do; the keeper has to guess that a photo must be added in Herd first. |
| 7 | Import/Export → Imports | No empty state. Keeper sees the restore/import controls and instructions (`Merge (.JSON / .ZIP)`, `Restore / Replace (.JSON / .ZIP)`, `Replace Workspace (.SQLITE)`, `Import Herd (.CSV)`, `Choose files to import`) with no review list until a file is chosen. | No file staged yet is shown by absence of a preview, not by an empty-state sentence. | **NO EMPTY STATE.** The controls are all visible and usable; the keeper is not told that a file must be chosen to see a review. |

### Checked and passing (says why, says what next)

| Screen | Exact empty words | Verdict |
| --- | --- | --- |
| Home → empty herd card (with a species) | `Start your herd` / `Register your first animal` | Pass |
| Dashboard → species hub | `Rabbit Hub is Ready` / `No rabbit records are logged yet. Register your first buck or doe to start your own herd, or load a sample herd to look around.` with `Add Rabbit`, `Add sample data` | Pass |
| Dashboard → pairings block | `No rabbit pairings logged yet. Open Breeding Record to log the first pairing.` | Pass |
| Dashboard → Tasks block | `All rabbit tasks are caught up. Press Add Task above to add one.` | Pass |
| Herd → Active (0) | `No rabbit in your herd yet. Add the first one to start.` with `Add Rabbit` | Pass |
| Herd → Archived (0) | `No rabbit has been archived yet. Open a rabbit and press Move to Archived to keep its record here.` | Pass |
| Herd → no Retired filter | Herd Status offers only `Active (0)` and `Archived (0)`; `Retired` is a Herd Status flag on the animal form and stays under Active. The retired-herd surface is Import/Export → `Offloaded animals`. | Pass / no Retired view |
| Import/Export → Offloaded animals (0) | `No animals are offloaded yet. Open an animal, change its Herd Status to Sold or Deceased, and save; the app will offer to offload its photos and care logs.` | Pass |
| Breeding → pairing logger | `Nothing is registered in the Rabbit herd yet. Type a Buck and a Doe below — each name is added to the herd marked Needs Attention, so you can fill in its details later. You can also add animals first in Herd.` | Pass |
| Breeding → task preview | `To preview the tasks, pick a Buck and a Doe.` and `Pick both parents and the bred date to log this breeding.` | Pass |
| Breeding → Nestboxes Needed This Month | `No active breedings due in 2026-12.` and `Log a breeding above and set its bred date to see its due date and nestbox needs here.` with `Log a breeding` | Pass |
| Breeding → Breeding & Kindling Ledger (0) | `No rabbit breeding records yet. Use the pairing logger above to log the first one.` | Pass |
| Breeding → Breeding Calendar → selected day | `No rabbit breeding events or tasks are scheduled on this date. Pick another date, or log a pairing or add a task with a date to fill the day.` | Pass |
| Tasks → Open (0) | `No tasks yet — press Add Task above to add one.` | Pass |
| Tasks → Done (0) | `No tasks are ticked off yet. Add a task above, tick it off when it is done, and it will show here.` | Pass |
| Bench | `No rabbit records are ready for Bench yet` / `Use Add Rabbit to add your first rabbit.` with `Add Rabbit` | Pass |
| Memo Pad | `Nothing written in Rabbit Memo Pad yet. Start typing to add an entry.` | Pass |
| Pedigree | `Add a rabbit in the Herd tab to browse pedigrees.` with `Open Herd` | Pass |
| Animal profile → Sire | `No sire is recorded yet. One parent is missing — use Edit Details or Pedigree to add or link one.` | Pass |
| Animal profile → Dam | `No dam is recorded yet. One parent is missing — use Edit Details or Pedigree to add or link one.` | Pass |
| Animal profile → Breeding | `No breeding recorded for Willow yet. Use Start a breeding to log a pairing.` | Pass |
| Animal profile → Weights & Care Journal (0 entries) | `No care or weight entries yet. Use Log weight or care above to add the first entry.` | Pass |
| Import/Export → backup status header | `No copy saved off this device yet` and `Local Backup Copies stay in this browser. Press Complete Backup (.ZIP) below to download a complete .ZIP backup and keep a copy off this device.` | Pass |
| Import/Export → Local Backups (0) | `No local backups saved yet. Save a manual Backup Copy anytime or edit records to trigger automatic rolling & monthly Backup Copies.` | Pass |
| Import/Export → Exporters → Subject Animal | `No animals yet — add one in Herd first` and `Add or select an animal first.` | Pass |
| Settings → Calendar export | `No open task has a date yet, so add a date to a task in Tasks, then come back to export the calendar.` | Pass |

**Not treated as empty states:** footer status `No backup yet`; Settings storage stats `0 photos · 0 B`; 3-2-1 panel status lines `Not checked yet`, `Check Downloads folder`, `Not logged yet`; development diagnostic counters.
