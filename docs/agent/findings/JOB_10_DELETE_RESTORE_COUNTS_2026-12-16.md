SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Idle work job 10 — delete and restore: shown counts beside true counts, 2026-12-16

**Last-Edited Timestamp:** 2026-12-16

## PART 1 — FOR HUMANS

Idle job 10 of `docs/agent/state/IDLE_WORK.md` (now `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`): "Delete and restore at each step. Done when the
file shows the counts a keeper is shown beside the counts that are true."

**What was walked.** On a fresh Rabbit workspace `Job 10 Counts` seeded through the app's own
screens with **5 animals** (Cedar, Clover, Hazel, Juniper, Maple), **1 breeding** (Juniper × Maple,
which created **6 open chores**), **5 animal weights** and **1 care log** (a Weight Check on Maple,
8.5 lbs = 3,856 g), the keeper path was walked one step at a time at **390 × 844**:

1. delete one animal — Maple
2. delete a batch — Clover and Hazel
3. archive one animal — Cedar
4. restore one animal from the archive — Cedar
4b. restore the deleted Maple from the archived list
5. restore the baseline backup taken before the walk, through Hub → Imports → Restore / Replace
6. restore the safety snapshot that replace saved, through Hub → Local Backups
7. tick one chore off and press its `Undo` (the undo the app offers)

All actions were made with the app's own controls in the cloud browser tab. True counts were read
after each action from the app's stored SQLite file (`/db/pedigree_master.sqlite` in OPFS), copied
out and queried read-only with Node 24 `node:sqlite`.

**Build stamp beside the table.** Fresh `origin/main` at
`25648a09c6fec32d8eb6d5bb5a77f48e6e4c5a8e` (fetched 2026-12-16); keeper build (`npm run build`),
`dist/build.json` = `{"entry":"assets/index-DbhMS5WQ.js","appVersion":"0.1.0-alpha.3","builtAt":"2026-12-16T08:55:18.484Z","commit":"25648a09","dev":false}`.
Entry chunk `assets/index-DbhMS5WQ.js`, **379,555 B**, sha256 prefix **`07292ba854f6`**; the page
loaded that same chunk. Served by `vite preview` on port 3020 on the chat preview host, base `/`;
cloud browser tab, Chrome 158 on Windows (desktop user agent), viewport 390 × 844.

### The counts, side by side

Each row is one step walked. "Shown" is what the screen or its own toast told the keeper. "True" is
the stored SQLite count after the action. "Gap" says where they differ and by how much.

