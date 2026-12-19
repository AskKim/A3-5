SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# WEIGHT-UNITS-ENTRY-1 — weight units and `#` entry state page fresh-eyes read — 2026-12-18

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

This is a read-only fresh-eyes check of
[`docs/agent/state/weight-units-entry-1-2026-12-18.md`](../state/weight-units-entry-1-2026-12-18.md)
on fresh `origin/main` `91910f3fd`, fetched 2026-12-19. The target page was added in `91a3b5d32`,
updated by `25118047a` and last updated by `2d9b30e4e` (2026-12-18 06:25:16Z), and is unchanged
since. All 53 lines (45 non-blank, 3,757 bytes) were read. The page, code, plans and old wire
entries were not edited; only this findings page, one row in each README and one wire entry are
added. Both state rows already exist (`docs/README.md:573`, `docs/agent/README.md:111`), so no
state row was added.

**Result: 2 breaks.**

**Fix status (2026-12-19, fix round on fresh `origin/main` `67c63ec32`).** Both breaks are fixed in
[`docs/agent/state/weight-units-entry-1-2026-12-18.md`](../state/weight-units-entry-1-2026-12-18.md):
**Files touched** now says the findings page was retired in `ea885b4aa` and points to the list in
git at `25118047a:docs/agent/findings/WEIGHT_UNITS_ENTRY_1_FINDING_2026-12-18.md`; **Judgement
calls** notes the retirement and keeps the list; **Chat and plan** now gives the chat label only
and says no plan or claim file was recorded; and **Housekeeping** drops "plan file deleted, claim
released" and says no plan or claim file was recorded. Both README rows for this findings page now
note this fix round. The old wire entry is left as written history; a new wire entry notes this
fix. The read below is kept as written and the break count stays 2.

| # | Target line(s) | What the page says | What is true at the tip | Proof |
| ---: | --- | --- | --- | --- |
| 1 | 43, 51 | **Files touched** says "see `docs/agent/findings/WEIGHT_UNITS_ENTRY_1_FINDING_2026-12-18.md`", and **Judgement calls** says "Recorded in `docs/agent/findings/WEIGHT_UNITS_ENTRY_1_FINDING_2026-12-18.md`: ...". | That file is not in the tree. Commit `ea885b4aa` (`docs(findings): retire 151 confirmed findings files`, 2026-12-18 21:21:57Z) deleted it and removed its README rows. The retirement page names it, and the state page kept the pointer because it was plain code text, not a Markdown link. The old content is only in git history. | `git log --all --format='%h %ci %s' --name-status -- docs/agent/findings/WEIGHT_UNITS_ENTRY_1_FINDING_2026-12-18.md` (`ea885b4aa` `D`); `ls docs/agent/findings/WEIGHT_UNITS_ENTRY_1_FINDING_2026-12-18.md` -> No such file; `docs/agent/state/findings-retirement-landed-2026-12-18.md:96`; `git show 25118047a:docs/agent/findings/WEIGHT_UNITS_ENTRY_1_FINDING_2026-12-18.md` holds the retired text. |
| 2 | 17–18, 45 | **Chat and plan** gives `claim c1f11ce` and `plan workorder-weight-units-entry-1 in AskKim/A3-5`; **Housekeeping** says "plan file deleted, claim released". | No plan file and no claim file for this work exists at the tip or anywhere in git history. At `91a3b5d32` and at the tip, `docs/plans/claims/` holds only `README.md` and `workorder-android-sign-in-return.json`, and `docs/plans/` has no weight plan. No commit message records a claim or release for `workorder-weight-units-entry-1`; only the chat's own wire entry names `c1f11ce`. | `git ls-tree --name-only 91a3b5d32 docs/plans/claims/` and `git ls-tree --name-only HEAD docs/plans/claims/` (same two files); `git rev-list --all --objects \| grep -i 'workorder-weight'` (no output); `docs/agent/team/wire/chats.md:1039` (wire text only). |

Smallest fixes:

1. Drop the dead pointer: in **Files touched**, say the findings page was retired in `ea885b4aa`
   and its list is in git at `25118047a:docs/agent/findings/WEIGHT_UNITS_ENTRY_1_FINDING_2026-12-18.md`;
   in **Judgement calls**, change "Recorded in `docs/agent/findings/...`:" to "Judgement calls
   (the findings page was retired in `ea885b4aa`):" and keep the list.
2. In **Chat and plan**, give the chat label `1f11ce254120a2b3ac1668e5` and say no plan file or
   claim file was created; in **Housekeeping**, drop "plan file deleted, claim released" or say
   "no plan or claim file was recorded".

### What matched

- **Commit history.** `91a3b5d32` added the state page and the findings page
  (`fix(weight): honor dot, hash and named units in weigh-in boxes`, 2026-12-18 02:29:24Z);
  `25118047a` updated both; `2d9b30e4e` refreshed the state page after landing
  (2026-12-18 06:25:16Z, parent `2330d7e14`). The page is unchanged since.
- **Landing.** `647713479` is the merge with parents `a11856432` and `41d8e97ea` (2026-12-18
  06:20:55Z). `41d8e97ea` is the head of `queue-1797574635015-41d8e97ea`, contains `25118047a`
  and is an ancestor of `origin/main`. The follow-up docs commit after landing is `2d9b30e4e`.
- **Five units and override.** `WEIGHT_UNIT_OPTIONS` at `src/domain/models/primitives.ts:140-146`
  has five entries: `Pounds & Oz`, `Pounds # Oz (7#6)`, `Decimal Pounds`, `Kilograms (Metric)`,
  `Grams (Metric)`. `SpeciesStandardsSection.tsx:205-217` renders the note
  `Default Weight Display Unit. A species can set its own unit.`, Imperial with the first three
  and Metric with the last two. `SpeciesEditorModal.tsx:805` has `<option value="">Use main setting</option>`.
- **Weight helpers.** `src/domain/models/weightInput.ts` exports the four helpers
  `formatWeightInputValue` (line 42), `getWeightInputMeta` (54), `getWeightInputError` (64) and
  `parseWeightInputToGrams` (73). The parser reads named g/kg/lb/oz words as written, `#` as
  pounds#ounces in any unit, dot as pounds.ounces in `lbs_oz` / `lbs_oz_hash`, and bare numbers in
  the active unit; 16 or more ounces parse to 0 and are not rewritten. `getWeightInputError`
  returns `Ounces must be 15 or less. Use 11.0.` for `10.20`. The `lbs_oz_hash` placeholder is
  `e.g. 10#5 or 10.5 (10 lb 5 oz)` (`weightInput.ts:36`), and the grams hint is
  `e.g. 450 or 450 g` (line 34). `formatWeight` returns `10#8` shape for `lbs_oz_hash`
  (`src/domain/models/helpers.ts:673`), and `formatWeightInputValue` fills `lbs_oz` as ARBA dot
  form and `lbs_oz_hash` with `#`.
- **Text keyboards.** Every weight box uses `type="text"` and `inputMode="text"`:
  `AnimalEditorModal.tsx:1431-1432`, `BenchScreen.tsx:987-988`,
  `bench/BenchQuickAddModal.tsx:424-425`, `herd/HerdCareJournal.tsx:271-272`,
  `economics/EconomicsModals.tsx:614-615,640-641`, `GrowthAndSurvivalLab.tsx:884-885`,
  `breeding/LitterOutcomeModal.tsx:676-677`. The remaining `inputMode="numeric"` / `"decimal"`
  boxes are birth date parts and custom BCS, not weight.
- **Chunk and budgets.** `vite.config.ts:1020-1028` documents and sets the `comboboxNav` chunk
  test regex, which includes `domain/models/weightInput.ts` and `utils/useVirtualWindow.ts` and
  states the `offThreadWorkerClient` edge payback. `favicon.ico` is in `globIgnores`
  (`vite.config.ts:697-699`) with the stated reason. `scripts/chunk-budget.json` at the landing
  and at the tip has boot `maxChunks` 29 / `maxKiB` 1213, dev preview `staticEdges` ceiling 674,
  `precacheKiB` ceilings 4955 dev and 4639 keeper. The page's figures (keeper boot 1212 KiB, dev
  edges 670, dev precache 4947 KiB, keeper 4581 KiB, boot 1215 / 1212 KiB) all sit at or below
  those ceilings.
