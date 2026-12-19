SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — first browser look in desktop Firefox and WebKit, 2026-12-16

**Last-Edited Timestamp:** 2026-12-16
**Branch:** `check/firefox-webkit-browser-walk-2026-12-16`
**Base:** fresh `origin/main` at `edfd16a38783f6bc8bf05b7b9afdaa98df2ae7ae` (`edfd16a38`), fetched 2026-12-16
**Screenshots:** [`../../screenshots/browser-engines-firefox-webkit-2026-12-16/`](../../screenshots/browser-engines-firefox-webkit-2026-12-16/)
**Scope:** first look in desktop Firefox and desktop WebKit at 1280 × 900 only. This is a new piece
of evidence, not a fix. No app code, test, wording, `TAG_READINESS`, other people's screenshots or
verdict was changed.

## PART 1 — FOR HUMANS

**This is desktop Firefox and WebKit on a computer, not a phone. It does not close any phone row,
and the readiness page's phone bar stays where it is.** The readiness page line 370 says "The
phone, Safari and Firefox are not covered by either walk". This walk adds desktop Firefox 159.0
and desktop WebKit 27.2 evidence only. WebKit here is Playwright's WebKit 27.2 build on Linux, not
Safari on macOS. That line and every readiness row are left unchanged.

### The build walked

- **Commit built:** `edfd16a38783f6bc8bf05b7b9afdaa98df2ae7ae` (`origin/main`; branch
  `check/firefox-webkit-browser-walk-2026-12-16`; clean tree at build time).
- **Command:** `npm run build` exit 0, keeper direction (base `/`, `DEV_PAGES_REPO` unset).
- **`dist/build.json`:** `{"entry":"assets/index-SsdU8yQb.js","appVersion":"0.1.0-alpha.3","builtAt":"2026-12-16T21:54:19.328Z","commit":"edfd16a3","dev":false}`.
- **Entry file and bytes:** `assets/index-SsdU8yQb.js`, **378,394 B** (369.53 KiB), 2,534 B below
  the 372 KiB entry ceiling (380,928 B). Build output reported PWA precache 128 entries / 4,394.26
  KiB. The build was not changed or rebuilt after the walk.
- **Served:** a fresh copy of `dist/` under `/tmp/serve-firefox-webkit`, served at
  `http://127.0.0.1:3220/` by a local Node static server with SPA fallback and `cache-control:
  no-store`. The served index referenced `assets/index-SsdU8yQb.js`.

### Engines

- `npx playwright install firefox webkit` installed `firefox-1572` and `webkit-2388`; both launched
  headless through Playwright and passed an initial launch check.
- **Firefox:** Playwright Firefox **159.0**.
- **WebKit:** Playwright WebKit **27.2**.
- Host libraries were installed rootlessly under `~/.local/pw-libs`; WebKit needed
  `PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1`, the rootless `LD_LIBRARY_PATH`, and Mesa software
  environment variables to launch. Neither engine failed to install or launch.
- Each engine ran in its own fresh browser process and fresh context at **1280 × 900**, device
  scale factor 1, `serviceWorkers: 'block'`, `acceptDownloads: true`. Each walked its own fresh
  empty Rabbit workspace: Firefox `Firefox Walk`, WebKit `WebKit Walk`. Onboarding was name field →
  `Continue` → `Use Rabbit` → empty-start radio → `Finish setup`. The Hub started at `All Records 0
  animals · 0 breedings` and `1 species · 0 chores` in both engines.

### Steps and results (identical in both engines unless stated)

#### 1. App's own export CSV: review screen to receipt

- Seeded 5 rabbits with `docs/fixtures/import-samples/willow-lane-rabbits.csv` through the existing
  staged importer (`input[type=file][accept*=".tsv"]`), then clicked `Merge 5 Animals Into This App`.
  Toast: `Spreadsheet & JSON Pedigree Importer import complete: 5 new animals (6 parent links), 5
  weights saved on the animals, 0 breedings, 0 care journal entries.` Receipt: `Came in: 5 animal
  rows from a 5-row file.` / `Already in your herd: 0 matched existing animals.` / `New animals
  added: 5.` / `Left out: 0 rows — every row had an animal name or ear tag.`
