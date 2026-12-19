SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# USE-WORKSPACE-STORE-REFUSALS — useWorkspaceStore refusal suite state page fresh-eyes read — 2026-12-18

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

This is a read-only fresh-eyes check of
[`docs/agent/state/use-workspace-store-refusals-2026-12-18.md`](../state/use-workspace-store-refusals-2026-12-18.md)
on fresh `origin/main` `115a90438` (`115a90438fe24832334f42fc0861fc5928d68d7c`), fetched on
2026-12-19. The target page was added in `8d2b2351e`, changed in `05f2b0a90` (2026-12-18 09:38:05Z)
and is unchanged since. All 56 lines (48 non-blank, 3,812 bytes) were read. The page, code, plans
and old wire entries were not edited; only this findings page, one row in each README and one wire
entry are added. Both state rows already exist (`docs/README.md:571`, `docs/agent/README.md:108`),
so no state row was added.

**Fix status (2026-12-19, fix round on fresh `origin/main` `d4e362948`, commit `ab822478e`).** All 4 breaks are fixed in [`docs/agent/state/use-workspace-store-refusals-2026-12-18.md`](../state/use-workspace-store-refusals-2026-12-18.md): Break 1 dates the 92.75/83.76/76.81/94.11 to 99.16/90.25/97.10/100.00 reading and 111 files / 1,326 tests to row commit `8d2b2351e` (before tree `6a1b61fef`) and adds the fresh tip `d4e362948` reading (112 files / 1,364 tests, 98.63/90.78/95.77/99.42, exit 1 under the `src/hooks/**` functions threshold of 96); Break 2 records the landing merge `25878640d` (2026-12-18 09:53:01 UTC) from queue `queue-1797587548482-56ea130`, the earlier branch merges `05f2b0a90`, `5e084727b` and `56ea13042`, and `Next exact step` now says none; Break 3 adds `KNOWLEDGE_BASE.md`, `docs/agent/state/REMAINING_WORK.md` and `src/app/adminPlanRunSummary.ts` to **Files touched**; Break 4 notes the plan file was removed in `42b1ee991`. Both state README rows (`docs/README.md`, `docs/agent/README.md`) now record the dated reading, the landing merge and the plan file removal; no state row needed to move. Old wire entries are left as written history; a new `chats` wire entry records the fix. The read below is kept as written and the break count stays 4.

**Result: 4 breaks.**

