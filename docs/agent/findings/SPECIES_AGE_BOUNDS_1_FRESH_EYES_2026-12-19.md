SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# SPECIES-AGE-BOUNDS-1 — species age bounds state page fresh-eyes read — 2026-12-19

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

This is a read-only fresh-eyes check of
[`docs/agent/state/species-age-bounds-1-2026-12-19.md`](../state/species-age-bounds-1-2026-12-19.md)
on fresh `origin/main` `43bb13132956b647ce089bd3f820127e635b9096`, fetched 2026-12-19. All 107
lines (84 non-blank, 14,794 bytes) were read. The page was added in `b68a1014b` (2026-12-19
07:56:43Z), updated in `40e06a393` (08:02:27Z) and last updated in `ba62f6859` (08:06:44Z), and
merged into main in `efc2f9ef1` (08:07:31Z, queue branch `queue-1797667610881-ba62f68`); it is
unchanged since. The state page, code, tests, plans and old wire entries were not edited; only
this findings page, one row in each README and one `chats` wire entry are added. The target state
page already has rows in `docs/README.md:27` and `docs/agent/README.md:35`, so no state row was
added.

**Result: 7 breaks.**

The state page's Part 2 was not updated when `40e06a393` trimmed the warning to fit the bundle
budget: the API default, the date-check wording, the Active sentence, the editor call and the
editor footer class still describe the earlier code. One check assertion is also stale, and the
**Files changed** list leaves out three generated files changed by `b68a1014b`.

**Breaks.**

1. **Lines 102 and 105 — the API default and fallback are stale.** The page says
   `todayIso = todayDateIso()` and "compact local-day fallback plus `todayDateIso()` passed from
   both views". The tree's default is `todayIso: string = new Date().toISOString().slice(0, 10)`
   (a compact UTC-day slice, with no `helpers.ts` import); the local day comes only from both
   views passing `todayDateIso()`. Commit `40e06a393` removed `localTodayIso()` and changed the
   default. Proof: `src/domain/models/speciesAgeBounds.ts:56-60`;
   `src/components/AnimalEditorModal.tsx:42,429`;
   `src/components/herd/AnimalProfileView.tsx:45-46,250-254`;
   `git show 40e06a393 -- src/domain/models/speciesAgeBounds.ts`.
2. **Line 102 — the date-check wording is broader than the code.** The page says "Dates are
   checked with `/^\d{4}-\d{2}-\d{2}$/` and parsed as UTC midnight". The tree now tests the regex
   only on `birthDateIso`; `todayIso` is parsed with no regex check, because `40e06a393` removed
   the second `YMD.test(todayIso)` test. Proof: `src/domain/models/speciesAgeBounds.ts:62-64`;
   `git show 40e06a393 -- src/domain/models/speciesAgeBounds.ts`.
3. **Line 102 — the Active sentence wording is stale.** The page says `status === 'Active'` adds
   ` It is marked Active.`. The tree adds ` It is Active.`; Part 1 lines 18 and 21 already use
   `It is Active.`, as do both tests and the record sentence. Proof:
   `src/domain/models/speciesAgeBounds.ts:65`;
   `src/domain/__tests__/speciesAgeBounds.test.ts:67,70`;
   `src/components/__tests__/animalProfileView.render.test.tsx:397`;
   `git show 40e06a393 -- src/domain/models/speciesAgeBounds.ts`.
4. **Line 103 — the editor call snippet omits the fourth argument.** The page quotes
   `speciesAgeWarning(birthDateIso, speciesProfile.name, archived ? undefined : status)`. The
   tree passes `todayDateIso()` as the fourth argument so the editor uses the keeper's local day.
   Proof: `src/components/AnimalEditorModal.tsx:42,429`;
   `git show 40e06a393 -- src/components/AnimalEditorModal.tsx`.
5. **Line 103 — the footer class has a class the code no longer uses.** The page quotes
   `<p role="status" className="mb-3 text-xs font-medium text-[var(--workspace-terracotta)]">`.
   The tree has `<p role="status" className="mb-3 text-xs text-[var(--workspace-terracotta)]">`
   at `src/components/AnimalEditorModal.tsx:1864` (no `font-medium`); `40e06a393` removed
   `font-medium` from both the editor warning and the record warning
   (`src/components/herd/AnimalProfileView.tsx:612`). Proof: those lines and
   `git show 40e06a393`.