- Exported the app's own `Herd Records Spreadsheet (.CSV)` from the Hub. Firefox downloaded
  `firefox-walk-export-2026-12-16.csv` (**1,408 B**); WebKit downloaded
  `webkit-walk-export-2026-12-16.csv` (**1,408 B**). The downloads were saved outside the workspace
  as `/tmp/own-export-firefox.csv` and `/tmp/own-export-webkit.csv`, so the staged row showed
  `own-export-firefox.csv (1.4 KB)` / `own-export-webkit.csv (1.4 KB)`.
- Re-imported that own export through `input[type=file][accept=".csv,text/csv"]`. Review showed:
  - Heading: `Herd Records Spreadsheet Review` (one heading, present in both engines).
  - Badge: `This app's own CSV` (one badge).
  - Review summary: `Animals & Ancestors 5`, `6 parent links · 5 matched existing animals`,
    `Weights & Care Logs 5`, `All 41 columns are accounted for: 38 mapped, 3 rebuilt by the app.`
  - Own-export sentence: `This file is the app's own herd roster export. Use Merge 5 Animals Into
    This App below; the column list is still here if you want to check it.`
  - Warning: `No new animals will be added: all 5 animals in this file already match animals in
    this workspace.`
  - One commit button in the own-CSV review: **`Merge 5 Animals Into This App`** (count 1 in both
    engines; no second `Import N Animals From This Export` button). The other merge/import-labeled
    buttons on the screen were the separate hub buttons `Merge (.JSON / .ZIP)` and `Import Herd
    Roster (.CSV)`.
- Clicked `Merge 5 Animals Into This App` once. Toast text in the page included
  `Spreadsheet & JSON Pedigree Importer import complete: 5 rows matched to animals already in your
  herd; no new animals added.` followed by the warning `No new animals will be added: all 5
  animals in this file already match animals in this workspace.`
- Receipt text in both engines:
  - `Import receipt — Spreadsheet & JSON Pedigree Importer`
  - `Came in: 5 animal rows from a 5-row file.`
  - `Already in your herd: 5 matched existing animals.`
  - `New animals added: 0.`
  - `Left out: 0 rows — every row had an animal name or ear tag.`
  - Button: `Close Receipt`.

#### 2. Calendar file: one good, one untimed, one bad-date, one unmatched

- File used: `/tmp/walk-calendar.ics` (501 B, four `VEVENT`s, CRLF), not committed:
  1. good timed event — `SUMMARY:Bred - Juniper x Maple`, `DTSTART:20261220T150000Z`;
  2. untimed event — `SUMMARY:Bred - Juniper x Maple`, no `DTSTART`;
  3. bad-date event — `SUMMARY:Bred - Juniper x Maple`, `DTSTART;VALUE=DATE:20261232`;
  4. unmatched event — `SUMMARY:Bred - Juniper x Ghost`, `DTSTART;VALUE=DATE:20261221`.
- Opened `Review a Calendar (.ICS) File` from the Hub, chose the file, and read the review without
  committing it:
  - Counts: `3 entries in walk-calendar.ics · 1 matched · 1 ready · 2 skipped`.
  - Date-window line: `The date window left out 1 entry.` The untimed event is the entry left out;
    the modal says `Entries outside the window, and entries with no date, are left out.`
  - Good row: `Bred - Juniper x Maple 2026-12-20`, species `Rabbit`, `Rabbit: Juniper · JUN-2 ×
    Maple · MAP-1`, six chores listed, and button `Create 1 pairing`.
- `Show every calendar entry` was unchecked initially and checked after clicking it. The checked
  view showed both skipped rows, each with `Skip` selected and `Skipped — counted at the end, never
  dropped.`:
  - Bad-date row: `Bred - Juniper x Maple 2026-12-32`; note `No species assigned · This calendar
    entry has a date that could not be read, so there is nothing to save.`; summary `Skipped Bred -
    Juniper x Maple — This calendar entry has a date that could not be read, so there is nothing to
    save.`
  - Unmatched row: `Bred - Juniper x Ghost 2026-12-21`; note `No species assigned · "Ghost"
    matches no animal in your herd, so the species cannot be read from the title. Add a species code
    at the start.`; summary `Skipped Bred - Juniper x Ghost — "Ghost" matches no animal in your
    herd, so the species cannot be read from the title. Add a species code at the start.`
- No pairing was created; the review remained uncommitted.

#### 3. Delete one animal and restore it (Cedar)