| Step (build `25648a09c` · `assets/index-DbhMS5WQ.js` · 379,555 B · `07292ba854f6`) | Keeper shown | True stored (SQLite) | Gap |
| --- | --- | --- | --- |
| 0. Seed baseline | Herd `Active (5)` / `Archived (0)`, `Bucks (2)` / `Does (3)`, `Viewing 1–5 of 5`; Rabbit Hub `5 (5 active)`, `Kindlings 1 active`, `Open Chores 6`; Home `Species 1 / Gestations 1 / Open Chores 6`; Tasks `6 open · 0 done.`; Maple `8 lb 8 oz`, `Weights & Care Journal (1 entry)`; Hub `All Records 5 animals · 1 breeding`, `1 species · 6 chores` | animals **5** (5 Active, 0 Archived); weighted animals **5** (Cedar 2,438 g, Clover 2,325 g, Hazel 2,240 g, Juniper 4,111 g, Maple 3,856 g); breedings **1**; care_logs **1**; tasks **6** (6 open, 0 done); photos **0** | None. Every shown number matches the stored row count. |
| 1. Delete Maple | Dialog: `Maple is gone for good. Changed with it: 1 breeding record, 1 weight or care log, 3 animals below it. Animals below it keep a parent marker. Backups: Hub → System Backup.`; toast: `Maple is gone for good. With it: 1 pairing, 1 care log. 6 open chores stay in Tasks, marked Archived. Kits keep a marker. Backups: Hub → System Backup.`; Herd `Active (4)` / `Archived (1)`, `Bucks (2)` / `Does (2)`, `Viewing 1–4 of 4`; Archived list has `Maple` `Unweighed`; profile `Weight Unweighed`, `Weights & Care Journal (0 entries)`, button `Restore to Active Herd` | animals **5** rows (4 Active, 1 stub row in Archived: Maple weight 0, notes ``, cage ``); weighted animals **4**; breedings **1** (row byte-identical to baseline); care_logs **0**; tasks **6** (6 open, 0 done; rows byte-identical to baseline); photos **0** | Herd Active 4 and Archived 1 match true 4 Active / 1 Archived, but the stored total stays **5** while the keeper is told the animal is "gone for good". The pairing did not go: breedings 1 → **1**, gap **1 row** against `With it: 1 pairing` / `1 breeding record`. Care log did go: 1 → 0. Chores stay 6/6 open; no archived field is stored on tasks, the `Archived` label is derived from the linked animal's archived flag. |
| 2. Batch delete Clover and Hazel | Selection bar `2 Rabbits selected`; buttons `Delete Selected` → `Confirm Delete (2)` (no question asked); toast `Clover and Hazel are gone for good. With them: none. Kits keep a marker. Backups: Hub → System Backup.`; Herd `Active (2)` / `Archived (3)`, `Bucks (2)` / `Does (0)`, `Viewing 1–2 of 2`; archived rows 3 (`Clover`, `Hazel`, `Maple`, all `Unweighed`) | animals **5** rows (2 Active: Cedar, Juniper; 3 stub rows in Archived: Clover, Hazel, Maple); weighted animals **2** (Cedar 2,438 g, Juniper 4,111 g); Clover 2,325 → **0** g, Hazel 2,240 → **0** g; breedings **1**; care_logs **0**; tasks **6** (6 open); photos **0** | Herd 2 Active / 3 Archived matches stored 2 / 3, but stored rows remain **5** while both are said to be "gone for good" (+2 archived, −2 active, net 0 rows). `With them: none` omits **2 animal weights** cleared (2,325 g and 2,240 g). No breedings, care logs, photos or tasks were attached to Clover or Hazel, so those stay 0 / 1 / 6 / 6. |
| 3. Archive Cedar | Toast `Moved 1 animal to Archived (retained for pedigrees).`; profile `CED-4 · Rabbit · Archived · Archived (Pedigree Retained)`, weight `5 lb 6 oz`; Herd `Active (1)` / `Archived (4)`, `Bucks (1)` / `Does (0)`, `Viewing 1–1 of 1`; archived list 4 rows | animals **5** rows (1 Active: Juniper; 4 Archived: Cedar, Clover, Hazel, Maple); weighted animals **2** (Cedar 2,438 g kept, Juniper 4,111 g); breedings **1**; care_logs **0**; tasks **6**; photos **0** | None. Cedar's weight, notes and cage are kept in the stored row. |
| 4. Restore Cedar from Archived | Toast `Restored 1 animal back to Active herd.`; profile `CED-4 · Rabbit · Active`, weight `5 lb 6 oz`; Herd after Back: `Active (2)` / `Archived (3)`, `Bucks (0)` / `Does (3)`, `Viewing 1–3 of 3` (status filter stayed Archived, so the 3 archived rows show) | animals **5** rows (2 Active: Cedar, Juniper; 3 Archived: Clover, Hazel, Maple); weighted animals **2** (Cedar 2,438 g, Juniper 4,111 g); breedings **1**; care_logs **0**; tasks **6**; photos **0** | None. Active 1 → 2 and Archived 4 → 3 match stored 2 / 3; Cedar's record is intact. |
| 4b. Restore deleted Maple from Archived | Toast `Restored 1 animal back to Active herd.`; profile `MAP-1 · Rabbit · Active`, `Weight Unweighed`, `Weights & Care Journal (0 entries)`; Herd `Active (3)` / `Archived (2)`, `Does (2)`, `Viewing 1–2 of 2` (Archived filter shows Clover, Hazel) | animals **5** rows (3 Active: Cedar, Juniper, Maple; 2 Archived: Clover, Hazel); Maple Active with weight **0**, notes ``, cage ``; weighted animals **2**; breedings **1**; care_logs **0**; tasks **6**; photos **0** | Row status matches Active 2 → 3 and Archived 3 → 2. The restored record is empty: before deletion Maple had 3,856 g and 1 care log; both stay gone (gap 3,856 g and 1 care log). SQLite has no `deleted_at` column, so the delete marker is not stored either. |
| 5. Restore baseline backup (JSON, Replace) | Preview: `Animals 5 (5 active / 0 arch)`, `Breedings / Chores 1 / 6`, `Current workspace (5 animals) → Incoming (5 animals, net +0). A safety backup of your current workspace is saved first.`; toasts `Restored 5 animals & 0 photos from JSON backup.` and `Restored JSON backup "baseline-backup.json".`; Herd `Active (5)` / `Archived (0)`, `Bucks (2)` / `Does (3)`, `Viewing 1–5 of 5`; Maple `8 lb 8 oz`, `Weights & Care Journal (1 entry)`; Hub `All Records 5 animals · 1 breeding`, `1 species · 6 chores`, `Local Backups 7 snapshots` (`4 saved locally · 3 rolling`) | animals **5** rows (all Active); weighted animals **5**; breedings **1**; care_logs **1**; tasks **6** (6 open); photos **0**. Backup file 15,932 B held 5 animals, 1 breeding, 6 tasks, 1 care log, 0 photos. New vault row: `Pre-Reset Safety · 12/16/2026, 4:07:29 AM · Local backup · v6 · 5 animals · 0 photos · 2.9 KB · Pre-JSON-replace safety snapshot` | All post-restore counts match. The preview's `Current workspace (5 animals)` matched the stored **total** (3 active + 2 archived) while Herd then showed `Active (3)` / `Archived (2)`: total correct, active split omitted. `net +0` is true of total rows (active rises 3 → 5). Safety-backup promise kept: the new vault row exists. |
| 6. Restore the safety snapshot (pre-replace) | Vault row `Pre-Reset Safety · 12/16/2026, 4:07:29 AM · Local backup · v6 · 5 animals · 0 photos · 2.9 KB · Pre-JSON-replace safety snapshot`; `Restore` then `Confirm Restore`; toast `Restored 5 animals & 0 photos from local backup.`; banner `Restored from a local snapshot`; Hub `All Records 5 animals · 1 breeding`, `1 species · 6 chores`, `Local Backups 8 snapshots` (`5 saved locally · 3 rolling`); Herd `Active (3)` / `Archived (2)`, `Bucks (2)` / `Does (1)`, `Viewing 1–3 of 3`, rows Cedar `5 lb 6 oz`, Juniper `9 lb 1 oz`, Maple `Unweighed`, `Active hides 2 archived.` | animals **5** rows (3 Active: Cedar, Juniper, Maple; 2 Archived: Clover, Hazel); weighted animals **2**; breedings **1**; care_logs **0**; tasks **6**; photos **0** | Herd 3 Active / 2 Archived matches stored 3 / 2. The toast `Restored 5 animals` matches all stored rows, not the Active herd: gap **2** archived rows against `Active (3)`. The snapshot restored the exact pre-replace state, including the empty Maple stub and the two stub rows in Archived. |
| 7. Tasks: complete one chore, then `Undo` | Before: `Tasks — Rabbit`, `6 open · 0 done.`; after tick: toast `Done: Palpation Check: Maple (× Juniper).`, header `5 open · 1 done.`, row `Completed` + `Undo`; after `Undo`: `6 open · 0 done.`, row open again, no toast | Before: tasks **6** (6 open, 0 done); after tick: tasks **6** rows, **5 open, 1 done**; after Undo: tasks **6** rows, **6 open, 0 done**; animals 5 (3 Active, 2 Archived), breedings 1, care_logs 0, photos 0 unchanged | None. The header counts match stored `completed` values at every point. |

