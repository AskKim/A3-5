SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# V3 bar recheck — 2026-12-14

**Measured:** 2026-12-15 on `origin/main` at `5058efa402aacd6b6760f75420b340e292c046f8` (`5058efa40`, `Merge remote-tracking branch 'origin/queue-1797310008000-025f0ad'`), fetched fresh for this run.
**Branch:** `v3-bar-recheck-2026-12-14` (cut from that tip; not landed)
**Built tip:** `5058efa402aacd6b6760f75420b340e292c046f8`
**Last-Edited Timestamp:** 2026-12-15
**Signed:** Casey

## PART 1 — FOR HUMANS

This page reports only. It does not fix anything, open a work order, or change app code. It
measures the two narrow V3 bar items from [`V3_TAG.md`](./V3_TAG.md) on today's built `main`:
CSV import, and reading a breeding back out of the Breeding page's month grid. The V3 tag
decision belongs to Kim, and no real-phone pass was recorded in this run. Nothing here says the
tag is safe.

### Verdicts

| Bar item | Verdict on this tip | What was measured |
| --- | --- | --- |
| CSV import | **MET** | 5 animals, 6 parent links and 5 weights arrived from `willow-lane-rabbits.csv` at 390×844 and 1280×900. Every count after import is true: Hub `5 animals · 0 breedings`, Herd `Active (5)`, `Bucks (2)`, `Does (3)`, `Adults (5)`, `Viewing 1–5 of 5`. |
| Calendar read-back | **MET** (for the V3 month grid) | A Juniper × Maple breeding logged on 2026-12-15 read back at both widths: December 2026 `Bred: 1`, `Due: 0`; January 2027 `Due: 1`, `Bred: 0`; the 15th carried `Bred: Maple × Juniper` and `Due (Kindling): Maple × Juniper`. |

### 1. CSV import — MET

A fresh empty workspace was made at each width through Getting Started: workspace named
`V3 Recheck 390` or `V3 Recheck 1280`, Rabbit only, mode **Add your first animal**, then **Finish
setup**. Nothing was preloaded. In **Import / Export Hub → 2B · Other Platform Spreadsheets &
JSON → External Platform Importer**, source **Spreadsheet & JSON Pedigree Importer**, the file
`docs/fixtures/import-samples/willow-lane-rabbits.csv` was selected.

**Preview, identical at 390×844 and 1280×900:**

- `Staged Files (1): File #1: willow-lane-rabbits.csv (511 B)`
- `Animals & Ancestors 5` · `6 parent links`
- `Breedings / Litters 0` · `0 groups/locations`
- `Weights & Care Logs 5` · `0 care logs · 0 scheduled chores`
- `Matched Photos 0` · `None in ZIP`
- `Isolated Species Detected: Rabbit`
- `We matched all 11 spreadsheet columns`
- `5 rows · 11/11 mapped`

**Merge button, both widths:** `Merge 5 Animals Into Workspace`. It does not add an empty
`& 0 Records` clause.

**Toast after pressing the button, both widths:**

> `Spreadsheet & JSON Pedigree Importer import complete: 5 new animals (6 parent links), 5 weights saved on the animals, 0 breedings, 0 care journal entries.`

The Hub also showed `Import worked: 5 animals and 5 weights added from Spreadsheet & JSON
Pedigree Importer.` and the receipt `Rows added: 5 · Rows matched: 0 · Rows skipped: 0`.

**The imported records against the file's own numbers** (checked on the Herd rows and each
animal page at both widths):