- Opened `Cedar` (`CED-4`) from Herd. Before delete: heading `CED-4 · Rabbit · Active`; `Cedar`;
  `Buck · New Zealand Red · DOB Apr 10, 2025`; `Breeder: Not recorded · Owner: Not recorded`;
  Weight `5 lb 6 oz`; Sire (Buck) `Juniper (JUN-2)`; Dam (Doe) `Maple (MAP-1)`; `Weights & Care
  Journal (0 entries)`; `Notes: First litter`.
- `Edit` → `Delete Animal` opened stage 1: `Delete Cedar?` with usage rows `Breeding records: 0`,
  `Active pedigrees: 0`, `Archived pedigrees: 0`; buttons `Keep it`, `Archive it (recommended)`,
  `Delete anyway`.
- Clicked `Delete anyway` to open stage 2:
  > `Delete Cedar? Take your own backup now if you want the whole record back, from Hub → System
  > Backup. Delete moves Cedar to Archived and clears its details: its photos, its weights, its care
  > logs, its notes and its cage go. Press Restore to Active Herd to bring the row back without
  > them. Its breeding history stays linked to a marker that keeps the name, the id and the
  > registration number, so the offspring and the breeding rows still link to their parent. Open
  > chores stay in Tasks, marked Archived.`
  Buttons: `Keep it` and `Delete anyway`.
- Clicked `Delete anyway` again. Herd showed the delete toast:
  > `Cedar moved to Archived. Restore to Active Herd brings it back without its cleared details.
  > Cleared with it: 1 weight. Linked to it: none. Kits keep a marker. Backups: Hub → System
  > Backup.`
  The notice modal read:
  > `Cedar moved to Archived. Cleared with it: 1 weight. Still linked to its marker: none. Restore
  > to Active Herd brings the row back, but cleared details stay cleared. Backups: Hub → System
  > Backup.`
  with button `Close`. Herd list said `Active hides 1 archived.` and showed `Viewing 1–4 of 4`.
- After `Close`, selected `#herd-status-select` option `Archived`: Herd showed one row, `Cedar`,
  `CED-4 · Archived`, `Buck · New Zealand Red · Archived`, `Unweighed`, `Viewing 1–1 of 1`.
- Opened Cedar. Archived profile heading: `CED-4 · Rabbit · Archived · Archived (Pedigree
  Retained)`; banner: `This animal is archived. Restore to Active Herd moves it back to the Active
  herd. A deleted animal comes back without its cleared details.`; Weight `Unweighed`; Weight COI
  `0.00% (Outcross)`; Registration / GC `Unregistered`; Sire `Juniper (JUN-2)`; Dam `Maple
  (MAP-1)`; `Weights & Care Journal (0 entries)`; no `Notes:` line. Button: `Restore to Active
  Herd`.
- Clicked `Restore to Active Herd` once. Toast:
  > `Moved 1 animal back to Active herd. Details cleared by a delete stay cleared.`
  Restored profile heading: `CED-4 · Rabbit · Active`; `Cedar`; `Buck · New Zealand Red · DOB Apr
  10, 2025`; `Breeder: Not recorded · Owner: Not recorded`; Weight `Unweighed`; Sire `Juniper
  (JUN-2)`; Dam `Maple (MAP-1)`; `Weights & Care Journal (0 entries)`; no `Notes:` line.
- Restored Edit form showed: name `Cedar`; Ear Tattoo / Tag ID `CED-4`; sex `Buck` selected; Herd
  Status `Active`; breed `New Zealand Red`; birth date `04 / 10 / 2025`; weight field blank with
  unit `lbs / oz`; Sire `Juniper (JUN-2)`; Dam `Maple (MAP-1)`; notes textarea blank; owner and
  breeder fields blank. After closing Edit and clicking `Back`, Herd with `Active` selected showed
  `Viewing 1–5 of 5`, with Cedar back as `Buck · New Zealand Red · Active` and `Unweighed`.
- **What comes back:** name `Cedar`, ear tag `CED-4`, sex `Buck`, breed `New Zealand Red`, DOB Apr
  10, 2025, parent links Sire `Juniper (JUN-2)` and Dam `Maple (MAP-1)`, and Active status.
- **What stays cleared:** weight (`5 lb 6 oz` → `Unweighed`; Edit weight field blank) and notes
  (`Notes: First litter` → no notes line; Edit notes blank). Owner and breeder were already `Not
  recorded` before the delete; photos and care journal were 0 entries before and after; the keeper
  build hides the cage field, so clearing a set cage was not exercised; Cedar had no registration
  number, breeding records, open chores or kits/other animals with a parent marker in this fixture,
  so those parts of the dialog were not exercised on Cedar.

