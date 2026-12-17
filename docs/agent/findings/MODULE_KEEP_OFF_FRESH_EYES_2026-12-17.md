SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Module keep-off fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/state/MODULE_KEEP_OFF.md`](../state/MODULE_KEEP_OFF.md) on fresh
`origin/main` `66056d1d8` (`66056d1d81420186f277761848eb07c9c794c796`). All 86 lines (68 non-blank) were read.
Every named path, module id, commit, gate, decision and claim was checked against the tree, including
`MODULE_STATUS`, `verify:keep-off`, the merge train, the decision ledger, the module state pages and the
shows and backup code paths. The source page was not edited during the read; docs only. No code, copy, TAG_READINESS or
`docs/decisions/decisions.json` changed.

**Result: 3 breaks.**

| Lines | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 31 | In the `shows` row: "Its hub card left with it, so a lone switch leaves a screen with no way in." | `src/components/SpeciesHubBlocks.tsx:1181-1184` renders the Shows & Events card only when `isAppRouteEnabled('shows')`; `src/components/SpeciesDashboardScreen.tsx:937` supplies `onOpenShows` when `shows` is active. `src/components/__tests__/speciesDashboardShowsBlockModule.render.test.tsx` ("Turning Shows on puts its card on the species hub even while the Judge's Notebook module stays off") renders both the `Shows & Events` heading and the `Open Shows & Events` button. A lone `shows` switch restores the card and its door; it does not leave a screen with no way in. | Say the hub card belongs to `shows` and leaves and returns with the screen, and drop the no-way-in sentence. |
| 18, 31-33, 35-36, 78-79 | "To take a module off the list: get a new decision from Kim, record it, and delete its row in the same change that switches the module on." And: "A new keep-off row is a decision, never a tidiness edit." | `docs/decisions/decisions.json` (109 valid rows, `verify:decisions` PASS) has active rows for the five-module decision (`2026-12-14-five-hidden-modules-are-not-a-bundle`, lines 26-30), `wool` (`2026-12-15-wool-panel-moves-into-wool-module`, line 34) and crossbreeding (`2026-12-15-hide-crossbreed-1`, line 44). It has no row for `shows`, `e-legs`, `journal`, `cages` or `growth`: five of the eleven rows have no decision-ledger entry. `HIDE-CAGES-1` and `HIDE-GROWTH-1` appear only in module comments, state pages, tests and the table; the dated `shows`, `e-legs` and `journal` rulings appear only in `src/app/moduleHiderIds.ts` comments and the table. | Add decision rows for those five rulings to `docs/decisions/decisions.json` (or cite the page that records each ruling) so every keep-off row names a recorded decision. |
| 84-86 | "`binder-export` is not on this list, because no ruling took it off; it is a scope cut. It still writes nothing to a backup while it is off: every backup path passes `includeBinders` from the module switch, so the archive holds no binder file and the saved line names none (defect BIND-2)." | The species and hub backup paths do pass the switch: `src/hooks/workspaceStore/useSpeciesDataActions.ts:124`, `src/hooks/workspaceStore/useSpeciesBackupAndMigration.ts:90`, `src/components/ImportExportHubScreen.tsx:364,455` and `src/components/hub/useHubBackupActions.ts` use `isAppRouteEnabled('binder-export')` / `includeBinders`. But `src/domain/supportBundle.ts:367-372` calls `buildCompleteBackupZipFiles(snapshot)` with no options when the support bundle includes data and photos. `src/domain/backupArchive.ts:437` defaults `includeBinders` to `true`, and lines 492-494 write `binder/<species>-binder.htm`; `src/components/diagnostics/useDiagnosticsBindings.ts:98-99` defaults include-data and include-photos to `true` and calls that builder at lines 347-352. The support-bundle archive can therefore hold binder files while `binder-export` is hidden. | Limit the claim to the species and hub backup exports, or pass the module switch into the support-bundle builder so its data archive also excludes binder files. |

**What matched.**

- Page date: `docs/agent/state/MODULE_KEEP_OFF.md` is 86 lines (68 non-blank), last changed in `2782073b4`
  on 2026-12-16 01:03:28 UTC, which is 2026-12-15 19:03 CST. The `2026-12-15` Last-Edited Timestamp matches
  the Central date, as the removal state page also uses.
- Keep-off list and gate: 11 rows (`feed`, `crm`, `judge`, `genetics`, `calendar`, `shows`, `e-legs`,
  `journal`, `wool`, `cages`, `growth`) match `npm run verify:keep-off` PASS — 11 module(s) stay `hidden`
  in the keeper build. All 11 ids are registered in `src/app/moduleHiderIds.ts` and `hidden` in
  `MODULE_STATUS`; `npm run verify:module-hidability` PASS — 47 registered modules. The page has no
  Markdown links; every named path and command exists (`scripts/verify-keep-off-modules.ts`,
  `scripts/gates.json`, `src/app/moduleHiderIds.ts`, `npm run verify:keep-off`).
- Reasons: `feed`, `crm`, `judge`, `genetics` and `calendar` match decision
  `2026-12-14-five-hidden-modules-are-not-a-bundle`; the calendar's no-door claim matches
  `scripts/reflow-app-routes.ts:133-139`. `wool` matches the quote and state page
  [`wool-hide-1.md`](../state/wool-hide-1.md) and decision `2026-12-15-wool-panel-moves-into-wool-module`.
  `cages` matches [`hide-cages-1.md`](../state/hide-cages-1.md) for the 10:37/10:46 CST ruling, the hub block,
  profile/editor fields, Bench walkthrough and stored data. `growth` matches
  [`hide-growth-1.md`](../state/hide-growth-1.md) for the 10:27 CST quote, doors, outcome-dialog milestone
  card and stored data. `e-legs` matches `MODULE_MOUNTED_PANELS['e-legs']` owning
  `src/components/herd/LegEntryButton` beside its route screen; `journal` matches the door comment in
  `src/app/moduleHiderIds.ts`; the first sentence of `shows` matches that file's 2026-12-13 comment.
- `evans-importer` note: commit `2782073b4` removed the hidden `.HTM` reader and its keep-off row; no
  `evans-importer` id remains in `MODULE_STATUS`. Registries say no Evans reader or exporter exists and a
  `.XPEDX` reader and exporter remain post-V3 work; [`pedigree-htm-reader-remove-2026-12-15.md`](../state/pedigree-htm-reader-remove-2026-12-15.md)
  records Bea's removal ruling and the CST date.
- Crossbreed note: decision `2026-12-15-hide-crossbreed-1` and
  [`crossbreed-hide-1.md`](../state/crossbreed-hide-1.md) match the hidden Crossbreed Naming block, animal
  editor split and warning lines, profile and pedigree/PDF crossbreed names, and stored data that stays
  unchanged. Crossbreeding has no module id, so the table-only rule and `verify:keep-off`'s unregistered-id
  failure are correct.
- PART 2 gate facts: `npm run verify:keep-off` maps to `scripts/verify-keep-off-modules.ts` in
  `package.json:35`; it is in `scripts/gates.json:7`; `scripts/merge-train.ts:221` runs `verify:gates`
  before the Train pushes. The script reads only the page table and `src/app/moduleHiderIds.ts` through
  `moduleStatusForBuild(false)`; it fails on an active listed module, an unregistered id, a duplicate or an
  empty table; it passes when all listed modules are hidden and keeps no second status list. Its failure
  line is `[verify:keep-off] FAIL <id> — <reason>` with exit 1, matching the proof wording. The initial
  commit `a90bb3a35` (2026-12-14) created the page, script, gate and CI step.
- Later-run and binder facts: the outside-the-module notice matches
  [`MODULES_AND_OVERLAPS.md`](../rules/MODULES_AND_OVERLAPS.md); `binder-export` was hidden as a scope cut
  in `ac4569569` with no decision row; commit `841b7f003` added the species-backup `includeBinders` gate and
  is where defect BIND-2 is named; `src/components/hub/backupSavedSentence.ts` names a binder only when
  `binderExportEnabled` is true and the count is above zero. `docs/agent/V3_TAG.md` and
  `docs/agent/TAG_READINESS_2026-12-14.md` also say eleven keep-off modules.

**Notes and what could not be verified.**

- The proof's red run on 2026-12-14 was not repeated: it needs a source edit to flip `evans-importer` back
  to `active`, which this read-only job does not do. The script logic, failure text and exit 1 path were read.
- Five rows' rulings have state-page or comment records but no `docs/decisions/decisions.json` row (break 2);
  `docs/decisions/decisions.json` was not edited here.
- The support-bundle binder gap (break 3) is outside `speciesBackupBinderGate.test.ts`, which covers the
  species action.
- During the read, `docs/agent/state/MODULE_KEEP_OFF.md` was not edited; code, copy, `TAG_READINESS`
  and decisions were not edited.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `66056d1d81420186f277761848eb07c9c794c796`, fetched at the start of the read.
The landing merged fresh `origin/main` `8e3198ed1`, `236963b32` and `224dd78e8` first; those merges
change no target page or named source page. `docs/agent/state/MODULE_KEEP_OFF.md` is 86 lines (68 non-blank), last changed in `2782073b4`
on 2026-12-16 01:03:28 UTC. The source page, code, tests and decision ledger were left untouched; only
this findings page and the two README index rows were added.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `npm run rules:load` | PASS; receipt `/tmp/pf-rules-receipt.bb26a9e0ec59.json` |
| `git fetch origin main`, `git rev-parse origin/main` | `66056d1d81420186f277761848eb07c9c794c796` at read start |
| `wc -l`, non-blank count and last commit on target | 86 lines, 68 non-blank; `2782073b4` (2026-12-16 01:03:28 UTC) |
| `npm run verify:keep-off` | PASS — 11 module(s) stay `hidden`: `feed, crm, judge, genetics, calendar, shows, e-legs, journal, wool, cages, growth` |
| `npm run verify:decisions` | PASS — 109 decision(s) valid; every active gated invariant holds |
| `npm run verify:module-hidability` | PASS — 47 registered modules; every module has a way out of the build |
| Decision ledger probe | active rows for five-hidden, wool and crossbreed decisions; no rows for `shows`, `e-legs`, `journal`, `cages` or `growth` |
| Shows probe | `SpeciesHubBlocks.tsx:1181-1184` gates the card on `shows`; `SpeciesDashboardScreen.tsx:937` supplies `onOpenShows`; `speciesDashboardShowsBlockModule.render.test.tsx` renders card and door with shows on and judge off |
| Support-bundle probe | `supportBundle.ts:370` calls `buildCompleteBackupZipFiles(snapshot)`; `backupArchive.ts:437` defaults `includeBinders = true` and lines 492-494 write binder files; diagnostics defaults include data and photos |
| Code and doc reads | `scripts/verify-keep-off-modules.ts`, `src/app/moduleHiderIds.ts`, `scripts/gates.json`, `scripts/merge-train.ts`, `docs/decisions/decisions.json`, `src/components/SpeciesHubBlocks.tsx`, `src/components/SpeciesDashboardScreen.tsx`, `src/components/__tests__/speciesDashboardShowsBlockModule.render.test.tsx`, `src/components/__tests__/hiddenModuleFieldHomes.render.test.tsx`, `src/domain/supportBundle.ts`, `src/domain/backupArchive.ts`, `src/components/diagnostics/useDiagnosticsBindings.ts`, `src/hooks/workspaceStore/useSpeciesDataActions.ts`, `src/hooks/workspaceStore/useSpeciesBackupAndMigration.ts`, `src/components/ImportExportHubScreen.tsx`, `src/components/hub/useHubBackupActions.ts`, `src/components/hub/backupSavedSentence.ts`, state pages and rule pages named above |
| `npm run audit:docs -- --check` | PASS: 4,627 files scanned, 70 READMEs, 0 findings (on this branch with this page and index rows) |
| `npm run verify:agent-doc-links` | PASS: 3,400 Markdown links across 497 files and 216 fragments resolve (on this branch with this page indexed) |
| `git diff --check` | PASS |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-6 | Header, title, Last-Edited date | 2026-12-15 matches CST date of `2782073b4` |
| 8-13 | Purpose, Kim quote, gate, "normal gates" | quote matches `a90bb3a35`; gate is in `scripts/gates.json` and merge train runs `verify:gates` |
| 15-20 | When a module goes on the list; removal rule; notice location | ledger-recording claim break 2; outside-module rule matches `MODULES_AND_OVERLAPS.md` |
| 22-30 | Table heading and five-module rows (`feed`, `crm`, `judge`, `genetics`, `calendar`) | match decision `2026-12-14-five-hidden-modules-are-not-a-bundle`; calendar no-door matches reflow comment |
| 31 | `shows` row | break 1: hub card is part of `shows` and returns with it; test renders card and door with judge off |
| 32-34 | `e-legs`, `journal`, `wool` rows | reasons match comments/state/decisions; `e-legs`, `journal` have no ledger row (break 2) |
| 35-36 | `cages`, `growth` rows | match state pages, quotes, times and surfaces; no ledger rows (break 2) |
| 38-40 | `evans-importer` removal note | matches `2782073b4`, state page and registry comments; no id registered; `.XPEDX` post-V3 |
| 42-51 | Crossbreed controls held off without module id | matches decision `2026-12-15-hide-crossbreed-1`, state page and script's unregistered-id rule |
| 53-59 | Defect KOFF-1 history | matches initial commit message and page history; no contradiction |
| 61-65 | Gate path, gates.json, merge train, sources read | matches `package.json`, `scripts/gates.json`, `scripts/merge-train.ts` and `moduleStatusForBuild(false)` |
| 66-70 | Failure and pass rules, size | matches script behavior and one-page/one-leaf design |
| 71-74 | Red/green proof | output shape and exit 1 matches script; historical red run not repeated (note) |
| 76-83 | For a later run | outside-module notice matches; new-row-is-a-decision rule break 2 |
| 84-86 | `binder-export` scope cut and BIND-2 backup rule | scope cut matches `ac4569569`; species/hub paths match `841b7f003`; support bundle can still write binders (break 3) |

**Checks for this findings page.** `npm run audit:docs -- --check` PASS (4,627 files scanned, 70 READMEs, 0 findings), `npm run verify:agent-doc-links` PASS (3,400 links across 497 files, 216 fragments) and `git diff --check` PASS; during the read, `AGENTS.md`, the source page, code, copy, `TAG_READINESS` and `docs/decisions/decisions.json` were untouched.

**Fix status (2026-12-17).** Fixed in `4fa3a97e1` on `docs/agent/state/MODULE_KEEP_OFF.md` (Last-Edited `2026-12-17`):
- Break 1 (line 31): fixed in `4fa3a97e1` — the `shows` row says the hub card belongs to `shows` and leaves and returns with the screen; the no-way-in sentence is gone.
- Break 2 (lines 18, 31-33, 35-36, 78-79): fixed in `4fa3a97e1` — the removal rule and later-run note require a dated citation, and the `shows`, `e-legs`, `journal`, `cages` and `growth` rows cite the module comment or state page that records each ruling; `docs/decisions/decisions.json` was not edited, so ledger rows for those five remain absent.
- Break 3 (lines 84-86): fixed in `4fa3a97e1` — the `binder-export` note limits the `includeBinders` claim to the species and hub backup exports and names the support-bundle data export gap.