### Where the shown count and the true count differ

1. **Delete one animal — 1 row difference against "gone".** The keeper is told `Maple is gone for
   good`, the Herd Active count drops 5 → 4 (true), Archived rises 0 → 1 (true), but the stored
   animal row count stays **5** by 1 row, and Archived lists Maple with a `Restore to Active Herd`
   button. The Herd numbers match the stored rows; the words "gone for good" do not.
2. **The pairing count goes the wrong way.** Both the dialog (`Changed with it: 1 breeding record`)
   and the toast (`With it: 1 pairing`) include a pairing in what the delete took. The stored
   `breedings` table keeps its 1 row, byte-identical to baseline, and Maple's stub still links to it.
   Gap: 1 breeding row not removed.
3. **Batch delete says `With them: none`, but two weights clear.** Clover's 2,325 g and Hazel's
   2,240 g become 0 g in the stored rows; the keeper is told only that Clover and Hazel are gone and
   nothing else went with them. Gap: 2 animal weights omitted from the sentence. Both rows also
   remain in the stored table (5 rows, Archived 3) and are listed in Archived.
4. **Restoring the deleted stub is a status restore, not a record restore.** `Restored 1 animal back
   to Active herd.` is true of the status counts (Active 2 → 3, Archived 3 → 2), and false if read
   as Maple returning: she returns as `Unweighed` with no notes, no cage and `Weights & Care Journal
   (0 entries)`; the 3,856 g and 1 care log stay gone. This also contradicts the delete dialog's
   `A deletion is permanent`.
