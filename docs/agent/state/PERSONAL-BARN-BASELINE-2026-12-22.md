SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Personal Barn must-have baseline walk — 2026-12-22

**Last-Edited Timestamp:** 2026-12-22
**Job:** `HANDOFF-B-B2` — read-only baseline walk of the four V4 personal-barn must-have workflows on fresh `AskKim/A3-5` `origin/main`, at 390 × 844 and 1280 × 900, with one dated gap page and no source change.
**Base:** fresh `AskKim/A3-5` `origin/main` `a4b7187cdcb5f673b8205331449fcfe67066165e` (workspace branch `freebuff/8ffb67e69a63cf4e6a3c0fc3`).
**Build walked:** keeper build (base `/`), entry `assets/index-DkOMOQZ7.js`, sha256 prefix `ecf03fa393de`. Console errors: 0. The walk ran on commit `a4b7187cd` before merge `b8213cea7`.
**Outcome:** no source, test, ceiling or config file changed. Four workflows walked at both widths; **12 gaps** recorded: Google Calendar import **4** (B3), breeding and nest-box tasks **2** (B4), Name + Ear Number animal **3** (B5), backup / restore / CSV **3** (B6). Workflow 1 is blocked at connect without the owner's Google OAuth client ID; steps after connect were not walked and are not claimed.

## PART 1 — FOR HUMANS

### Method and blocker

- Fresh keeper build (`npm run build`, PASS), served from `dist/` on `http://127.0.0.1:3010`; Chromium headless with a fresh persistent browser profile.
- Onboarding steps 1–3 were finished with **Finish with sample herd** at 390 × 844 (293 sample animals, 327 records), then workflows 1–4 were walked at 390 × 844. Workflows 1–4 were then walked at 1280 × 900 in the same saved workspace. New records added at 1280 were `Desktop Kit` (`B2-002`) and a second pairing, `Copper Creek Crimson Clover × Copper Creek Firestorm`.
- All four walkthroughs had zero console errors.
- **Workflow 1 cannot be completed in this local build.** No Google OAuth client ID is shipped, and the owner's own client ID is not available to this walk. The walk stopped at the disabled `Connect Google Calendar` button. Fetching events, reviewing every row, and confirming rows into breedings were **not** walked and are not claimed as working or broken. The owner-dependent entries stay on the human-cue register in `src/domain/humanAttentionRegister.ts`: `account-calendar-oauth-client-id` (owner's client-ID variable) and `device-calendar-final-check` (full 469-event check on a real device).

### Gaps in the order they should be closed