6. **Line 81 — "the same single test fails" contradicts the 12 failures in two files.** The page
   says the broader batch had 9 files, 7 passed / 2 failed with 12 pre-existing failures on base
   `47b1bf3a1` in `animalEditorModal.render.test.tsx` and `animalEditor.deep.render.test.tsx`,
   then calls it "the same single test" failing in a clean worktree of `HEAD`. The tree has 52
   tests in those two files; the red-main fix `97a05b94d` (merged in `1860d96b5`, queue
   `queue-1797668536131-97a05b9`) changed 12 old expectations across both files and both pass
   now (2 files / 52 tests). Base `47b1bf3a1` already contains `BLANK-BREED-SAVE-GUIDE-1`
   (`a58aae0a1` is an ancestor) and the feature commits changed neither file
   (`git diff 47b1bf3a1..ba62f6859 --` both files is empty), so the baseline had the same 12
   stale tests in two files, not one test. Proof: `git show --stat 97a05b94d`;
   `docs/agent/state/red-main-animal-editor-tests-2026-12-19.md` (lists all 12 names);
   `git diff --stat 47b1bf3a1..ba62f6859 -- src/components/__tests__/animalEditorModal.render.test.tsx src/components/__tests__/animalEditor.deep.render.test.tsx` (empty).
7. **Lines 89–94 — the Files changed list omits three generated files.** The page's Files changed
   bullets name the domain table, re-export, two UI files, four test files, state page, screenshot
   folder, three README rows, wire entry/index and regenerated `KNOWLEDGE_BASE.md`, but not
   `EXTRACTION_INVENTORY.md`, `MODULES.md` or `docs/agent/rules/AGENT_READING_MAP.md`. All three
   were changed by `b68a1014b`. Proof:
   `git show --name-status --format= b68a1014b` and `--numstat` (8/2, 13/6, 4/2 lines changed).

Smallest fixes:

1. In line 102, give the default as `todayIso: string = new Date().toISOString().slice(0, 10)`
   and say both views pass `todayDateIso()`; in line 105 say the fallback is the compact UTC-day
   slice, not a local-day fallback.
2. In line 102, say only `birthDateIso` is regex-checked, and both values are parsed as UTC
   midnight.
3. In line 102, change ` It is marked Active.` to ` It is Active.`.
4. In line 103, add the fourth argument `todayDateIso()` to the quoted editor call.
5. In line 103, drop `font-medium` from the quoted footer class.
6. In line 81, replace "the same single test fails" with the 12 pre-existing failures in the two
   named files, or drop the parenthetical; note they now pass after red-main fix `97a05b94d`.
7. In the Files changed list, mention `EXTRACTION_INVENTORY.md`, `MODULES.md` and
   `docs/agent/rules/AGENT_READING_MAP.md` as generated docs/registry updates from `b68a1014b`.

### What matched

- **Page size and history.** 107 lines (84 non-blank, 14,794 bytes); state page log is
  `b68a1014b` -> `40e06a393` -> `ba62f6859`, merged into main in `efc2f9ef1` (`abd70ce1b` +
  `ba62f6859`, queue `queue-1797667610881-ba62f68`); current main tip `43bb13132` contains it.
- **Base and merged tree.** `47b1bf3a1` is the parent of `b68a1014b`; `7d317bd02` was merged
  into the feature branch in `c719dd216` (parents `b68a1014b` and `7d317bd02`); `ba62f6859`
  includes both, and `7d317bd02` is an ancestor of `ba62f6859`.
- **Behaviour sentences.** `This animal would be older than the species maximum age (19 years).
  Check the birth date or the species. It is Active.` and `This birth date implies a negative
  age. Check the birth date or the species.` match `speciesAgeBounds.ts:65-75`; `It is Active.`
  appears only when status is `Active` and both views hide it for archived animals; future dates
  return the negative-age sentence before the species lookup, so unlisted species still warn for
  future dates; no save block remains.
- **Old future-date block.** `futureBirthDateMessage` remains exported at
  `src/domain/models/animalEditorGuards.ts:23` and is referenced only by
  `src/components/herd/__tests__/editorValidation.test.ts:6,18,21-23`; the old call and birth-field
  error state/markup/early return are gone from `AnimalEditorModal.tsx` (present at `b68a1014b^`
  line 1081, absent at tip).
- **Where it shows.** `AnimalEditorModal.tsx:1859-1867` renders the warning inside the
  `data-dialog-footer` div above the Cancel/Save row, with `role="status"`, terracotta text, and
  no `font-medium`. `AnimalProfileView.tsx:601-615` places the warning directly after the
  birth-date line, with `role="status"` and terracotta text.
- **Shared paths.** `HerdScreen.tsx:138-140` lazily loads `AnimalEditorModal`;
  `HerdOverlays.tsx:54,260`, `PedigreeLinkParentDialog.tsx:44,224` use the same component;
  `BenchQuickAddModal.tsx:69,178,299-300` has its own `type="date"` Birth Date field and is not
  in the `b68a1014b`/`40e06a393`/`ba62f6859` file list.