5. **Restore sentences count all stored rows, not the active herd.** The safety restore toast says
   `Restored 5 animals & 0 photos from local backup.` while the Herd screen shows `Active (3)` /
   `Archived (2)`; the gap is **2 archived rows**. The preview says
   `Current workspace (5 animals)` while Active is 3. The replace restore from the baseline file
   did not show this gap because all 5 incoming animals were active; the same row-count wording is
   used.
6. **The SQLite delete marker is not stored.** `animals` has no `deleted_at` column (or any delete
   timestamp column). In the stored rows the deleted Maple is just `Archived` with zero weight and
   blank text fields; no stored column separates a deleted stub from a normal archive.
7. **Archive and restore of a real animal agree to the row.** Cedar archive and restore kept
   5 lb 6 oz (2,438 g), notes and cage, and all Herd counts matched stored rows. The safety backup
   was really saved before the replace, and restoring it restored that exact snapshot. Tasks
   complete and `Undo` matched stored `completed` flags.

### Sentences checked word for word

| Exact sentence (control) | What it says will happen | Numbers after the action | Verdict |
| --- | --- | --- | --- |
| Delete stage 1 usage rows (`Delete Maple`): `Breeding records: 1`, `Active pedigrees: 3`, `Archived pedigrees: 0`, `Care records: 1`, `Open chores: 6` | Before the delete: 1 breeding, 3 active descendants, 0 archived descendants, 1 care record, 6 open chores | Before: breedings 1; 3 active animals with `dam_id` = Maple (Cedar, Clover, Hazel); archived descendants 0; care_logs 1; open tasks 6 | True. Five counts match the stored rows. |
| Delete stage 2 (`Delete Maple`): `Delete Maple for good? … A deletion is permanent: the record, its photos, its weights and its care logs go. Its breeding history is cut down to a marker that keeps the name, the id and the registration number, so the offspring and the breeding rows still link to their parent. Open chores stay in Tasks, marked Archived.` | The record, photos, weights and care logs go; a small marker keeps links; chores stay 6 and are marked Archived | Photos 0 → 0; weight 3,856 → 0 g; care_logs 1 → 0; **animal rows 5 → 5** (Maple row stays, listed in Archived and restorable to Active); breedings 1 → 1; offspring dam links stay; tasks 6 → 6 (rows byte-identical; no archived field stored, label derived from the linked animal) | Partly false. Photos, weight and care log did go; the pairing stayed; the record did **not** go and is not permanent — the row stays and returns to Active as an empty animal. "Marked Archived" on chores is a display label derived from the archived animal, not a stored mark. |
| Delete notice dialog: `Maple is gone for good. Changed with it: 1 breeding record, 1 weight or care log, 3 animals below it. Animals below it keep a parent marker. Backups: Hub → System Backup.` | 1 breeding record, 1 care log, 3 animals below; gone for good | 3 descendants true; 1 care log removed true; breeding row still 1 (not removed); stored animals still 5; 3 offspring still link to Maple's id | "Gone for good" is false by the stored row and the Archived list. "Changed with it: 1 breeding record" is true only as a reference; the row was not removed. 3 descendants, 1 care log and the parent marker are true. |
| Delete toast: `Maple is gone for good. With it: 1 pairing, 1 care log. 6 open chores stay in Tasks, marked Archived. Kits keep a marker. Backups: Hub → System Backup.` | 1 pairing and 1 care log go; 6 open chores stay and are marked Archived; kits keep a marker | Pairing stays 1; care log 1 → 0; tasks 6/6 open; 3 offspring links stay; animal rows stay 5 | "With it: 1 pairing" is contradicted — breedings stays 1. "Gone for good" is contradicted by the stored row and Archived list. Care log removed, 6 open chores kept, kits' links kept are true. "Marked Archived" is only the derived linked-animal label. |
| Batch delete toast: `Clover and Hazel are gone for good. With them: none. Kits keep a marker. Backups: Hub → System Backup.` | Both gone for good; nothing else went with them | Stored rows stay 5 and both appear in Archived (Archived 1 → 3); both weights 2,325 g and 2,240 g → 0; breedings 1, care_logs 0, photos 0, tasks 6 unchanged; Clover and Hazel have no kits recorded | "Gone for good" is contradicted by the stored rows and the Archived list. `none` is contradicted if it speaks about the records: 2 weights clear. No pairing, care log or photo was attached, so those "none" counts are true. No confirmation question was asked (only `Delete Selected` → `Confirm Delete (2)`). |
| Archive toast: `Moved 1 animal to Archived (retained for pedigrees).` | 1 animal moves to Archived, record kept | Archived 3 → 4; stored rows 5; Cedar's weight 2,438 g, notes and cage kept | True. |
| Restore-from-Archived toast (Cedar): `Restored 1 animal back to Active herd.` | 1 animal returns to Active | Active 1 → 2; Archived 4 → 3; stored 5; Cedar's weight/notes/cage intact | True. |
| Restore-from-Archived toast (deleted Maple): `Restored 1 animal back to Active herd.` | 1 animal returns to Active | Active 2 → 3; Archived 3 → 2; stored 5; Maple Active with weight 0, notes ``, cage ``, care logs 0 | True for row status; false for the animal's record. The same sentence is used for a real Archived restore and an empty deleted stub. |
| Replace preview: `Job 10 Counts · Mode: Replace Current App Data`; `Animals 5 (5 active / 0 arch)`; `Breedings / Chores 1 / 6`; `Current workspace (5 animals) → Incoming (5 animals, net +0). A safety backup of your current workspace is saved first.` | Incoming file 5 active animals, 1 breeding, 6 chores; current 5 animals; net +0; safety backup saved first | Incoming baseline file: 5 animals all Active, 1 breeding, 6 tasks, 1 care log, 0 photos. Current stored total 5 (3 Active, 2 Archived) → 5; net +0. Vault gains `Pre-Reset Safety · … · 5 animals · 0 photos · 2.9 KB · Pre-JSON-replace safety snapshot` (Local Backups 6 → 7 snapshots) | Counts true for all rows and the backup promise was kept. `Current workspace (5 animals)` is the stored total (Active 3 + Archived 2), not the Active herd the keeper sees. |
| Replace toasts: `Restored 5 animals & 0 photos from JSON backup.` and `Restored JSON backup "baseline-backup.json".` | 5 animals and 0 photos restored | Herd `Active (5)` / `Archived (0)`; stored 5 animals (all Active), 5 weighted, 1 breeding, 1 care_log, 6 tasks, 0 photos; Maple journal back to 1 entry, `8 lb 8 oz` | True (the file had 0 archived rows, so row total = active count here). |
| Safety restore vault row and toast: `Local backup · v6 · 5 animals · 0 photos · 2.9 KB · Pre-JSON-replace safety snapshot`; `Restored 5 animals & 0 photos from local backup.` | 5 animals and 0 photos restored from the pre-replace snapshot | Stored 5 rows = 3 Active + 2 Archived; weighted 2; care_logs 0; breedings 1; tasks 6; photos 0; Herd `Active (3)` / `Archived (2)` | True of all rows; gap **2** against the Active herd shown. The snapshot restored the empty Maple Active and the two stub rows in Archived exactly as stored before the replace. |
| Tasks complete toast: `Done: Palpation Check: Maple (× Juniper).`; `Undo` button | One chore is marked done; Undo reverses it | Tasks 6 total: after tick 5 open / 1 done; after Undo 6 open / 0 done | True. No toast appears after Undo; the header returns to `6 open · 0 done.` |