| # | Target line(s) | What the page says | What is true at the tip | Proof |
| ---: | --- | --- | --- | --- |
| 1 | 11, 31–34, 38–39 | The file moved from 92.75/83.76/76.81/94.11 to 99.16/90.25/97.10/100.00; "After: statements 99.16, branches 90.25, functions 97.10, lines 100.00 (3 dark statements, 2 uncalled functions). 111 files / 1,326 tests pass."; "the coverage command run as part of this row." | The page gives no baseline commit. On the tip the same command passes 112 files / 1,364 tests and reads statements 98.63% (361/366), branches 90.78% (138/152), functions 95.77% (68/71), lines 99.42% (345/347), and exits 1: functions 95.77% is under the `src/hooks/**` threshold of 96. Later commits changed both `useWorkspaceStore.ts` (`52b45762e`, `c589a7621`, `0166eedbc`, `7e9daef1d`) and the test (`0166eedbc`, `7e9daef1d`). | `npx vitest run src/hooks/__tests__ --coverage --coverage.include=src/hooks/useWorkspaceStore.ts` exit 1: `Test Files 112 passed (112)`, `Tests 1364 passed (1364)`, `Statements : 98.63% ( 361/366 )`, `Branches : 90.78% ( 138/152 )`, `Functions : 95.77% ( 68/71 )`, `Lines : 99.42% ( 345/347 )`, `ERROR: Coverage for functions (95.77%) does not meet "src/hooks/**" threshold (96%)`; `vitest.config.ts:202` `'src/hooks/**': { statements: 97, branches: 85, functions: 96, lines: 97 }`; `git log --format='%h %ci %s' 8d2b2351e..origin/main -- src/hooks/useWorkspaceStore.ts` and the same path for `src/hooks/__tests__/useWorkspaceStoreRefusals.test.ts`. |
| 2 | 40–46 | "**Landed:** merged `origin/main` `e3427ea9d` into the branch after main turned green and queued the merged commit through the Merge Train." and "**Next exact step:** wait for the Merge Train to land the queued commit; no source change to re-verify." | The row landed. After merging `e3427ea9d` at `05f2b0a90`, the branch merged two more main tips (`5e084727b`, `56ea13042`), was queued as `queue-1797587548482-56ea130`, and merged into `main` as `25878640d` on 2026-12-18 09:53:01 UTC. The page names no queue branch and no landing merge, and the next step is stale. | `git show -s --format='%H %P %ci %s' 25878640d` -> `25878640de66dfec17e8b38499cfa2fc7d76d3b8`, parents `057e4ec49821e9c4b3d0a11d47091b03f11c5f74` and `56ea1304261b7cb7fd0a128125e999e4b1ed5578`, `2026-12-18 09:53:01 +0000`, `Merge remote-tracking branch 'origin/queue-1797587548482-56ea130'`; `git merge-base --is-ancestor 8d2b2351e 25878640d` exit 0; `git merge-base --is-ancestor 25878640d origin/main` exit 0; `git show -s --format='%P %s' 05f2b0a90` -> parents `b6db5156a` `e3427ea9d`, `Merge commit 'e3427ea9d...' into freebuff/6e17cdf2217a771b9c599c6b`. |
| 3 | 42–44 | **Files touched** lists `src/hooks/__tests__/useWorkspaceStoreRefusals.test.ts`, `docs/plans/workorder-coverage-repo-sweep-3.yaml`, `docs/agent/rules/COVERAGE.md`, `docs/agent/team/wire/bo.md`, `docs/agent/team/wire/INDEX.md`, and this state page. | The row's commits also changed `KNOWLEDGE_BASE.md`, `docs/agent/state/REMAINING_WORK.md` and `src/app/adminPlanRunSummary.ts`; line 44 names none of them. | `git show --name-status --format='' 8d2b2351e` -> `M KNOWLEDGE_BASE.md`, `M docs/agent/rules/COVERAGE.md`, `M docs/agent/state/REMAINING_WORK.md`, `A docs/agent/state/use-workspace-store-refusals-2026-12-18.md`, `M docs/plans/workorder-coverage-repo-sweep-3.yaml`, `M src/app/adminPlanRunSummary.ts`, `A src/hooks/__tests__/useWorkspaceStoreRefusals.test.ts`; `git show --name-status --format='' 0b52ae0e8` -> `M docs/agent/team/wire/INDEX.md`, `M docs/agent/team/wire/bo.md`; `git show --name-status --format='' b6db5156a` -> `M docs/agent/state/REMAINING_WORK.md`, `M docs/plans/workorder-coverage-repo-sweep-3.yaml`, `M src/app/adminPlanRunSummary.ts`. |
| 4 | 17–18, 43 | **Chat and plan** names plan `workorder-coverage-repo-sweep-3`, and **Files touched** names `docs/plans/workorder-coverage-repo-sweep-3.yaml`; neither says the plan file is gone. | The file existed at `8d2b2351e` and was deleted in `42b1ee991` (`chore(plans): remove finished coverage sweep plan`, 2026-12-18 22:02:09 UTC) when the sweep finished. It is not in the tree at the tip. | `ls docs/plans/workorder-coverage-repo-sweep-3.yaml` -> `No such file or directory`; `git show --name-status --format='' 42b1ee991` -> `D docs/plans/workorder-coverage-repo-sweep-3.yaml`; `git log --all --format='%h %ci %s' -- docs/plans/workorder-coverage-repo-sweep-3.yaml` has `42b1ee991 2026-12-18 22:02:09 +0000 chore(plans): remove finished coverage sweep plan`; `git show 8d2b2351e:docs/plans/workorder-coverage-repo-sweep-3.yaml \| grep -n 'M3 H1'` shows the row as `[DONE]`. |

Smallest fixes:

