SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 34 — change the device clock and time zone, then add a record (2026-12-26)

**Last-Edited Timestamp:** 2026-12-26

**Job:** idle work shape 34 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "Change the device's date and time zone, then add a record. Done when every date that moved is listed." Look job only: no code changed, no fix landed, no branch opened for a fix. All numbers on this page carry the build stamp below.

**Fixed by:** row `CLOCK-SKEW-UNSEEN-OFFLINE-1` (2026-12-26) — a load-time server `Date` check now warns on the first screen when the device clock is more than one hour slow or fast, the care date guard accepts the keeper's device-calendar date, and offline stays silent.

**Build stamp (every number on this page):** `AskKim/A3-5` `origin/main` **`0bb474ab29d93dc8a19e31c85dde4d7aecfdf033`** (`0bb474ab`), **dev preview build** at base `/A3-5/` (`DEV_PAGES_REPO=AskKim/A3-5 GITHUB_REPOSITORY=AskKim/A3-5 npm run build -- --base=/A3-5/`): entry **`assets/index-EeeG6KyT.js`** (376,964 B, sha256 `654d0b7185d8072e26afaf576e757b72d629cbb863d14440c282a16d4758514a`), `appVersion` `0.1.0-alpha.4`, `builtAt` **`2026-12-26T13:25:58.212Z`**, `commit` `0bb474ab`, `dev: false`; precache 129 entries / 5,023.62 KiB; the in-app Settings stamp read `build EeeG6KyT · 0bb474ab · built 2026-12-26 07:25` (CST). Commit short form below: **`EeeG6KyT` / `2026-12-26T13:25:58.212Z`**.

**Browser and simulation:** headless Chromium 159.0.8154.6, fresh persistent profile, **390 × 844**, DPR 2, mobile and touch, `serviceWorkers: 'block'`, loopback static server at `http://127.0.0.1:34789/A3-5/` serving `dist/` with SPA fallback. The HTTP `Date` header was held at the true server time `Sat, 26 Dec 2026 10:30:00 GMT`. Device time zone was set with CDP `Emulation.setTimezoneOverride`; device clock with Playwright `page.clock`; every move was followed by a page reload. Not a real phone, installed PWA, WebKit, Firefox or Android WebView.

**Verdict (shape 34 done-when): MET — every date that moved is listed below.**
**Date-correctness verdict: 1 keeper-visible date defect, `CLOCK-REWIND-UNSEEN-1`.** With the device clock six hours slow across local midnight (Chicago Friday Dec 25 22:30 CST while true time is Saturday Dec 26 04:30 CST, same server `Date` header), the app takes the device day as "today": new breeding, weight and task dates default to **Dec 25**, print footers read **Dec 25**, and a care entry for the true date **Dec 26** is refused with **`That date is after today. Pick today or earlier.`** No clock warning shows on Herd, Breeding, Tasks, animal profiles or print previews after reload. The warning appears only after opening **Settings** (`This device's clock is about 6 hours off`); it clears on the next full reload.

## PART 1 — FOR HUMANS

### The one-line answer (build `EeeG6KyT` / `2026-12-26T13:25:58.212Z`)

Calendar dates already saved (`YYYY-MM-DD`: birth dates, breeding dates, weight entry dates, task due dates, expected kindling dates, the 6 auto-scheduled task dates per pairing) **stay** in every state and never moved for any record added earlier. Device-"today" surfaces move with the device's local calendar day: the three new-record defaults, the saved dates taken from those defaults, the print footer dates (`Generated`, `Issued`), and the task `Today` / `Due` / `Overdue` words. The timezone moves are correct (UTC+14 local day Dec 27, UTC−11 local day Dec 25). The **backward six-hour clock move is a defect**: the local day became Dec 25 while the true server day was Dec 26, and the app followed the wrong day without a warning on any normal screen.

### Which dates shifted a day, which stayed, which came back (build `EeeG6KyT` / `2026-12-26T13:25:58.212Z`)