| CSV row | What the file says | What the app shows |
| --- | --- | --- |
| Maple | `MAP-1`, Doe, New Zealand Red, DOB 2023-03-14, no parents, 8 lb 4 oz, lb, Hutch A1 | `Doe · New Zealand Red · Active · Hutch A1`, `8 lb 4 oz`; Sire and Dam `Unknown / Foundation`; `Recorded Kits (3): Cedar (CED-4) · Clover (CLO-3) · Hazel (HAZ-5)` |
| Juniper | `JUN-2`, Buck, New Zealand Red, DOB 2023-02-02, no parents, 9 lb 1 oz, lb, Hutch A2 | `Buck · New Zealand Red · Active · Hutch A2`, `9 lb 1 oz`; Sire and Dam `Unknown / Foundation`; `Recorded Kits (3): Cedar (CED-4) · Clover (CLO-3) · Hazel (HAZ-5)` |
| Clover | `CLO-3`, Doe, New Zealand Red, DOB 2025-04-10, Sire Juniper, Dam Maple, 5 lb 2 oz, lb, Hutch B1 | Herd row `Doe · New Zealand Red · Active · Hutch B1`, `5 lb 2 oz`; animal page shows DOB Apr 10, 2025; `Direct Lineage: Sire (Buck) Juniper (JUN-2), Dam (Doe) Maple (MAP-1)` |
| Cedar | `CED-4`, Buck, New Zealand Red, DOB 2025-04-10, Sire Juniper, Dam Maple, 5 lb 6 oz, lb, Hutch B2 | Herd row `Buck · New Zealand Red · Active · Hutch B2`, `5 lb 6 oz`; `Direct Lineage: Sire (Buck) Juniper (JUN-2), Dam (Doe) Maple (MAP-1)` |
| Hazel | `HAZ-5`, Doe, New Zealand Red, DOB 2025-04-10, Sire Juniper, Dam Maple, 4 lb 15 oz, lb, Hutch B3 | Herd row `Doe · New Zealand Red · Active · Hutch B3`, `4 lb 15 oz`; `Direct Lineage: Sire (Buck) Juniper (JUN-2), Dam (Doe) Maple (MAP-1)` |

The six parent links are all present: 3 offspring × 2 parents. Both parents also list all three
recorded kits. The five weights are exactly the file's five weights: 8 lb 4 oz, 9 lb 1 oz,
5 lb 2 oz, 5 lb 6 oz and 4 lb 15 oz. No animal or parent link is missing and none was added.

**Counts after import, identical at both widths:**

- Hub: `5 animals · 0 breedings`, `1 species · 0 chores`, `0 photos · 0 B`.
- Herd: `Active (5)`, `Archived (0)`, `Bucks (2)`, `Does (3)`, `Kits (0)`, `Juniors (0)`,
  `Adults (5)`, `Viewing 1–5 of 5`.

All counts agree: 5 active adults = 2 bucks + 3 does; 2 + 3 = 5.

**One non-blocking wording defect seen after import:** on Clover, Cedar and Hazel the Wright COI
line says `Parents are missing, so this is not proof they are unrelated.` even though the same
animal page lists both Sire Juniper and Dam Maple under Direct Lineage at both widths. The parent
links are correct; the sentence is wrong. It does not change the import counts or the bar result.
Also, the animal page's `Weights, Show Legs & Care Journal` history says `0 entries`: the CSV
weight is saved as the animal's current weight, not as a dated weight-log row.

### 2. Calendar read-back — MET

In the workspace with the imported herd, at 1280×900, the Breeding page logger had:

- Sire `Juniper (JUN-2)`, Dam `Maple (MAP-1)`, Breeding Date `2026-12-15` (today's default),
  Initial Status `Bred Today / Confirmed Fall-Offs`, Auto-cascade checked.
- Preview: `Auto-cascade 6 Master Task List chores (Expected Kindling: Jan 15, 2027)`:
  Palpation Check (Dec 29, 2026), Place Nestbox (Jan 12, 2027), Expected Kindling Check & Kit
  Count (Jan 15, 2027), Remove & Clean Nestbox (Feb 5, 2027), Rebreed Readiness Check (Feb 12,
  2027), Wean Kits (Feb 26, 2027).
- Pressing **Log Rabbit Breeding** gave the toast
  `Logged Juniper × Maple and cascaded 6 chores.` The ledger row read
  `Maple × Juniper · Bred · COI 0.00%` and `Bred Dec 15, 2026 · Due Jan 15, 2027`.

Opening **Breeding Calendar** (the month-grid dialog on the Breeding page) read the record back:

| Month | 390×844 | 1280×900 |
| --- | --- | --- |
| December 2026 | `Month Events: 2`, `Due: 0`, `Kindlings: 0`, `Chores: 1`, `Wean targets: 0`, `Bred: 1`; 15th shows `Bred`, `aria-label="Tue, 15 December 2026, 1 event"` | same counts; 15th shows `Bred: Maple × Juniper`, same `aria-label` |
| January 2027 (**Next month**) | `Month Events: 2`, `Due: 1`, `Kindlings: 0`, `Chores: 1`, `Wean targets: 0`, `Bred: 0`; 15th shows `Due`, `aria-label="Fri, 15 January 2027, 1 event"` | same counts; 15th shows `Due (Kindling): Maple × Juniper`, same `aria-label` |

The phone-width pills shorten to `Bred` and `Due`; the counts strip and accessibility label still
name the one event. The December grid also shows the Dec 29 palpation chore, and January shows
the Jan 12 nestbox chore, so `Month Events: 2` is true in both months.

The grid still opens behind one tap on the **Breeding Calendar** button. `V3_TAG.md` names the
month grid on the Breeding page; whether it should be visible without a tap is a product call
for Kim, not a measured break.

### External calendar path and confirmation from outside the app

This is separate from the V3 month-grid read-back, and the result is narrower:

- **What the app offers.** Settings → **Calendar Integration & Task Alarms** is labelled
  `Outgoing only` and says `Nothing in this section reads a calendar back in.` It offers three
  destination modes: `Google Calendar Web Links + .ICS Fallback`, `External / Desktop Calendar
  App (Outlook, Apple, Android)`, and `Offline .ICS File Download Only`. In this fresh
  workspace, **Offline .ICS File Download Only** was selected, and **Automatically send newly
  added tasks to calendar** was unchecked (only **Include chores auto-generated from new breeding
  events**, **Include manually created chores** and **Include alarm notifications** were checked).
- **What I did.** Logging the breeding alone did not download or write an external calendar
  entry, because automatic sending is off by default. I then went to Import / Export Hub and
  pressed **Export Rabbit Chores & Breeding Calendar (.ICS)**.
- **What I saw.** Toast: `Exported 6 open scheduled chore(s) to rabbit-tasks-2026-12-15.ics.`
  The downloaded file was 5,891 bytes and parsed as a valid VCALENDAR with **6 VEVENTs** and
  **6 VALARMs** (15 minutes before). The events were:
  - `2026-12-29 08:00` — `Palpation Check: Maple (× Juniper) [Rabbit]`
  - `2027-01-12 08:00` — `Place Nestbox: Maple (× Juniper) [Rabbit]`
  - `2027-01-15 08:00` — `Expected Kindling Check & Kit Count: Maple (× Juniper) [Rabbit]`
  - `2027-02-05 08:00` — `Remove & Clean Nestbox: Maple (× Juniper) [Rabbit]`
  - `2027-02-12 08:00` — `Rebreed Readiness Check: Maple [Rabbit]`
  - `2027-02-26 08:00` — `Wean Kits: Maple (× Juniper) [Rabbit]`
- **Can a keeper confirm from outside the app?** Yes for the six scheduled chore events: the
  `.ics` file is a standard calendar file and can be opened in an external calendar app, where
  those six dated events can be checked. **No for the Bred entry itself:** the exported `.ics`
  has no standalone `Bred` event on 2026-12-15; its closest event is the Jan 15 Expected Kindling
  Check chore. The Bred/Due read-back is in the app's month grid.
- **Google Calendar and system-calendar handoff were not exercised.** The Google mode requires
  a Google OAuth sign-in and account; no credentials were available in this run. The system
  calendar handoff mode was not selected. Neither is claimed as tested.

### What would block a keeper on a real phone, and what is still missing

- **No real-phone pass.** Every measurement here is desktop Chromium 158 in a browser at 390×844
  and 1280×900. It is not a phone. Touch, the Android/iOS file picker, local `.ics` opening, and
  phone storage behaviour were not tested. The device bar in `V3_TAG.md` is untouched.
- **No external entry for the Bred record itself.** The default `.ics` export writes the six
  cascaded chores only; a keeper who expects the calendar file to show a Bred event on the
  breeding date will not find one.
- **Google Calendar and system-calendar handoff are unverified** for the same lack of account
  and device.
- **The month grid is one tap in**, as noted above; this is a product call, not a measured
  failure.
- **The false "Parents are missing" sentence** on the three imported offspring pages should be
  looked at separately; it does not break the CSV bar or the calendar bar.
- The in-browser Startup Recovery Guard appeared once during repeated harness resets and cache
  clears on the Breeding route. Pressing **Reload Clean App** restored the screen and the herd
  data was intact. This is a sandbox/repeated-reload note, not a measured phone failure. The
  release walk on 2026-12-14 recorded the same guard in this sandbox.

### Screenshots

All screenshots are in [`docs/screenshots/v3-bar-recheck-2026-12-14/`](../screenshots/v3-bar-recheck-2026-12-14/).
The files are 390×844 or 1280×900 as named.

- CSV, 390: [empty workspace](../screenshots/v3-bar-recheck-2026-12-14/csv-390-empty-workspace.png),
  [preview](../screenshots/v3-bar-recheck-2026-12-14/csv-390-preview.png),
  [merge button](../screenshots/v3-bar-recheck-2026-12-14/csv-390-merge-button.png),
  [toast](../screenshots/v3-bar-recheck-2026-12-14/csv-390-toast.png),
  [Herd counts](../screenshots/v3-bar-recheck-2026-12-14/csv-390-herd.png),
  [Clover weight and lineage](../screenshots/v3-bar-recheck-2026-12-14/csv-390-clover.png)
- CSV, 1280: [empty workspace](../screenshots/v3-bar-recheck-2026-12-14/csv-1280-empty-workspace.png),
  [preview](../screenshots/v3-bar-recheck-2026-12-14/csv-1280-preview.png),
  [merge button](../screenshots/v3-bar-recheck-2026-12-14/csv-1280-merge-button.png),
  [toast](../screenshots/v3-bar-recheck-2026-12-14/csv-1280-toast.png),
  [Herd counts](../screenshots/v3-bar-recheck-2026-12-14/csv-1280-herd.png),
  [Clover weight and lineage](../screenshots/v3-bar-recheck-2026-12-14/csv-1280-clover.png)
- Calendar: [1280 logged breeding](../screenshots/v3-bar-recheck-2026-12-14/calendar-1280-logged.png),
  [1280 December grid](../screenshots/v3-bar-recheck-2026-12-14/calendar-1280-december.png),
  [1280 January grid](../screenshots/v3-bar-recheck-2026-12-14/calendar-1280-january.png),
  [390 December grid](../screenshots/v3-bar-recheck-2026-12-14/calendar-390-december.png),
  [390 January grid](../screenshots/v3-bar-recheck-2026-12-14/calendar-390-january.png)

— Casey

## PART 2 — FOR AI / DEVELOPERS

### Build, browser and method

| Item | Value |
| --- | --- |
| Base tip | `origin/main` `5058efa402aacd6b6760f75420b340e292c046f8`, `Merge remote-tracking branch 'origin/queue-1797310008000-025f0ad'`; branch `v3-bar-recheck-2026-12-14` cut from it |
| Install / build | `npm ci > /tmp/npm-ci.log 2>&1` and `npm run build > /tmp/npm-build.log 2>&1`, each started in the background and polled; `npm ci` added 440 packages in 7s; `npm run build` finished in 1.09s |
| Built entry | `assets/index-PHlKOgV4.js`, `379,629` bytes; `node scripts/check-bundle-hash.mjs /tmp/serve-recheck-2026-12-14` printed `entry assets/index-PHlKOgV4.js sha256 06c4276cc36c`; page loaded the same entry script |
| Served copy | `dist/` copied to `/tmp/serve-recheck-2026-12-14`, served with `python3 -m http.server 3021 --directory /tmp/serve-recheck-2026-12-14 --bind 0.0.0.0` through the chat preview tunnel |
| Browser | Preview cloud browser, Playwright `browser.version()` = `158.0.8127.88`, UA `Mozilla/5.0 (Windows NT 10.0; Win64; x64) ... Chrome/158.0.0.0 Safari/537.36`; Chromium 158 |
| Viewports | `390×844` and `1280×900`; each measured call set the viewport at its start and checked `innerWidth` / `innerHeight` (the preview harness resets to 1008×693 between calls if the viewport is not set in the call) |
| Fixture | `docs/fixtures/import-samples/willow-lane-rabbits.csv`, 5 rows, 511 B |

No file under `src/`, no test, no gate, budget, ceiling, workflow or deploy file was changed.
The branch carries this report, the 17 screenshots above, and the two documentation index rows.

### CSV import transcript

1. Getting Started: workspace names `V3 Recheck 390` / `V3 Recheck 1280`; Rabbit selected; mode
   `empty` (`Add your first animal`); **Finish setup**.
2. **Open Import / Export Hub** → section 2B External Platform Importer → file input
   `input[type=file][accept*=".tsv"]` (accept `.csv,.tsv,.txt,.json,.zip`, multiple) →
   `willow-lane-rabbits.csv`.
3. Preview text at both widths, verbatim:
   `Staged Files (1):`, `willow-lane-rabbits.csv (511 B)`, `Animals & Ancestors 5`,
   `6 parent links`, `Breedings / Litters 0`, `0 groups/locations`,
   `Weights & Care Logs 5`, `0 care logs · 0 scheduled chores`, `Matched Photos 0`,
   `None in ZIP`, `Isolated Species Detected: Rabbit`,
   `We matched all 11 spreadsheet columns`, `5 rows · 11/11 mapped`.
   Button: `Merge 5 Animals Into Workspace`.
4. Clicking the button produced `[role="status"]`:
   `Spreadsheet & JSON Pedigree Importer import complete: 5 new animals (6 parent links), 5 weights saved on the animals, 0 breedings, 0 care journal entries.`
   Hub line: `Import worked: 5 animals and 5 weights added from Spreadsheet & JSON Pedigree Importer.`
   Receipt: `Rows added: 5 · Rows matched: 0 · Rows skipped: 0`.
5. Hub after: `5 animals · 0 breedings`, `1 species · 0 chores`, `0 photos · 0 B`.
6. Herd after, both widths: `Active (5)`, `Archived (0)`, `Bucks (2)`, `Does (3)`,
   `Kits (0)`, `Juniors (0)`, `Adults (5)`, `Viewing 1–5 of 5`. Rows (both widths):
   Cedar `5 lb 6 oz` / Hutch B2; Clover `5 lb 2 oz` / Hutch B1; Hazel `4 lb 15 oz` /
   Hutch B3; Juniper `9 lb 1 oz` / Hutch A2; Maple `8 lb 4 oz` / Hutch A1.
7. Animal pages at both widths: Clover, Cedar and Hazel each show
   `Direct Lineage: Sire (Buck) Juniper (JUN-2); Dam (Doe) Maple (MAP-1)`; Maple and Juniper
   each show `Unknown / Foundation` for both parents and
   `Recorded Kits (3): Cedar (CED-4) · Clover (CLO-3) · Hazel (HAZ-5)`.
   The Wright COI note on the three offspring pages contains the contradictory sentence
   `Parents are missing, so this is not proof they are unrelated.`; the parent links are present.

### Calendar read-back transcript

1. Route `/breeding/` at 1280×900; Sire `Juniper (JUN-2)`, Dam `Maple (MAP-1)`, default date
   `2026-12-15`, status `Bred`, auto-cascade checked. Preview listed 6 chores with expected
   kindling `Jan 15, 2027`.
2. **Log Rabbit Breeding** → toast `Logged Juniper × Maple and cascaded 6 chores.`; ledger
   `Maple × Juniper · Bred · COI 0.00%`, `Bred Dec 15, 2026 · Due Jan 15, 2027`,
   `Showing 1–1 of 1 pairings`.
3. **Breeding Calendar** opens `BreedingCalendarModal` around `BreedingCalendarPanel`.
   December 2026: `Month Events: 2`, `Due: 0`, `Kindlings: 0`, `Chores: 1`,
   `Wean targets: 0`, `Bred: 1`; cell `Tue, 15 December 2026, 1 event` text
   `Bred: Maple × Juniper` at 1280 and `Bred` at 390. January 2027 after **Next month**:
   `Month Events: 2`, `Due: 1`, `Kindlings: 0`, `Chores: 1`, `Wean targets: 0`,
   `Bred: 0`; cell `Fri, 15 January 2027, 1 event` text `Due (Kindling): Maple × Juniper` at
   1280 and `Due` at 390.
4. External path: Settings → Calendar Integration & Task Alarms is explicitly outgoing-only;
   defaults observed in the UI are `Offline .ICS File Download Only` and
   `Automatically send newly added tasks to calendar` unchecked (source defaults:
   `src/domain/models/settingsAndSpecies.ts` `autoAddNewTasks: false`,
   `includeBreedingTasks: true`, `deliveryMode: 'offline_ics'`). Logging the breeding alone
   therefore produced no external download.
5. Import / Export Hub → **Export Rabbit Chores & Breeding Calendar (.ICS)** produced
   `rabbit-tasks-2026-12-15.ics` (5,891 B) and toast
   `Exported 6 open scheduled chore(s) to rabbit-tasks-2026-12-15.ics.`
   Raw file (unfolded): 6 `BEGIN:VEVENT`, 6 `BEGIN:VALARM`; DTSTARTs and summaries:
   `20261229T080000 Palpation Check: Maple (× Juniper) [Rabbit]`;
   `20270112T080000 Place Nestbox: Maple (× Juniper) [Rabbit]`;
   `20270115T080000 Expected Kindling Check & Kit Count: Maple (× Juniper) [Rabbit]`;
   `20270205T080000 Remove & Clean Nestbox: Maple (× Juniper) [Rabbit]`;
   `20270212T080000 Rebreed Readiness Check: Maple [Rabbit]`;
   `20270226T080000 Wean Kits: Maple (× Juniper) [Rabbit]`.
   No VEVENT for the 2026-12-15 Bred date exists. Each event has a `VALARM`
   `TRIGGER:-PT15M` and a `pedigree-task-<uuid>@pedigree.local` UID.
6. Google Calendar mode (`deliveryMode: 'google_calendar'`, connect via OAuth) and
   `external_app_or_ics` system-calendar handoff were not exercised; no Google account or
   credentials were used.

### Files and checks

- Added: `docs/agent/V3_BAR_RECHECK_2026-12-14.md`, 17 PNGs in
  `docs/screenshots/v3-bar-recheck-2026-12-14/`, and the report's rows in `docs/README.md`
  and `docs/agent/README.md`.
- No app code, test, gate, budget, ceiling, deploy or workflow file changed; nothing written
  under `docs/agent/team/wire/` or `docs/agent/team/ask/`.
- Checks: `npm run audit:docs -- --check` PASS — `2710 files scanned, 68 README(s), 0 finding(s)`;
  after `npx tsx scripts/agent-rules.ts --load`, `npm run verify:gates` PASS — every gate in this
  half is green, and the coverage floor was not run (docs-only branch).
- Nothing was landed; the branch is left for review.
