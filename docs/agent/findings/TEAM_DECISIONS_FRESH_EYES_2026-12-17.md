SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Team decisions fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/team/DECISIONS.md`](../team/DECISIONS.md) on fresh
`origin/main` `4a65708fb` (`4a65708fbbb0b42e6b63ddb667b193277f290ea5`). All 103 lines (52 non-blank)
were read and every ruling was checked against the tree, `docs/decisions/decisions.json`, the four
ADR files and tonight's rule pages (`ASSISTANT_ROUND.md`, `MEASURING.md`,
`MEMORY_AND_JUDGEMENT.md`, `NIGHTLY_UPKEEP.md`). The page was not edited during the read; no code or copy changed. A later work order applied the wording fixes recorded in **Fix status** above.

**Result: 9 breaks.**

### Fix status (2026-12-17)

Wording fixes landed in `befe58dac` (`docs(team): correct stale DECISIONS wording against the tree`), on top of fresh `origin/main` `0df4f93b8`:

- Lines 23, 61 and 65: the screen floor is now three, matching `MIN_DRAWN_PEDIGREE_GENERATIONS`, the 3-8 controls and the test; the document floor of four stays one generation above it.
- Lines 13 and 101: legs are now a number on the herd animal record.
- Line 101: sample foundation animals carry stored legs with no fabricated show results.
- Lines 11 and 99: the birth counts are now live and stillborn, plus fostered and weaned.
- Line 83: CI is stated to run on every pull request, including docs-only ones; the train rule is kept.
- Line 59: the unbased 49% and 37% figures are replaced with the print-fit rule and `MIN_READABLE_BLANK_PRINT_SCALE` (0.85).
- Line 49: the stale "hides `evans-importer`" clause is dropped. The active `docs/decisions/decisions.json` row `2026-12-14-v3-gate-csv-in-and-out-imports-after-v3` still carries the old wording; that file was not edited under this work order.

Left open for Kim or Bea to rule, and not edited in `DECISIONS.md`:

- Lines 7 and 97: early-breeding per-species setting and age (no such setting or field exists in the tree).
- Lines 21 and 67-73: the repair-screen ruling (this build has the import review list only, with no separate repair screen).

Left untouched as outside scope: `src/domain/pedigreeDepthRules.ts:11`, `docs/agent/rules/MODULES_AND_OVERLAPS.md:28` and `docs/decisions/decisions.json`.

| Line | What the page says | What the tree, ledger and rule pages show | Fix in one sentence |
| --- | --- | --- | --- |
| 7, 97 | Early breeding warns and never blocks; it is one on/off setting per species, with one age, off by default. | `SpeciesProfile` has no early-breeding or minimum-age field (`src/domain/models/settingsAndSpecies.ts:585-614`), and no such setting exists in `src`. The parent picker hides non-adult animals (`src/components/breeding/useBreedingBindings.tsx:232-244`); the only early/late warning is a fixed more-than-7-day gap from the due date in `src/components/breeding/LitterOutcomeModal.tsx:118-132`, not a per-species setting. | Either build the per-species setting and warning or rule the actual picker filter and fixed due-date warning instead. |
| 23, 61, 65 | The screen keeps a floor of five generations; `MIN_DRAWN_PEDIGREE_GENERATIONS` does not change; three is never used on the screen. | `MIN_DRAWN_PEDIGREE_GENERATIONS = 3` and `MAX_DRAWN_PEDIGREE_GENERATIONS = 8` in `src/components/pedigree/usePedigreeScreenBindings.tsx:72-78`; the controls offer 3 through 8 and test `PEDIGREE-GEN-BACK-1` chooses 6 then returns to 3 (`src/components/__tests__/pedigreeExplorer.render.test.tsx:207`). Commit `29fc6d91c` (2026-12-15) removed the five-floor clamp. | State the screen floor as three, matching `MIN_DRAWN_PEDIGREE_GENERATIONS`, the buttons and the test. |
| 13, 101 | Legs stay free text. | `Animal.legsCount` is a `number` (`src/domain/models/herdRecords.ts:64`) and `ShowAnimalResult.legsEarned` is a `number` (`herdRecords.ts:347`); the editor field `Show Legs Won` is `<input type="number" min="0" max="99">` (`src/components/AnimalEditorModal.tsx:1424-1440`). Active decision `2026-12-16-seam-11-1-legs-owner-herd` makes `Animal.legsCount` the one displayed count. | Say legs are a number owned by the herd animal record, not free text. |
| 101 | Sample data never invents legs for foundation animals. | `src/domain/sampleData.ts` gives foundation animals `legs: 4` (PGS, line 609) and `legs: 3` (PGD, line 625), and archived ancestors `legs: 1` on some levels (lines 846, 863). Active decision `2026-12-12-sample-legs-predate-the-show-record` says archived foundation animals keep their `legsCount` with no show result behind it and the sample invents no past shows to justify those legs. | Say sample foundation animals carry stored legs with no fabricated show results. |
| 49 | The V3 gate paragraph says Bea removed the hidden Evans `.HTM` reader on 2026-12-15, so `evans-importer` is no longer a module; `.XPEDX` remains post-V3. It also retains the old clause "The keeper build therefore hides `evans-importer` until a real export arrives". | The tree, `STATE_OF_PLAY.md:35-38` and `MODULE_KEEP_OFF.md:38` match the removal: `evans-importer` is gone and off the keep-off list. Active JSON row `2026-12-14-v3-gate-csv-in-and-out-imports-after-v3` still says the keeper build hides `evans-importer` and the keep-off list holds that word through `npm run verify:keep-off`. | Update the active JSON row's stale `why` (or supersede it) and drop the old "therefore hides" clause from line 49. |
| 21, 67-73 | A messy file is read into one shared list; one shared repair screen lets the keeper fix unreadable values with raw text and an answer box; the screen is never inside a toggleable module; repair logic is engine-shaped with content words and three named guards/checks prove it. | There is no separate repair screen in this build: `docs/agent/findings/CSV_IMPORT_EDGE_CASES.md:44-47` says the Fix-It surface is the review list inside the import panel (`ImportReviewSection`, `buildPedigreeImportPreview`) and "a repair happens by fixing the file and staging it again." Importer warnings leave unreadable values blank or `Unknown` with no per-value answer box; no engine repair module or content file exists, and no such guard/check tests exist. `src/domain/importers/registry.ts` registers only HerdBoss and spreadsheet/JSON importers, and the Evans page reader is gone. | Rewrite these rulings to the current review-list and warning behavior (fix the file and restage), or land the planned repair screen before keeping these claims. |
| 83 | A docs-only pull request triggers no check and cannot satisfy the required-check rule; land it through the train instead. | `.github/workflows/ci.yml` triggers on `pull_request:` with no path filter and no docs-only skip; its comment says the trigger is deliberately unfiltered on paths so required checks always report. A docs-only PR therefore does trigger CI. | Keep the train rule as the team rule, but remove the false claim that a docs-only PR triggers no check. |
| 11, 99 | A birth is one litter on the dam's record with a born count and an alive count (line 99 adds a separate alive count). | `BreedingRecord` stores `liveCount`, `stillbornCount`, `fosteredCount` and `weanedCount` (`src/domain/models/herdRecords.ts:223-237`); the outcome dialog labels the fields `Live Born` and `Stillborn` (`src/components/breeding/LitterOutcomeModal.tsx:378,395`). There is no field called a born count or an alive count. | Name the stored counts: live and stillborn (plus fostered and weaned), not born and alive. |
| 59 | Six generations prints at about 49% in portrait and 37% in landscape, and the modal warns below an 85% fit, with no command or base beside the numbers. | `MEASURING.md:15-24` requires every quoted number to have one command, base, direction and landing file; `MEMORY_AND_JUDGEMENT.md:25` says every quoted number has its command and base beside it. The page gives neither command nor base for 49% and 37%, and no base for the 85% threshold constant `MIN_READABLE_BLANK_PRINT_SCALE = 0.85` (`src/domain/printPageBox.ts:22`). | Replace the measured percentages with the command and base that print them, or drop them and cite the print-fit rule and constant. |

### What matched

- All 103 lines (52 non-blank) were read. Every linked target exists: 6 distinct Markdown targets
  (7 links). All 31 path-like inline code tokens resolve; two basename-only references resolve to
  `src/domain/shareablePedigreeCard.ts` and `src/domain/syncExportBuilders.ts`.
- `docs/decisions/decisions.json` holds 108 rows (102 active, 6 superseded). All 4 decision IDs named
  in `DECISIONS.md` exist and are active. All four ADR files (`0001`-`0004`) were read; none
  conflicts with a `DECISIONS.md` ruling. ADR 0002's stale `verify:improvements` mention is outside
  this page's scope.
- Checked and matched on 2026-12-16: the `AskKim/buffy` rename and rule 8 of `WORKING_TOGETHER.md`,
  the pending wire/ask move as a plan, and the live-repo rule. `AskKim/Pedigree` returned HTTP 200.
- Checked and matched on 2026-12-14: spreadsheet weight stays on the animal
  (`csvPedigreeImporter.ts`); ARBA badge copy `15 things to fix in the 3-gen tree`; import merge
  button clause rules; breed-alias warning in `breedSpelling.ts`; herd chips marked superseded by
  active `2026-12-15-herd-compact-selects-replace-chips`; calendar ownership text; module hiding
  rules and `MODULES_AND_OVERLAPS.md`/`HIDE_MODULE.md`; cull/marked/flagged wording in
  `SHAPES_AND_WORDS.md` and `BARN_UX_SPEC.md`; starter-herd selection and test in
  `gettingStarted.render.test.tsx`; blank write-in constants and print page box; ARBA identity
  fields and test; AGPL-3.0 licence and dual inbound grant (`CONTRIBUTING.md`, `LICENSE-APACHE`).
- Checked and matched on 2026-12-13: document depth constants (`PEDIGREE_QR_GENERATIONS = 3`,
  `PEDIGREE_DOCUMENT_FLOOR_GENERATIONS = 4`, target 8, blank write-in 3), nine not built, seven not
  a landmark, and the herd not cut by drawing caps. The document rules match; only the screen floor
  of five is stale (break above).
- Checked and matched on 2026-12-12: fix names its check; declared guessing; functionality and no
  sideways scroll; delete-in-use counts/keep-or-archive/internal backup wording; offline-first
  stance. Owner/process rulings without tree artifacts (engine pretest timing, higher-tier review,
  docs-only train route) were read and not counted except where they conflict with the tree or
  tonight's rule pages.

### Notes (not counted as breaks)

- Line 53 says `Measured on 73e3177db` without naming a command. It quotes no measured number, so it
  does not break the `MEASURING` number rule as written; the commit alone is still a thin citation.
- `src/domain/pedigreeDepthRules.ts:11` still says the screen never goes below five. That is the
  same stale claim as the screen-floor break, but the comment is outside `DECISIONS.md`.
- `docs/agent/rules/MODULES_AND_OVERLAPS.md:28` repeats the old "born and alive counts" wording;
  that page is outside this read.
- Lines 79-81 (engine pretest after V3) and 85 (higher-tier coding suggestions to Buffy) are owner
  process rulings with no matching `decisions.json` row and no tree artifact to confirm or deny.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `4a65708fbbb0b42e6b63ddb667b193277f290ea5` (`4a65708fb`), branch
`team-decisions-fresh-eyes-2026-12-17`, read on 2026-12-17. `docs/agent/team/DECISIONS.md` is 103
lines (52 non-blank) and was last changed in `94cf3cfc8` (`docs(team): record Kim's dev-versus-docs
decisions`). Read-only on `DECISIONS.md` at read time; docs only. The follow-up wording fix is
recorded in **Fix status** above.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `npm run rules:load` | PASS; receipt `/tmp/pf-rules-receipt.e3956f0e850f.json` |
| `npm run plans:sync` | PASS; 1 stale warning (`workorder-android-sign-in-return`) |
| `wc -l` and non-blank count on `DECISIONS.md` | 103 lines, 52 non-blank |
| Python scan of Markdown links and inline path tokens | 7 links to 6 distinct targets, all exist; 31 path-like inline tokens, all resolve directly or by basename |
| Python scan of dated decision IDs against `decisions.json` | 4 cited IDs exist and are active; ledger 108 rows, 102 active, 6 superseded |
| `git show --stat 29fc6d91c` | 2026-12-15 commit `fix(pedigree): controls before chart on phone and offer 3-8 generations`; changes `usePedigreeScreenBindings.tsx`, `PedigreeControlsPanel.tsx` and tests |
| `rg` and file reads for models, sample data, editor, breeding modal, importers, CI | evidence for breaks 1-9; files and line numbers in the table |
| `curl -s -o /dev/null -w '%{http_code}' https://github.com/AskKim/Pedigree` | 200 |
| ADR reads | `docs/decisions/0001`-`0004` read; no conflict with `DECISIONS.md` |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-5 | Title, Part 1 heading, intro | checkout matches base; no ruling |
| 7 | Early breeding setting | break (no per-species setting or age field) |
| 9 | Starter herd selected and recommended | matches `GettingStartedScreen.tsx` and test |
| 11 | Birth litter counts | break (live/stillborn fields, not born/alive wording) |
| 13 | Legs free text | break (numeric `legsCount` and numeric editor field) |
| 15 | Offline first, never offline only | no contradiction found |
| 17, 19 | Delete-in-use counts/keep-or-archive; backup is a copy and delete clears details | matches delete dialog wording and archived restore rule |
| 21 | Messy file reader and shared repair screen | break (no repair screen; review list only) |
| 23 | Screen floor five, QR three, document floor four, target eight, write-in three | screen-floor break; other constants match `pedigreeDepthRules.ts` |
| 29-35 | 2026-12-16 repo/rule/poll rulings | matches rule 8, `buffy` rename and JSON IDs; wire/ask move still a plan |
| 37-47 | 2026-12-14 import weight, ARBA badge, merge button, breed alias, herd chips | match tree and ledger; chips superseded row is active in JSON |
| 49 | V3 gate and Evans/Evans removal | break against active JSON row `2026-12-14-v3-gate-csv-in-and-out-imports-after-v3`; removal matches `STATE_OF_PLAY.md` and `MODULE_KEEP_OFF.md` |
| 51 | Calendar ownership and breeding working list | matches `MODULES_AND_OVERLAPS.md` |
| 53 | Module hiding and follow chart | matches `HIDE_MODULE.md` and audit/release hiding text; commit citation only |
| 55 | Cull/marked/flagged vocabulary | matches `SHAPES_AND_WORDS.md` and `BARN_UX_SPEC.md` |
| 57 | Starter herd encouraged | matches `GettingStartedScreen.tsx` and `gettingStarted.render.test.tsx` |
| 59 | Blank write-in one page at 3-6, 85% warning, 49%/37% figures | break (percentages lack command/base); constants and script path exist |
| 61 | Document depth rule and screen floor five | screen-floor break; document constants and named functions match |
| 65 | Drawing depth rule: eight target, five floor, QR three | five-floor break; eight/QR/nine/seven wording matches |
| 67-73 | Many readers, one repair screen, warn-is-not-repair, engine-shaped repair | break (no repair screen, answer boxes, engine repair module, guards or checks) |
| 75, 77 | ARBA identity; AGPL-3.0 dual inbound grant | matches `arbaIdentity.ts`, `arbaIdentityFields.test.ts`, `CONTRIBUTING.md`, `LICENSE-APACHE` |
| 79-85 | Engine pretest; docs-only PR check; higher-tier suggestions | line 83 break (CI triggers on every `pull_request:`); other lines are process rulings with no conflicting tree artifact |
| 89-95 | Defect naming; declared guesses; functionality over styling; delete-in-use backup | no conflict found; delete wording matches dialog rules |
| 97 | Early breeding soft warning per species, off by default | break (same missing setting as line 7) |
| 99 | Birth litter unit with born/alive counts | break (same wording as line 11) |
| 101 | Legs free text; sample never invents foundation legs | two breaks (numeric legs; sample seeds foundation `legs`) |
| 103 | Offline first, QR handoff and OS share sheet | no contradiction found |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. No page edit to `DECISIONS.md`, code or copy change.