**Shifted a day:** 8 date surfaces, listed in the table below. Three are new-record defaults that were then saved (Breeding Date, care Entry date, Task due date), two are derived date groups (Expected Kindling due date; the 6 auto-scheduled task due dates per pairing), and three are print footer dates (Pedigree `Generated`, Birth Certificate `Issued`, Breeding Certificate `Issued`). The default, derived and print dates shifted **wrongly and with no warning in the backward six-hour state**; in UTC+14 and UTC−11 they shifted **correctly** to the device's local day (Dec 27 and Dec 25) and need no warning. Task relative words (`Today:` / `Due` / `Overdue:`) moved with today and came back (see the task table).

**Shifted and came back:** the three print footer dates and the task relative words. On returning to Chicago at the true instant (server `Date` and device clock both `2026-12-26T10:30Z`), Pedigree `Generated` read `Dec 26, 2026`, Breeding Certificate `Issued` read `Dec 26, 2026`, and `S34 Base Task` / `S34 Fwd Task` read `Today: Dec 26, 2026` again; `S34 Plus14 Task` read `Due Dec 27, 2026`; the Dec 25 tasks read `Overdue: Dec 25, 2026`. The stored calendar dates never changed at any point.

**Stayed right:** every stored calendar date — all 6 animal Birth Dates (`Jun 15, 2024`), the 5 breeding dates (`Bred Dec 26, 2026 · Due Jan 26, 2027`, `Bred Dec 25, 2026 · Due Jan 25, 2027`, `Bred Dec 27, 2026 · Due Jan 27, 2027`), the 5 weight entry dates (`Dec 26, 2026 · Weight Check`, `Dec 25, 2026 · Weight Check`, `Dec 27, 2026 · Weight Check`), the 5 manual task due dates, and all 30 auto-scheduled task due dates (6 for each of the 5 pairings) — read the same in every later state and after the return to Chicago, as the tables in PART 2 show.

**Is the keeper told?** On the normal add flow, **no**: no clock banner appeared in the base, forward, backward, UTC+14 or UTC−11 states on Herd, Breeding, Tasks, profiles, dashboard, or previews (`role=status` clock text was empty after every reload). Only opening **Settings** in the dev-preview build showed the banner and the build-stamp line (Admin build stamp fetch): forward state `This device's clock is about 6 hours ahead`; backward state `This device's clock is about 6 hours off`; both with `Your edits are still saved in the right order. Set this device's date and time to automatic so due-date alerts ring on time.` and `This device's clock is off, so this check cannot confirm the app is current.` While that Settings visit stayed in the same page session, the banner persisted on Herd and the care Entry date default corrected to `2026-12-26`; after a full reload the banner was gone and the default was back to `2026-12-25`.

### The defect: `CLOCK-REWIND-UNSEEN-1` (build `EeeG6KyT` / `2026-12-26T13:25:58.212Z`)

State **BWD−6h**: America/Chicago, device clock `2026-12-26T04:30Z` (Fri Dec 25, 2026 22:30 CST); true server `Date` `2026-12-26T10:30Z` (Sat Dec 26, 2026 04:30 CST). No warning appeared on reload; the app used the device's Dec 25 for "today":

- New-record defaults: Breeding Date `2026-12-25`, care Entry date `2026-12-25`, Task due date `2026-12-25`.
- Records saved from those defaults: `S34 Bwd Doe` breeding → `Bred Dec 25, 2026 · Due Jan 25, 2027`; the 6 scheduled tasks due `Jan 8, Jan 22, Jan 25, Feb 15, Feb 22, Mar 8, 2027`; weight `Dec 25, 2026 · Weight Check`; task banner `Task S34 Bwd Task saved. Next due 2026-12-25.`, row `Today: Dec 25, 2026`.
- Print footers after reload: Pedigree `Generated Dec 25, 2026 · Wright COI: 0.00% (Outcross)`, Birth Certificate `Companion Birth Record Issued Dec 25, 2026`, Breeding Certificate `Issued Dec 25, 2026`. (In base and forward they read `Dec 26, 2026`.)
- True date refused: on `S34 Base Doe` → `Log weight or care`, Entry date default `2026-12-25`; with Entry date set to `2026-12-26` and weight `5 lb`, `Save Entry` showed `That date is after today. Pick today or earlier.` The Base Doe profile already shows a weight entry dated `Dec 26, 2026`.
- Relative task words moved too: `S34 Base Task` changed from `Today: Dec 26, 2026` to `Due Dec 26, 2026`; `S34 Fwd Task` to `Due Dec 26, 2026`.
- Told only on Settings: opening `/settings/` showed `This device's clock is about 6 hours off` with the subtitle above and the stamp line `This device's clock is off, so this check cannot confirm the app is current.` The banner persisted on in-app Herd navigation in that session and the care Entry date default became `2026-12-26`; a full reload cleared the banner and the default returned to `2026-12-25`.