1. Date the measured pair to the row commit: say the 92.75/83.76/76.81/94.11 to
   99.16/90.25/97.10/100.00 reading and 111 files / 1,326 tests are the run at `8d2b2351e`
   (before tree `6a1b61fef`), and add the current tip reading on `115a90438`: 112 files / 1,364
   tests, statements 98.63, branches 90.78, functions 95.77, lines 99.42; the command exits 1
   because functions 95.77 is under the `src/hooks/**` threshold of 96.
2. In **Landed**, name the queue branch `queue-1797587548482-56ea130` and the landing merge
   `25878640d` (2026-12-18 09:53:01 UTC), with `e3427ea9d` merged into the branch at `05f2b0a90`
   and `8d2b2351e` an ancestor of `25878640d`. In **Next exact step**, say none — landed.
3. Add `KNOWLEDGE_BASE.md`, `docs/agent/state/REMAINING_WORK.md` and
   `src/app/adminPlanRunSummary.ts` to **Files touched**.
4. In **Chat and plan** or **Files touched**, say the plan file was removed in `42b1ee991` when
   the sweep finished.

### What matched

- **Shape and history.** SPDX header, title, both PART headings, 56 lines (48 non-blank, 3,812
  bytes), blob `5326805c08a2d88de65c0839998480a2ba5e8ff5`. Added in `8d2b2351e` (55 lines, 3,778
  bytes); changed in `05f2b0a90` (2026-12-18 09:38:05Z) to record the merge of `e3427ea9d` and the
  queued state; unchanged since.
- **Row, claim and branch.** At `8d2b2351e`, `docs/plans/workorder-coverage-repo-sweep-3.yaml`
  has `claimed_by: c6e17cd` and row M3 H1 marked `[DONE]`. `b6db5156a` (`docs(plans): release M3 H1
  claim marker`) removes `claimed_by: c6e17cd` and its body says it releases claim `c6e17cd` after
  closing row M3 H1. The chat label and branch `freebuff/6e17cdf2217a771b9c599c6b` match the
  merge commits. `c6e17cd` is a claim label, not a git hash (`git show c6e17cd` fails); this is not
  a break.
- **Test file.** `src/hooks/__tests__/useWorkspaceStoreRefusals.test.ts` exists and has 21
  `it(` cases. The focused run at the tip passes: 1 file, 21 tests, exit 0. The module under test
  is never mocked; the partial mock of `../../app/pedigreeAppWiring` replaces only
  `createPedigreeDomainStorageAdapter` to avoid loading sql.js WASM. Switches are the in-memory
  `StorageAdapter` from `./support/memoryStorageAdapter`, the real IndexedDB rolling vault through
  `fake-indexeddb/auto` and `storageProtection`, and the in-memory OPFS tree through
  `setOpfsRootResolverForTest` and `createInMemoryOpfsMock`.
- **What is done list.** The 21 tests and the store wiring behind them match the page's list:
  refused species-profile, photo batch, photo delete, cage delete and settings saves; gone photo,
  cage and animal ids; settings and pedigree-depth actions before hydration; photo cache
  remember/forget and public `forgetPhoto`; `isOpfsSupported` on an auto-offload archive
  (`autoOffloadRetiredToOpfs: true`); Google-mode `setPendingCalendarSync` from task export and
  `logBreedingWithCascade`; rolling-vault restore; OPFS vault save/restore through the store's
  `mirrorToNativeVault` wiring (`src/hooks/useWorkspaceStore.ts:1240`); cold-store offload clearing
  selected and pedigree animals; cloud background timer clear; popstate hash guard;
  non-deep-linkable address bar; default-adapter mount; and the `performance.memory` heap monitor
  plus the missing-`performance` return.
- **Unreachable/backlog.** `docs/agent/rules/COVERAGE.md:196-219` records the same seven lines:
  closures 197 and 314; statements 503, 1087 and 1101; branch arms 1242 and 1417. It also lists
  branch lines 393, 530, 544, 558, 563, 593, 597, 618, 703 and 1093 as ordinary backlog.
- **Checks and README rows.** `verify:wire`, `verify:wire-index` and `verify:plans` are npm scripts
  in `package.json`. The state rows exist at `docs/README.md:571` and `docs/agent/README.md:108`.

### Notes (not counted as breaks)