| Gap | Close row | Workflow | What the keeper meets | Screen | File |
| --- | --- | --- | --- | --- | --- |
| W1-1 | **B3** | 1. Google Calendar import | Google connect, fetch and import controls are hidden by default because `Calendar Destination Mode` starts on `Offline .ICS File Download Only`. The Google block only appears after switching to `Google Calendar Web Links + .ICS Fallback`. | Settings → Calendar Integration & Task Alarms | `src/components/settings-sync/CalendarSection.tsx:360`; `src/domain/models/settingsAndSpecies.ts:58` |
| W1-2 | **B3** | 1. Google Calendar import | Top notice reads **“Google sign-in is not ready yet”** / “Connecting may not finish. The rest of the app works without it.” It contradicts the must-have and appears before any Google control at both widths. | Settings → Calendar Integration & Task Alarms | `src/components/settings-sync/CalendarSection.tsx:154`; `src/components/ActionNotice.tsx:60-70` |
| W1-3 | **B3** | 1. Google Calendar import | Fresh main has no shipped client ID (`hasShippedGoogleCalendarClientId() === false`). Keeper sees a technical `Google OAuth Client ID (Web application)` field, “Only a build without a shipped client needs this.”, and a **disabled** `Connect Google Calendar` button. **Blocker; owner client ID required.** | Settings → Calendar Integration & Task Alarms → Google block | `src/app/pedigreeCalendarClient.ts:166-174`; `src/components/settings-sync/CalendarSection.tsx:372-413`; human-cue `account-calendar-oauth-client-id` |
| W1-4 | **B3** | 1. Google Calendar import | The incoming card leads with manual export instructions (“open Google Calendar settings → Export and download the .ics zip”); the Google connect/fetch panel sits below the manual upload/sample controls inside `Calendar import — incoming`. | Settings → Calendar Integration & Task Alarms → Calendar import — incoming | `src/components/settings-sync/CalendarSection.tsx:213-224`, `355-548` |
| W2-1 | **B4** | 2. Breeding and nest-box tasks | Home `Do Tasks` opens `/dashboard/` (Species Hub top), not `/tasks/`, at both 390 and 1280. The keeper must find the `Open Tasks` tile on the hub. | Home → Do Tasks / Dashboard | `src/components/HomeSpeciesScreen.tsx:931-938` |
| W2-2 | **B4** | 2. Breeding and nest-box tasks | In the `Done` filter, a completed row shows `Completed · Undo · Jan 19, 2027` with no `Due` prefix or “completed on” label. The date is the due date and can be read as the completion date (completed 22 Dec; due 19 Jan). | Tasks → Done | `src/components/TasksScreen.tsx:90-95` |
| W3-1 | **B5** | 3. Name + Ear Number animal | Rabbit identifier is called **`ID`**, not `Ear Number`: field label `ID`, placeholder `ID, e.g. NZR-301`, herd search “Search Rabbit by name, ID…”. The CSV header later calls it `Tattoo_ID` (`Sire_Tattoo_ID`, `Dam_Tattoo_ID`). | Herd → Add Rabbit; Herd search; CSV export | `src/domain/models/helpers.ts:955-963`; `src/components/HerdScreen.tsx:246,1426`; CSV part in `src/domain/csvExport.ts:102,111,113` (B6) |
| W3-2 | **B5** | 3. Name + Ear Number animal | Saving with only Name + ID triggers an extra warning: **“No breed or variety/color — save without a breed?”** — “This animal will not show under a breed in herd viewing and will be left out of breed pedigrees. Go Back to add one, or Save Anyway.” Focus starts on `Go Back`; the keeper must press `Save Anyway` as a second save step. | Herd → Add Rabbit → Save Rabbit warning | `src/components/AnimalEditorModal.tsx:1179-1185`, `2106-2134` |
| W3-3 | **B5** | 3. Name + Ear Number animal | Sex defaults to Doe and its selected state is invisible. `Doe` has `aria-pressed="true"` but computed background is transparent: the active class renders as `[object Object]` in `AnimalEditorSections.tsx`. Keeper enters only Name + ID, sees three identical sex buttons, and gets a saved row `Doe · Active`. The same object-literal bug is in the ownership button row. | Herd → Add Rabbit form; saved Herd row | `src/components/animalEditor/useAnimalEditorForm.ts:121`; `src/components/herd/AnimalEditorSections.tsx:57,282-291`, `385-395` |
| W4-1 | **B6** | 4. Backup, restore, CSV | At 390, after pressing `Timestamped Full Backup (.JSON)` or `Herd (.CSV)`, the green `Saved …` status is inserted above `Downloadable Backups` at the top of the panel, outside the 390 × 844 viewport; the visible buttons show no confirmation. At 1280 the same status is visible. | Import / Export → Downloadable Backups | `src/components/hub/HubBackupPanel.tsx:258-266`; `src/components/hub/useHubBackupActions.ts:252-255`, `813-815` |
| W4-2 | **B6** | 4. Backup, restore, CSV | After pressing `Confirm & Replace App Data`, the restore result card renders above the panel; after the confirmation panel collapses, the screen at both 390 and 1280 shows the import section, not the “Restored …” confirmation. The result text is in the DOM but out of view. | Import / Export → Restore / Replace after confirm | `src/components/ImportExportHubScreen.tsx:300,649`; `src/components/hub/RestoreResultCard.tsx:24`; `src/components/hub/useHubBackupActions.ts:675-679` |
| W4-3 | **B6** | 4. Backup, restore, CSV | Backup confirmation says **“1 embedded photos”** at both widths. | Import / Export → backup saved status | `src/components/hub/useHubBackupActions.ts:243,253` |

### Workflow 1 — Google Calendar import (B3; 4 gaps)

**What the keeper sees, in order, at 390 and 1280:**