**Why (code reading, `0bb474ab`):** `todayDateIso()` uses local `Date` getters on `nowEpochMs()` (`src/domain/models/helpers.ts:184-186,235-237`), and `nowEpochMs()` applies only the in-memory `coreClockSkewMs`. That skew is recorded only when an accepted response's `Date` header is read — `recordServerDateHeaderSkew` (`src/storage/storageProtection.ts:707-727`), called from the manifest probe (`:927` area) and the Admin build stamp (`src/components/AdminBuildStamp.tsx:311`) — and it is module state, not persisted (`clockSkewMsState` at `src/storage/storageProtection.ts:640`). The defaults read it once at mount: `src/components/breeding/useBreedingLoggerForm.ts:20`, `src/components/herd/useHerdCareLogForm.ts:19`, `src/components/TasksScreen.tsx:202`. Print footers use the same local today: `src/domain/syncExportBuilders.ts:439` (`Generated`), `src/domain/alternativeCertificates.ts:241` and `:511` (`Issued`). The date guard refuses dates after `todayDateIso()` with `That date is after today. Pick today or earlier.` (`src/domain/models/helpers.ts:244-259`). The banner is `src/App.tsx:1385-1408`; the human wording maps a server-ahead skew to `off` and a device-ahead skew to `ahead` (`src/storage/storageProtection.ts:692-704`). Related existing defect: **`CLOCK-SKEW-UNSEEN-OFFLINE-1`** (offline, no `Date` header). This walk shows the same unseen-clock exposure **online** on every screen that does not fetch, and across a reload after Settings.


### Follow-up after the clock fix (2026-12-26)

The clock fix landed under `CLOCK-SKEW-UNSEEN-OFFLINE-1`, and this follow-up makes the keeper's dates use the corrected time once the load-time check returns a skew.

**Now follows the corrected time once a load-time skew is known:** the three new-record defaults refresh to the corrected today if the keeper has not changed the date — breeding date (`src/components/breeding/useBreedingLoggerForm.ts`), care log entry date (`src/components/herd/useHerdCareLogForm.ts`) and task due date (`src/components/TasksScreen.tsx`) subscribe to the connectivity snapshot and update only when the field still holds the old default. The print footers (`Generated` in `src/domain/syncExportBuilders.ts`, both `Issued` lines in `src/domain/alternativeCertificates.ts`) already call `todayDateIso()`, which reads the corrected skew through `nowEpochMs()`, so they show the corrected date when rendered after the check. Task `Today` / `Due` / `Overdue` words use the same corrected today at render. The care date guard accepts the keeper's own device-calendar day.

**Still does not follow the corrected time:** an offline load (no server `Date` header) records no skew and shows no clock warning. A date the keeper already typed is left alone, and saved calendar dates never change. Other mount-time today defaults outside the three named paths (for example the Species Hub quick New Task default in `src/components/speciesDashboard/useSpeciesDashboardFormState.ts`) still read today once at mount. A print preview generated before the check returns keeps the date it was built with until it is regenerated.

## PART 2 — FOR AI / DEVELOPERS

**States and true/device clocks (build `EeeG6KyT` / `2026-12-26T13:25:58.212Z`).** Server `Date` header was `Sat, 26 Dec 2026 10:30:00 GMT` in every state.

