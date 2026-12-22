SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — shape 19: defects marked done without a check (2026-12-22)

**Last-Edited Timestamp:** 2026-12-22
**Job:** `SHAPE-19-CLOSED-WITHOUT-CHECK-1`, idle shape 19 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "The defect list swept for anything marked done without a check. Done when each one says whether a keeper could still hit it."
**Base:** fresh `origin/main` `AskKim/A3-5` `57480d05cdda097bb70f7cce06f235ae0feffbfc`.
**Other commits read:** `AskKim/staging` `88a6889704552a064d520d4c1f806db6e78b98e3`; `AskKim/buffy` `3bc71c45ad8a6bec50ff26926ee72c6ed9b09d68`.
**Look job:** read-only in the app. No app code, test or plan status changed.

## PART 1 — FOR HUMANS

I read the defect list and every row marked done, closed or fixed. A row has a check when a named
test or gate fails on the old code, or when a walk with screenshots at 390 and 1280 proves it. A chat
reply does not count.

I swept **12 done rows**: 6 in `docs/agent/reports/WALK_FINDINGS.md` and 6 closed rows in
`AskKim/staging` `plans/completed/`. **3 lack a check.**

**The three worst without a check, in plain words:**

1. **`NEW-KEEPER-WALK-12-17-1` was closed with no browser walk at 390 or 1280.** It changed copy
   across Add Animal, Edit Animal, the Herd care journal, the breeding and kindling forms and the
   Import / Export hub. Focused tests pass, but no one looked at the new labels at phone or desktop
   width. A keeper could see a label clip or wrap awkwardly on those screens today.
2. **`MAIN-RED-AFTER-HUB-1` item 4 changed six restore hints with no test on the new words.** The six
   hints now say `Settings -> Backup, Install & Shortcuts`, and no test names or pins that text. The
   words in the app are right today. If the old Settings section name comes back, a keeper follows a
   wrong path to reach a restore, on the Settings backup card, a ZIP README, or a backup error line.
3. **`TEN_MINUTES R4` was marked fixed with no proof, and the same defect is still listed open as
   `KEEPER 7`.** The sentence `Turn on the Economics module…` is not in the app today, and the
   Economics screen is hidden, so no keeper can hit it now. No test stops the sentence from coming
   back. The defect list also contradicts itself by listing `KEEPER 7` as open while its row points
   to `TEN_MINUTES R4` as fixed.

**What is checked and safe:** `WALK_FIRST_TIME 1`, `5` and `11` (browser walk at 390 and 1280 on each
fix commit), `TEN_MINUTES C1` (named test that failed before the fix), the `EDGE` deletes, double
taps and offline row (named rendered-DOM tests and probe scripts), `EMPTY-STATES-1` (two red-first
tests and a later 390 walk), `FIRST-IMPORT-COPY-1` (look at 390 and 1280), `IMPORT-RECEIPT-TOTAL-1`
(red-first test and screenshots at 390 and 1280). `PHASE A — docs/screenshots` is a docs cleanup, not
a keeper defect, and its doc gates pass.

**Next job this revealed:** `NEW-KEEPER-COPY-WALK-1` — walk the `NEW-KEEPER-WALK-12-17-1` copy at 390
and 1280 on fresh `main`, add a test that pins the six Settings restore hints, and remove the
`KEEPER 7` / `TEN_MINUTES R4` contradiction from `WALK_FINDINGS.md`. Not fixed here.

## PART 2 — FOR AI / DEVELOPERS

**Sources swept**

- `docs/agent/reports/WALK_FINDINGS.md`: the "Fixed, with the commit and the check that proves it"
  table (6 rows), plus the fixed notes in Parts 2 and 5 and 6.
- `AskKim/staging` `plans/completed/ROW-CLOSED-*.md` (6 files) and the state pages they name under
  `docs/agent/state/` (`MAIN-RED-AFTER-HUB-2026-12-21.md`, `NEW-KEEPER-WALK-12-17-2026-12-21.md`,
  `EMPTY-STATES-2026-12-20.md` / `EMPTY-STATES-2026-12-21.md`,
  `FIRST-IMPORT-COPY-2026-12-21.md`, `IMPORT-RECEIPT-TOTAL-2026-12-20.md`).

**Proof rule used:** a named test or gate that fails on the old code, or a walk with screenshots at
390 and 1280. A chat reply, a passing suite with no named test, and a claim with no commit do not
count.