- `docs/agent/rules/COVERAGE.md:169` still carries the old row `208, the performance.memory
  heap-monitor interval` (only Chromium exposes it), while the new M3 H1 section at line 198 says
  that interval is now covered. The page's **Judgement calls** line matches the old note and the
  new test; the stale COVERAGE.md row is in another file.
- The `bo` wire entry at `docs/agent/team/wire/bo.md:116-120` (2026-12-18 02:14 CST) is dated
  history: it says "Not landed: main is CI-red" and "claim c6e17cd released", which was true when
  written. It is not changed here.
- The **Housekeeping** claim release is verifiable in `b6db5156a`; "dev server not started" and
  "no `/tmp` worktree created" are local facts that cannot be checked from git.

### What was not re-run

- The before reading at `6a1b61fef` was not measured again; only the tip coverage run was done.
  `npx tsc --noEmit` and the row's original `verify:wire`, `verify:wire-index` and `verify:plans`
  runs were not replayed on the old tree. Local housekeeping (no dev server, no `/tmp` worktree)
  cannot be checked from git.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `115a90438fe24832334f42fc0861fc5928d68d7c` (`115a90438`), fetched
2026-12-19. Target page 56 lines (48 non-blank, 3,812 bytes), blob
`5326805c08a2d88de65c0839998480a2ba5e8ff5`; added `8d2b2351e`, changed `05f2b0a90`, unchanged
since. Read-only on the target page. Changed files for this job: this findings page, one row in
each of `docs/README.md` and `docs/agent/README.md`, and one wire entry in
`docs/agent/team/wire/chats.md` with the regenerated `docs/agent/team/wire/INDEX.md`. No code,
state page, plan, gate, script, test or workflow changed.

**Counts.** 4 breaks.

**Break 1 — measured pair and suite counts do not match the tip (page lines 11, 31–34, 38–39).**
The page gives the row's reading with no baseline commit. On `115a90438`, `npx vitest run
src/hooks/__tests__ --coverage --coverage.include=src/hooks/useWorkspaceStore.ts` exits 1 with
112 files and 1,364 tests passed, 98.63% statements (361/366), 90.78% branches (138/152), 95.77%
functions (68/71), 99.42% lines (345/347), and `ERROR: Coverage for functions (95.77%) does not
meet "src/hooks/**" threshold (96%)` (`vitest.config.ts:202`). The page's 99.16/90.25/97.10/100.00
and 111 files / 1,326 tests cannot be reproduced on the tip because `useWorkspaceStore.ts` changed
in `52b45762e`, `c589a7621`, `0166eedbc` and `7e9daef1d`, and the test changed in `0166eedbc` and
`7e9daef1d`. The 21-test focused suite still passes.

**Break 2 — landing status is still queued and the landing merge is missing (page lines 40–46).**
`05f2b0a90` merged `e3427ea9d` into the branch. The branch then merged `d94f47d8f` (`5e084727b`)
and `057e4ec49` (`56ea13042`) and was queued as `queue-1797587548482-56ea130`; the Merge Train
merged it into `main` as `25878640d` (2026-12-18 09:53:01 UTC). `8d2b2351e` is an ancestor of
`25878640d`, and `25878640d` is an ancestor of `origin/main`. The **Next exact step** line still
waits for the landing. Both state README rows (`docs/README.md:571`, `docs/agent/README.md:108`)
also say only "queued through the Merge Train"; they are not edited in this read.

**Break 3 — Files touched omits three changed files (page lines 42–44).** `8d2b2351e` changed
`KNOWLEDGE_BASE.md`, `docs/agent/state/REMAINING_WORK.md` and `src/app/adminPlanRunSummary.ts` as
well as the six files the page lists. `b6db5156a` changed `docs/agent/state/REMAINING_WORK.md`,
the plan file and `src/app/adminPlanRunSummary.ts` again. `0b52ae0e8` changed
`docs/agent/team/wire/bo.md` and `docs/agent/team/wire/INDEX.md`, which the page does list.

**Break 4 — plan file removed with no note (page lines 17–18, 43).** The plan file
`docs/plans/workorder-coverage-repo-sweep-3.yaml` existed at `8d2b2351e` and was deleted in
`42b1ee991` when the sweep finished (`D` in `git show --name-status --format='' 42b1ee991`). The
page still names it as a touched path without saying it was removed.