| State | Time zone | Device clock instant | Device local reading | True server local (Chicago) | Skew recorded on normal screens | Clock banner on normal screens |
| --- | --- | --- | --- | --- | --- | --- |
| BASE | America/Chicago (UTC−6) | `2026-12-26T10:30Z` | Sat Dec 26, 04:30 CST | Sat Dec 26, 04:30 CST | 0 | none |
| FWD +6h | America/Chicago | `2026-12-26T16:30Z` | Sat Dec 26, 10:30 CST | Sat Dec 26, 04:30 CST | none (6 h ahead) | none |
| BWD −6h | America/Chicago | `2026-12-26T04:30Z` | Fri Dec 25, 22:30 CST | Sat Dec 26, 04:30 CST | none (6 h behind) | none |
| UTC+14 | Pacific/Kiritimati (UTC+14) | `2026-12-26T10:30Z` | Sun Dec 27, 00:30 | Sat Dec 26, 04:30 CST | 0 | none |
| UTC−11 | Pacific/Pago_Pago (UTC−11) | `2026-12-26T10:30Z` | Fri Dec 25, 23:30 | Sat Dec 26, 04:30 CST | 0 | none |
| Return | America/Chicago | `2026-12-26T10:30Z` | Sat Dec 26, 04:30 CST | Sat Dec 26, 04:30 CST | 0 | none |

**Workspace and records added (build `EeeG6KyT` / `2026-12-26T13:25:58.212Z`).** Fresh profile, Getting Started rabbit, `Add your first animal` (empty) kept, 0 animals at start. Each state added 1 animal with a Birth Date (BASE added 2, one Buck and one Doe, so a pairing could be logged), 1 breeding, 1 weight entry, 1 task. DOB was typed `06/15/2024` on all six animals; the Birth Date fields opened blank (`""`) in every state, so that field has no today default; the saved DOB read `Jun 15, 2024` everywhere. Records added: 6 animals (`S34 Base Buck`, `S34 Base Doe`, `S34 Fwd Doe`, `S34 Bwd Doe`, `S34 Plus14 Doe`, `S34 Minus11 Doe`), 5 pairings (each new doe × `S34 Base Buck`), 5 weight entries, 5 tasks; every pairing auto-scheduled 6 tasks (30 scheduled tasks).

