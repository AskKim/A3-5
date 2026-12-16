SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Delete and restore: does a deleted animal come back whole? — 2026-12-16

**Last-Edited Timestamp:** 2026-12-16
**Branch:** `findings/delete-restore-whole-2026-12-16`
**Base:** fresh `origin/main` at `bf15e7007c...` (fetched 2026-12-16)
**Screenshots:** [`../../screenshots/delete-restore-whole-2026-12-16/`](../../screenshots/delete-restore-whole-2026-12-16/)

## PART 1 — FOR HUMANS

**Short answer: no.** On the fresh keeper build of `origin/main` at `bf15e7007`, a deleted animal
does **not** come back whole after `Restore to Active Herd`. The row returns to the Active herd, but
its weight, weight entry, care logs and notes stay gone. The current screens and wording themselves
say so.

Walked on the keeper build at **390 × 844** and **1280 × 900** in a three-animal Rabbit workspace:

- **Willow Whole** — `WW-1` — the animal created with every item a keeper would attach.
- **Alder Sire** — `AS-1` — the buck used for the breeding record.
- **Birch Kit** — `BK-1` — Willow's recorded kit (one animal below her).

### What Willow had before Delete

| Field | Exact value before Delete |
| --- | --- |
| Name | `Willow Whole` |
| Ear tag | `WW-1` |
| Sex | `Doe` (stored `Female`) |
| Breed | `New Zealand Red` |
| Date of birth | `Mar 15, 2024` (stored `2024-03-15`) |
| Notes | `Friendly doe. Prefers willow leaves; check nest box each morning.` |
| Recorded weight | `7.8 lbs` (stored `3538` g; initially saved at `7.5 lbs`, then a `Weight Check` entry recorded `7.8 lbs`) |
| Weight entry | `Routine weigh-in` — `7.8 lbs` — `Dec 16, 2026 · Weight Check · Healthy; steady gain.` |
| Care log entry | `Wellness check` — `Dec 16, 2026 · Health / Vet · Clear eyes, good appetite.` |
| Journal shown | `Weights & Care Journal (2 entries)` |
| Breeding record | `Willow Whole × Alder Sire` — `Bred` — `Bred Dec 16, 2026 · Due Jan 16, 2027 · Kindling: not yet`; notes `Whole-record pairing note.` |
| Open chores (6) | `Palpation Check: Willow Whole (× Alder Sire)` (Dec 30, 2026); `Place Nestbox: Willow Whole (× Alder Sire)` (Jan 13, 2027); `Expected Kindling Check & Kit Count: Willow Whole (× Alder Sire)` (Jan 16, 2027); `Remove & Clean Nestbox: Willow Whole (× Alder Sire)` (Feb 6, 2027); `Rebreed Readiness Check: Willow Whole` (Feb 13, 2027); `Wean Kits: Willow Whole (× Alder Sire)` (Feb 27, 2027) |
| Animal below Willow | `Recorded Kits (1): Birch Kit (BK-1)` — Birch's profile reads `Sire (Buck) Alder Sire (AS-1)` and `Dam (Doe) Willow Whole (WW-1)` |
| Owner | `Whole Record Walk` |
| Photos | `Animal Photos (0)` — none were added, so photo clearing was not exercised |

### Exact Delete and Restore wording

**Delete dialog, first step (`Delete Willow Whole?`):**

> `Willow Whole is used in these records:`
> `Breeding records: 1`
> `Active pedigrees: 1`
> `Archived pedigrees: 0`
> `Care records: 2`
> `Open chores: 6`
> `Keep it` · `Archive it (recommended)` · `Delete anyway` · `Cancel`
>
> `Archive keeps every record and every pedigree intact, and you can restore it from Archived. Open chores stay in Tasks, marked Archived.`

**Delete dialog, second step:**

> `Delete Willow Whole? Take your own backup now if you want the whole record back, from Hub → System Backup. Delete moves Willow Whole to Archived and clears its details: its photos, its weights, its care logs, its notes and its cage go. Press Restore to Active Herd to bring the row back without them. Its breeding history stays linked to a marker that keeps the name, the id and the registration number, so the offspring and the breeding rows still link to their parent. Open chores stay in Tasks, marked Archived.`

**Delete notice modal after the delete:**