### What was not proven / left open

- **Single species, single seed.** Only Rabbit was walked, in one workspace (`Job 10 Counts`), with
  5 animals, 1 breeding, 6 chores, 1 care log and 0 photos. The carry of restore counts across
  species and archived rows is from the earlier A10 store-hook page (`DEL-COUNT-3`); here the gap
  was seen on archived rows inside one species (`Restored 5 animals` vs `Active (3)`). No photo
  existed to test a photo delete or restore count.
- **No post-delete JSON export/replace run in this walk.** The safety snapshot taken after the
  deletes was restored and kept the stubs and empty Maple (the `DEL-COUNT-4` shape), but a fresh
  JSON export of the post-delete workspace was not downloaded and replace-restored in this chat.
- **No full reload after a delete.** `deletedAtIso` is absent from the SQLite schema (`animals` has
  no delete-timestamp column), so the marker cannot survive storage; the walk did not additionally
  reload the page after Step 1 to watch the label change.
- **Other recovery doors not pressed.** The startup `Browser Storage Cleared — Restore Your Herd?`
  dialog, cold-store/offload restore, and a dead-tab restore were not part of this walk. The safety
  restore tested here is the Hub `Pre-Reset Safety` snapshot, plus Tasks `Undo`.
- The cloud browser is desktop Chrome 158 on Windows at 390 × 844 (not a phone, no touch
  emulation), and no 1280 pass was made.