| State | Record | Default date read in the form | Typed or saved value | Words each screen showed back (build `EeeG6KyT` / `2026-12-26T13:25:58.212Z`) |
| --- | --- | --- | --- | --- |
| BASE | Animal `S34 Base Buck` | Birth Date blank | `06/15/2024` | `S34 Base Buck (B-BASE-1) saved.` |
| BASE | Animal `S34 Base Doe` | Birth Date blank | `06/15/2024` | `S34 Base Doe (D-BASE-1) saved.`; profile `Doe · Birth Date Jun 15, 2024` |
| BASE | Breeding `S34 Base Doe × S34 Base Buck` | `2026-12-26` | saved `2026-12-26` | `Logged S34 Base Doe × S34 Base Buck and scheduled 6 tasks.`; ledger `Bred Dec 26, 2026 · Due Jan 26, 2027` |
| BASE | Weight `4 lb 4 oz` on `S34 Base Doe` | `2026-12-26` | saved `2026-12-26` | `Weight Check logged.`; `s34 base weight 4 lb 4 oz`; `Dec 26, 2026 · Weight Check` |
| BASE | Task `S34 Base Task` | `2026-12-26` | saved `2026-12-26` | `Task S34 Base Task saved. Next due 2026-12-26.`; row `Today: Dec 26, 2026` |
| FWD +6h | Animal `S34 Fwd Doe` | Birth Date blank | `06/15/2024` | `S34 Fwd Doe (D-FWD-2) saved.` |
| FWD +6h | Breeding `S34 Fwd Doe × S34 Base Buck` | `2026-12-26` | saved `2026-12-26` | `Logged S34 Fwd Doe × S34 Base Buck and scheduled 6 tasks.`; `Bred Dec 26, 2026 · Due Jan 26, 2027` |
| FWD +6h | Weight `4 lb 6 oz` on `S34 Fwd Doe` | `2026-12-26` | saved `2026-12-26` | `Weight Check logged.`; `Dec 26, 2026 · Weight Check` |
| FWD +6h | Task `S34 Fwd Task` | `2026-12-26` | saved `2026-12-26` | `Task S34 Fwd Task saved. Next due 2026-12-26.`; row `Today: Dec 26, 2026` |
| BWD −6h | Animal `S34 Bwd Doe` | Birth Date blank | `06/15/2024` | `S34 Bwd Doe (D-BWD-3) saved.` |
| BWD −6h | Breeding `S34 Bwd Doe × S34 Base Buck` | **`2026-12-25`** | saved `2026-12-25` | `Logged S34 Bwd Doe × S34 Base Buck and scheduled 6 tasks.`; `Bred Dec 25, 2026 · Due Jan 25, 2027` |
| BWD −6h | Weight `4 lb 8 oz` on `S34 Bwd Doe` | **`2026-12-25`** | saved `2026-12-25` | `Weight Check logged.`; `Dec 25, 2026 · Weight Check` |
| BWD −6h | Task `S34 Bwd Task` | **`2026-12-25`** | saved `2026-12-25` | `Task S34 Bwd Task saved. Next due 2026-12-25.`; row `Today: Dec 25, 2026` |
| UTC+14 | Animal `S34 Plus14 Doe` | Birth Date blank | `06/15/2024` | `S34 Plus14 Doe (D-P14-4) saved.` |
| UTC+14 | Breeding `S34 Plus14 Doe × S34 Base Buck` | `2026-12-27` | saved `2026-12-27` | `Logged S34 Plus14 Doe × S34 Base Buck and scheduled 6 tasks.`; `Bred Dec 27, 2026 · Due Jan 27, 2027` |
| UTC+14 | Weight `4 lb 10 oz` on `S34 Plus14 Doe` | `2026-12-27` | saved `2026-12-27` | `Weight Check logged.`; `Dec 27, 2026 · Weight Check` |
| UTC+14 | Task `S34 Plus14 Task` | `2026-12-27` | saved `2026-12-27` | `Task S34 Plus14 Task saved. Next due 2026-12-27.`; row `Today: Dec 27, 2026` |
| UTC−11 | Animal `S34 Minus11 Doe` | Birth Date blank | `06/15/2024` | `S34 Minus11 Doe (D-M11-5) saved.` |
| UTC−11 | Breeding `S34 Minus11 Doe × S34 Base Buck` | `2026-12-25` | saved `2026-12-25` | `Logged S34 Minus11 Doe × S34 Base Buck and scheduled 6 tasks.`; `Bred Dec 25, 2026 · Due Jan 25, 2027` |
| UTC−11 | Weight `4 lb 12 oz` on `S34 Minus11 Doe` | `2026-12-25` | saved `2026-12-25` | `Weight Check logged.`; `Dec 25, 2026 · Weight Check` |
| UTC−11 | Task `S34 Minus11 Task` | `2026-12-25` | saved `2026-12-25` | `Task S34 Minus11 Task saved. Next due 2026-12-25.`; row `Today: Dec 25, 2026` |

**Every date that moved — readback after each reload (build `EeeG6KyT` / `2026-12-26T13:25:58.212Z`).** "Readback" means a full reload after the move, then Herd, every animal profile, Breeding ledger, Tasks, dashboard, and the three print previews, against the stored records listed above. Print dates were read in the preview iframe; the base/forward/BWD−6h/UTC+14/UTC−11 rows for `Breeding Certificate Issued` and the Return row were read in the follow-up check on a copy of the same profile.

