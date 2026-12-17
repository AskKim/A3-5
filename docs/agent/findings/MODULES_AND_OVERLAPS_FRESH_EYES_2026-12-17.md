SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Modules and overlaps fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/rules/MODULES_AND_OVERLAPS.md`](../rules/MODULES_AND_OVERLAPS.md)
on fresh `origin/main` `0df4f93b8`. All 108 lines (55 non-blank) were read word for word. Every named
table, module id, command, commit and claim was checked against the tree and the rule pages it points
to: `HIDE_MODULE.md`, `MODULE_FIELD_HOMES.md`, `MODULE_KEEP_OFF.md` and `docs/decisions/decisions.json`.
The read did not edit the source page; no code or copy changed. The follow-up fix is recorded under
**Fix status** below.

**Result: 6 breaks.**

| Line | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 36, 62 | CRM is "hidden from the menu, code left in place"; "A module that is switched off leaves the menu and keeps its code. Nothing is commented out and nothing is deleted." | `HIDE_MODULE.md:8` says hiding removes screens, launchers, shortcuts and routes and **strips screen code, stubbed panels and `public/` assets out of the production build and precache**. Source, tests, `npm run dev` and the audit build keep the code; the keeper build does not. The page's own correction one at 84-86 says the keeper build omission is the honest sentence. | Say hiding keeps the source and tests, while the screen, panels and payloads leave the keeper build. |
| 44 | "Wool. Wool data across breeds, pending a check that a separate wool module is not loaded." | `wool` is now a registered hidden module (`src/app/moduleHiderIds.ts:106,206`), with `WoolHarvestPanel` mounted and stubbed (`:461-464`), a keep-off row (`docs/agent/state/MODULE_KEEP_OFF.md:34`, WOOL-HIDE-1, 2026-12-15), and a decision row `2026-12-15-wool-panel-moves-into-wool-module` (`docs/decisions/decisions.json`). The Admin chart describes it at `src/app/adminModuleReference.ts:621-630`. | Say wool now has its own hidden `wool` module (WOOL-HIDE-1), so the pending check is done. |
| 20, 24 | "It owns none of that; each module writes an entry into it." "What the calendar needs: one contract every module can emit. A date, a title, what it points at, and which module it came from. Items and events are different shapes, and the calendar shows both." | The current Calendar screen is read-only: `src/components/CalendarScreen.tsx:12-16` says it "owns no records and adds no storage table", every date comes from `buildBreedingCalendarMonth` fed with `shows`, `tasks` and `breedings`, and it "is a fourth surface that reads the others". `BreedingCalendarEvent` (`src/domain/breedingCalendar.ts:102-113`) is one event shape with `kind` values for tasks, shows and breedings, no module-origin field and no separate item shape. | Say the calendar reads the other modules' records through `buildBreedingCalendarMonth` today, and the emit contract with module origin and a separate item shape is still a need, not built. |
| 94 | "There is no meat module and no wool module in the registry. Meat language lives inside the cull flags and the economics ledger; wool appears only in storage as a pelt grade." | There is no meat module, but `wool` **is** a hidden module (`moduleHiderIds.ts:106,206,461`), with its own panel, keep-off row and Admin chart row. Pelt grading is a separate economics field: `PELT_GRADE_OPTIONS` has value `Cull` with label `Cull / Damaged` (`src/domain/models/ledgerAndModules.ts:132-138`), and the Meat & Pelt processing log is there too (`:169-190`). Meat and pelt words also appear outside cull flags and the ledger: the report catalogue's `Meat & Pelt Yield Report` (`src/domain/reportCatalog.ts:253-256`), client kinds `Meat / Commercial` (`src/domain/models/clientRecords.ts:148-172`) and the breed label `Mutt - Meat Type` (`src/domain/models/settingsAndSpecies.ts:491`). | Replace this with: no meat module; `wool` is now a hidden module; meat and pelt words live in the ledger, reports and labels; the `Cull / Damaged` pelt grade is a separate meaning. |
| 102-104 | "Hidden on `73e3177db`" lists 26 ids, then "Later rulings also hid `wool` (WOOL-HIDE-1) and `growth` (HIDE-GROWTH-1) on 2026-12-15." | The dated list matches `git show 73e3177db:src/app/moduleHiderIds.ts` exactly (26 hidden ids). On today's tree it is not the current trim: `cages` is hidden too (`moduleHiderIds.ts:109,210`; `MODULE_KEEP_OFF.md:35`, HIDE-CAGES-1, 2026-12-15), and two old ids are no longer registered: `evans-importer` was removed (`MODULE_KEEP_OFF.md:38-39`) and `leg-entry` is gone (the herd button is owned by `e-legs`, `MODULE_FIELD_HOMES.md` and the `e-legs` mounted-panel stub). | Add the current names (including `cages`; `evans-importer` and `leg-entry` retired) or say plainly that the list is only the 73e3177db snapshot and the later-rulings line is incomplete. |
| 106 | "Active: ... prompts, suggestions, the hider helper, workflows and the development console." | `MODULE_OWNERS` ties `prompts`, `suggestions`, `hider-helper` and `workflows` to `admin` (`src/app/moduleHiderIds.ts:511-514`). `admin` is hidden in the keeper build (`:160`; `HIDE_MODULE.md:13,22`), so those four leave with it; the page's own line 90 says the same. The active list also leaves out `hide-module`, which is active in every build (`moduleHiderIds.ts:164`, `HIDE_MODULE.md:12,22`). | Say those four have active status words but follow hidden `admin` and leave the keeper build, and list `hide-module` as permanent active infrastructure. |

### Fix status — applied 2026-12-17

All six breaks are fixed in commit `d9261e82b` (follow-up WO on fresh `origin/main` `7fd570fef`).
No break needed a ruling and none is left open. No code or `decisions.json` changed.

| Break | Lines | Status | Commit and change |
| --- | --- | --- | --- |
| 1 | 36, 62 | Fixed | `d9261e82b` — hiding keeps source and tests; the screen, stubbed panels and payloads leave the keeper build. |
| 2 | 44 | Fixed | `d9261e82b` — wool has its own hidden `wool` module (WOOL-HIDE-1); the pending check is done. |
| 3 | 20, 24 | Fixed | `d9261e82b` — calendar reads records through `buildBreedingCalendarMonth` today; the emit contract with module origin and a separate item shape is stated as a need, not built. |
| 4 | 94 (heading 92) | Fixed | `d9261e82b` — no meat module; `wool` is a hidden module; meat and pelt words live in the ledger, reports and labels; `Cull / Damaged` is a separate pelt-grade meaning. |
| 5 | 102-104 | Fixed | `d9261e82b` — the list is named as the `73e3177db` snapshot; adds `wool`, `growth` and `cages`, and notes `evans-importer` and `leg-entry` retired. |
| 6 | 106 | Fixed | `d9261e82b` — the four admin-owned names follow hidden `admin` and leave the keeper build; `hide-module` is listed as permanent active infrastructure. |

**Left open: none.** The design-talk seam shapes stay design intent (see **Could not verify** below),
not a break.

### What matched

- The page has no Markdown links or file paths, and every backticked code name exists:
  `MODULE_STATUS` and `MODULE_OWNERS` in `src/app/moduleHiderIds.ts`, `ADMIN_MODULE_REFERENCE` in
  `src/app/adminModuleReference.ts`, `HideModuleHelperPage.tsx`, and the `Shapes and words` page at
  `docs/agent/rules/SHAPES_AND_WORDS.md`.
- `MODULE_STATUS` is one switch per module with `active` or `hidden` (`moduleHiderIds.ts:139-213`);
  `ADMIN_MODULE_REFERENCE` is the copy chart with title, summary, suite, evidence and `hideEffect`
  (`adminModuleReference.ts:46-108`). All 47 registered modules have a non-empty suite and
  `evidence: 'tested'`, so line 78's fields and line 108's "every module in the chart carries a
  suite" are true today, and the calendar, shows and CRM rows are marked tested.
- `MODULE_OWNERS` at line 90 matches the tree exactly: `growth` follows `breeding`, and `prompts`,
  `suggestions`, `hider-helper` and `workflows` follow `admin` (`moduleHiderIds.ts:510-515`).
- `npm run dev` exists as `vite`, and `npm run build:audit` exists as `tsx scripts/build-audit.ts`.
  Correction one at 84-86 matches `HIDE_MODULE.md` and `moduleHiderIds.ts:37-43`: source, tests, dev
  and audit build keep hidden code; the keeper build omits it.
- Commit `73e3177db` exists (`git cat-file -t` says commit; timestamp 2026-12-14 04:37:48 UTC) and
  the hidden list at line 102 matches it exactly (26 ids). `Admin` compiled per build at line 102
  matches `moduleHiderIds.ts:160,241-245`.
- The `Cull / Damaged` pelt label at line 98 matches `PELT_GRADE_OPTIONS` exactly
  (`src/domain/models/ledgerAndModules.ts:132-138`). The cull behaviour at line 96 matches
  `isAnimalCullPending` and `isAnimalInHerd` (`src/domain/models/helpers.ts:375-415`); the code
  literals are `Soft` and `Hard` (`src/domain/models/primitives.ts:107`), while the page uses them
  as plain words.
- The breeding calendar is on the Breeding page (`BreedingScreen.tsx:18,295,311`), and the named
  modules map to real registry ids: CRM to `crm`, Showing to `shows`, Judging to `judge`, Wiki and
  local vet files to `healthReference` (title "Health library", wikis and locally stored vet PDFs).
- The keep-off list exists at `docs/agent/state/MODULE_KEEP_OFF.md`; it is the outside-module notice
  the page's rule at 64-66 asks for, and `verify:keep-off` is in `scripts/gates.json`.

### Notes (not counted as breaks)

- Line 96 says "soft or hard" while the code values are `Soft` and `Hard`
  (`src/domain/models/primitives.ts:107`); the prose meaning matches.
- Lines 42 and 94 say meat may be only a framework and has no module; there is indeed no meat module,
  but the economics ledger already carries the Meat & Pelt processing log and the report catalogue
  has a Meat & Pelt Yield report.
- Line 66's "One list in the repo says what is off" is the keep-off list, which by its own rule holds
  ruled-off modules and not every scope-cut hidden module (`binder-export` is excluded,
  `MODULE_KEEP_OFF.md:84`).

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `0df4f93b8`. `docs/agent/rules/MODULES_AND_OVERLAPS.md` is 108 lines
(55 non-blank). Read-only check; no source page, code or copy edited at read time. The follow-up fix
is in `d9261e82b`.

**Commands run.**

| Command | Result |
| --- | --- |
| `git cat-file -t 73e3177db` | commit; 2026-12-14 04:37:48 UTC |
| `git show 73e3177db:src/app/moduleHiderIds.ts` | 26 hidden ids, same list as line 102 |
| Python parse of `MODULE_STATUS` | 27 hidden + 19 active status words + compiled `admin` = 47 modules |
| Python parse of `ADMIN_MODULE_REFERENCE` | 47 suites, 0 `null`, 0 `untested`/`nothing`, all 47 `tested` |
| `rg -F "Cull / Damaged"` | page text and `ledgerAndModules.ts:138` label |
| `rg` on `MODULE_OWNERS`, `MODULE_KEEP_OFF.md`, `HIDE_MODULE.md` | owner map, keep-off rows and hidden-build rule as cited above |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-12 | title, design-talk intro, Kim's general pattern | match; `Shapes and words` page exists |
| 14-24 | breeding calendar vs calendar module, ownership and event contract | break at 20 and 24 (calendar reads records, no emit contract/module origin) |
| 26-46 | module-by-module descriptions | break at 44 (wool now its own hidden module); line 36 hidden-code wording in break 1; CRM, Shows, Judging, Wiki/Vet, cull/task names map to tree |
| 48-58 | Party, Place, Container event, Document, Sale seams | design statements; no single tree contract to compare (see below) |
| 60-68 | module switch rules, notice, one list, overlap acceptance | match with `HIDE_MODULE.md`/`MODULE_KEEP_OFF.md`; line 62 wording in break 1 |
| 70-80 | Admin charts, `MODULE_STATUS`, `ADMIN_MODULE_REFERENCE`, `MODULE_OWNERS` | match |
| 82-90 | correction one (build omission) and correction two (follow chart) | match; correction one corrects the old wording at 36/62 |
| 92-98 | correction three (no meat/wool module; cull model; `Cull / Damaged`) | break at 94; cull model and pelt label match |
| 100-106 | trim list on `73e3177db`, later rulings, active list | break at 102-104 (stale current trim) and 106 (admin-owned four listed active; `hide-module` omitted) |
| 108 | every chart module has a suite | match (47/47 suites and `tested`) |

**Could not verify.** The module-by-module ownership rules and seam shapes (Party, Place, Container
event, Document, Sale, "one print path") are design talk from the 2026-12-13 conversation; there is
no single executable contract or rule page for them, so they are read as design intent, not as
current code behaviour.

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. No source-page edit, code or copy change.