1. Home → `Settings`. `Calendar Integration & Task Alarms` is closed; expand it.
2. The first element is the warning **“Google sign-in is not ready yet / Connecting may not finish. The rest of the app works without it.”**
3. `Calendar Destination Mode` has three choices and defaults to **`Offline .ICS File Download Only`**. No Google connect, fetch or import button is shown.
4. `Calendar import — incoming` explains the `RAB - bred Buck x Dam` / `Bred - Buck x Dam` / `Due - Buck x Dam` title rules, then says: “To get a file out of Google Calendar: open Google Calendar settings → Export and download the .ics zip.” Sample-calendar and `.ics` upload controls sit here.
5. Switching `Calendar Destination Mode` to `Google Calendar Web Links + .ICS Fallback` reveals the Google block: “Connect your own Google account…”, “What Google sees, only when you send or fetch…”, the manual field `Google OAuth Client ID (Web application)` with placeholder `1234-abcd.apps.googleusercontent.com`, the helper “Only a build without a shipped client needs this.”, a disabled `Connect Google Calendar` button, and `Advanced: paste a short-lived access token`.
6. **Stopped at connect.** Fetching events, reviewing every row, and confirming rows into breedings cannot be walked without the owner's Google client ID. The needed human-cue register entries are `account-calendar-oauth-client-id` and `device-calendar-final-check` (`src/domain/humanAttentionRegister.ts`). No fake connect, fetch or confirmation was performed.
7. At 1280 the same controls are stacked in the right column and the connect button is disabled in the same way; page `scrollWidth` was 1280.

Key screenshots (all 47 captures are listed at the end of PART 1):
![Settings → Calendar Integration & Task Alarms at 390: warning and default Offline .ICS mode](./personal-barn-baseline-2026-12-22-01-calendar-section-390.webp)
![Google connect block at 390: manual OAuth field and disabled Connect button](./personal-barn-baseline-2026-12-22-01-google-connect-390.webp)
![Google connect block at 1280: same disabled state](./personal-barn-baseline-2026-12-22-01-google-connect-1280.webp)

### Workflow 2 — Breeding and nest-box tasks (B4; 2 gaps)

**What the keeper sees, in order, at 390 and 1280:**

1. `Breeding Record` from the bottom nav (390) or primary nav (1280). The page offers `Sire (Buck)`, `Dam (Doe)`, `Breeding Date` (default `12/22/2026`), `Initial Status` (`Bred`), and a checked `Schedule 6 tasks (Expected Kindling: Jan 22, 2027)` box.
2. After choosing `Copper Creek Firestorm (NZR-201)` and `Cinnamon Hollow Ember (NZR-104)` at 390, the preview lists six tasks: `Palpation Check` Jan 5, 2027; **`Place Nestbox` Jan 19, 2027**; `Expected Kindling Check & Kit Count` Jan 22, 2027; `Remove & Clean Nestbox` Feb 12, 2027; `Rebreed Readiness Check` Feb 19, 2027; `Wean Kits` Mar 5, 2027. Place Nestbox is three days before Expected Kindling.
3. Press `Log Rabbit Breeding` → “Logged Cinnamon Hollow Ember × Copper Creek Firestorm and scheduled 6 tasks.” At 1280 the same preview and toast appeared for `Copper Creek Crimson Clover × Copper Creek Firestorm`.
4. Home → `Do Tasks` opens `/dashboard/` (hub top), not the task list (gap W2-1). Using the hub's `Open Tasks` tile opens `/tasks/`.
5. `/tasks/` shows the open chores (`Place Nestbox: Cinnamon Hollow Ember (× Copper Creek Firestorm)` due `Jan 19, 2027`; 11 open · 2 done at 390). Pressing the task check gives “Done: Place Nestbox: Cinnamon Hollow Ember (× Copper Creek Firestorm).” and 10 open · 3 done. After reload and switching to `Done`, the row is still there with `Undo` and due `Jan 19, 2027` (gap W2-2: no `Due` label).
6. At 1280 the same flow passed: new `Place Nestbox: Copper Creek Crimson Clover (× Copper Creek Firestorm)` due Jan 19, 2027; completing it changed 17 open · 3 done → 16 open · 4 done; reload + `Done` still showed the completed row with `Undo` (and the older completed row due Dec 21, 2026).