| # | Date / label | Stored field | BASE | FWD +6h | BWD −6h | UTC+14 | UTC−11 | Moved by | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | New `Breeding Date` default | Not stored until save; `Breeding.bredDateIso` | `2026-12-26` | `2026-12-26` | **`2026-12-25`** | `2026-12-27` | `2026-12-25` | device local day: 0 / 0 / −1 / +1 / −1 vs Chicago Dec 26 | UTC+14/−11 correct local day; **BWD −6h is wrong and unwarned** (`CLOCK-REWIND-UNSEEN-1`) |
| 2 | New care `Entry date` default | Not stored until save; care log `dateIso` | `2026-12-26` | `2026-12-26` | **`2026-12-25`** | `2026-12-27` | `2026-12-25` | same | same |
| 3 | New Task `Task due date` default | Not stored until save; `WorkspaceTask.dueDateIso` | `2026-12-26` | `2026-12-26` | **`2026-12-25`** | `2026-12-27` | `2026-12-25` | same | same |
| 4 | Saved dates taken from those defaults | `S34 Bwd Doe` breeding/entry/task `2026-12-25`; `S34 Plus14 Doe` `2026-12-27`; `S34 Minus11 Doe` `2026-12-25` | — | — | saved `2026-12-25` | saved `2026-12-27` | saved `2026-12-25` | saved as the default above; then stayed in every later state | wrong in BWD −6h; correct local day in the zones |
| 5 | Expected Kindling date of the pairing | `Breeding.expectedDueDateIso` | Jan 26, 2027 | Jan 26, 2027 | **Jan 25, 2027** | Jan 27, 2027 | Jan 25, 2027 | follows bred date (visible on dashboard and profile) | wrong in BWD −6h; correct local day in the zones |
| 6 | 6 auto-scheduled task due dates per pairing | `WorkspaceTask.dueDateIso` (scheduled from bred date) | Jan 9, Jan 23, Jan 26, Feb 16, Feb 23, Mar 9, 2027 | same set | **Jan 8, Jan 22, Jan 25, Feb 15, Feb 22, Mar 8, 2027** | Jan 10, Jan 24, Jan 27, Feb 17, Feb 24, Mar 10, 2027 | Jan 8, Jan 22, Jan 25, Feb 15, Feb 22, Mar 8, 2027 | all 6 shift one day with the bred date | wrong in BWD −6h; correct local day in the zones |
| 7 | Pedigree footer `Generated` | None (render-time today) | `Generated Dec 26, 2026 · Wright COI: 0.00% (Outcross)` | `Generated Dec 26, 2026 · Wright COI: 0.00% (Outcross)` | **`Generated Dec 25, 2026 · Wright COI: 0.00% (Outcross)`** | `Generated Dec 27, 2026 · Wright COI: 0.00% (Outcross)` | `Generated Dec 25, 2026 · Wright COI: 0.00% (Outcross)` | local today; returns to Dec 26 at Return | wrong in BWD −6h; correct local day in the zones; comes back |
| 8 | Birth Certificate footer `Issued` | None (render-time today) | `Companion Birth Record Issued Dec 26, 2026` | `Companion Birth Record Issued Dec 26, 2026` | **`Companion Birth Record Issued Dec 25, 2026`** | `Companion Birth Record Issued Dec 27, 2026` | `Companion Birth Record Issued Dec 25, 2026` | local today; returns to Dec 26 at Return | wrong in BWD −6h; correct local day in the zones; comes back |
| 9 | Breeding Certificate footer `Issued` | None (render-time today) | `Issued Dec 26, 2026` | `Issued Dec 26, 2026` | **`Issued Dec 25, 2026`** | `Issued Dec 27, 2026` | `Issued Dec 25, 2026` | local today; returns to Dec 26 at Return | wrong in BWD −6h; correct local day in the zones; comes back |
| 10 | Task relative words (date label, not stored) | None; `dueDateIso` vs `todayDateIso()` | Base/Fwd `Today: Dec 26, 2026` | same | Base/Fwd `Due Dec 26, 2026`; Bwd `Today: Dec 25, 2026` | Base/Fwd/Bwd `Overdue: Dec 26` / `Dec 25, 2026`; Plus14 `Today: Dec 27, 2026` | Bwd/Minus11 `Today: Dec 25, 2026`; Base/Fwd `Due Dec 26, 2026`; Plus14 `Due Dec 27, 2026` | today; returns at Return (`Base/Fwd Today: Dec 26, 2026`; `Bwd/Minus11 Overdue: Dec 25, 2026`; `Plus14 Due Dec 27, 2026`) | shifts and comes back; correct in the zones, wrong day in BWD −6h |