### Screenshot files

All under `docs/agent/state/job-10-delete-restore-counts-2026-12-16/`, viewport captures at
390 × 844, **37 PNGs**:

- Seed and baseline: `00-after-onboarding-390.png`, `01-import-staged-390.png`,
  `02-after-import-390.png`, `03-baseline-herd-390.png`, `04-baseline-maple-390.png`,
  `05-weigh-in-saved-390.png`, `06-breeding-logged-390.png`, `07-baseline-home-390.png`,
  `08-baseline-rabbit-hub-390.png`, `09-baseline-hub-390.png`.
- Step 1 — delete Maple: `10-delete-maple-usage-390.png`, `11-delete-maple-confirm-390.png`,
  `12-delete-maple-notice-390.png`, `13-after-delete-one-herd-390.png`,
  `14-after-delete-one-archived-list-390.png`, `15-deleted-maple-stub-profile-390.png`.
- Step 2 — batch delete Clover and Hazel: `16-batch-two-selected-390.png`,
  `17-batch-confirm-armed-390.png`, `18-after-batch-delete-herd-390.png`.
- Step 3 — archive Cedar: `19-after-archive-cedar-profile-390.png`,
  `20-after-archive-cedar-herd-390.png`.
- Step 4 — restore Cedar and then deleted Maple: `21-archived-list-before-restore-390.png`,
  `22-after-restore-cedar-profile-390.png`, `23-after-restore-cedar-herd-390.png`,
  `24-after-restore-deleted-maple-profile-390.png`,
  `25-after-restore-deleted-maple-herd-390.png`.
- Step 5 — restore baseline JSON: `26-hub-before-restore-390.png`,
  `27-restore-preview-390.png`, `28-after-replace-restore-hub-390.png`,
  `29-after-json-restore-herd-390.png`, `30-after-json-restore-maple-390.png`.
- Step 6 — restore safety snapshot: `31-safety-restore-armed-390.png`,
  `32-after-safety-restore-hub-390.png`, `33-after-safety-restore-herd-390.png`.
- Step 7 — Tasks complete and Undo: `34-tasks-before-undo-390.png`,
  `35-task-completed-with-undo-390.png`, `36-task-undone-390.png`.

