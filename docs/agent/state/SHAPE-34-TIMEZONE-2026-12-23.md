SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Change the device date and time zone — idle shape 34 walk (2026-12-23)

**Last-Edited Timestamp:** 2026-12-23
**Job:** look job, `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` shape 34: "Change the device's date and time zone, then add a record. Done when every date that moved is listed." No work order opened; no plan claimed in `AskKim/staging`.
**Base:** fresh `AskKim/A3-5` `origin/main` `11dca447ab8d514b4c6ce5cc35d7ce16cd998086` (`11dca447a`). The brief named `e5191ede3`; main had moved, and the current head at start was `11dca447a` (the previous shape 39 docs landing). Docs only: no app source, test, gate, cap, ceiling, prompt, `AGENTS.md` or `AskKim/Pedigree` change.
**Keeper build:** `npm run build` on `11dca447a` (base `/`, keeper build): `dist/build.json` `entry: assets/index-D7_uruVq.js`, `appVersion: 0.1.0-alpha.4`, `builtAt: 2026-12-23T09:07:48.582Z`, `commit: 11dca447`, `dev: false`; PWA precache 126 entries / 4652.95 KiB.
**Browser and profile:** Playwright 1.65.2, headless Chromium (build 1255), one fresh persistent profile (`launchPersistentContext`) opened and closed for each state; viewport switched to 390 × 844 and 1280 × 900 for every screenshot. Not a phone, installed PWA, Firefox, Safari or WebView.
**Device changes simulated:** time zone by the Playwright context option `timezoneId`; clock by `page.clock.install({ time })` (Playwright's clock; no `Emulation.setTimezoneOverride`). Baseline `America/Chicago` at `2026-12-23T20:00:00Z` (Dec 23, 2:00 PM CST); changed `Pacific/Kiritimati` (+14) at `2026-12-24T10:30:00Z` (Dec 25, 12:30 AM +14, past midnight); back `America/Chicago` at `2026-12-24T10:30:00Z` (Dec 24, 4:30 AM CST).
**Server clock:** loopback static server on `127.0.0.1:3019` serving `dist/`; its HTTP `Date` header was set to the same simulated clock in each state, because the app measures device clock skew from the server `Date` header (`src/domain/models/helpers.ts:110-131`, `src/storage/storageProtection.ts:671-687`, `src/app/pedigreeAppWiring.ts:212`, `src/App.tsx:1368-1398`). A probe with the real server date on the same origin is recorded below.
**Workspace:** fresh profile; Getting Started `Timezone Walk Farm`, Rabbit, `Add your first animal`, empty. Three rabbits added through `Add Rabbit` with one optimized photo each (`public/pedigree-192x192.png`): **Amber** (Doe, birth 2024-03-15), **Bramble** (Buck, 2023-06-02), **Cedar** (Doe, 2025-11-20). Records: Amber care log `Journal Note` dated 2026-12-20 (`Timezone walk note` / `Added before the change`); task `Timezone walk task` due 2026-12-23; `Tidy app data` task auto-added due 2027-04-23 when Import/Export first opened; `Save a backup` (manual Local Backup Copy); downloaded `Timestamped Full Backup (.JSON)` and `Herd (.CSV)`. After the change, one more record on Cedar: care log `Journal Note` with the form's default date `2026-12-25` (`Timezone walk note 2` / `Added after the change`), then `Save a backup` and JSON/CSV downloads again. After changing back, every screen was read again and JSON/CSV downloaded again.
**Screenshots:** `docs/agent/state/shape34-timezone-2026-12-23/` (56 WebP files = 28 names × 390 and 1280).
**Result:** **MET — no calendar fact shifted.** Every keeper-visible date that moved is a local-time stamp or a "today" label, and each moved correctly.

## PART 1 — FOR HUMANS

### The one-line verdict

**No calendar fact (a birth date, a care log date, a task due date) shifted with the device's date or time zone.** All local-time stamps and "today" labels moved, and each moved correctly for the new zone and clock.

### What a show or leg date shows

The keeper build has **no show or leg date**: `MODULE_STATUS` (`src/app/moduleHiderIds.ts:125-170`) leaves `shows` and `e-legs` hidden (their default in `src/app/contentPluginManifest.ts:213-224` is `hidden`). The care-log type list drops `Show / Leg` (`src/components/herd/HerdCareJournal.tsx:195-197`); the runtime list was `Weight Check`, `Palpation`, `Ultrasound`, `Health / Vet`, `Health Score / BCS`, `Grooming & Hoof`, `Journal Note` in every state. No show or leg record was created; the show date case is covered by the two stored calendar dates that do exist (birth dates and task due dates).

### How many screens and date fields were checked

- **Screens (13 views, all three states):** the 10 keeper routes `/` (All Species Home), `/dashboard/` (Species Hub), `/herd/`, `/bench/`, `/breeding/`, `/pedigree/`, `/memo/`, `/tasks/`, `/import-export/`, `/settings/`, plus the animal profile (Amber/Bramble/Cedar), the Edit dialog (Birth Date parts) and the care-log form. Date-like text appeared on 6 of the 10 routes (Home, Dashboard, Tasks, Import/Export; Herd only inside an animal profile; Settings none while backup status was up to date).
- **Date/time fields and rows read on screen: 18:**
  1. Amber profile birth date
  2. Bramble profile birth date
  3. Cedar profile birth date
  4. Edit dialog Birth Date month / day / year (Amber and Cedar read; 6 values)
  5. Amber care-log row date
  6. Cedar care-log row date (new record)
  7. Care-log form `Entry date` default ("today")
  8. Tasks row: `Timezone walk task` status and date text
  9. Tasks row: `Tidy app data` due date
  10. Species Hub task rows (both tasks)
  11. Home `Week Ahead` strip today count
  12. Import/Export `Last:` / `Last backup:` label
  13. Import/Export `Latest change:` label and backup-status sentence
  14. Import/Export Local Backups list rows (OPFS Monthly, OPFS Manual ×2, IndexedDB fallback ×3)
  15. Import/Export Download file names and Restore aria-label timestamps
  16. Import/Export relative backup age (`just now` / `14h ago`)
  17. Clock-skew banner (real server Date probe)
  18. Save/notice lines with dates (`Task Timezone walk task saved. Next due 2026-12-23.`, `Task Tidy app data saved. Next due 2027-04-23.`)
- **Exported files opened: 3 formats** — `Timestamped Full Backup (.JSON)` (3 downloads), `Herd (.CSV)` (3 downloads), one Local Backup Copy `.vault.zip` (1 download).

### Calendar facts did not move (correct)

Stored calendar dates read the same in all three states. Screenshots are `-390.webp` and `-1280.webp` pairs in `docs/agent/state/shape34-timezone-2026-12-23/`.

| Field | Screen | Baseline (Chicago, Dec 23 2:00 PM) | After change (Kiritimati, Dec 25 12:30 AM) | Back (Chicago, Dec 24 4:30 AM) | Screenshots |
| --- | --- | --- | --- | --- | --- |
| Amber birth date | Herd → Amber profile; Edit dialog | `Doe · Birth Date Mar 15, 2024`; parts `03` / `15` / `2024` | same; parts `03` / `15` / `2024` | same; parts `03` / `15` / `2024` | `02-baseline-birth-date`, `07-after-birth-date`, `14-back-birth-date` |
| Bramble birth date | Herd → Bramble profile | `Buck · Birth Date Jun 2, 2023` | same | same | read in all three states (profile); JSON `2023-06-02`, CSV `2023-06-02` |
| Cedar birth date | Herd → Cedar profile; Edit dialog | `Doe · Birth Date Nov 20, 2025`; parts `11` / `20` / `2025` | same; parts `11` / `20` / `2025` | same; parts `11` / `20` / `2025` | `09-after-new-record`, `16-back-new-record` (profile); read in all three states |
| Amber care log date | Herd → Amber profile care journal | `Dec 20, 2026 · Journal Note · Added before the change` | same | same | `03-baseline-care-log`, `08-after-care-log`, `15-back-care-log` |
| Cedar new care log date | Herd → Cedar profile care journal | (not added yet) | `Dec 25, 2026 · Journal Note · Added after the change` | same | `09-after-new-record`, `16-back-new-record` |
| Task due date (the date itself) | Tasks row; Species Hub row | `Dec 23, 2026` | `Dec 23, 2026` (status word changed, below) | `Dec 23, 2026` | `05-baseline-tasks`, `12-after-tasks`, `17-back-tasks`; `26-baseline-dashboard`, `11-after-dashboard-due-dates`, `18-back-dashboard-due-dates` |
| `Tidy app data` due date | Tasks row; Species Hub row | `Due Apr 23, 2027` | same | same | same pairs |
| Exported JSON calendar fields | Opened file | `birthDateIso` `2024-03-15`, `2023-06-02`, `2025-11-20`; `careLogs[].dateIso` `2026-12-20`; `tasks[].dueDateIso` `2026-12-23`, `2027-04-23` | same plus new care log `dateIso` `2026-12-25` | same | files: `pedigree-full-backup-2026-12-23-140002.json`, `...-2026-12-25-003002.json`, `...-2026-12-24-043002.json` |
| Exported CSV `Birth_Date` / `Updated_At_UTC` | Opened file | `2024-03-15`, `2023-06-02`, `2025-11-20`; `2026-12-23T20:00:03.941Z`, `:08.501Z`, `:12.868Z` | same | same | `timezone-walk-farm-export-2026-12-23.csv`, `...-2026-12-25.csv`, `...-2026-12-24.csv` |
| Local backup file names (UTC) | Import/Export Download/Delete names; downloaded ZIP name | `monthly-2026-12-202612232000043-c988f7.vault.zip`; `manual-vault-202612232000019-f6c362.vault.zip` | same, plus new `manual-vault-202612241030019-e5b4b6.vault.zip` | same three names | `06-baseline-local-backups`, `13-after-local-backups`, `19-back-local-backups` |
| Local backup ZIP envelope | Opened `.vault.zip` → `vault-backup.json` | — | — | `createdAtIso` `2026-12-24T10:30:01.908Z`; ZIP entry date `2026-12-25 00:30`; `note` `Banner 1-click save` | downloaded at back state |
| IndexedDB fallback delete names (UTC ISO) | Import/Export Delete aria-labels | `2026-12-23T20:00:04.080Z`, `:079Z`, `:078Z` | `2026-12-24T10:30:03.754Z`, `:753Z`, `:752Z` (the write clock, not a zone shift) | `2026-12-24T10:30:03.755Z`, `:754Z`, `:753Z` | `06`, `13`, `19` |

### Dates that moved (all correct local times)

Each moved because it is a local-time rendering of a real instant or the device's "today". None is a calendar fact. Old → new text is the keeper-visible text on that screen.

| # | Field | Screen | Baseline (Chicago, Dec 23 2:00 PM CST) | After change (Kiritimati, Dec 25 12:30 AM +14) | Back (Chicago, Dec 24 4:30 AM CST) | Why it is correct | Screenshots |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Care-log form `Entry date` default | Herd → Amber profile → `Log weight or care` | `12/23/2026` (value `2026-12-23`) | `12/25/2026` (value `2026-12-25`) | `12/24/2026` (value `2026-12-24`) | Device-local "today" (`todayDateIso`, local getters); the record saved after the change stored `2026-12-25` and showed `Dec 25, 2026` | `23-baseline-care-log-form`, `24-after-care-log-form`, `25-back-care-log-form` |
| 2 | Task row status | Tasks | `Today: Dec 23, 2026` + badge `Today` | `Overdue: Dec 23, 2026` + badge `Overdue` | same `Overdue` | Status compares the stored due date with local today; the due date itself stays `Dec 23, 2026` | `05-baseline-tasks`, `12-after-tasks`, `17-back-tasks` |
| 3 | Task row status | Species Hub (Dashboard) | `Due Dec 23, 2026` | `Overdue: Dec 23, 2026` | same `Overdue` | Same rule; date text unchanged | `26-baseline-dashboard`, `11-after-dashboard-due-dates`, `18-back-dashboard-due-dates` |
| 4 | `Week Ahead` today count | All Species Home | `1 today · 0 upcoming` | `1 overdue · 0 today · 0 upcoming` | same `1 overdue · 0 today · 0 upcoming` | Counts tasks against local today | `04-baseline-home`, `10-after-home`, `20-back-home` |
| 5 | `Last:` / `Last backup:` label | Import/Export header and status card | `Dec 23, 2026, 2:00 PM (.JSON)` | `Dec 24, 2026, 10:00 AM (.JSON)` before the new record/export; `Dec 25, 2026, 12:30 AM (.JSON)` after the new export | `Dec 24, 2026, 4:30 AM (.JSON)` | `formatLocalDateTimeReadable` renders the stored export instant (`exportedAtIso`); same instant, new zone | `27-baseline-backup-status`, `28-after-backup-status`, `29-back-backup-status` |
| 6 | `Latest change:` + sentence | Import/Export status card | `Latest change: Dec 23, 2026, 2:00 PM`; `...covered by your backup from Dec 23, 2026, 2:00 PM.` | `Dec 24, 2026, 10:00 AM` before the new record; `Dec 25, 2026, 12:30 AM` after the new record and export | `Dec 24, 2026, 4:30 AM` | Local rendering of the latest record `updatedAt` instant | `27-baseline-backup-status`, `28-after-backup-status`, `29-back-backup-status` |
| 7 | Local Backups list rows | Import/Export → Local Backups | Monthly `12/23/2026, 2:00:04 PM`; Manual `12/23/2026, 2:00:01 PM`; Fallback `12/23/2026, 2:00:04 PM` (walked profile; screenshot 06 shows `2:00:03 PM` / `2:00:01 PM` / `2:00:03 PM`, see footnote) | New Manual `12/25/2026, 12:30:01 AM`; Monthly `12/24/2026, 10:00:04 AM`; old Manual `12/24/2026, 10:00:01 AM`; Fallback rows `12/25/2026, 12:30:03 AM` | New Manual `12/24/2026, 4:30:01 AM`; Monthly `12/23/2026, 2:00:04 PM`; old Manual `12/23/2026, 2:00:01 PM`; Fallback rows `12/24/2026, 4:30:03 AM` | Each row is `new Date(createdAtIso).toLocaleString('en-US')`: an instant in local time. Same baselines return to the same text after changing back | `06-baseline-local-backups`, `13-after-local-backups`, `19-back-local-backups` |
| 8 | Restore button name (aria-label) | Import/Export → Local Backups | `Restore Manual Backup Copy from 12/23/2026, 2:00:01 PM, 6.7 KB` | `... from 12/24/2026, 10:00:01 AM, 6.7 KB`; new one `... from 12/25/2026, 12:30:01 AM, 6.9 KB` | old `... from 12/23/2026, 2:00:01 PM, 6.7 KB`; new `... from 12/24/2026, 4:30:01 AM, 6.9 KB` | Same local rendering as the row | `06`, `13`, `19` |
| 9 | Relative backup age | Import/Export status card | `just now` | `14h ago` before the new record/export (baseline export 20:00Z vs simulated 10:30Z next day); `just now` after | `just now` | Relative to the simulated clock; expected | `27`, `28`, `29` |
| 10 | Exported file names and local export stamp | Downloaded files; `Saved …` line on Import/Export | JSON `pedigree-full-backup-2026-12-23-140002.json`; CSV `timezone-walk-farm-export-2026-12-23.csv`; JSON `exportedAtLocal` `12/23/2026, 2:00:02 PM`, `exportedAtIsoUtc` `2026-12-23T20:00:02.505Z` | JSON `pedigree-full-backup-2026-12-25-003002.json`; CSV `timezone-walk-farm-export-2026-12-25.csv`; `exportedAtLocal` `12/25/2026, 12:30:02 AM`, `exportedAtIsoUtc` `2026-12-24T10:30:02.357Z` | JSON `pedigree-full-backup-2026-12-24-043002.json`; CSV `timezone-walk-farm-export-2026-12-24.csv`; `exportedAtLocal` `12/24/2026, 4:30:02 AM`, `exportedAtIsoUtc` `2026-12-24T10:30:02.416Z` | File names and `exportedAtLocal` use local wall-clock (`formatTimestampedBackupSlug`, `todayDateIso`); `exportedAtIsoUtc` moved only because the simulated clock moved | file contents; `27`, `28`, `29` |
| 11 | New local backup file name | Downloaded `.vault.zip` name | (created after the change) | `manual-vault-202612241030019-e5b4b6.vault.zip` while its row reads `12/25/2026, 12:30:01 AM` | same file name | File name is the UTC stamp (`compactStamp(nowIsoUtc())`), the row is local time; the difference is the designed UTC-vs-local pair, not a shifted calendar date | `13-after-local-backups`, `19-back-local-backups` |
| 12 | Clock-skew banner | Herd (banner above any screen) | none (server `Date` matched the simulated clock) | none with matched server `Date`; with the **real** server `Date` on the same origin: `This device's clock is about 25 hours ahead` and `Your edits are still saved in the right order. Set this device's date and time to automatic so due-date alerts ring on time.`; the care-log `Entry date` default was corrected to `2026-12-23` | not shown (matched server) | Online, the app trusts the server `Date` over the device clock for skew and `todayDateIso`; the banner and correction are correct behaviour | `22-clock-skew-banner-real-server` |

**Footnote on screenshot 06:** the baseline Local Backups pair was framed in a second fresh profile with the same seed so the rows show at 390 as well as 1280; its Monthly and Fallback rows read `12/23/2026, 2:00:03 PM` and its Manual row `12/23/2026, 2:00:01 PM` — one second from the walked profile's `2:00:04 PM`. The date and hour are the same; all other baseline shots use the walked profile.

### Reminder and banner times

- The Herd backup banner's `Remind me in 24 hours` is a button with no displayed time; the banner text on Herd (`No copy saved off this device yet` / `Local Backup Copies stay in this browser...`) has no date. After `Save a backup` the toast read `Saved Backup Copy (3 animals, 3 photos · 6.7 KB)` (no date).
- The only dated banner is the clock-skew banner in row 12 above; it shows a duration (`about 25 hours ahead`), not a date.
- Notice lines: `Task Timezone walk task saved. Next due 2026-12-23.` and `Task Tidy app data saved. Next due 2027-04-23.` were shown on the baseline saves/task creation. The due dates are stored calendar dates (`2026-12-23`, `2027-04-23`) and did not move; the notice was not shown again.
- Settings showed no `Last backup` / `Latest change` line in any recorded state because backup status was up to date after the JSON export; the same line appears there only inside the backup-not-current alert (`src/components/settings-sync/SettingsOverviewPanel.tsx:387-406`) and uses the same `Latest change` label as Import/Export.

### Exported files opened

| File | Dates written in it | Baseline | After change | Back |
| --- | --- | --- | --- | --- |
| `pedigree-full-backup-…json` | file name; `exportedAtIsoUtc`; `exportedAtLocal` | `…-2026-12-23-140002.json`; `2026-12-23T20:00:02.505Z`; `12/23/2026, 2:00:02 PM` | `…-2026-12-25-003002.json`; `2026-12-24T10:30:02.357Z`; `12/25/2026, 12:30:02 AM` | `…-2026-12-24-043002.json`; `2026-12-24T10:30:02.416Z`; `12/24/2026, 4:30:02 AM` |
| `…json` | `animals[].birthDateIso`; `animals[].createdAt` | `2024-03-15`, `2023-06-02`, `2025-11-20`; `2026-12-23T20:00:03.941Z`, `:08.501Z`, `:12.868Z` | identical values | identical values |
| `…json` | `careLogs[].dateIso`; `tasks[].dueDateIso` | `2026-12-20`; `2026-12-23`, `2027-04-23` | plus new care log `2026-12-25`; same due dates | same |
| `timezone-walk-farm-export-…csv` | file name; `Birth_Date`; `Updated_At_UTC` | `…-2026-12-23.csv`; `2024-03-15`, `2023-06-02`, `2025-11-20`; `2026-12-23T20:00:03.941Z`, `:08.501Z`, `:12.868Z` | `…-2026-12-25.csv`; same dates | `…-2026-12-24.csv`; same dates |
| `manual-vault-202612241030019-e5b4b6.vault.zip` → `vault-backup.json` | ZIP entry time; envelope `createdAtIso` | — | — | entry `2026-12-25 00:30`; `createdAtIso` `2026-12-24T10:30:01.908Z`; inner calendar dates read the same |

### Screenshots

All files are in `docs/agent/state/shape34-timezone-2026-12-23/`; every name has a `-390.webp` (390 × 844) and a `-1280.webp` (1280 × 900) version.

| File stem | Shows |
| --- | --- |
| `01-baseline-herd` | Herd top, `Active (3)`, Amber / Bramble / Cedar, backup banner before any zone change. |
| `02-baseline-birth-date` | Herd → Amber profile: `Doe · Birth Date Mar 15, 2024`. |
| `03-baseline-care-log` | Herd → Amber profile care journal: `Dec 20, 2026 · Journal Note · Added before the change`. |
| `04-baseline-home` | All Species Home: `1 Due / Overdue Task` (`Timezone walk task`) and `Week Ahead — Next 7 Days` `1 today · 0 upcoming`. |
| `05-baseline-tasks` | Tasks: `Today: Dec 23, 2026` and `Today` badge; `Tidy app data` `Due Apr 23, 2027`. |
| `06-baseline-local-backups` | Import/Export Local Backups rows: Monthly `12/23/2026, 2:00:03 PM`, Manual `12/23/2026, 2:00:01 PM`, Fallback `12/23/2026, 2:00:03 PM` (see footnote). |
| `07-after-birth-date` | Amber profile after change: `Doe · Birth Date Mar 15, 2024` unchanged. |
| `08-after-care-log` | Amber profile after change: `Dec 20, 2026 · Journal Note` unchanged. |
| `09-after-new-record` | Cedar profile after change: `Doe · Birth Date Nov 20, 2025` and new `Dec 25, 2026 · Journal Note · Added after the change`. |
| `10-after-home` | Home after change: `1 overdue · 0 today · 0 upcoming`. |
| `11-after-dashboard-due-dates` | Species Hub after change: `Overdue: Dec 23, 2026` and `Due Apr 23, 2027`. |
| `12-after-tasks` | Tasks after change: `Overdue: Dec 23, 2026` and `Due Apr 23, 2027`. |
| `13-after-local-backups` | Local Backups after change: new Manual `12/25/2026, 12:30:01 AM`, Monthly `12/24/2026, 10:00:04 AM`, old Manual `12/24/2026, 10:00:01 AM`. |
| `14-back-birth-date` | Amber profile after change back: `Doe · Birth Date Mar 15, 2024`. |
| `15-back-care-log` | Amber profile back: `Dec 20, 2026 · Journal Note`. |
| `16-back-new-record` | Cedar profile back: `Dec 25, 2026 · Journal Note · Added after the change` (stays Dec 25). |
| `17-back-tasks` | Tasks back: `Overdue: Dec 23, 2026`, `Due Apr 23, 2027`. |
| `18-back-dashboard-due-dates` | Species Hub back: `Overdue: Dec 23, 2026`, `Due Apr 23, 2027`. |
| `19-back-local-backups` | Local Backups back: new Manual `12/24/2026, 4:30:01 AM`, Monthly `12/23/2026, 2:00:04 PM`, old Manual `12/23/2026, 2:00:01 PM`. |
| `20-back-home` | Home back: `1 overdue · 0 today · 0 upcoming`. |
| `22-clock-skew-banner-real-server` | Herd → Amber profile with the real server `Date`: `This device's clock is about 25 hours ahead`. |
| `23-baseline-care-log-form` | Amber profile care-log form baseline: `Entry date 12/23/2026`. |
| `24-after-care-log-form` | Care-log form after change: `Entry date 12/25/2026`. |
| `25-back-care-log-form` | Care-log form back: `Entry date 12/24/2026`. |
| `26-baseline-dashboard` | Species Hub baseline: `Due Dec 23, 2026`, `Due Apr 23, 2027`. |
| `27-baseline-backup-status` | Import/Export baseline: `Last backup: Dec 23, 2026, 2:00 PM (.JSON)`, `Latest change: Dec 23, 2026, 2:00 PM`. |
| `28-after-backup-status` | Import/Export after change: `Last backup: Dec 25, 2026, 12:30 AM (.JSON)`, `Latest change: Dec 25, 2026, 12:30 AM`. |
| `29-back-backup-status` | Import/Export back: `Last backup: Dec 24, 2026, 4:30 AM (.JSON)`, `Latest change: Dec 24, 2026, 4:30 AM`. |

![390 × 844: Amber profile birth date in the baseline](./shape34-timezone-2026-12-23/02-baseline-birth-date-390.webp)

![1280 × 900: Amber profile birth date after the zone and clock change, unchanged](./shape34-timezone-2026-12-23/07-after-birth-date-1280.webp)

![390 × 844: the new Cedar care log saved after the change, Dec 25, 2026](./shape34-timezone-2026-12-23/09-after-new-record-390.webp)

![1280 × 900: Local Backups rows after the change](./shape34-timezone-2026-12-23/13-after-local-backups-1280.webp)

![390 × 844: Local Backups rows after changing back](./shape34-timezone-2026-12-23/19-back-local-backups-390.webp)

![390 × 844: Tasks row moved from Today to Overdue, due date unchanged](./shape34-timezone-2026-12-23/12-after-tasks-390.webp)

![390 × 844: clock-skew banner with the real server date](./shape34-timezone-2026-12-23/22-clock-skew-banner-real-server-390.webp)

### Limits

- One browser only: headless Chromium on loopback, desktop engine at both viewport widths; not a phone, installed PWA, WebKit, Firefox or the Android WebView shell.
- Time zone was changed by reopening the same profile with a new Playwright `timezoneId` (as asked); the clock was simulated with Playwright's `page.clock` and the loopback server's `Date` header was matched to it so the app's own skew compensation did not cancel the shift. A real device clock change while online would be partly corrected from the server `Date` (row 12); offline behavior was not walked.
- The keeper build hides `shows`, `e-legs` and other modules, so show, leg, breeding-calendar, economics, CRM, reports and calendar dates were not walked; no breeding record was created, so no due-date or kindling dates were in this workspace.
- The Settings backup-alert date line was not captured because the recorded states were up to date after the first export.
- One second of timing separates the walked profile's baseline Local Backups row (`2:00:04 PM`) from the fresh re-creation used for screenshot 06 (`2:00:03 PM`); see the footnote.
- `page.clock` shifts the page's `Date`, not the service worker's clock; no worker-scheduled date was involved in this walk.

## PART 2 — FOR AI / DEVELOPERS

### Shape and verdict

- Shape 34 (`AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`): "Change the device's date and time zone, then add a record. Done when every date that moved is listed."
- Verdict: **MET**. No calendar fact shifted. Stored `YYYY-MM-DD` date fields render with UTC (`formatReadableDate`, `src/domain/models/helpers.ts:1047-1066`) and were identical in all three states: birth dates (`2024-03-15`, `2023-06-02`, `2025-11-20`), care-log dates (`2026-12-20`, new `2026-12-25`), task due dates (`2026-12-23`, `2027-04-23`), in the UI and in the exported JSON/CSV/ZIP. Instants and "today" follow the device zone/clock and moved correctly: care-log `Entry date` default `2026-12-23` → `2026-12-25` → `2026-12-24`; `Today: Dec 23, 2026` → `Overdue: Dec 23, 2026`; Home `1 today` → `1 overdue · 0 today`; Import/Export `Last backup`/`Latest change` `Dec 23, 2026, 2:00 PM` → `Dec 24, 2026, 10:00 AM` → (`Dec 25, 2026, 12:30 AM` after the new record) → `Dec 24, 2026, 4:30 AM`; Local Backups rows and Restore names `12/23/2026, 2:00:01 PM` → `12/24/2026, 10:00:01 AM` → `12/23/2026, 2:00:01 PM`; JSON/CSV export file names and `exportedAtLocal` follow local time. No defect id raised.
- The new record after the change (Cedar care log `Journal Note`, default date `2026-12-25`, short note `Timezone walk note 2`, details `Added after the change`) saved as `2026-12-25` and read `Dec 25, 2026 · Journal Note · Added after the change` after the change and after changing back.

### Method

1. Fresh `AskKim/A3-5` `origin/main` `11dca447a`; `rm -rf dist && npm run build` gave the keeper build (`dist/build.json` above; precache `126 entries (4652.95 KiB)`).
2. `/tmp/shape34/server.mjs` serves `dist/` on `127.0.0.1:3019`, SPA fallback to `index.html`, `Cache-Control: no-store` for `sw.js`, `version.json`, `status.json`, `build.json`, logs every request to `/tmp/shape34/requests.log`, and sets the HTTP `Date` header from `/tmp/shape34/server-date.txt` (or omits the override when the file says `REAL`).
3. `/tmp/shape34/lib.cjs` launches `chromium.launchPersistentContext('/tmp/shape34/profile', { viewport: 1280×900, timezoneId, locale: 'en-US', acceptDownloads: true })`; each state calls `page.clock.install({ time })` before `goto`. Screenshots use `page.screenshot({ type: 'webp', quality: 82 })` at 390 × 844 and 1280 × 900 with the target text scrolled into view.
4. Baseline (`/tmp/shape34/phase1.cjs`, `server-date.txt` = `2026-12-23T20:00:00Z`, `timezoneId` `America/Chicago`, `page.clock` `2026-12-23T20:00:00Z`): Getting Started `Timezone Walk Farm` → Rabbit → `Add your first animal` → `Finish setup`; `Add Rabbit` three times (`Amber` Doe `03/15/2024`, `Bramble` Buck `06/02/2023`, `Cedar` Doe `11/20/2025`, one `public/pedigree-192x192.png` each through the dialog file input → `Staged 1 photo · 2.2 KB total (saved 54%)`); Amber profile → `Log weight or care` → type `Journal Note`, `#care-log-date` `2026-12-20`, short note `Timezone walk note`, details `Added before the change` → `Save Entry`; `/tasks/` → `Add Task` → title `Timezone walk task`, due `2026-12-23` → `Save Task`; Herd banner `Save a backup`; `/import-export/` first open added the Tidy task (`Task Tidy app data saved. Next due 2027-04-23.`), downloaded `Timestamped Full Backup (.JSON)` and `Herd (.CSV)` into `/tmp/shape34/downloads/`. Read every route + profile + Edit dialog + care-log form; saved state to `/tmp/shape34/phase1.json`.
5. Changed (`phase2.cjs`, `server-date.txt` = `2026-12-24T10:30:00Z`, `timezoneId` `Pacific/Kiritimati`, `page.clock` `2026-12-24T10:30:00Z`): reopened the same profile; page clock read `Fri Dec 25 2026 00:30:02 GMT+1400 (Line Islands Time)`, `Intl.DateTimeFormat().resolvedOptions().timeZone` `Pacific/Kiritimati`, local date `2026-12-25`; read all routes/profiles/forms; added the Cedar care log with the default date (`2026-12-25`); `Save a backup`; downloaded JSON and CSV again; read again; state `/tmp/shape34/phase2.json`.
6. Back (`phase3.cjs`, `server-date.txt` = `2026-12-24T10:30:00Z`, `timezoneId` `America/Chicago`, `page.clock` `2026-12-24T10:30:00Z`): reopened the same profile; page clock read `Thu Dec 24 2026 04:30:01 GMT-0600 (Central Standard Time)`, local date `2026-12-24`; read all routes/profiles/forms; downloaded JSON and CSV again; state `/tmp/shape34/phase3.json`.
7. Extra probes: `/tmp/shape34/probes.cjs` read Bramble's birth date in all three states (`Buck · Birth Date Jun 2, 2023` each time) and downloaded the phase-2 manual vault ZIP at the back state for `unzip -l` / `unzip -p vault-backup.json`; `/tmp/shape34/skewprobe.cjs` opened the same origin with `server-date.txt` = `REAL` (server `Date` `Wed, 23 Dec 2026 09:28:07 GMT`) while the device page clock was `Fri Dec 25 2026 00:30:06 GMT+1400`; `/tmp/shape34/retake-lb.cjs` framed the Local Backups rows at 390 and 1280 (fresh re-creation for the baseline); `/tmp/shape34/extrashots.cjs` captured the care-log form date and backup-status shots.

### Measurements

- **Baseline:** page clock `Wed Dec 23 2026 14:00:02 GMT-0600`; Amber `Doe · Birth Date Mar 15, 2024`, `Dec 20, 2026 · Journal Note · Added before the change`, form default `2026-12-23`, parts `03/15/2024`; Cedar `Doe · Birth Date Nov 20, 2025`, `0 entries`, default `2026-12-23`, parts `11/20/2025`; Bramble `Buck · Birth Date Jun 2, 2023`. Tasks `Today: Dec 23, 2026` and `Due Apr 23, 2027`; Species Hub `Due Dec 23, 2026`, `Due Apr 23, 2027`; Home `1 Due / Overdue Task`, `1 today · 0 upcoming`. Import/Export `Last: Dec 23, 2026, 2:00 PM (.JSON)`, `Last backup: Dec 23, 2026, 2:00 PM (.JSON)`, `Latest change: Dec 23, 2026, 2:00 PM`, rows `12/23/2026, 2:00:04 PM` (Monthly), `12/23/2026, 2:00:01 PM` (Manual), `12/23/2026, 2:00:04 PM` (Fallback ×3); Download names `monthly-2026-12-202612232000043-c988f7.vault.zip`, `manual-vault-202612232000019-f6c362.vault.zip`; Restore `... from 12/23/2026, 2:00:04 PM, 6.0 KB`, `... from 12/23/2026, 2:00:01 PM, 6.7 KB`. Backups: `/backups` monthly + manual, IDB fallback ×3. Exports: `pedigree-full-backup-2026-12-23-140002.json` (`exportedAtIsoUtc` `2026-12-23T20:00:02.505Z`, `exportedAtLocal` `12/23/2026, 2:00:02 PM`), `timezone-walk-farm-export-2026-12-23.csv`.
- **After change (before the new record):** page clock `Fri Dec 25 2026 00:30:02 GMT+1400`; no clock-skew banner (server `Date` matched); Amber `Doe · Birth Date Mar 15, 2024`, `Dec 20, 2026 · Journal Note`, default `2026-12-25`; Cedar `Doe · Birth Date Nov 20, 2025`, default `2026-12-25`; Bramble `Buck · Birth Date Jun 2, 2023`. Tasks `Overdue: Dec 23, 2026`, `Due Apr 23, 2027`; Species Hub `Overdue: Dec 23, 2026`, `Due Apr 23, 2027`; Home `1 Due / Overdue Task`, `1 overdue · 0 today · 0 upcoming`; Import/Export `Last: Dec 24, 2026, 10:00 AM (.JSON)`, `14h ago`, `Last backup: Dec 24, 2026, 10:00 AM (.JSON)`, `Latest change: Dec 24, 2026, 10:00 AM`, rows `12/24/2026, 10:00:04 AM` (Monthly), `12/24/2026, 10:00:01 AM` (Manual), `12/24/2026, 10:00:04 AM` (Fallback ×3).
- **After the new record + backup + exports:** new care log `Dec 25, 2026 · Journal Note · Added after the change` (default date used `2026-12-25`); `Save a backup` toast `Saved Backup Copy (3 animals, 3 photos · 6.9 KB).`; Import/Export `Last: Dec 25, 2026, 12:30 AM (.JSON)`, `Last backup: Dec 25, 2026, 12:30 AM (.JSON)`, `Latest change: Dec 25, 2026, 12:30 AM`, rows `12/25/2026, 12:30:01 AM` (new Manual), `12/24/2026, 10:00:04 AM` (Monthly), `12/24/2026, 10:00:01 AM` (old Manual), `12/25/2026, 12:30:03 AM` (Fallback ×3); new Download name `manual-vault-202612241030019-e5b4b6.vault.zip`, Restore `... from 12/25/2026, 12:30:01 AM, 6.9 KB`; export names `pedigree-full-backup-2026-12-25-003002.json`, `timezone-walk-farm-export-2026-12-25.csv`; JSON `exportedAtIsoUtc` `2026-12-24T10:30:02.357Z`, `exportedAtLocal` `12/25/2026, 12:30:02 AM`; JSON `careLogs[].dateIso` `2026-12-25` (new) and `2026-12-20`.
- **Back (Chicago, 04:30 CST):** page clock `Thu Dec 24 2026 04:30:01 GMT-0600`; Amber default `2026-12-24`, birth date and `Dec 20, 2026` row unchanged; Cedar `Dec 25, 2026 · Journal Note · Added after the change` unchanged, default `2026-12-24`; Bramble unchanged. Tasks `Overdue: Dec 23, 2026`, `Due Apr 23, 2027`; Species Hub same; Home `1 overdue · 0 today · 0 upcoming`; Import/Export `Last backup: Dec 24, 2026, 4:30 AM (.JSON)`, `Latest change: Dec 24, 2026, 4:30 AM`, rows `12/24/2026, 4:30:01 AM` (new Manual), `12/23/2026, 2:00:04 PM` (Monthly), `12/23/2026, 2:00:01 PM` (old Manual), `12/24/2026, 4:30:03 AM` (Fallback ×3); Restore old `... from 12/23/2026, 2:00:01 PM, 6.7 KB`, new `... from 12/24/2026, 4:30:01 AM, 6.9 KB`; export names `pedigree-full-backup-2026-12-24-043002.json`, `timezone-walk-farm-export-2026-12-24.csv`; JSON `exportedAtIsoUtc` `2026-12-24T10:30:02.416Z`, `exportedAtLocal` `12/24/2026, 4:30:02 AM`; vault ZIP `entry 2026-12-25 00:30`, `vault-backup.json` keys `format, package, version, _schemaVersion, createdAtIso, createdByAppVersion, vaultKind, checksumSha256, note, snapshot`, `createdAtIso` `2026-12-24T10:30:01.908Z`, `note` `Banner 1-click save`.
- **Clock-skew probe (real `Date`):** server `Wed, 23 Dec 2026 09:28:07 GMT`, device `Fri Dec 25 2026 00:30:06 GMT+1400`; banner `This device's clock is about 25 hours ahead`; care-log `Entry date` default read `2026-12-23` (server instant rendered in Kiritimati = Dec 23 23:28), showing the app's online skew correction.
- **Console/page errors:** 0 page errors in the three phases; no page error in the probes.

### Code anchors behind the readings

- Calendar date → readable text: `formatReadableDate` (`src/domain/models/helpers.ts:1047-1066`) builds `Date.UTC(y, m-1, d)` and formats with `timeZone: 'UTC'`; used for birth date (`src/components/herd/AnimalProfileView.tsx:623-624`), care journal rows (`src/components/herd/HerdCareJournal.tsx:658`), task rows (`src/components/TasksScreen.tsx:93-96`, `:572`) and exports.
- Local "today": `todayDateIso()` (`src/domain/models/helpers.ts:174-176`) → `localDateIsoFromDate(new Date(nowEpochMs()))` (`node_modules/@askkim/offline-pwa-engine/src/engine/primitives/localDate.ts:15-20`) using local `getFullYear/getMonth/getDate`; care-log form default state `useState(todayDateIso())` (`src/components/HerdScreen.tsx:708`, reset at `:1078`, fallback `:1139`); JSON filename `formatTimestampedBackupSlug` local getters (`src/domain/syncAndExports.ts:1076-1079`, used at `src/components/hub/useHubBackupActions.ts:245-246`); CSV filename `buildCleanCsvExportFileName(..., todayDateIso())` (`src/components/hub/useHubBackupActions.ts:829-838`); task default due date `todayDateIso()` (`src/components/TasksScreen.tsx:371-377`, `:445`); Tidy chore due `addFourCalendarMonths(todayIso)` (`src/components/TasksScreen.tsx:371-377`).
- Local instants: `formatLocalDateTimeReadable` (`src/domain/backupStatus.ts:95-106`) uses `toLocaleString('en-US', { month, day, year, hour, minute })` with no `timeZone`; labels at `src/components/hub/HubBackupPanel.tsx:248-249` and `src/components/settings-sync/SettingsOverviewPanel.tsx:401-404`; Local Backups rows `new Date(item.createdAtIso).toLocaleString('en-US')` (`src/components/UnifiedBackupVaultPanel.tsx:398`, rolling fallback `:502`), Restore name builder `:44-46`, sync label `:245`; IDB fallback delete label ISO UTC (`:528-546` area, from `rb.key`).
- Local backup file name is UTC: `const createdAtIso = nowIsoUtc(); const fileName = buildVaultFileName(options.kind, createdAtIso, compressed);` (`src/storage/opfsNamespaceAndCanary.ts:478-480`), `compactStamp(iso)` `:212-214`, name builders `:214-236`.
- Task status words: `src/components/TasksScreen.tsx:85-105` compares `task.dueDateIso` string with `todayIso` (`Overdue: <date>`, `Today: <date>`, `Due <date>`); Species Hub passes the same formatter (`src/components/SpeciesDashboardScreen.tsx:184`); Home agenda today flag `src/components/HomeSpeciesScreen.tsx:1168-1177`.
- Clock-skew compensation: `coreClockSkewMs` / `nowEpochMs` (`src/domain/models/helpers.ts:110-131`), `recordServerDateHeaderSkew` (`src/storage/storageProtection.ts:671-687`), callers `src/components/AdminBuildStamp.tsx:314-320`, `src/storage/pwaUpdateManager.ts:486-489`, probe `src/storage/storageProtection.ts:879-885`, banner conditions/text `src/App.tsx:1368-1398` (`formatClockSkewHuman` `src/storage/storageProtection.ts:654-668`).
- Keeper build hides shows and legs: `MODULE_STATUS` (`src/app/moduleHiderIds.ts:125-170`), `shows`/`e-legs` defaults `hidden` (`src/app/contentPluginManifest.ts:213-224`), care-log type filter (`src/components/herd/HerdCareJournal.tsx:195-197`).

### Checks and landing

- Docs only: this page, its 56 WebP screenshots, its rows in `docs/README.md`, `docs/agent/README.md` and `docs/agent/LIVE_DOCS.txt`, and one `chats` wire entry; no plan opened, so nothing for the staging assistant to close; no app source, test, gate, cap, ceiling, prompt, `AGENTS.md` or `AskKim/Pedigree` change.
- Checks on the landing tree: `npm run verify:gates`, `npm run verify:landing-tree`, `node prompts/preflight/uni/scripts/gen-preflight.mjs --check`, `npm run verify:wire`, `npm run verify:wire-index`, `git diff --check` — see the wire entry and the job report for the landing commit and wait in seconds.
- Scratch files `/tmp/shape34` and the local servers on ports 3018 and 3019 were stopped/removed after the walk.

**Next job:** Walk shape 34 once offline (no server `Date` header) to check the "today" defaults, due labels and the clock-skew banner when the app cannot correct a wrong device clock from the server.