### Errors, quoted exactly

- **Firefox 159.0:**
  - Page errors: none.
  - Console errors: none.
  - Failed requests (`requestfailed`): none.
  - HTTP responses with status 400 or above: none.
- **WebKit 27.2:**
  - Page errors: none.
  - Console errors: 3 occurrences, all the same text, quoted exactly:
    `Viewport argument key "interactive-widget" not recognized and ignored.`
  - Failed requests (`requestfailed`): none.
  - HTTP responses with status 400 or above: none.
- **WebKit visual observation (not an error):** in the WebKit screenshots some native select
  controls render with a pale background and very low-contrast selected text (for example the
  review's `Source Platform` select and the Hub's export selects). The values were still readable
  and all controls operated; this is recorded as seen and was not changed.

### Screenshots

All under [`docs/screenshots/browser-engines-firefox-webkit-2026-12-16/`](../../screenshots/browser-engines-firefox-webkit-2026-12-16/), 1280 × 900 viewport captures (18 files, 9 per engine):

| Step | Firefox | WebKit |
| --- | --- | --- |
| Empty workspace Hub | [firefox-01-empty-workspace-hub.png](../../screenshots/browser-engines-firefox-webkit-2026-12-16/firefox-01-empty-workspace-hub.png) | [webkit-01-empty-workspace-hub.png](../../screenshots/browser-engines-firefox-webkit-2026-12-16/webkit-01-empty-workspace-hub.png) |
| Own CSV review heading/badge/warning | [firefox-02-own-csv-review-top.png](../../screenshots/browser-engines-firefox-webkit-2026-12-16/firefox-02-own-csv-review-top.png) | [webkit-02-own-csv-review-top.png](../../screenshots/browser-engines-firefox-webkit-2026-12-16/webkit-02-own-csv-review-top.png) |
| Own CSV review commit button | [firefox-03-own-csv-review-button.png](../../screenshots/browser-engines-firefox-webkit-2026-12-16/firefox-03-own-csv-review-button.png) | [webkit-03-own-csv-review-button.png](../../screenshots/browser-engines-firefox-webkit-2026-12-16/webkit-03-own-csv-review-button.png) |
| Own CSV receipt | [firefox-04-own-csv-receipt.png](../../screenshots/browser-engines-firefox-webkit-2026-12-16/firefox-04-own-csv-receipt.png) | [webkit-04-own-csv-receipt.png](../../screenshots/browser-engines-firefox-webkit-2026-12-16/webkit-04-own-csv-receipt.png) |
| Calendar review counts/date window | [firefox-05-calendar-review.png](../../screenshots/browser-engines-firefox-webkit-2026-12-16/firefox-05-calendar-review.png) | [webkit-05-calendar-review.png](../../screenshots/browser-engines-firefox-webkit-2026-12-16/webkit-05-calendar-review.png) |
| Calendar show every entry / skipped rows | [firefox-06-calendar-show-all-skipped.png](../../screenshots/browser-engines-firefox-webkit-2026-12-16/firefox-06-calendar-show-all-skipped.png) | [webkit-06-calendar-show-all-skipped.png](../../screenshots/browser-engines-firefox-webkit-2026-12-16/webkit-06-calendar-show-all-skipped.png) |
| Delete stage 1 | [firefox-07-delete-stage-1.png](../../screenshots/browser-engines-firefox-webkit-2026-12-16/firefox-07-delete-stage-1.png) | [webkit-07-delete-stage-1.png](../../screenshots/browser-engines-firefox-webkit-2026-12-16/webkit-07-delete-stage-1.png) |
| Archived profile with delete toast | [firefox-08-archived-profile-with-delete-toast.png](../../screenshots/browser-engines-firefox-webkit-2026-12-16/firefox-08-archived-profile-with-delete-toast.png) | [webkit-08-archived-profile-with-delete-toast.png](../../screenshots/browser-engines-firefox-webkit-2026-12-16/webkit-08-archived-profile-with-delete-toast.png) |
| Restored profile with restore toast | [firefox-09-restored-profile-with-toast.png](../../screenshots/browser-engines-firefox-webkit-2026-12-16/firefox-09-restored-profile-with-toast.png) | [webkit-09-restored-profile-with-toast.png](../../screenshots/browser-engines-firefox-webkit-2026-12-16/webkit-09-restored-profile-with-toast.png) |

## PART 2 — FOR AI / DEVELOPERS

