SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# V4 Personal Barn — B7 goal walk and closeout — 2026-12-22

**Last-Edited Timestamp:** 2026-12-22
**Job:** `HANDOFF-B-B7` — final goal walk of the four V4 personal-barn must-have workflows from a keeper's own entry points, at 390 × 844 and 1280 × 900, on a fresh main build and a clean workspace.
**Base:** fresh `AskKim/A3-5` `origin/main` `c735b53844715dc7e115dda9e1bb9382e1055b8a` (2026-12-22T07:34:15+00:00).
**Branch:** `freebuff/e94068b7902311c0b27aa7cc`.
**Build walked:** keeper build (base `/`), `npm run build` PASS, PWA precache 125 entries / 4622.81 KiB. Chromium through Playwright, fresh browser context per width, console errors 0. The walk ran on commit `c735b5384` before merge `325fb13e9`.
**Outcome:** workflows 2, 3 and 4 pass in full at both widths. Workflow 1 passes up to the Google connect button; **W1-3 is the one open must-have** because no Google OAuth client ID ships. No source file changed in this run.

## PART 1 — FOR HUMANS

### What passed and what is open

| Workflow | Result | What was walked and seen |
| --- | --- | --- |
| 1. Google Calendar import | **Open at connect (W1-3); everything before it passes** | `Settings → Calendar Integration & Task Alarms` opens with `Calendar Destination Mode` set to **Google Calendar Web Links + .ICS Fallback** (checked, first choice). The `Google Calendar — connect and fetch` card comes first, with the short notice `This copy needs your Google client ID before Google sign-in will work. Paste it below to connect. The rest of the app works without it.`, the `Google OAuth Client ID (Web application)` field and a **disabled** `Connect Google Calendar` button. The old `Google sign-in is not ready yet` text is absent. Order in the panel: Google card → `Connect Google Calendar` → `Calendar import — incoming` → `Use a calendar file (.ics)` → upload → sample calendar. **Stopped at connect.** Connect, fetch, review every row and confirm rows into breedings were **not** walked and no fake connect was made; they need Kim's client ID. |
| 2. Breeding and nest-box tasks | **Pass** | Home `Do Tasks` opens `/tasks/` (`Tasks — Rabbit`). Hub → `Open Breeding Record`, Sire `Copper Creek Firestorm (NZR-201)` × Dam `Cinnamon Hollow Ember (NZR-104)`, Breeding Date 12/22/2026, Status `Bred`, `Schedule 6 tasks (Expected Kindling: Jan 22, 2027)` checked: Palpation Check Jan 5, **Place Nestbox Jan 19** (three days before the Jan 22 expected kindling), Expected Kindling Check & Kit Count Jan 22, Remove & Clean Nestbox Feb 12, Rebreed Readiness Check Feb 19, Wean Kits Mar 5, all 2027. `Log Rabbit Breeding` showed `Logged Cinnamon Hollow Ember × Copper Creek Firestorm and scheduled 6 tasks.` Home `Do Tasks` again listed the new open chore `Place Nestbox: Cinnamon Hollow Ember (× Copper Creek Firestorm)` with `Due Jan 19, 2027`. Ticked it off, reloaded: `10 open · 3 done`. `Done` filter row read `Completed`, `Undo`, `Due Jan 19, 2027`, `Nestbox`, `High`, `Cinnamon Hollow Ember`. |
| 3. Add an animal with Name + Ear Number | **Pass** | Herd → `Add Rabbit` (kept both when the sample gate appeared). Form shows `Ear Number` label and `Ear Number, e.g. NZR-301` placeholder; `Doe` is visibly selected (`aria-pressed="true"`, background `rgb(120, 53, 25)`, no `[object Object]`). Filled only `Animal Name` `B7 Closeout Kit 390` / `B7 Closeout Kit 1280` and `Ear Number` `B7-390` / `B7-1280`, then pressed `Save Rabbit` **once**: saved toast `B7 Closeout Kit 390 (B7-390) saved.` / `…1280 (B7-1280) saved.`, no blank-breed warning and no `Go Back` button. Herd search `B7-390` / `B7-1280` returned `Active (1)` with the row `B7 Closeout Kit 390 B7-390 · Doe · Active`. Search label reads `Search Rabbit by name, Ear Number, registration, GC number, breed, variety`. |
| 4. Full backup, restore and CSV export | **Pass** | Import/Export with `Leave sample animals and sample data out of backups` unchecked. `Timestamped Full Backup (.JSON)` downloaded a file with **294 animals, 14 tasks, 4 breedings, 1 photo** (390: 600,651 B; 1280: 600,653 B). The saved line was in view beside the buttons: `Saved pedigree-full-backup-…json to your browser's Downloads folder (294 animals, 1 embedded photo).` `Herd (.CSV)` downloaded 295 lines (header + **294 animal rows**, 390: 106,622 B; 1280: 106,624 B; the new `B7-390` / `B7-1280` row is in the file) and showed `Saved oak-hollow-rabbitry-export-2026-12-22.csv to your browser's Downloads folder — 294 animal row(s) as a spreadsheet. A CSV opens in any spreadsheet app but cannot restore the workspace; keep a .JSON or .ZIP backup for that.` `Restore / Replace (.JSON / .ZIP)` accepted the downloaded backup, `Confirm & Replace App Data` replaced the workspace, and the result card came into view: `Restored 294 animals (12 active, 282 archived) & 1 photo from JSON backup.` / `Restored JSON backup "backup-…json" — 294 animals (12 active, 282 archived) and 1 photo.` |