Key screenshots:
![Breeding preview at 390: six tasks, Place Nestbox Jan 19 vs Expected Kindling Jan 22](./personal-barn-baseline-2026-12-22-02-breeding-preview-390.webp)
![Tasks list at 390: open Place Nestbox due Jan 19, 2027](./personal-barn-baseline-2026-12-22-02-tasks-nestbox-390.webp)
![Tasks Done filter at 390 after reload: completed row with Undo](./personal-barn-baseline-2026-12-22-02-tasks-done-390.webp)
![Breeding preview at 1280: same six-task schedule](./personal-barn-baseline-2026-12-22-02-breeding-preview-1280.webp)

### Workflow 3 — Add an animal with Name + Ear Number (B5; 3 gaps)

**What the keeper sees, in order, at 390 and 1280:**

1. Home → `Open Rabbit herd` (or nav `Herd`) → `/herd/` → `Add Rabbit`.
2. Because sample data is loaded, a dialog comes first: **“Sample rabbit data is still here / This species holds 333 sample records. Remove them before you add your own rabbit, or keep both? …”** with `Remove 333 sample records, then add` and `Keep both`. This walk chose `Keep both`. (The sample-data gate is recorded as observed friction, not counted as a gap.)
3. The `Add Rabbit` form shows `Animal Name *` (required), **`ID`** (optional, placeholder `ID, e.g. NZR-301`), `Sex` buttons `Buck | Doe | Unknown`, `Herd Status` default `Active`, optional `Breed` / `Variety / Color`, and `Save Rabbit`. The `Doe` button is selected in state (`aria-pressed="true"`) but has no visible highlight; all three sex buttons look identical (gap W3-3). `Breed` and `Variety / Color` are optional.
4. At 390 fill only `Animal Name` = `Baseline Kit` and `ID` = `B2-001`, press `Save Rabbit`. A warning panel appears: **“No breed or variety/color — save without a breed? This animal will not show under a breed in herd viewing and will be left out of breed pedigrees. Go Back to add one, or Save Anyway. Your entries are unchanged.”** Focus starts on `Go Back` (gap W3-2).
5. Press `Save Anyway` → toast “Baseline Kit (B2-001) saved.” Search `B2-001` in the Herd search box (accessible label “Search Rabbit by name, ID, registration, GC number, breed, variety”) finds `Baseline Kit | B2-001 | Doe · Active`. The keeper never chose Doe (gap W3-3), and the field is labelled `ID` rather than `Ear Number` (gap W3-1).
6. At 1280 repeat with `Desktop Kit` / `B2-002`; same labels, same warning, same `Save Anyway`, then toast “Desktop Kit (B2-002) saved.” Herd search finds `Desktop Kit | B2-002 | Doe · Active | Unweighed | COI 0.0% · 0/14`.

Key screenshots:
![Add Rabbit form at 390: Animal Name, ID, Sex buttons all visually alike](./personal-barn-baseline-2026-12-22-03-add-animal-form-390.webp)
![Blank-breed warning at 1280: Go Back and Save Anyway](./personal-barn-baseline-2026-12-22-03-add-animal-warning-1280.webp)
![Herd search at 390 finds Baseline Kit B2-001 saved as Doe · Active](./personal-barn-baseline-2026-12-22-03-animal-found-herd-390.webp)
![Herd search at 1280 finds Desktop Kit B2-002](./personal-barn-baseline-2026-12-22-03-animal-found-herd-1280.webp)

### Workflow 4 — Full backup, restore and CSV export (B6; 3 gaps)

**What the keeper sees, in order, at 390 and 1280:**