## PART 2 — FOR AI / DEVELOPERS

- **Base and build:** fresh `origin/main` `25648a09c6fec32d8eb6d5bb5a77f48e6e4c5a8e` (fetched
  2026-12-16); `npm run build` -> `dist/build.json`
  `{"entry":"assets/index-DbhMS5WQ.js","appVersion":"0.1.0-alpha.3","builtAt":"2026-12-16T08:55:18.484Z","commit":"25648a09","dev":false}`;
  entry 379,555 B, sha256 prefix `07292ba854f6`; page script tag loaded
  `/assets/index-DbhMS5WQ.js`. `PREVIEW_ALLOWED_HOSTS` set to the chat preview host; `vite preview`
  on port 3020; `preview_playwright` with `page.setViewportSize({width:390,height:844})` in each
  script; Chrome 158 on Windows user agent.
- **Seed chain (all app controls, base `/`):** fresh empty Rabbit workspace `Job 10 Counts` via
  Getting Started; Hub native merge of `docs/fixtures/import-samples/willow-lane-rabbits.csv` (5
  animals, 5 weights, 6 parent links); Maple `Log Weight / Care` with 8.5 lbs -> animal weight
  3,856 g and 1 care log; one `Log Rabbit Breeding` Juniper × Maple -> 1 breeding plus 6 cascaded
  open chores; Hub → `Timestamped Full Backup (.JSON)` -> `baseline-backup.json` (15,932 B;
  suggested name `pedigree-full-backup-2026-12-16-040245.json`; toast
  `Saved … (5 animals, 0 embedded photos).`).
- **True-count method:** after each step, from the page read
  `/db/pedigree_master.sqlite` in OPFS (handles `db` → `pedigree_master.sqlite`), save a copy to
  `/tmp/job10/<step>.sqlite`, and query with Node `node:sqlite` `DatabaseSync(..., {readOnly:true})`.
  Files: `baseline`, `step1`, `step2`, `step3`, `step4`, `step4b`, `step5`, `step6`,
  `step7-done`, `step7-undone`. Counts: `animals` (group `status`, `archived`, `weight_grams > 0`),
  `breedings`, `care_logs`, `workspace_tasks` (`completed`), `animal_photos`.
- **Schema facts observed:** `animals` columns have **no** `deleted_at` / delete-timestamp column;
  `workspace_tasks` has no archived column. Baseline and Step 1 `workspace_tasks` rows are
  byte-identical; baseline and Step 1 `breedings` rows are byte-identical (1 row, `id`
  `922ab227-4540-4b5d-8479-e054b5da2047`, sire Juniper, dam Maple, `Bred`, due 2027-01-16, notes
  `Job 10 seed pairing`). `buildAnimalStub` clears `weight_grams`, `notes`, `cage_location`,
  breeder/owner etc. on the stored row but `deletedAtIso` has no SQLite column to persist.
- **Sentence sources (read only; nothing changed):**
  `src/components/animalEditor/DeleteAnimalDialog.tsx` (two-stage delete + usage counts),
  `src/hooks/workspaceStore/useAnimalsCrud.ts` (`archiveAnimalsAction`,
  `describeDeletedAnimals`, `deleteAnimalsBatchAction`), `src/components/herd/HerdBulkActionBar.tsx`
  (`Delete Selected` / `Confirm Delete (N)`, no prompt),
  `src/hooks/workspaceStore/collectionBackupImportActions.ts` (`Restored N animals & M photos from
  JSON backup.`), `src/components/hub/HubImportsPanel.tsx` (Pre-Restore Inspector / Replace Impact
  Summary), `src/hooks/workspaceStore/useOpfsVaultActions.ts` (vault restore toast),
  `src/domain/models/helpers.ts` `linkedAnimalStatusLabel` (derived `Archived` task label),
  `src/components/TasksScreen.tsx` (`Undo`, `Done: <title>.`). `Preview` proof was taken from the
  live panel text before `Confirm & Replace App Data`; vault restore used the row's `Restore` →
  `Confirm Restore`.