| Defect id | Where it was marked done | Proof it has | Keeper risk today |
| --- | --- | --- | --- |
| `WALK_FIRST_TIME 1` | `WALK_FINDINGS.md` fixed table; commit `b0d9ea3dc` | Browser walk at 390 and 1280 on that tree: "Register your first animal" button at 179 px (390) and 155 px (1280) | Checked; no hit seen |
| `WALK_FIRST_TIME 5` | `WALK_FINDINGS.md` fixed table; commit `c822702f4` | Browser walk at 390 and 1280: `Parents` visible with no details group opened; Flint selectable as Sire | Checked; no hit seen |
| `WALK_FIRST_TIME 11` | `WALK_FINDINGS.md` fixed table; commit `a9994c64f` | Browser walk at 390 and 1280: neutral readiness note, no `workspace-danger` class or child, no console error | Checked; no hit seen |
| `TEN_MINUTES R4` | `WALK_FINDINGS.md` fixed table and Part 6 note; **no commit named**, proof column says "Not named on the source page" | **No check.** No named test or gate and no walk with screenshots. Grep on fresh `main` `57480d05c` finds `Turn on the Economics module` in no `src/` file and no test that asserts its absence | **No hit today.** The sentence is gone and Economics is hidden. No screen shows it. No test stops it from coming back. `KEEPER 7` in the open table still lists the same sentence as open while pointing here as fixed |
| `TEN_MINUTES C1` | `WALK_FINDINGS.md` fixed table; defect IMP-619 / IMP-620 | Named tests: `clears a red restore refusal when the keeper picks a file for the spreadsheet importer` (failed before the fix with the call removed: 1 failed, 10 skipped), `describeImportApplied` in `src/components/__tests__/importOutcomeMessages.test.tsx`, plain-sentence checks in `componentsBindingResiduals` / `externalImporterPanel.render` | Checked; no hit seen |
| `EDGE` deletes, double taps, offline (with third-pass snapshot checksum and count sentences) | `WALK_FINDINGS.md` fixed table and Part 5 | Named rendered-DOM tests (`tasksScreen.render.test.tsx` confirm and same-frame save, same-frame tests for the five locked forms, `src/domain/__tests__/snapshotChecksum.test.ts`), probes `scripts/edge-case-probe.ts` and `scripts/edge-case-probe-3.ts`, offline probe transcript | Checked; no hit seen |
| `MAIN-RED-AFTER-HUB-1` | `AskKim/staging` `plans/completed/ROW-CLOSED-MAIN-RED-AFTER-HUB-1.md`; merge `a7849c2d0`; state page `MAIN-RED-AFTER-HUB-2026-12-21.md` | Items 1, 2, 3, 5: five focused test files / 136 tests, `schemaMigrations.test.ts` v18 fixture, tsc, gates. **Item 4 (six restore hints): no check.** No test names or pins `Settings -> Backup, Install & Shortcuts` in the six places; no browser walk (Chromium missing) | **Item 4 has no check.** The six places hold the right words on fresh `main`: `src/app/pedigreeAppWiring.ts:489`, `src/domain/backupArchive.ts:389,554,820,979`, `src/domain/encryptedExport.ts:74`. A keeper would hit a wrong Settings name only if the copy regresses, on the restore hints and ZIP README |
| `NEW-KEEPER-WALK-12-17-1` | `AskKim/staging` `plans/completed/ROW-CLOSED-NEW-KEEPER-WALK-12-17-1.md`; commit `e329cc12a`; state page `NEW-KEEPER-WALK-12-17-2026-12-21.md` | **No check.** Focused suites passed (import 8 files / 118, add/record/weigh/print 12 / 278, breeding 4 / 66, Home/Hub/backup 12 / 229, help/dialog 2 / 20) and test expectations were updated to the new copy, but no test is named that failed before the fix and no browser walk ran at 390 or 1280 | **Keeper could still hit it.** The copy changes were never looked at in a browser at phone or desktop width. Screens: Add / Edit Animal form (`Pounds & ounces (10.04)`), Herd care journal, breeding and kindling forms (`Record births / counts`), Import / Export hub and receipt (`Import from a file`, `Spreadsheet or backup file`). Long labels could clip or wrap at 390 |
| `EMPTY-STATES-1` | `AskKim/staging` `plans/completed/ROW-CLOSED-empty-states.md`; commit `ca9c528ab`; state page `EMPTY-STATES-2026-12-20.md` | Two red-first tests named in the state page (`never shows the dead no-Master-Task-List sentence when no tasks are generated`, `keeps archived animals out of the active show string until archived stock is included`), 141 related tests; later 390 walk `EMPTY-STATES-2026-12-21.md` shows 18 states pass | Checked; no hit seen |
| `FIRST-IMPORT-COPY-1` | `AskKim/staging` `plans/completed/ROW-CLOSED-first-import-copy.md`; commit `f8c1f357d`; state page `FIRST-IMPORT-COPY-2026-12-21.md` | Browser look at 390 and 1280 with console open; screenshots viewed then removed; focused 8 files / 186 tests with updated copy assertions | Checked |
| `IMPORT-RECEIPT-TOTAL-1` | `AskKim/staging` `plans/completed/ROW-CLOSED-import-receipt-total.md`; commit `69c55e53b`; state page `IMPORT-RECEIPT-TOTAL-2026-12-20.md` | Named red-first test `says plainly that a refused row is not in the receipt file-row total` (failed before the source change); screenshots at 390 and 1280 on the fixed tree | Checked; no hit seen |
| `PHASE A — docs/screenshots` | `AskKim/staging` `plans/completed/ROW-CLOSED-phase-a-docs-screenshots.md` | `audit:docs -- --check` and `verify:agent-doc-links` pass on clean tree | Not a keeper defect; no keeper screen |

**Sweep count:** 12 done rows swept, 3 without a check (`TEN_MINUTES R4`,
`MAIN-RED-AFTER-HUB-1` item 4, `NEW-KEEPER-WALK-12-17-1`).

**Next work order:** `NEW-KEEPER-COPY-WALK-1` (walk the `NEW-KEEPER-WALK-12-17-1` copy at 390 and
1280 on fresh `main`, add a test pinning the six Settings restore hints, remove the `KEEPER 7` /
`TEN_MINUTES R4` contradiction from `WALK_FINDINGS.md`). Not fixed in this look job.