1. Home → `Open Import / Export` → `/import-export/`. The backup section warns that sample data is included: `293 sample animals will be in this backup` with `Remove sample data` / `Dismiss`; the `Leave sample animals and sample data out of backups` checkbox is unchecked by default.
2. Press `Timestamped Full Backup (.JSON)`. At 390 the browser downloads `pedigree-full-backup-2026-12-22-064046.json` (600,611 bytes): 294 animals, 4 breedings, 14 tasks, 1 photo, including `Baseline Kit` / `B2-001`. The green `Saved …` banner is inserted above the buttons and is outside the 390 viewport (gap W4-1).
3. Press `Herd (.CSV)`. At 390 it downloads `pedigree-export-2026-12-22.csv` (106,596 bytes), 294 data rows plus header; the header starts `Species,Tattoo_ID,Name,Breed,Variety,Sex,Birth_Date,…` and includes `Baseline Kit` / `B2-001`. No CSV confirmation is visible in the 390 viewport (gap W4-1).
4. Press `Restore / Replace (.JSON / .ZIP)` and pick the downloaded backup. The `Backup check` card shows `JSON`, `294 (12 active / 282 archived)`, `Photos 1 · 313 B`, `Breedings / Tasks 4 / 14`, and `Confirm & Replace App Data` / `Cancel`.
5. Press `Confirm & Replace App Data` → the body message reads “Restored 294 animals (12 active, 282 archived) & 1 photo from JSON backup.” and “Restored JSON backup “b2-full-backup.json”.”; Herd search still finds `Baseline Kit | B2-001 | Doe · Active`. The result card is above the viewport at both widths, so the post-restore screenshot shows the import section instead (gap W4-2).
6. At 1280 the workspace now had 295 animals, 5 breedings, 20 tasks. Downloading `pedigree-full-backup-2026-12-22-064436.json` gave 606,239 bytes with 295 animals / 5 breedings / 20 tasks; `pedigree-export-2026-12-22.csv` gave 106,717 bytes and 295 data rows including `Desktop Kit` / `B2-002`. The saved-backup banner at 1280 is visible and says “Saved … (295 animals, 1 embedded photos).” (gap W4-3). Restore check showed 295 animals (13 active / 282 archived), 5 / 20 breedings/tasks; confirm gave “Restored 295 animals (13 active, 282 archived) & 1 photo from JSON backup.” and Herd search after restore still finds `Desktop Kit | B2-002 | Doe · Active`. Backup/restore/CSV data integrity passed at both widths.

Key screenshots:
![Import / Export top at 390: sample-data notice and Downloadable Backups](./personal-barn-baseline-2026-12-22-04-import-export-top-390.webp)
![Backup downloaded at 1280: visible Saved status saying 1 embedded photos](./personal-barn-baseline-2026-12-22-04-backup-downloaded-1280.webp)
![Restore backup check at 1280: counts and Confirm & Replace App Data](./personal-barn-baseline-2026-12-22-04-restore-confirm-1280.webp)
![Restore done at 390: screen shows import area, result text is above viewport](./personal-barn-baseline-2026-12-22-04-restore-done-390.webp)
![Herd search after restore at 1280 finds Desktop Kit B2-002](./personal-barn-baseline-2026-12-22-04-herd-after-restore-1280.webp)

### Screenshots taken (all 47)

All files below sit in `docs/agent/state/` with the prefix `personal-barn-baseline-2026-12-22-`. The list is grouped by workflow and width.