> `Willow Whole moved to Archived. Cleared with it: 2 care logs, 1 weight. Still linked to its marker: 1 breeding record. Restore to Active Herd brings the row back, but cleared details stay cleared. 1 animal below it keeps a parent marker. Backups: Hub → System Backup.`

**Delete toast:**

> `Willow Whole moved to Archived. Restore to Active Herd brings it back without its cleared details. Cleared with it: 1 weight, 2 care logs. Linked to it: 1 breeding record. 6 open chores stay in Tasks, marked Archived. Kits keep a marker. Backups: Hub → System Backup.`

**Archived list row and profile after Delete:**

- Herd: `Active (2)` · `Archived (1)` · `Bucks (1)` · `Does (1)` · `Adults (2)` · `Active hides 1 archived.` · Archived view `Viewing 1–1 of 1`.
- Archived row: `Willow Whole` · `WW-1` · `· Archived` · `Doe · New Zealand Red · Archived` · `Unweighed` · `COI 0.0% · 0/14`.
- Profile banner: `This animal is archived. Restore to Active Herd moves it back to the Active herd. A deleted animal comes back without its cleared details.`
- Profile heading: `WW-1 · Rabbit · Archived · Archived (Pedigree Retained)`, name `Willow Whole`, `Doe · New Zealand Red · DOB Mar 15, 2024`, `Breeder: Not recorded · Owner: Not recorded`.
- Weight `Unweighed`; `Weights & Care Journal (0 entries)`; `No care or weight entries yet. Use Log Weight / Care above to add the first entry.`; no `Notes:` line.
- Still shown: `Recorded Kits (1): Birch Kit (BK-1)` and `Willow Whole × Alder Sire` / `Bred` / `Bred Dec 16, 2026 · Due Jan 16, 2027 · Kindling: not yet`.

**Restore button and toast:**

- Button label: `Restore to Active Herd` (no confirmation dialog opened).
- Toast: `Moved 1 animal back to Active herd. Details cleared by a delete stay cleared.`

**Restored profile:**

- Heading: `WW-1 · Rabbit · Active`, name `Willow Whole`, `Doe · New Zealand Red · DOB Mar 15, 2024`, `Breeder: Not recorded · Owner: Not recorded`.
- Weight `Unweighed`; `Weights & Care Journal (0 entries)`; `No care or weight entries yet. Use Log Weight / Care above to add the first entry.`; no `Notes:` line.
- Still shown: `Recorded Kits (1): Birch Kit (BK-1)` and `Willow Whole × Alder Sire` / `Bred` / `Bred Dec 16, 2026 · Due Jan 16, 2027 · Kindling: not yet`.
- Herd after Restore: `Active (3)` · `Archived (0)` · `Bucks (1)` · `Does (2)` · `Adults (3)` · `Viewing 1–3 of 3`; Willow's row reads `Doe · New Zealand Red · Active` / `Unweighed`.
- Tasks after Restore: `Tasks — Rabbit` · `6 open · 0 done.` with the same six Willow chores.
- Breeding ledger after Restore: `Rabbit Breeding & Kindling Ledger (1)` · `Showing 1–1 of 1 pairings` · `Willow Whole × Alder Sire · Bred · COI 0.00%` · `Bred Dec 16, 2026 · Due Jan 16, 2027` · `Whole-record pairing note.`
- Birch Kit profile after Restore: `BK-1 · Rabbit · Active` · `Birch Kit` · `Doe · New Zealand Red · DOB Oct 20, 2026` · `Sire (Buck) Alder Sire (AS-1)` · `Dam (Doe) Willow Whole (WW-1)`.

### Item-by-item result after Restore