- **Relation to A10 (`AskKim/buffy` `audits/DELETE_RESTORE_COUNTS_2026-12-14.md`):** that page measured the
  store hook over the in-memory adapter on `bc253bca1`. Today's keeper browser/SQLite walk sees the
  same four shapes:
  - **DEL-COUNT-1** still present: delete keeps the stored row (5 rows before and after), increments
    Archived (0 -> 1; batch 1 -> 3) and lists the deleted names in Archived.
  - **DEL-COUNT-2** still present: `Restore to Active Herd` on the deleted row returns an Active row
    with weight 0, notes/cage cleared and 0 care logs, while the toast says `Restored 1 animal back
    to Active herd.` On SQLite the marker flag `deletedAtIso` is not persisted (no column), unlike
    the in-memory A10 run where the marker property remained on the Active row.
  - **DEL-COUNT-3** confirmed in a single-species case: restored counts name stored rows
    (`Restored 5 animals` on the safety snapshot) while the Herd screen shows `Active (3)` /
    `Archived (2)`; preview `Current workspace (5 animals)` similarly hid the 3 active / 2 archived
    split. The baseline replace happened to have 0 archived rows in the file, so its toast matched
    active (5).
  - **DEL-COUNT-4** adjacent only: the pre-replace safety snapshot was taken after deletes and its
    restore kept the 2 stub rows in Archived and empty Maple Active; no new post-delete JSON export was
    made and replace-restored in this chat.
- **Tasks Undo:** completing `Palpation Check: Maple (× Juniper)` showed toast
  `Done: Palpation Check: Maple (× Juniper).`, header `5 open · 1 done.`, row `Completed` +
  `Undo` (`aria-label="Undo Palpation Check: Maple (× Juniper)"`); stored `workspace_tasks` went
  from 6 rows / 0 completed to 6 rows / 1 completed, then back to 6 rows / 0 completed after
  `Undo`. No toast appeared after Undo.
- **Change set:** docs and screenshots only — this findings page,
  `docs/agent/state/job-10-delete-restore-counts-2026-12-16.md`, 37 PNGs under
  `docs/agent/state/job-10-delete-restore-counts-2026-12-16/`, two `docs/README.md` rows, and one
  wire entry. No source, test, copy, prompt, scorecard, deploy, budget, ceiling, gate, decision,
  keep-off or `AskKim/Pedigree` file changed.
- **Checks and landing:** docs-only change; `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `npm run verify:wire`, `npm run verify:wire-index`, `npm run verify:landing-tree` and `npm run verify:gates` PASS on the branch and on the merged tree. `origin/main` at walk base `25648a09c` was green (all GitHub check runs `completed` / `success`: CI run `49757750510`, Deploy run `49757753139`, Guardrails run `49757750500`, Preflight run `49757750441`, CodeQL run `49757750891`). The first queue (`queue-1797413019972-03eab38`) was quarantined by Merge Train run `49763327641` for `conflict in docs/README.md, docs/agent/team/wire/INDEX.md, docs/agent/team/wire/bo.md` after `origin/main` advanced to `11d57db23`. Both sides were kept in `docs/README.md` and `docs/agent/team/wire/bo.md`, the index was rebuilt with `npm run wire:index`, `origin/main` was merged (including `c865f7b4c`), and the branch was queued again once after a fresh fetch and green check-runs on the then-current tip.

### What needs a decision from Bo or Kim

- Whether the delete-stub behaviour (`DEL-COUNT-1` / `DEL-COUNT-2`) becomes a Tier B fix: should
  the stored stub leave the Archived list and Herd counts, and should `Restore to Active Herd`
  refuse it or state that it returns an empty record? The SQLite schema has no delete-marker column,
  so a code fix would also need to decide where the marker is stored (schema field or another
  indicator).
- Wording for restore counts (`DEL-COUNT-3`): should preview and toast say `5 records (3 active,
  2 archived)` / `5 animals, 3 active` instead of `5 animals`, or state that the number covers all
  stored rows across species?
- Wording for delete and batch delete: should `gone for good` / `A deletion is permanent` change if
  the stub stays and is restorable; should `With them: none` name cleared weights; and should
  `With it: 1 pairing` be corrected while the breeding row stays 1?