At both widths `scrollWidth - innerWidth` was 0 on the calendar section, Tasks, the Done filter, Herd and Import/Export.

### The one thing still open

- **W1-3, Google Calendar connect/fetch/review/confirm:** no build ships a Google OAuth client ID (`VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID`), so the `Connect Google Calendar` button is disabled. Connect, fetch, review every row and confirm rows into breedings remain **un-walked** and are not claimed. Kim's Google OAuth client ID is needed, then a real walk of those steps.
- The human-cue register entries `account-calendar-oauth-client-id` and `device-calendar-final-check` stay in `src/domain/humanAttentionRegister.ts`. No fake token, fake event or stubbed connect was used.
- Non-blocking wording note from B6: the CSV header still writes `Tattoo_ID` / `Sire_Tattoo_ID` / `Dam_Tattoo_ID` while the rabbit field reads `Ear Number`; that wording choice stays with Kim. It does not block any workflow.

### Where the evidence is

All screenshots are in `docs/agent/state/` and were captured from the keeper build at 390 × 844 and 1280 × 900 (one file per width with `-390` / `-1280`).

| Screenshot | What it proves |
| --- | --- |
| `v4-b7-01-home-390.webp`, `-1280.webp` | Clean workspace Home after onboarding with the sample herd. |
| `v4-b7-02-calendar-google-first-390.webp`, `-1280.webp` | Google Calendar mode checked first in `Calendar Destination Mode`; Google card starts before incoming. |
| `v4-b7-03-calendar-connect-390.webp`, `-1280.webp` | Short client-ID notice, client ID field and disabled `Connect Google Calendar` before `Calendar import — incoming`. |
| `v4-b7-04-tasks-open-390.webp`, `-1280.webp` | `Do Tasks` lands on `Tasks — Rabbit` (`/tasks/`). |
| `v4-b7-05-breeding-preview-390.webp`, `-1280.webp` | `Bred` and `Schedule 6 tasks`, with Place Nestbox on Jan 19 three days before Expected Kindling Jan 22. |
| `v4-b7-06-breeding-logged-390.webp`, `-1280.webp` | `Logged Cinnamon Hollow Ember × Copper Creek Firestorm and scheduled 6 tasks.` |
| `v4-b7-07-tasks-nestbox-390.webp`, `-1280.webp` | Open chore `Place Nestbox` with `Due Jan 19, 2027`. |
| `v4-b7-08-tasks-done-390.webp`, `-1280.webp` | After reload, `Done` row shows `Completed`, `Undo`, `Due Jan 19, 2027`. |
| `v4-b7-09-add-rabbit-filled-390.webp`, `-1280.webp` | Only `Animal Name` and `Ear Number` filled; `Ear Number` label and visible `Doe`. |
| `v4-b7-10-add-rabbit-saved-390.webp`, `-1280.webp` | One-press `Save Rabbit` saved toast, no blank-breed warning. |
| `v4-b7-11-herd-found-390.webp`, `-1280.webp` | Herd search by `B7-390` / `B7-1280` shows `Active (1)` and the saved row. |
| `v4-b7-12-backup-saved-390.webp`, `-1280.webp` | Backup saved line in view with `294 animals, 1 embedded photo`. |
| `v4-b7-13-csv-saved-390.webp`, `-1280.webp` | CSV saved line in view with `294 animal row(s)`. |
| `v4-b7-14-restore-confirm-390.webp`, `-1280.webp` | Restore confirmation screen after choosing the downloaded backup. |
| `v4-b7-15-restore-done-390.webp`, `-1280.webp` | Restored result in view with 294 animals, 12 active, 282 archived, 1 photo. |