| Item | Before Delete | After Delete (Archived) | After Restore (Active) | What came back |
| --- | --- | --- | --- | --- |
| Name | `Willow Whole` | `Willow Whole` | `Willow Whole` | **Unchanged** |
| Ear tag | `WW-1` | `WW-1` | `WW-1` | **Unchanged** |
| Sex | `Doe` (`Female`) | `Doe` (`Female`) | `Doe` (`Female`) | **Unchanged** |
| Breed | `New Zealand Red` | `New Zealand Red` | `New Zealand Red` | **Unchanged** |
| Date of birth | `Mar 15, 2024` (`2024-03-15`) | `Mar 15, 2024` (`2024-03-15`) | `Mar 15, 2024` (`2024-03-15`) | **Unchanged** |
| Notes | `Friendly doe. Prefers willow leaves; check nest box each morning.` | empty | empty; no `Notes:` line on profile | **Cleared** |
| Weight | `7.8 lbs` (`3538` g) | `Unweighed` (`0` g) | `Unweighed` (`0` g) | **Cleared** |
| Weight entries | 1: `Routine weigh-in`, `Weight Check`, `7.8 lbs` (`3538` g), `Healthy; steady gain.` | 0 | 0 | **Cleared** |
| Care logs | 2 rows: the Weight Check above and `Wellness check` (`Health / Vet`, `Clear eyes, good appetite.`) | 0 (`Weights & Care Journal (0 entries)`) | 0 (`Weights & Care Journal (0 entries)`) | **Cleared** |
| Breeding record | 1 row: `Willow Whole × Alder Sire`, `Bred`, bred `2026-12-16`, due `2027-01-16`, notes `Whole-record pairing note.` | 1 row, byte-identical in SQLite; profile still shows the pairing | 1 row, byte-identical in SQLite; ledger shows it | **Unchanged** |
| Chores | 6 open tasks linked to Willow and the breeding record | 6 open rows, byte-identical in SQLite; delete toast says they stay `marked Archived` | 6 open rows, byte-identical; Tasks shows `6 open · 0 done.` | **Unchanged** |
| Animal below Willow | Birch Kit (`BK-1`), recorded kit, dam `Willow Whole (WW-1)` | Birch row unchanged; `dam_id` still Willow's id | Birch row unchanged; `dam_id` still Willow's id; profile shows `Dam (Doe) Willow Whole (WW-1)` | **Unchanged** |
| Parent marker | Willow's row id `a909adb5-3ee3-4d1d-89b6-bf33f3618161`; registration number empty | Retained archived row keeps the id, name, tag, sex, breed and DOB; breeding and Birch still point to that id; no separate marker row | Same id; breeding and Birch still point to it | **Unchanged** (id/name; registration was never entered) |
| Owner (not in the keeper's question list) | `Whole Record Walk` | `Not recorded` (blank) | `Not recorded` (blank) | **Cleared, and not named in the dialog** |
| Cage | empty before the walk | empty | empty | Not exercised |

Database counts read from OPFS `/db/pedigree_master.sqlite` with Node `node:sqlite`:

| State | Animals | Active / Archived | Breedings | Care logs | Tasks (open / done) |
| --- | --- | --- | --- | --- | --- |
| Before Delete | 3 | 3 / 0 | 1 | 2 | 6 / 0 |
| After Delete | 3 | 2 / 1 | 1 | 0 | 6 / 0 |
| After Restore | 3 | 3 / 0 | 1 | 0 | 6 / 0 |

The `animals` table has **no `deleted_at` column**, and `workspace_tasks` has **no `archived`
column**; the "marker" the dialogs name is the retained archived animal row itself (same id,
name, tag, sex, breed, DOB and empty registration number), which the breeding row and Birch's
`dam_id` still reference.

### Does current evidence on `main` support row 6, "A deleted animal comes back whole."?

**No.** Row 6 of `docs/agent/TAG_READINESS_2026-12-14.md` says "A deleted animal comes back whole."
The current evidence on `main` contradicts that sentence:

1. The release-walk proof named in row 6 checked the toasts and the Herd counts, not the restored
   animal's fields.
2. On this fresh build (`bf15e7007`, `assets/index-DA8IEPeh.js`), after `Restore to Active Herd`,
   Willow's restored profile reads `Weight Unweighed` and `Weights & Care Journal (0 entries)`, has
   no `Notes:` line, and shows `Owner: Not recorded` — although she came back `Active` with her
   name, tag, sex, breed, DOB, breeding record, six chores and kit link.
3. The app's own current screens say the record is not whole:
   - Delete stage 2: `Press Restore to Active Herd to bring the row back without them.`
   - Delete notice: `Restore to Active Herd brings the row back, but cleared details stay cleared.`
   - Archived profile banner: `A deleted animal comes back without its cleared details.`
   - Restore toast: `Moved 1 animal back to Active herd. Details cleared by a delete stay cleared.`

This matches the earlier records `JOB_10_DELETE_RESTORE_COUNTS_2026-12-16.md` and
`delete-words-tell-the-truth-2026-12-16.md`, and the release-walk state page for fresh main
`ddfc3b6f7` which already recorded Cedar returning `Unweighed` with `0 entries`. The verdict wording
has not been updated to match.

### Two options for Bea (not picked here)

**Option A — Keep the behaviour and reword row 6 to what truly comes back.**

Say that a deleted animal comes back **Active with its identity and links**: name, ear tag, sex,
breed, date of birth, registration number (if one was entered), breeding history, open chores and
kit/parent links. Say plainly that its weight, weight entries, care logs, notes, cage, owner and
breeder stay cleared, and the record shows `Unweighed` and `Weights & Care Journal (0 entries)`.
This requires no app change; the rest of the app's delete/restore wording already describes the
clearing. **What it costs:** the keeper still loses the weight history, care log, notes and owner
data on Delete → Restore and can recover them only from a backup; "restore" means restoring the row
and its links, not the whole record; row 6 becomes a narrower claim and its proof must cite the
restored fields, not only toasts and counts.

**Option B — Keep the words "comes back whole" and treat the cleared items as a defect.**

A fix would have to make Delete → Restore return the weight, weight entries, care logs, notes,
cage, owner and breeder (and photos if any) intact, likely by keeping the cleared data somewhere
until Restore or by making Delete behave like a full archive. **What it costs:** this is app work,
not a wording edit; it needs storage for the cleared fields and a new delete-marker/restore path
(the SQLite `animals` table has no `deleted_at` column and currently overwrites the row), tests
across SQLite/JSON/backup paths, and a fresh decision about whether Delete really discards data or
quietly keeps it (which conflicts with the current "cleared details stay cleared" wording and the
promise that delete clears notes, weights, care logs and cage). Until that work lands, row 6 stays
unsupported by the current build regardless of the words.

## PART 2 — FOR AI / DEVELOPERS

- **Build:** fresh `origin/main` at `bf15e7007c...`; `npm run build` (keeper direction, base `/`);
  `dist/build.json` = `{"entry":"assets/index-DA8IEPeh.js","appVersion":"0.1.0-alpha.3","builtAt":"2026-12-16T17:39:19.793Z","commit":"bf15e700","dev":false}`.
  Entry chunk `assets/index-DA8IEPeh.js`, 378,394 B. Page loaded that same script name.
- **Served/browser:** `npx vite preview --port 3012 --host 0.0.0.0 --strictPort --bypass-lock` on
  the chat preview host; cloud browser tab, Chrome 158 on Windows (desktop user agent); viewports
  set to **390 × 844** and **1280 × 900** with `preview_playwright`. Dialog/wording text was read
  from the live DOM at both widths. The OPFS database copy (`/db/pedigree_master.sqlite`) was
  saved before delete, after delete and after restore and queried read-only with Node 24
  `node:sqlite`.
- **Seed (through the app's controls):** fresh Rabbit workspace `Whole Record Walk` → Add Rabbit:
  Alder Sire (`AS-1`, Buck, New Zealand Red, 2023-05-01, 9.0 lbs); Add Rabbit: Willow Whole
  (`WW-1`, Doe, New Zealand Red, 2024-03-15, weight 7.5 lbs, notes) ; Add Rabbit: Birch Kit
  (`BK-1`, Doe, New Zealand Red, 2026-10-20, weight 2.25 lbs, Sire Alder Sire (AS-1), Dam Willow
  Whole (WW-1)); Willow profile → `Log Weight / Care` → `Weight Check` (`7.8` lbs, `Routine
  weigh-in`, `Healthy; steady gain.`) and `Health / Vet` (`Wellness check`, `Clear eyes, good
  appetite.`); Breeding → Sire Alder Sire, Dam Willow Whole → `Log Rabbit Breeding` (`Bred`,
  2026-12-16, notes `Whole-record pairing note.`), which cascaded 6 chores.
- **Schema facts observed:** `animals` columns include `weight_grams`, `notes`, `cage_location`,
  `owner_name`, `breeder_name`, `sire_id`, `dam_id`, `tattoo`, `birth_date_iso`; there is no
  `deleted_at` column. `workspace_tasks` has no `archived` column. `care_logs` holds both the
  Weight Check row (`weight_grams = 3538`) and the Health / Vet row (`weight_grams = 0`). The two
  care_logs rows and both weight values were deleted; `breedings` and `workspace_tasks` compare
  equal byte-for-byte (JSON-field equality) before/after delete and before/after restore.
- **What changed on the animal row:** `status` `Active` → `Archived` → `Active`; `archived` `0` →
  `1` → `0`; `weight_grams` `3538` → `0` → `0`; `notes` non-empty → `""` → `""`; `owner_name`
  `Whole Record Walk` → `""` → `""`; `breeder_name` was already `""`; `cage_location` was already
  `""`; `updated_at` changed at each action. `buildAnimalStub` in
  `src/hooks/workspaceStore/useAnimalsCrud.ts` clears notes, cage, breeder, owner, weight,
  genotype/raw, legs and sets `deletedAtIso`, while retaining the identity fields and row id;
  SQLite does not persist `deletedAtIso`.
- **Code anchors:** `src/components/animalEditor/DeleteAnimalDialog.tsx` lines 65–72 (stage 2 exact
  sentence); `src/components/AnimalEditorModal.tsx` line 171 (post-delete notice sentence);
  `src/hooks/workspaceStore/useAnimalsCrud.ts` line 373 (restore toast) and `buildAnimalStub`
  lines 386–407; `docs/agent/state/delete-words-tell-the-truth-2026-12-16.md` (wording fix
  `c0243aa70`).
- **Screenshots (390 × 844 and 1280 × 900):**
  - Before Delete — [`390-before-whole.png`](../../screenshots/delete-restore-whole-2026-12-16/390-before-whole.png),
    [`1280-before-whole.png`](../../screenshots/delete-restore-whole-2026-12-16/1280-before-whole.png),
    [`390-before-tasks.png`](../../screenshots/delete-restore-whole-2026-12-16/390-before-tasks.png)
  - Delete dialog — [`390-delete-dialog-stage1.png`](../../screenshots/delete-restore-whole-2026-12-16/390-delete-dialog-stage1.png),
    [`1280-delete-dialog-stage1.png`](../../screenshots/delete-restore-whole-2026-12-16/1280-delete-dialog-stage1.png),
    [`390-delete-dialog-stage2.png`](../../screenshots/delete-restore-whole-2026-12-16/390-delete-dialog-stage2.png),
    [`1280-delete-dialog-stage2.png`](../../screenshots/delete-restore-whole-2026-12-16/1280-delete-dialog-stage2.png)
  - After Delete notice and archived profile — [`390-after-delete-notice.png`](../../screenshots/delete-restore-whole-2026-12-16/390-after-delete-notice.png),
    [`1280-after-delete-notice.png`](../../screenshots/delete-restore-whole-2026-12-16/1280-after-delete-notice.png),
    [`390-archived-profile.png`](../../screenshots/delete-restore-whole-2026-12-16/390-archived-profile.png),
    [`1280-archived-profile.png`](../../screenshots/delete-restore-whole-2026-12-16/1280-archived-profile.png)
  - After Restore — [`390-restored-profile.png`](../../screenshots/delete-restore-whole-2026-12-16/390-restored-profile.png),
    [`1280-restored-profile.png`](../../screenshots/delete-restore-whole-2026-12-16/1280-restored-profile.png),
    [`390-restored-herd.png`](../../screenshots/delete-restore-whole-2026-12-16/390-restored-herd.png),
    [`1280-restored-herd.png`](../../screenshots/delete-restore-whole-2026-12-16/1280-restored-herd.png)
  - Linked records after Restore — [`390-restored-tasks.png`](../../screenshots/delete-restore-whole-2026-12-16/390-restored-tasks.png),
    [`1280-restored-tasks.png`](../../screenshots/delete-restore-whole-2026-12-16/1280-restored-tasks.png),
    [`390-restored-breeding.png`](../../screenshots/delete-restore-whole-2026-12-16/390-restored-breeding.png),
    [`1280-restored-breeding.png`](../../screenshots/delete-restore-whole-2026-12-16/1280-restored-breeding.png),
    [`390-birch-after-restore.png`](../../screenshots/delete-restore-whole-2026-12-16/390-birch-after-restore.png),
    [`1280-birch-after-restore.png`](../../screenshots/delete-restore-whole-2026-12-16/1280-birch-after-restore.png)
- **Files touched:** this findings page, 21 screenshots under
  `docs/screenshots/delete-restore-whole-2026-12-16/`, and README index rows in `docs/README.md`
  and `docs/agent/README.md`. No app code, test, `TAG_READINESS_2026-12-14.md`, verdict, delete or
  restore wording was changed. No wire entry was written.