- **Onboarding / build setup (390 × 844):** [step 1](./personal-barn-baseline-2026-12-22-00-onboarding-step1-390.webp), [step 3](./personal-barn-baseline-2026-12-22-00-onboarding-step3-390.webp), [home after sample-herd setup](./personal-barn-baseline-2026-12-22-00-after-setup-home-390.webp).
- **Workflow 1 — Google Calendar import, 390:** [settings top](./personal-barn-baseline-2026-12-22-01-settings-top-390.webp), [calendar section warning + default mode](./personal-barn-baseline-2026-12-22-01-calendar-section-390.webp), [calendar top](./personal-barn-baseline-2026-12-22-01-calendar-top-390.webp), [incoming import card](./personal-barn-baseline-2026-12-22-01-calendar-import-390.webp), [Google connect disabled](./personal-barn-baseline-2026-12-22-01-google-connect-390.webp), [Google connect alt 1](./personal-barn-baseline-2026-12-22-01-calendar-google-connect-390.webp), [Google connect alt 2](./personal-barn-baseline-2026-12-22-01-calendar-google-connect2-390.webp).
- **Workflow 1 — Google Calendar import, 1280:** [calendar top](./personal-barn-baseline-2026-12-22-01-calendar-top-1280.webp), [Google connect disabled](./personal-barn-baseline-2026-12-22-01-google-connect-1280.webp).
- **Workflow 2 — Breeding / tasks, 390:** [breeding top](./personal-barn-baseline-2026-12-22-02-breeding-top-390.webp), [breeding filled](./personal-barn-baseline-2026-12-22-02-breeding-filled-390.webp), [preview six tasks](./personal-barn-baseline-2026-12-22-02-breeding-preview-390.webp), [logged toast](./personal-barn-baseline-2026-12-22-02-breeding-logged-390.webp), [tasks list](./personal-barn-baseline-2026-12-22-02-tasks-list-390.webp), [tasks screen](./personal-barn-baseline-2026-12-22-02-tasks-screen-390.webp), [Place Nestbox open](./personal-barn-baseline-2026-12-22-02-tasks-nestbox-390.webp), [Place Nestbox completed](./personal-barn-baseline-2026-12-22-02-tasks-nestbox-completed-390.webp), [Done filter after reload](./personal-barn-baseline-2026-12-22-02-tasks-done-390.webp).
- **Workflow 2 — Breeding / tasks, 1280:** [preview six tasks](./personal-barn-baseline-2026-12-22-02-breeding-preview-1280.webp), [logged toast](./personal-barn-baseline-2026-12-22-02-breeding-logged-1280.webp), [Place Nestbox open](./personal-barn-baseline-2026-12-22-02-tasks-screen-1280.webp), [task completed](./personal-barn-baseline-2026-12-22-02-tasks-completed-1280.webp), [Done filter after reload](./personal-barn-baseline-2026-12-22-02-tasks-done-1280.webp).
- **Workflow 3 — Name + Ear Number animal, 390:** [empty form](./personal-barn-baseline-2026-12-22-03-add-animal-form-390.webp), [filled form](./personal-barn-baseline-2026-12-22-03-add-animal-filled-390.webp), [saved toast in herd](./personal-barn-baseline-2026-12-22-03-add-animal-saved-herd-390.webp), [animal found in herd](./personal-barn-baseline-2026-12-22-03-animal-found-herd-390.webp).
- **Workflow 3 — Name + Ear Number animal, 1280:** [filled form](./personal-barn-baseline-2026-12-22-03-add-animal-filled-1280.webp), [blank-breed warning](./personal-barn-baseline-2026-12-22-03-add-animal-warning-1280.webp), [saved toast in herd](./personal-barn-baseline-2026-12-22-03-add-animal-saved-1280.webp), [animal found in herd](./personal-barn-baseline-2026-12-22-03-animal-found-herd-1280.webp).
- **Workflow 4 — Backup / restore / CSV, 390:** [import-export top](./personal-barn-baseline-2026-12-22-04-import-export-top-390.webp), [backup downloaded](./personal-barn-baseline-2026-12-22-04-backup-downloaded-390.webp), [CSV export done](./personal-barn-baseline-2026-12-22-04-export-done-390.webp), [restore file chooser](./personal-barn-baseline-2026-12-22-04-restore-upload-390.webp), [restore confirm card](./personal-barn-baseline-2026-12-22-04-restore-confirm-390.webp), [restore done screen](./personal-barn-baseline-2026-12-22-04-restore-done-390.webp), [herd after restore](./personal-barn-baseline-2026-12-22-04-herd-after-restore-390.webp).
- **Workflow 4 — Backup / restore / CSV, 1280:** [import-export top](./personal-barn-baseline-2026-12-22-04-import-export-top-1280.webp), [backup downloaded](./personal-barn-baseline-2026-12-22-04-backup-downloaded-1280.webp), [CSV export done](./personal-barn-baseline-2026-12-22-04-export-done-1280.webp), [restore confirm card](./personal-barn-baseline-2026-12-22-04-restore-confirm-1280.webp), [restore done screen](./personal-barn-baseline-2026-12-22-04-restore-done-1280.webp), [herd after restore](./personal-barn-baseline-2026-12-22-04-herd-after-restore-1280.webp).

## PART 2 — FOR AI / DEVELOPERS

### Run and evidence