**Dates that stayed — same stored value and same shown text in all 5 states and at Return (build `EeeG6KyT` / `2026-12-26T13:25:58.212Z`).**

| Stored date | Field | Value shown everywhere |
| --- | --- | --- |
| All 6 Birth Dates | `Animal.birthDateIso` | `Jun 15, 2024` (`Buck/Doe · Birth Date Jun 15, 2024`) |
| Base and Fwd breeding dates | `Breeding.bredDateIso` / `expectedDueDateIso` | `Bred Dec 26, 2026 · Due Jan 26, 2027` |
| Bwd breeding date | `Breeding.bredDateIso` / `expectedDueDateIso` | `Bred Dec 25, 2026 · Due Jan 25, 2027` |
| Plus14 breeding date | `Breeding.bredDateIso` / `expectedDueDateIso` | `Bred Dec 27, 2026 · Due Jan 27, 2027` |
| Minus11 breeding date | `Breeding.bredDateIso` / `expectedDueDateIso` | `Bred Dec 25, 2026 · Due Jan 25, 2027` |
| All 5 weight entries | care log `dateIso` | `Dec 26, 2026 · Weight Check` (Base, Fwd), `Dec 25, 2026 · Weight Check` (Bwd, Minus11), `Dec 27, 2026 · Weight Check` (Plus14) |
| Manual task due dates | `WorkspaceTask.dueDateIso` | `S34 Base Task` / `S34 Fwd Task` Dec 26; `S34 Bwd Task` / `S34 Minus11 Task` Dec 25; `S34 Plus14 Task` Dec 27 (date text unchanged; status word changed as row 10) |
| All 30 auto-scheduled task dates | `WorkspaceTask.dueDateIso` | due dates listed in row 6, each read identical in later states |

**Not walked / limits.** One browser only (headless Chromium, 390 × 844, loopback dev-preview build); time zone and clock simulated, not a real device setting; HTTP `Date` header held at `2026-12-26T10:30:00Z`; `serviceWorkers: 'block'`; no PDF download was opened (print dates read from the on-screen preview iframe HTML); no task was ticked done and no litter/kindling outcome was recorded; the 6 auto-scheduled task dates were read on Tasks and dashboard, not opened one by one; no backup receipt or export filename was taken; the day-behind care refusal was tested on a copy of the profile; no screenshots; no app code, test, gate, prompt, workflow, `AGENTS.md` or deploy file changed. Console: 10 messages, all `Blocked script execution in 'about:srcdoc' because the document's frame is sandboxed and the 'allow-scripts' permission is not set.` from the preview iframes; 0 page errors, 0 failed requests, 0 HTTP errors.

**Checks and landing.** Docs only: this page, its `docs/README.md` row, its `docs/agent/LIVE_DOCS.txt` line (added clear of the top lines), landed through the Merge Train as a docs-only commit; no suite run and no `verify:live-docs` claim, no `tsc --noEmit` (no code touched). Landing record: queue branch `queue-<ts>-<sha>`, landed merge and commit shas to be read back on `origin/main` after the train lands it. Scratch files `.s34-*.ts`, `/tmp/s34*` and the `/tmp/s34-profile-*` profiles were removed after the walk.

**Next job this revealed:** `CLOCK-REWIND-UNSEEN-1` — make the app not trust an unverified device clock for "today" (new-record defaults, print dates, care date guard) or warn on the keeper's screen after a reload; a cheap check can set the device clock six hours slow across local midnight with a server `Date` header present and assert either a visible clock warning or that `todayDateIso()` follows the server date.