### Plan state

- The plan `AskKim/staging` `plans/handoff-v4-personal-barn-must-haves.yaml` **stays in `plans/`** because workflow 1 is not complete in full: W1-3 (Google OAuth client ID) is open.
- B4 is marked `[DONE]` with commit `77a995ff2` (merge `c735b5384`). B7 is marked with what this walk proved. `next_action` names the one remaining item: Kim's Google OAuth client ID.
- `goal`, `constraints` and `decisions` are unchanged. The B7 claim `claims/freebuff-e94068b7902311c0b27aa7cc.md` is removed when this slice lands.

## PART 2 — FOR AI / DEVELOPERS

- No source, test, gate, ceiling, config, deploy, boot-entry, master-prompt or scorecard file changed in this run. Only this state page, 30 screenshots, the docs index rows, the wire entry and the staging plan status/`next_action` changed.
- Walk method: fresh keeper build `npm run build` (base `/`), `vite preview` on port 3000, Chromium via Playwright with one fresh browser context per width, `IsMobile`/`hasTouch` for 390 × 844 and desktop pointer for 1280 × 900. Downloads saved through Playwright and inspected: backup JSON parsed (294 animals, 14 tasks, 4 breedings, 1 photo), CSV split into 295 lines and checked for `B7-390` / `B7-1280`. Restore used the downloaded JSON through the real file chooser and `Confirm & Replace App Data`.
- Measurements at both widths: Google mode checked true (`Google Calendar Web Links + .ICS Fallback`); `Connect Google Calendar` disabled true; notice present; old notice absent; card-order indexes Google card < connect < incoming < manual < upload < sample. `Do Tasks` pathname `/tasks/`; `Place Nestbox` due 2027-01-19 (expected kindling 2027-01-22); Done row text `Completed Undo Due Jan 19, 2027`; saved toast and search `Active (1)` per width; backup/CSV byte sizes and restore line recorded in the table above.
- Checks for this docs-only slice: `npm run verify:gates` and `npm run verify:bundle-budget` are run before landing; no ceiling raised. Keeper build precache measured 125 entries / 4622.81 KiB of the unchanged 4643 KiB ceiling.

### Scope and follow-up

- The single open must-have is W1-3 on the human-cue register (`account-calendar-oauth-client-id`, `device-calendar-final-check`). After Kim supplies the client ID for `VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID`, walk connect, fetch, review every row and confirm into breedings, then move the plan to `plans/completed/`.
- Nothing needed from Bea for this run; the B3 notice wording read stays as noted in `PERSONAL-BARN-B3-GOOGLE-CALENDAR-2026-12-22.md`.