- Base: `AskKim/A3-5` `origin/main` `a4b7187cdcb5f673b8205331449fcfe67066165e`; workspace branch `freebuff/8ffb67e69a63cf4e6a3c0fc3`; no source edits.
- Build: `npm run build` PASS; keeper entry `assets/index-DkOMOQZ7.js`, sha256 prefix `ecf03fa393de`; base `/`; served from `dist/` on `127.0.0.1:3010` with SPA fallback.
- Browser: Playwright Chromium headless, persistent profile seeded once through onboarding with the sample Rabbit herd (293 sample animals, 327 records). 390 × 844 first, then 1280 × 900 in the same profile. 47 PNG captures; zero console errors.
- At 1280, a second breeding (`Copper Creek Crimson Clover × Copper Creek Firestorm`) was logged; the form accepted it even though a pairing between the same sire and dam already existed. This is recorded as an observation only, not counted as a gap.
- 1280 `scrollWidth` was measured at 1280 on the calendar screen; no horizontal overflow was seen in the captures.

### Observed task schedule (identical at 390 and 1280)

Breeding date `2026-12-22`, initial status `Bred`, `Schedule 6 tasks` checked; preview and Tasks page agree:

| Chore | Due date (2027) | Days vs expected kindling |
| --- | --- | --- |
| Palpation Check | Jan 5 | — |
| Place Nestbox | Jan 19 | **3 days before** |
| Expected Kindling Check & Kit Count | Jan 22 | due date |
| Remove & Clean Nestbox | Feb 12 | — |
| Rebreed Readiness Check | Feb 19 | — |
| Wean Kits | Mar 5 | — |

390: logged `Cinnamon Hollow Ember × Copper Creek Firestorm`; Tasks 11 open · 2 done → 10 open · 3 done after `Complete Place Nestbox…`; reload + `Done` retained row with `Undo`. 1280: logged `Copper Creek Crimson Clover × Copper Creek Firestorm`; Tasks 17 open · 3 done → 16 open · 4 done; reload + `Done` retained the new row due Jan 19, 2027 alongside the older completed row due Dec 21, 2026.

### Observed backup / CSV / restore data

| Width | Full backup file | Bytes | Animals | Breedings | Tasks | CSV rows (data, excl. header) | CSV bytes |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 390 | `pedigree-full-backup-2026-12-22-064046.json` | 600,611 | 294 (12 active / 282 archived) | 4 | 14 | 294 | 106,596 |
| 1280 | `pedigree-full-backup-2026-12-22-064436.json` | 606,239 | 295 (13 active / 282 archived) | 5 | 20 | 295 | 106,717 |

- Both backups included `Baseline Kit` (`B2-001`); the 1280 backup also included `Desktop Kit` (`B2-002`). Both CSVs included the same animals in the data rows.
- 390 restore of `b2-full-backup.json` (copy of the 390 backup): preview `294 (12 active / 282 archived)`, Photos `1 · 313 B`, Breedings/Tasks `4 / 14`; observed messages “Restored 294 animals (12 active, 282 archived) & 1 photo from JSON backup.” and `Restored JSON backup "b2-full-backup.json".`; Herd search found `Baseline Kit | B2-001 | Doe · Active`.
- 1280 restore of `b2-full-backup-1280.json`: preview `295 (13 active / 282 archived)`, Photos `1 · 313 B`, Breedings/Tasks `5 / 20`; confirm message “Restored 295 animals (13 active, 282 archived) & 1 photo from JSON backup.”; Herd search found `Desktop Kit | B2-002 | Doe · Active`.
- CSV header begins `Species,Tattoo_ID,Name,Breed,Variety,Sex,Birth_Date,…` (`src/domain/csvExport.ts:102,111,113`).

### Source anchors for gaps