- **Species table and bounds.** `SPECIES_AGE_BOUNDS` is `Readonly<Record<string, number>>`;
  all 30 keys are lowercase letters (`swinepig`/`pig`, `horse`/`pony`, `chicken`/`poultry`);
  the page's 27 rows map to all 30 keys with zero mismatches against
  `src/domain/models/speciesAgeBounds.ts:15-45`; `Poultry` and `Pony` are 25 and 65; every
  listed bound sits above the oldest or maximum age named beside it; all 28 unique source URLs
  are present (external pages were not re-fetched). `speciesMaxAgeYears` lowercases and strips
  non-letters (`:48-50`); unknown species return null, and future dates warn before that lookup.
- **Red-first test names.** Both render names exist at
  `src/components/__tests__/speciesAgeBounds.render.test.tsx:55,76`; the pony guard is at line
  85; the refusal test name is at `animalEditorModalRefusals.render.test.tsx:169`; the 9 domain
  tests at `speciesAgeBounds.test.ts:19-77` cover all presets/common non-mammals, 2001 rabbit,
  31-year-old pony, 10-to-12 rabbit, exact bound vs bound + 1 day, future date, clearing,
  Active-only mention and unknown species; `47b1bf3a1` has neither the new domain module nor its
  test (`git cat-file -e` fails). The old red-first run itself was not replayed.
- **Checks.** Focused 4 files / 87 tests passed on this tip (re-run); the broader 9-file batch
  was not re-run. `npm run verify:bundle-budget` passed on this tip with the page's figures:
  dev preview 114 chunks, 674 static edges, largest code chunk 372 KiB, precache 134 entries /
  4955 KiB, boot 25 chunks / 1216 KiB; keeper 107 chunks, 628 static edges, largest code chunk
  371 KiB, precache 127 entries / 4589 KiB, boot 25 chunks / 1213 KiB. `scripts/chunk-budget.json`
  ceilings are devPreview `staticEdges` 674 / `precacheKiB` 4955, keeper `precacheKiB` 4639,
  boot `maxChunks` 29 / `maxKiB` 1213; 5,073,881 B is 39 B under 4955 KiB (5,073,920 B). No
  budget, ceiling or gate file is in the three feature commits. `npx tsc --noEmit`, build,
  `verify:chunks`, `verify:gates` and the dated docs check counts were not re-run; the page's
  4,964-file audit and 643-entry wire counts are historical (later docs moved them).
- **Docs, wire and screenshots.** State rows exist at `docs/README.md:27` and
  `docs/agent/README.md:35`; the domain row is at `src/domain/README.md:184`; the wire entry is
  at `docs/agent/team/wire/chats.md:59-64`; all three screenshot files exist in
  `docs/agent/state/species-age-bounds-1-2026-12-19/` (sizes 229,787 / 79,115 / 95,625 bytes);
  quoted toast format matches `src/hooks/workspaceStore/useAnimalsCrud.ts:277`.
- **Housekeeping.** `/tmp/fb61-base` is absent and `git worktree list` has no temp base worktree;
  the feature commits touch no `release.yml`, budget/ceiling, gate, master-prompt or other-chat
  file; the chat branch exists.

### What was not re-run

- The red-first run on `47b1bf3a1`, the broader 9-file batch, `npx tsc --noEmit`, `npm run build`,
  `npm run verify:chunks`, `npm run verify:gates`, and the dated docs/wire/readme audits were not
  replayed. The focused 4 files / 87 tests and `npm run verify:bundle-budget` were re-run and
  passed.
- The browser walk at 390 × 844 and 1280 × 900 was not repeated; the quoted warning strings and
  footer placement match the source, the three screenshots exist, and the recorded geometry,
  toast, console note and historic sample name were not re-measured.
- The 28 external source pages (Guinness World Records, AnAge, Oxbow, Matson's, NWTF, Oxford
  Biology) were not re-fetched; their URLs and named ages are present and every bound sits above
  the named age.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Read on fresh `origin/main` `43bb13132956b647ce089bd3f820127e635b9096` (2026-12-19),
fetched and `--ff-only` merged. Target page is 107 lines (84 non-blank, 14,794 bytes), added in
`b68a1014b`, changed in `40e06a393` and `ba62f6859`, unchanged since. Method: `git log`,
`git show`, `git diff`, `git merge-base --is-ancestor`, `git cat-file -e`, `git worktree list`,
source reads of `speciesAgeBounds.ts`, `models.ts`, `AnimalEditorModal.tsx`,
`AnimalProfileView.tsx`, `animalEditorGuards.ts`, the four focused test files, the READMEs,
wire files and `chunk-budget.json`; a node comparison of all 30 table keys/bounds; focused tests
and `verify:bundle-budget`.

