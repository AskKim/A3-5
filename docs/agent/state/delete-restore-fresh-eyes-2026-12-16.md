SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — delete/restore fresh-eyes check of reworded row 6, 2026-12-16

**Last-Edited Timestamp:** 2026-12-16
**Chat:** Freebuff (this chat)
**Branch:** `check/delete-restore-fresh-eyes-2026-12-16`
**Base:** fresh `origin/main` `5c70bc12629eced313ebd8a91f42b9bb03317124` (`5c70bc126`)
**Verdict page checked (not edited):** [`../TAG_READINESS_2026-12-14.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/TAG_READINESS_2026-12-14.md), row 6

## PART 1 — FOR HUMANS

**Result: PASS at 390 × 844 and 1280 × 900. Every part of reworded row 6 matches the screen and the stored workspace data. No mismatch was found. One clause, cage, could not be exercised as a clearing test because the keeper build hides the `Cage / Pen Location` field; stored `cage_location` was empty before and after.**

This was a separate walk on a fresh build. It did not rely on `DELETE_RESTORE_WHOLE_2026-12-16.md` for the setup, readings or proof.

### Build

| Item | Value |
| --- | --- |
| Fresh `origin/main` at fetch and build | `5c70bc12629eced313ebd8a91f42b9bb03317124` (`5c70bc126`) |
| Keeper build | `npm run build` passed; `dist/build.json`: `entry: assets/index-Q1ls7vhM.js`, `appVersion: 0.1.0-alpha.3`, `builtAt: 2026-12-16T19:00:24.723Z`, `commit: 5c70bc12`, `dev: false` |
| Bundle name and bytes | `assets/index-Q1ls7vhM.js`, `378394` bytes |
| Walk | one fresh browser context per width; fresh empty Rabbit workspace; fresh `dist/` served from local Vite preview; service workers blocked |

### Something to delete and restore — exact values

Created in the workspace before delete:

- **Alder Sire** — `AS-1`, Buck, `New Zealand Red`, DOB `Apr 10, 2023` (stored `2023-04-10`).
- **Willow Whole** — `WW-1`, Doe, `New Zealand Red`, DOB `Mar 15, 2024` (stored `2024-03-15`); registration `ARBA-WW-2024-07`; breeder `Hillstead Rabbitry`; owner `Kim Whole`; notes `Whole-record note: gentle doe, keep her full record.`; initial form weight `8.5 lbs`.
- **Birch Kit** — `BK-1`, Buck, `New Zealand Red`, DOB `Oct 1, 2026` (stored `2026-10-01`); Sire `Alder Sire (AS-1)`; Dam `Willow Whole (WW-1)`.
- **Weight entry** — added from Willow's profile with `Log Weight / Care`: type `Weight Check`, date `Dec 16, 2026`, weight `8.6` lbs, short summary `Whole-record weight entry`, optional notes `Second weigh-in.`. Willow's recorded weight became `8 lb 10 oz` (stored `3901` g).
- **Care log entry** — type `Grooming & Hoof`, date `Dec 16, 2026`, short summary `Whole-record care log entry`, optional notes `Brushed coat and checked nails.`.
- **Journal heading before Delete** — `Weights & Care Journal (2 entries)`.
- **Breeding record** — `Willow Whole × Alder Sire` · `Bred` · `Bred Dec 16, 2026 · Due Jan 16, 2027 · Kindling: not yet`; note `Whole-record pairing note.`. Auto-cascade was unchecked, so it created no chores.
- **Open chore (1)** — added on Rabbit Hub with `Add Chore`: title `Whole-record open chore`, category `Care`, priority `Normal`, due `Dec 17, 2026` (stored `2026-12-17`), linked animal `Willow Whole`. Hub task list showed `Open (1)` · `Done (0)` and the row `Whole-record open chore` · `Care` · `Due Dec 17, 2026` · `Willow Whole`.
- **Animal below Willow** — Willow's profile showed `Recorded Kits (1): Birch Kit (BK-1)`; Birch's profile showed `Sire (Buck) Alder Sire (AS-1)` and `Dam (Doe) Willow Whole (WW-1)`.
- **Cage** — not offered in the keeper build's form; no cage was entered.

### Exact words seen (both widths)

**Delete dialog, first step:**

> `Delete Willow Whole?`
> `Willow Whole is used in these records:`
> `Breeding records: 1`
> `Active pedigrees: 1`
> `Archived pedigrees: 0`
> `Care records: 2`
> `Open chores: 1`
> `Keep it` · `Archive it (recommended)` · `Delete anyway`
>
> `Archive keeps every record and every pedigree intact, and you can restore it from Archived. Open chores stay in Tasks, marked Archived.`

**Delete dialog, second step:**

> `Delete Willow Whole? Take your own backup now if you want the whole record back, from Hub → System Backup. Delete moves Willow Whole to Archived and clears its details: its photos, its weights, its care logs, its notes and its cage go. Press Restore to Active Herd to bring the row back without them. Its breeding history stays linked to a marker that keeps the name, the id and the registration number, so the offspring and the breeding rows still link to their parent. Open chores stay in Tasks, marked Archived.`

Buttons: `Keep it` · `Delete anyway`.

**Delete notice modal after the delete:**

> `Willow Whole moved to Archived. Cleared with it: 2 care logs, 1 weight. Still linked to its marker: 1 breeding record. Restore to Active Herd brings the row back, but cleared details stay cleared. 1 animal below it keeps a parent marker. Backups: Hub → System Backup.`

Button: `Close`.

**Delete toast on Herd after closing the notice:**

> `Willow Whole moved to Archived. Restore to Active Herd brings it back without its cleared details. Cleared with it: 1 weight, 2 care logs. Linked to it: 1 breeding record. 1 open chore stays in Tasks, marked Archived. Kits keep a marker. Backups: Hub → System Backup.`

**Archived profile banner and heading:**

- Heading: `WW-1 · Rabbit · Archived · Archived (Pedigree Retained)` — `Willow Whole` — `Doe · New Zealand Red · DOB Mar 15, 2024` — `Breeder: Not recorded · Owner: Not recorded`.
- Banner: `This animal is archived. Restore to Active Herd moves it back to the Active herd. A deleted animal comes back without its cleared details.`
- Button label: `Restore to Active Herd`.

**Restore toast (the button opened no confirmation dialog):**

> `Moved 1 animal back to Active herd. Details cleared by a delete stay cleared.`

### Item-by-item check of reworded row 6 after Restore

| Item | Before Delete | After `Restore to Active Herd` | Holds? |
| --- | --- | --- | --- |
| Name | `Willow Whole` (profile, Edit, stored `animals.name`) | `Willow Whole` (profile, Edit, stored `animals.name`) | Yes |
| Ear tag | `WW-1` | `WW-1` | Yes |
| Sex | `Doe` (Edit `Doe` selected; stored `Female`) | `Doe` (Edit `Doe` selected; stored `Female`) | Yes |
| Breed | `New Zealand Red` | `New Zealand Red` | Yes |
| Date of birth | `DOB Mar 15, 2024` (stored `2024-03-15`) | `DOB Mar 15, 2024` (stored `2024-03-15`) | Yes |
| Registration number | `ARBA-WW-2024-07` under `Registration / GC` | `ARBA-WW-2024-07`; Edit field `ARBA-WW-2024-07`; stored unchanged | Yes |
| Breeding history | `Willow Whole × Alder Sire` · `Bred`; `Bred Dec 16, 2026 · Due Jan 16, 2027`; note `Whole-record pairing note.` | Same on profile and breeding ledger; stored `breedings` row unchanged with note | Yes |
| Open chores | Hub `Open (1)` · `Whole-record open chore` · `Care` · `Due Dec 17, 2026` · linked `Willow Whole` | Same hub row open and linked; stored `workspace_tasks` row unchanged (`completed: 0`, same linked animal and due date) | Yes |
| Kit and parent links | Willow `Recorded Kits (1): Birch Kit (BK-1)`; Birch `Sire (Buck) Alder Sire (AS-1)` / `Dam (Doe) Willow Whole (WW-1)` | Same on both profiles; stored Birch `sire_id`/`dam_id` unchanged and match Alder/Willow ids | Yes |
| Comes back Active | Profile `WW-1 · Rabbit · Active`; stored `status: Active`, `archived: 0` | Profile `WW-1 · Rabbit · Active`; Herd `Active (3)` · `Archived (0)`; stored `status: Active`, `archived: 0` | Yes |
| Weight stays cleared | `8 lb 10 oz` on profile; Edit weight `8.60`; stored `weight_grams: 3901` | `Unweighed`; Edit weight empty; stored `weight_grams: 0` | Yes |
| Weight entry stays cleared | `Whole-record weight entry` · `8 lb 10 oz` · `Dec 16, 2026 · Weight Check · Second weigh-in.`; stored `care_logs` had the Weight Check row | `Weights & Care Journal (0 entries)`; no entry rows; stored `care_logs` count `0` | Yes |
| Care logs stay cleared | `Whole-record care log entry` · `Dec 16, 2026 · Grooming & Hoof · Brushed coat and checked nails.`; stored `care_logs` had the Grooming & Hoof row | `Weights & Care Journal (0 entries)`; `No care or weight entries yet. Use Log Weight / Care above to add the first entry.`; stored `care_logs` count `0` | Yes |
| Notes stay cleared | Profile line `Notes: Whole-record note: gentle doe, keep her full record.`; Edit notes had the text; stored 52 characters | No `Notes:` line; Edit notes empty; stored `notes: ""` | Yes |
| Cage stays cleared | Stored `cage_location: ""` | Stored `cage_location: ""`; field is hidden in this keeper build | Cannot exercise clearing a set cage; value stayed empty |
| Owner stays cleared | `Owner: Kim Whole`; Edit owner `Kim Whole`; stored `owner_name: Kim Whole` | `Owner: Not recorded`; Edit owner empty; stored `owner_name: ""` | Yes |
| Breeder stays cleared | `Breeder: Hillstead Rabbitry`; Edit breeder `Hillstead Rabbitry`; stored `breeder_name: Hillstead Rabbitry` | `Breeder: Not recorded`; Edit breeder empty; stored `breeder_name: ""` | Yes |

**Does any part of reworded row 6 not match the screen? No.** The only limit is that the cage clause was not exercised with a set cage, because the keeper build does not render the cage field; the empty stored value and the screen agree.

### Errors

- `pageErrors: []` at both widths; no app console errors or warnings.
- The only console error at each width was a preview-host-injected script blocked by the app's CSP:
  `Loading the script 'https://static.cloudflareinsights.com/beacon.min.js/vce701823e78c4301a35b7e07294d87301792088814092' violates the following Content Security Policy directive: "script-src 'self' ... 'wasm-unsafe-eval'".`
  The matching `requestfailed` was that same `static.cloudflareinsights.com/...` URL with `csp`. It did not come from app code and did not affect the walk.

### Screenshots

All under `docs/screenshots/delete-restore-fresh-eyes-2026-12-16/`:

| View | 390 × 844 | 1280 × 900 |
| --- | --- | --- |
| Hub task before Delete | [`390-before-tasks.png`](../../screenshots/delete-restore-fresh-eyes-2026-12-16/390-before-tasks.png) | [`1280-before-tasks.png`](../../screenshots/delete-restore-fresh-eyes-2026-12-16/1280-before-tasks.png) |
| Breeding before Delete | [`390-before-breeding.png`](../../screenshots/delete-restore-fresh-eyes-2026-12-16/390-before-breeding.png) | [`1280-before-breeding.png`](../../screenshots/delete-restore-fresh-eyes-2026-12-16/1280-before-breeding.png) |
| Willow profile before Delete | [`390-before-profile.png`](../../screenshots/delete-restore-fresh-eyes-2026-12-16/390-before-profile.png) | [`1280-before-profile.png`](../../screenshots/delete-restore-fresh-eyes-2026-12-16/1280-before-profile.png) |
| Delete dialog, first step | [`390-delete-dialog-stage1.png`](../../screenshots/delete-restore-fresh-eyes-2026-12-16/390-delete-dialog-stage1.png) | [`1280-delete-dialog-stage1.png`](../../screenshots/delete-restore-fresh-eyes-2026-12-16/1280-delete-dialog-stage1.png) |
| Delete dialog, second step | [`390-delete-dialog-stage2.png`](../../screenshots/delete-restore-fresh-eyes-2026-12-16/390-delete-dialog-stage2.png) | [`1280-delete-dialog-stage2.png`](../../screenshots/delete-restore-fresh-eyes-2026-12-16/1280-delete-dialog-stage2.png) |
| Delete notice modal | [`390-after-delete-notice.png`](../../screenshots/delete-restore-fresh-eyes-2026-12-16/390-after-delete-notice.png) | [`1280-after-delete-notice.png`](../../screenshots/delete-restore-fresh-eyes-2026-12-16/1280-after-delete-notice.png) |
| Archived profile with delete toast | [`390-archived-profile-with-toast.png`](../../screenshots/delete-restore-fresh-eyes-2026-12-16/390-archived-profile-with-toast.png) | [`1280-archived-profile-with-toast.png`](../../screenshots/delete-restore-fresh-eyes-2026-12-16/1280-archived-profile-with-toast.png) |
| Archived profile banner and button | [`390-archived-profile.png`](../../screenshots/delete-restore-fresh-eyes-2026-12-16/390-archived-profile.png) | [`1280-archived-profile.png`](../../screenshots/delete-restore-fresh-eyes-2026-12-16/1280-archived-profile.png) |
| Restore toast | [`390-restore-toast.png`](../../screenshots/delete-restore-fresh-eyes-2026-12-16/390-restore-toast.png) | [`1280-restore-toast.png`](../../screenshots/delete-restore-fresh-eyes-2026-12-16/1280-restore-toast.png) |
| Restored profile | [`390-restored-profile.png`](../../screenshots/delete-restore-fresh-eyes-2026-12-16/390-restored-profile.png) | [`1280-restored-profile.png`](../../screenshots/delete-restore-fresh-eyes-2026-12-16/1280-restored-profile.png) |
| Restored Edit values | [`390-restored-edit.png`](../../screenshots/delete-restore-fresh-eyes-2026-12-16/390-restored-edit.png) | [`1280-restored-edit.png`](../../screenshots/delete-restore-fresh-eyes-2026-12-16/1280-restored-edit.png) |
| Restored Herd | [`390-restored-herd.png`](../../screenshots/delete-restore-fresh-eyes-2026-12-16/390-restored-herd.png) | [`1280-restored-herd.png`](../../screenshots/delete-restore-fresh-eyes-2026-12-16/1280-restored-herd.png) |
| Birch profile after Restore | [`390-birch-after-restore.png`](../../screenshots/delete-restore-fresh-eyes-2026-12-16/390-birch-after-restore.png) | [`1280-birch-after-restore.png`](../../screenshots/delete-restore-fresh-eyes-2026-12-16/1280-birch-after-restore.png) |
| Restored hub task list | [`390-restored-tasks.png`](../../screenshots/delete-restore-fresh-eyes-2026-12-16/390-restored-tasks.png) | [`1280-restored-tasks.png`](../../screenshots/delete-restore-fresh-eyes-2026-12-16/1280-restored-tasks.png) |
| Restored breeding ledger | [`390-restored-breeding.png`](../../screenshots/delete-restore-fresh-eyes-2026-12-16/390-restored-breeding.png) | [`1280-restored-breeding.png`](../../screenshots/delete-restore-fresh-eyes-2026-12-16/1280-restored-breeding.png) |

### Files touched and scope

This page, 30 screenshots under `docs/screenshots/delete-restore-fresh-eyes-2026-12-16/`, and the two README index rows. `docs/agent/TAG_READINESS_2026-12-14.md` was not edited and no verdict was changed. No app code, test, wording, decision row or wire entry was changed.

## PART 2 — FOR AI / DEVELOPERS

- **Build and base:** branch cut from fresh `origin/main` `5c70bc12629eced313ebd8a91f42b9bb03317124` (`5c70bc126`). `npm run build` exited 0. `dist/build.json`:
  `{"entry":"assets/index-Q1ls7vhM.js","appVersion":"0.1.0-alpha.3","builtAt":"2026-12-16T19:00:24.723Z","commit":"5c70bc12","dev":false}`;
  `stat` reported `378394` bytes for `dist/assets/index-Q1ls7vhM.js`. The fresh `dist/` was served by local Vite preview; both widths loaded `assets/index-Q1ls7vhM.js`.
- **Walk method:** Playwright Chromium, one fresh `browser.newContext({ viewport, serviceWorkers: 'block' })` per width. Fresh workspace onboarding was `Use My Workspace` → `Use Rabbit` → `Add your first animal` (empty workspace option) → `Finish setup` → `Open Hub`. Created Alder Sire (`AS-1`), Willow Whole (`WW-1`) and Birch Kit (`BK-1`) through Rabbit Herd `Register First Rabbit` / `Add Rabbit`; filled Willow's registration, breeder, owner and notes under `More details (optional) — genetics, registry numbers and notes`. In-app navigation only (links at 1280, bottom-nav buttons at 390), so the startup recovery guard was not triggered.
- **Chore, journal and breeding method:** Rabbit Hub `Add Chore` → title `Whole-record open chore`, due `2026-12-17`, linked animal `Willow Whole` → `Save Chore`. Willow profile `Log Weight / Care` → `Weight Check` (`2026-12-16`, `8.6` lbs, `Whole-record weight entry`, `Second weigh-in.`) → `Save Entry`; then `Grooming & Hoof` (`2026-12-16`, `Whole-record care log entry`, `Brushed coat and checked nails.`) → `Save Entry`. Breeding: Sire `Alder Sire`, Dam `Willow Whole`, Breeding Date `2026-12-16`, Initial Status `Bred`, Breeding notes `Whole-record pairing note.`, `Auto-cascade` checkbox unchecked before `Log Rabbit Breeding`; the success line was `Logged Alder Sire × Willow Whole.` and the ledger showed one pairing.
- **Delete/restore method:** Willow profile `Edit` → read form values → `Delete Animal` → stage 1 read → `Delete anyway` → stage 2 read → `Delete anyway`; the editor then showed the delete notice modal. `Close` returned to Herd list; selected `Archived` in the Herd status filter, opened Willow, dismissed the delete toast for the clean archived-profile shot, read the banner and heading, clicked `Restore to Active Herd` once. Read the restore toast, dismissed it, captured the restored profile, opened `Edit` to read restored form values, closed it, returned to Herd, selected `Active`, captured Herd, opened Birch, then captured hub tasks and breeding ledger.
- **Exact words (both widths):** stage 1 `Delete Willow Whole?` with usage rows `Breeding records: 1`, `Active pedigrees: 1`, `Archived pedigrees: 0`, `Care records: 2`, `Open chores: 1`; stage 2 `Delete Willow Whole? Take your own backup now if you want the whole record back, from Hub → System Backup. Delete moves Willow Whole to Archived and clears its details: its photos, its weights, its care logs, its notes and its cage go. Press Restore to Active Herd to bring the row back without them. Its breeding history stays linked to a marker that keeps the name, the id and the registration number, so the offspring and the breeding rows still link to their parent. Open chores stay in Tasks, marked Archived.`; delete notice `Willow Whole moved to Archived. Cleared with it: 2 care logs, 1 weight. Still linked to its marker: 1 breeding record. Restore to Active Herd brings the row back, but cleared details stay cleared. 1 animal below it keeps a parent marker. Backups: Hub → System Backup.`; delete toast `Willow Whole moved to Archived. Restore to Active Herd brings it back without its cleared details. Cleared with it: 1 weight, 2 care logs. Linked to it: 1 breeding record. 1 open chore stays in Tasks, marked Archived. Kits keep a marker. Backups: Hub → System Backup.`; archived banner `This animal is archived. Restore to Active Herd moves it back to the Active herd. A deleted animal comes back without its cleared details.`; restore toast `Moved 1 animal back to Active herd. Details cleared by a delete stay cleared.`
- **Form values before and after (both widths):** before `Edit` showed name `Willow Whole`, tattoo `WW-1`, sex `Doe` (`aria-pressed="true"`), status `Active`, breed `New Zealand Red`, birth `03`/`15`/`2024`, weight `8.60`, registration `ARBA-WW-2024-07`, breeder `Hillstead Rabbitry`, owner `Kim Whole`, notes `Whole-record note: gentle doe, keep her full record.`. After restore `Edit` showed the same name, tattoo, sex, status, breed and birth date, registration `ARBA-WW-2024-07`, and empty weight, breeder, owner and notes.
- **Stored workspace data:** read the OPFS SQLite file `db/pedigree_master.sqlite` (both dumps 323,584 bytes per width) from the browser before Delete and after Restore, and read it with `sql.js`. `care_logs` holds both the `Weight Check` row (`weight_grams: 3901`, title `Whole-record weight entry`, notes `Second weigh-in.`) and the `Grooming & Hoof` row (`weight_grams: 0`, title `Whole-record care log entry`, notes `Brushed coat and checked nails.`); after restore `care_logs` count for Willow is `0`. `animals` for Willow: before `sex: Female`, `breed: New Zealand Red`, `birth_date_iso: 2024-03-15`, `status: Active`, `archived: 0`, `weight_grams: 3901`, `registration_number: ARBA-WW-2024-07`, `breeder_name: Hillstead Rabbitry`, `owner_name: Kim Whole`, `cage_location: ""`, `notes` 52 characters; after `name`, `tattoo`, `sex`, `breed`, `birth_date_iso`, `status: Active`, `archived: 0` and `registration_number: ARBA-WW-2024-07` are unchanged, while `weight_grams: 0`, `breeder_name: ""`, `owner_name: ""`, `cage_location: ""`, `notes: ""`. `breedings` has one row before and after with the same id, `status: Bred`, `sire_name: Alder Sire`, `dam_name: Willow Whole`, `bred_date_iso: 2026-12-16` and `notes: Whole-record pairing note.`. `workspace_tasks` has one row before and after with the same id, `title: Whole-record open chore`, `category: Care`, `priority: Normal`, `due_date_iso: 2026-12-17`, `linked_animal_id` = Willow's id, `linked_animal_name: Willow Whole`, `completed: 0`. `animals` for Birch has the same `sire_id` (Alder) and `dam_id` (Willow) before and after. `animal_photos` for Willow `0`; `cages` table `0` rows; `cage_location` was empty before and after because the keeper build hides the cage field (`AnimalEditorCageField` is stubbed by the `cages` module hider). There is no separate weight-entry table; weight entries are `care_logs` rows of type `Weight Check`.
- **Verdict check:** every returned item in row 6 (name, ear tag, sex, breed, date of birth, registration number, breeding history, open chores, kit and parent links, Active status) is present on screen and in stored data; every cleared item (weight, weight entry, care logs, notes, owner, breeder) is absent on screen, in the Edit form and in stored data. Cage stayed empty; clearing a previously set cage could not be exercised.
- **Errors (both widths):** `pageErrors: []`, `warnings: []`; `consoleErrors` had one CSP violation from the preview host's injected `https://static.cloudflareinsights.com/beacon.min.js/vce701823e78c4301a35b7e07294d87301792088814092`; `requestfailed` had that same URL with `csp`. No app console error or failed app request was seen.
- **Checks:** `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `npm run check:doc-claims`, `npm run verify:decisions`, `npm run verify:gates` and `git diff --check` all passed.
- **Files touched:** this page, 30 PNGs under `docs/screenshots/delete-restore-fresh-eyes-2026-12-16/`, and rows in `docs/README.md` and `docs/agent/README.md`. No app code, test, wording, verdict, decision or `TAG_READINESS` file changed; no wire entry signed.
- **Next exact step:** none.