| Gap | Code anchor | Evidence |
| --- | --- | --- |
| W1-1 | `src/domain/models/settingsAndSpecies.ts:58` (`deliveryMode: 'offline_ics'`); `src/components/settings-sync/CalendarSection.tsx:360` (`deliveryMode === 'google_calendar'`) | Screenshot `01-calendar-section-390.webp`: default radio is `Offline .ICS File Download Only`; connect block absent until radio changes. |
| W1-2 | `src/components/settings-sync/CalendarSection.tsx:154`; `src/components/ActionNotice.tsx:60-70` | `GoogleSignInNotice` renders “Google sign-in is not ready yet / Connecting may not finish. The rest of the app works without it.” |
| W1-3 | `src/app/pedigreeCalendarClient.ts:166-174` (`VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID`, `hasShippedGoogleCalendarClientId`); `src/components/settings-sync/CalendarSection.tsx:372-413` | Fresh build has no `#google-oauth-client-id`; `Connect Google Calendar` `disabled=true`; human-cue `account-calendar-oauth-client-id` in `src/domain/humanAttentionRegister.ts:778`; full verification remains `device-calendar-final-check` at line 1033. |
| W1-4 | `src/components/settings-sync/CalendarSection.tsx:213-224` (incoming copy), `355-548` (Google block inside incoming area) | Keeper sees manual Google export instructions before the connect panel. |
| W2-1 | `src/components/HomeSpeciesScreen.tsx:931-938` | At 390 and 1280, `Do Tasks` navigated to `/dashboard/`; hub `Open Tasks` tile count = 1 and leads to `/tasks/`. |
| W2-2 | `src/components/TasksScreen.tsx:90-95` (`dueLabel`: completed returns bare `date`), rendered at `:625-627` | `Done` filter after reload: `Place Nestbox … | Completed | Undo | Jan 19, 2027 | Nestbox | High` (and older `Dec 21, 2026` row), no `Due`. |
| W3-1 | `src/domain/models/helpers.ts:955-963` (`getSpeciesIdentifierLabels` returns `fieldLabel: 'ID'`, placeholder `ID, e.g. NZR-301` for rabbit); `src/components/HerdScreen.tsx:246,1426`; `src/domain/csvExport.ts:102,111,113` | Form labels `Animal Name *` / `ID`; Herd search accessible label says `ID`; CSV header uses `Tattoo_ID`, `Sire_Tattoo_ID`, `Dam_Tattoo_ID`. |
| W3-2 | `src/components/AnimalEditorModal.tsx:1179-1185` (blank-breed guard), `2106-2134` (warning markup, `Go Back` / `Save Anyway`); focus effect `:472-475` | Screenshot `03-add-animal-warning-1280.webp`; warning text “No breed or variety/color — save without a breed? … left out of breed pedigrees. Go Back to add one, or Save Anyway. Your entries are unchanged.” |
| W3-3 | `src/components/animalEditor/useAnimalEditorForm.ts:121` (`sex: forcedSex || initialAnimal?.sex || 'Female'`); `src/components/herd/AnimalEditorSections.tsx:57,282-291` (`? {EDITOR_ACTIVE_FILL_CLASS}` renders object text instead of class), same at `:385-395` for ownership | Playwright on Add Rabbit: `Doe` has `aria-pressed="true"`, computed `backgroundColor: rgba(0, 0, 0, 0)`; all three sex buttons identical; saved row `Doe · Active`. |
| W4-1 | `src/components/hub/HubBackupPanel.tsx:258-266` (feedback rendered at top of panel); `src/components/hub/useHubBackupActions.ts:252-255` (backup feedback), `813-815` (CSV feedback) | 390 screenshots `04-backup-downloaded-390.webp` / `04-export-done-390.webp` show buttons only; 1280 `04-backup-downloaded-1280.webp` shows `Saved …` banner above the buttons. |
| W4-2 | `src/components/ImportExportHubScreen.tsx:300,649` (`RestoreResultCard lines={restoreResultLines}` rendered above panels); `src/components/hub/RestoreResultCard.tsx:24`; `src/components/hub/useHubBackupActions.ts:675-679` (`publishRestoreSummary`) | Both widths post-restore screenshots (`04-restore-done-390.webp`, `04-restore-done-1280.webp`) show the import area, not `Restored …`; body innerText contains the result card text. |
| W4-3 | `src/components/hub/useHubBackupActions.ts:243,253` | 1280 status text: “Saved pedigree-full-backup-2026-12-22-064436.json to your browser's Downloads folder (295 animals, 1 embedded photos).” |

### Scope and follow-up

- This page is baseline evidence only. It changes no source, test, ceiling, config, defer/omission file, master prompt, scorecard, deploy file or chunk budget.
- B3 owns Workflow 1 gaps; B4 owns Workflow 2 gaps; B5 owns Workflow 3 gaps (plus the form/search part of W3-1); B6 owns Workflow 4 gaps (plus the CSV-header part of W3-1). The owner-dependent Google connect step stays on `account-calendar-oauth-client-id` and `device-calendar-final-check` in `src/domain/humanAttentionRegister.ts`.