**Counts.** 7 breaks.

**Break 1 — API default/fallback (page lines 102, 105).** `speciesAgeBounds.ts:56-60` has
`todayIso: string = new Date().toISOString().slice(0, 10)`, not `todayDateIso()`, and no
`helpers.ts` import. `AnimalEditorModal.tsx:42,429` imports and passes `todayDateIso()`;
`AnimalProfileView.tsx:45-46,250-254` does the same. `40e06a393` removed `localTodayIso()` and
replaced the default with the UTC-day slice, so the page's "local-day fallback" is wrong.

**Break 2 — date-check wording (page line 102).** `speciesAgeBounds.ts:62` tests the regex only
on `birthDateIso`; `:63-64` parse both values as UTC midnight without a regex on `todayIso`.
`40e06a393` removed the combined `YMD.test(birthDateIso) || YMD.test(todayIso)` check.

**Break 3 — Active wording (page line 102).** `speciesAgeBounds.ts:65` returns
` It is Active.`; domain tests at `:67,70` and profile test at `:397` assert `It is Active.`.
`It is marked Active.` was replaced in `40e06a393` and survives only in the stale Part 2 line.

**Break 4 — editor call (page line 103).** `AnimalEditorModal.tsx:429` calls
`speciesAgeWarning(birthDateIso, speciesProfile.name, archived ? undefined : status, todayDateIso())`.
The page's three-argument snippet omits the local-day argument added in `40e06a393`.

**Break 5 — footer class (page line 103).** `AnimalEditorModal.tsx:1864` has
`className="mb-3 text-xs text-[var(--workspace-terracotta)]"`; the page's quote keeps
`font-medium`, removed in `40e06a393` from both editor (`:1864`) and record (`AnimalProfileView.tsx:612`).

**Break 6 — "single test" (page line 81).** The page lists 12 pre-existing failures in two files
then says "the same single test fails". The two files at the tip hold 52 passing tests after
`97a05b94d` (merged by `1860d96b5`) rewrote the 12 blank-breed-guide expectations; base
`47b1bf3a1` already has `BLANK-BREED-SAVE-GUIDE-1` (`a58aae0a1` ancestor) and the feature commits
did not change either test file (`git diff --stat 47b1bf3a1..ba62f6859 --` both files empty).

**Break 7 — Files changed omission (page lines 89–94).** `b68a1014b` changed 21 files including
`EXTRACTION_INVENTORY.md` (6/2), `MODULES.md` (7/6) and `docs/agent/rules/AGENT_READING_MAP.md`
(2/2); the page lists none of those three. Proof: `git show --numstat --format= b68a1014b`.

**Matched evidence (one line per claim).** Page 107/84/14,794 and commit chain `b68a1014b` ->
`40e06a393` -> `ba62f6859` -> merge `efc2f9ef1` -> main `43bb13132`; base `47b1bf3a1` parent of
`b68a1014b`, merge `c719dd216` joins `7d317bd02`; `src/domain/models/speciesAgeBounds.ts:15-45`
has 30 lowercase keys and all 27 table rows / 28 URLs match with zero bound mismatch; warning
strings `:65-75` match lines 18/21; `speciesMaxAgeYears` `:48-50`; `models.ts:25` re-export;
`AnimalEditorModal.tsx:429,1859-1867` footer/role/terracotta/order; `AnimalProfileView.tsx:250-254,601-615`;
`animalEditorGuards.ts:23` and `editorValidation.test.ts:6,18,21-23`; shared paths
`HerdScreen.tsx:138-140`, `HerdOverlays.tsx:54,260`, `PedigreeLinkParentDialog.tsx:44,224`,
`BenchQuickAddModal.tsx:69,178,299-300`; test names `speciesAgeBounds.render.test.tsx:55,76,85`,
`animalEditorModalRefusals.render.test.tsx:169`, nine domain tests `speciesAgeBounds.test.ts:19-77`;
47b lacks new module/test (`git cat-file -e` fails); focused 4 files / 87 tests pass; bundle
budget passes with dev 114/674, 372 KiB, 134/4955, 25/1216, keeper 107/628, 371 KiB, 127/4589,
25/1213; state README rows `docs/README.md:27`, `docs/agent/README.md:35`, domain row
`src/domain/README.md:184`, wire `docs/agent/team/wire/chats.md:59-64`, three screenshots exist;
`/tmp/fb61-base` absent, no temp worktree.

**Not replayed.** Red-first run, broader 9-file batch, tsc, build, verify:chunks, verify:gates,
dated docs audits, browser walk and 28 external source pages.