**Method.** One Playwright Node script ran once per engine with `PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1`,
rootless `LD_LIBRARY_PATH=$HOME/.local/pw-libs/usr/lib/x86_64-linux-gnu:$HOME/.local/pw-libs/lib/x86_64-linux-gnu`,
`FONTCONFIG_FILE=$HOME/.config/fontconfig/fonts.conf`, `LIBGL_ALWAYS_SOFTWARE=1`,
`EGL_PLATFORM=surfaceless`, `LIBGL_DRIVERS_PATH=$HOME/.local/pw-libs/usr/lib/x86_64-linux-gnu/dri`
and `__EGL_VENDOR_LIBRARY_DIRS=$HOME/.local/pw-libs/usr/share/glvnd/egl_vendor.d`. Each run created
a fresh browser and context (`viewport` and `screen` 1280 × 900, `serviceWorkers: 'block'`,
`acceptDownloads: true`) and attached `pageerror`, console `error`, `requestfailed` and HTTP status
≥ 400 listeners before the first navigation. Both runs exited 0 and wrote per-engine JSON results
to `/tmp/walk-result-firefox.json` and `/tmp/walk-result-webkit.json` (scratch, not committed).

**Selectors and clicks.**

- Onboarding: `main input[type="text"]`, `Continue`, `Use Rabbit` (advances to step 3),
  `input[name="getting-started-mode"][value="empty"]`, `Finish setup`; wait for `Workspace ready.`.
- Hub seed import: `input[type=file][accept*=".tsv"]` with
  `docs/fixtures/import-samples/willow-lane-rabbits.csv`; button
  `/^Merge 5 Animals Into This App$/`; wait for the import-complete toast.
- Own export: button `/Herd Records Spreadsheet \(\.CSV\)/`; download captured with
  `page.waitForEvent('download')` and `download.saveAs(...)`.
- Own re-import: `input[type=file][accept=".csv,text/csv"]`; exact heading
  `Herd Records Spreadsheet Review`; exact badge `This app's own CSV`; exact warning paragraph;
  exact commit button `/^Merge 5 Animals Into This App$/`; after click, the deepest ancestor of
  `Import receipt — Spreadsheet & JSON Pedigree Importer` that also contains `Left out:` and
  `Close` gave the receipt text.
- Calendar: button `/Review a Calendar \(\.ICS\) File/`; input `#calendar-import-file`; label
  `/Show every calendar entry/`; close with the last `Close` button.
- Delete/restore: Herd row button `/Cedar/`; `Edit`; `Delete Animal`; two `Delete anyway` clicks;
  `Close`; `#herd-status-select` option `Archived`; open `Cedar`; `Restore to Active Herd`; read
  profile and Edit form values; `Cancel`; `Back`; `#herd-status-select` option `Active`.
- Note: hard `page.goto('/herd/')` immediately after closing the restored Edit dialog timed out
  waiting for `#page-title` in the first Firefox script try, so the final script uses the in-app
  `Back` button after restore instead; no error was seen in the completed final run.

**Fixture details.** `willow-lane-rabbits.csv` is the existing 5-animal Rabbit fixture. Cedar
(`CED-4`) in it has weight 5 lb 6 oz, notes `First litter`, Sire Juniper (`JUN-2`) and Dam Maple
(`MAP-1`), no registration, breeding, chores or photo. The calendar file is the four-event
`/tmp/walk-calendar.ics` described in PART 1; the no-`RAB`-prefix titles let the herd names settle
the species for the good pair, and `Ghost` gives the unmatched skip wording.

**Docs-only change set.** This page, rows in `docs/README.md` and `docs/agent/README.md`, and 18
PNG screenshots under `docs/screenshots/browser-engines-firefox-webkit-2026-12-16/`. No source,
test, fixture, budget, ceiling, gate, `TAG_READINESS` or other screenshot was changed.

**Checks and landing.** Docs-only checks run on this branch all exited 0: `git diff --check`,
`npm run audit:docs -- --check` (4,502 files, 70 READMEs, 0 findings), `npm run
verify:agent-doc-links` (3,038 links across 443 files / 216 fragments), `npm run check:doc-claims`
(1,323 sources), `npm run verify:wire` / `npm run verify:wire-index` (7 author files, 316 entries),
and `npm run verify:gates` PASS. The branch is committed and pushed through the connected GitHub
push route as a `queue-*` branch for the merge train; if main moved during landing, fresh main is
merged and retried.