- **Checks names.** `audit:docs`, `verify:wire`, `verify:wire-index`, `preflight:lint` and
  `verify:landing-tree` are npm scripts in `package.json`. `gen-preflight` is the script label
  for `node prompts/preflight/uni/scripts/gen-preflight.mjs` (npm script `preflight:gen`), as
  earlier fresh-eyes pages note; not a break.
- **Phone check.** `AskKim/buffy agent/PHONE_TEST_LIST.md:669` has
  `### Step 11 — Weight units, the dot form and the \`#\` box` and uses the same unit labels and
  `Use main setting`.
- **README rows and wire.** `docs/README.md:573` and `docs/agent/README.md:111` describe the page
  and match it. The `chats` wire entry at `docs/agent/team/wire/chats.md:1036-1041` matches the
  build described on the page; it does not claim landing.

### What was not re-run

- The red-first run (8 files / 12 tests), the 7 focused files / 376 tests, `tsc --noEmit`,
  `npm run build`, `verify:chunks`, `preflight:lint`, `gen-preflight`, `verify:landing-tree` and
  the `verify:bundle-budget` measurements were not replayed here. The budget ceilings and the
  chunk/favicon config were checked; the measured figures are the page's own and were not
  re-measured.
- The browser look at 1024 and 390 widths was not repeated; the strings it quotes
  (`type=text`, `inputMode=text`, the placeholder and `Ounces must be 15 or less. Use 11.0.`)
  match the source read.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Read on fresh `origin/main` `91910f3fd` (2026-12-19), fetched and `--ff-only` merged.
Target page is 53 lines (45 non-blank, 3,757 bytes), added in `91a3b5d32`, changed in `25118047a`
and `2d9b30e4e` (last change 2026-12-18 06:25:16Z), unchanged since. Method: `git log --all`,
`git rev-list --all --objects`, `git ls-tree`, `git merge-base --is-ancestor`, `git show`, grep,
`nl -ba`, source read of `weightInput.ts`, `helpers.ts`, `primitives.ts`,
`SpeciesStandardsSection.tsx`, `SpeciesEditorModal.tsx`, the weight-input components,
`vite.config.ts`, `scripts/chunk-budget.json`, `AskKim/buffy` `agent/PHONE_TEST_LIST.md` and the findings
retirement page. The page has no line-number refs.

**Counts.** 2 breaks.

**Break 1 — dead pointer to a retired findings page (page lines 43 and 51).**
`docs/agent/findings/WEIGHT_UNITS_ENTRY_1_FINDING_2026-12-18.md` was deleted in `ea885b4aa`
(2026-12-18 21:21:57Z, `docs(findings): retire 151 confirmed findings files`). The retirement
page lists it among the 151 (`docs/agent/state/findings-retirement-landed-2026-12-18.md:96`) and
says every deleted file's row was removed from both READMEs and inbound Markdown links were
replaced with plain text. The state page's two pointers are inline code, not Markdown links, so
they were missed and now name a file that does not exist. The old content is reachable at
`git show 25118047a:docs/agent/findings/WEIGHT_UNITS_ENTRY_1_FINDING_2026-12-18.md`.

**Break 2 — plan and claim records that do not exist (page lines 17-18 and 45).**
The page cites `claim c1f11ce`, plan `workorder-weight-units-entry-1` in `AskKim/A3-5`, and says
"plan file deleted, claim released". `docs/plans/claims/` at `91a3b5d32` and at the tip holds
only `README.md` and `workorder-android-sign-in-return.json`; `docs/plans/` at both trees has
no weight plan; `git rev-list --all --objects | grep -i 'workorder-weight'` returns nothing and
no commit message records a claim or release for it. The only mention of `c1f11ce` is the
chat's own wire entry (`docs/agent/team/wire/chats.md:1039`). A cold reader who looks for the
plan or the claim file finds neither and cannot verify the release.
