SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Two tabs fix state page fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/state/TWO_TABS_FIX.md`](../state/TWO_TABS_FIX.md) on fresh `origin/main`
`bcb3934a4` (`bcb3934a40ff8fce7373e671f461b84f3b87449f`), fetched on 2026-12-17. All 81 lines
(67 non-blank), 5,119 bytes, were read in one pass; no part was skipped. Every path, file name,
count, command, symbol, gate, quoted word, state and pointer was checked against the current tree,
the fix and landing commits (`604c71fc9`, `f19453a11`, `ccf92ccb7`, `993e02db6`, `de78f2892`,
`73944561a`, `ac21514e9`, `92c74b579`), local keeper builds of the base, first-draft and final
trees, focused tests on current and old code, and git history. The reusable fresh-eyes read shape in
`AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` was read through GitHub raw (HTTP 200, 11,422 bytes).
The source page was not edited; docs only. No code, copy, gate, script, test or workflow file
changed.

**Old findings page.** [`docs/agent/findings/TWO_TABS.md`](./TWO_TABS.md) (176 lines, 11,207 bytes,
Last-Edited 2026-12-16, last commit `92c74b579`) **no longer fully agrees** with the state page.
It agrees on the editor warning and its two buttons, the one-click whole-record save fix and its six
checks, the cost pair 380,777 B → 380,923 B (+146 B, 5 B slack under 372 KiB), the
`_rev`/`updatedAt` comparison and the adapter staying a plain writer. It **disagrees on the
leftover writes**: the old page now says `ac21514e9` covers the care-log, Bench, archive and cage
writes through the queue pre-sync and that a parent-link child row already read the fresh snapshot,
while the state page (lines 71-75) still says those paths are not compared and that `TWO_TABS.md`
says the same. The current tree agrees with the old findings page (see break 7). The old page also
does not name `loadedAnimal`, matching the current code variable `base` (see break 4).

**Result: 7 breaks.**

| Lines | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 18-20 | Tab B "showed *This animal changed in another tab. Reload to see the newer version, then make your change again. Changed here too: Name.* with **Reload This Animal** and **Overwrite With My Edits**". | `src/components/AnimalEditorModal.tsx:1774-1806` renders `This animal changed in another tab.`, then `Reload to see the newer version, then make your change again. Your typed entries are kept.`, then `Changed here too: Name.`, then the two buttons. The page's quote omits `Your typed entries are kept.` and joins `again.` directly to `Changed here too: Name.`; `TWO_TABS.md` and `two-tab-2026-12-14.md` quote the full warning. | Add `Your typed entries are kept.` to the quoted warning. |
| 27, 32-33, 80-81 | "**What is in flight.** The landing. The code, the six checks and these pages are on the branch." and the next exact step is `npm run land`, confirm the commit, and update the phone list's build line. | The branch tip `de78f2892` (2026-12-15 00:32:12 UTC) is an ancestor of `origin/main`; Merge Train landed it in merge `73944561a` (2026-12-15 00:35:21 UTC, `Merge remote-tracking branch 'origin/queue-1797294896140-de78f28'`). `docs/agent/PHONE_TEST_LIST.md:100-103` now names the fix commits `ccf92ccb7` and `73944561a` and the preview build tip `6a825bf7`, so the landing and phone-list update both already happened. | Say the run landed at `73944561a` on 2026-12-15 and drop the pending `npm run land` step. |
| 29-31 | "**The files touched.**" lists five files: `useAnimalsCrud.ts`, `twoTabsSameAnimal.test.ts`, `TWO_TABS.md`, `PHONE_TEST_LIST.md` and this page. | `git show --stat 73944561a` lists eight files; besides those five, the landing changed `KNOWLEDGE_BASE.md`, `docs/agent/team/wire/bo.md` and `docs/agent/team/wire/INDEX.md`. | Add `KNOWLEDGE_BASE.md`, the `bo` wire entry and the regenerated wire index (or name them as generated and wire companions). |
| 44-46 | "`saveAnimalAction` ... remembers the record this tab had on screen before its pre-write sync (`loadedAnimal`)". | No `loadedAnimal` symbol exists in `src/` at the page's final commit `de78f2892` or on current `origin/main` (`git grep loadedAnimal` is empty at both); `993e02db6` removed it. Current `src/hooks/workspaceStore/useAnimalsCrud.ts:93-97` uses `const base = _concurrentBase ?? deps.snapshotRef.current?.animals.find((a) => a.id === cleanDraft.id);` before `syncStaleAndReload`, then passes `base` to `mergeConcurrentAnimalEdit`. | Name the `base` local and its `_concurrentBase ?? snapshotRef` source instead of `loadedAnimal`. |
| 52-55 | "95 tests green across that file plus `animalsCrud`, `animalsCrudResiduals`, `animalEditor.deep.render` and `animalProfileView.render`." | At the page's final commit `de78f2892` those five files pass **97 tests** (6 + 23 + 21 + 18 + 29); 95 was the count at `ccf92ccb7` before main's merge added two `animalProfileView.render` tests (27 → 29). Current `origin/main` has 121 across the five files because later commits added more tests. | Say 97 tests at `de78f2892` (95 at the earlier `ccf92ccb7` tree), and note later main drift if quoting a current count. |
| 60-61 | "The first draft cost 284 B and went over by 130 B after `main` re-recorded 372". | Built keeper base `/`: `4bf9dd359` entry `index-nU3QnUDz.js` 380,777 B; the first draft merged with main at `cdaba05c` entry `index-BwBPmcb9.js` **381,058 B** (+281 B, 130 B over the 380,928 B / 372 KiB ceiling). The 284 B was the pre-merge draft `382,028 B → 382,312 B` under the old 374 KiB ceiling. The sentence mixes a cost from the old tree with an overage from the merged tree. | Give the merged-tree draft as 381,058 B (+281 B, 130 B over) and keep 284 B as the pre-merge measurement with its old base. |
| 71-75 | "**Still not compared, and named.**" `addCareLogAction`, `commitBenchEntryAction`, `useEntityAdapters` (archive, cage, status writes) and a parent-link child row build from the tab's own snapshot, call `adapter.saveAnimal` directly and do not pass through `saveAnimalAction`; a stale one can still revert a field; next step is base-and-merge; "`TWO_TABS.md` says the same." | Since `ac21514e9` (2026-12-15 04:36 UTC) `enqueueStoreMutation` in `src/hooks/useWorkspaceStore.ts:327-335` calls `syncStaleAndReload` before every queued task; `addCareLogAction`, `commitBenchEntryAction` and the `useEntityAdapters` writes go through `runMutation`/`enqueueStoreMutation` (`slicePorts.ts:101-106`, `useEntityAdapters.ts:259,283`), so they build from the refreshed snapshot. Four checks in `src/hooks/__tests__/twoTabsLeftovers.test.tsx` pass (4 tests). The parent-link child row is written inside `saveAnimalAction` (`useAnimalsCrud.ts:234-266`) from `latestSnapshot` after `syncStaleAndReload`, so it does pass through `saveAnimalAction`. `TWO_TABS.md:160-170` records the corrected account and does not say the same. | Replace the paragraph with the `ac21514e9` queue pre-sync account and the parent-link fresh-snapshot note, matching the current tree and `TWO_TABS.md`. |

### What matched

- Page shape and base: 81 lines, 67 non-blank, 5,119 bytes, blob
  `02f331612d79cf4f7f0324c93f17830244d3161e`; last content commit `de78f2892` (2026-12-15 00:32:12
  UTC, "docs(two-tabs): measure the guard against main's 372 KiB ceiling"). SPDX header present;
  Last-Edited 2026-12-14 matches the CST date of that UTC commit. Both relative links point to
  `../findings/TWO_TABS.md` and resolve. No bridge-repository name (`AskKim/Misc` or
  `AskKim/staging`). Current `docs/plans/` holds no two-tab plan file.
- Goal and phone-test defect: `docs/agent/PHONE_TEST_LIST.md` still lists defect 4 as "Two tabs on
  the same animal lose the earlier save without a word. Step 8." and step 8 drives the two-tab
  editor warning.
- What was already true: `604c71fc9` and `f19453a11` are ancestors of `origin/main`; the editor
  catch renders the warning in `AnimalEditorModal.tsx:1774-1806` with `Reload This Animal`
  (`applyLatestRemoteAnimalToForm`) and `Overwrite With My Edits` (`_forceConcurrentOverwrite`),
  and the editor path throws `ConcurrentEditConflictError` before writing when `_concurrentBase` is
  present (`useAnimalsCrud.ts:171-184`). The two real-tab walk is recorded in `TWO_TABS.md` and
  `two-tab-2026-12-14.md`; it was not re-run today.
- What this run fixes: `Mark Attention Resolved` (`AnimalProfileView.tsx:385-393`) and `Save
  Inferred Alleles` (`AnimalProfileView.tsx:1180-1195`) call `onSaveAnimal` with the whole
  `activeAnimal` and no `_concurrentBase`. `saveAnimalAction` supplies `base` from the tab's
  snapshot before the sync, runs `mergeConcurrentAnimalEdit`, keeps a field only the other tab
  changed, appends `Merged concurrent updates (<labels>).` (`useAnimalsCrud.ts:276-279`), and for a
  one-click conflict notifies `Not saved. Another tab changed it.` and returns `null` before
  writing (`useAnimalsCrud.ts:174-181`). The editor path keeps its error, inline warning and two
  buttons.
- Six checks and red-first: `src/hooks/__tests__/twoTabsSameAnimal.test.ts` holds six tests, with
  the two one-click names from `TWO_TABS.md`. Running the final test file on old code `f19453a11`
  fails exactly two tests: `expected 'Shared Doe' to be 'Edited In A'` (the other tab's rename
  gone) and `expected 'shared-1' to be null` (stale save returned `'shared-1'`); the other four
  pass. On `de78f2892` all six pass.
- No stored shape change: `mergeConcurrentAnimalEdit` (`src/domain/animalConflicts.ts:943-1002`)
  compares `_rev` and `updatedAt` and no animal model field was added; the run's commits changed
  only `useAnimalsCrud.ts`, the test, docs, `KNOWLEDGE_BASE.md` and the wire entry/index.
- Final cost: built keeper base `/` at `de78f2892` gives entry `index-nUZ-DsV6.js` **380,923 B**,
  under the 372 KiB (380,928 B) ceiling by 5 B; `verify:chunks` exits 0 and prints `110 chunks, 630
  static edges, 0 distinct cycle(s)`, largest code chunk 372 KiB, `PASS`. Base `4bf9dd359` builds
  entry `index-nU3QnUDz.js` 380,777 B, so +146 B is correct. `chunk-budget.json` at `de78f2892`
  keeps `largestChunkKiB` 372 and `devPreview.largestChunkKiB` 373; boot stays 26 chunks / 1,189
  KiB, no new boot chunk, no lazy split and no ceiling raised. `993e02db6` shortened the toast to
  fit.
- Browser claims: the labels exist and the toast template
  `` `${animal.name} (${animal.tattoo || 'No ID'}) saved.` `` produces
  `Copper Creek Firestorm (NZR-201) saved.`. The one-click stale merge/refusal is covered by the two
  store checks; the page itself says it was not driven in a browser. The browser walk was not re-run
  in this read.
- Adapter: `stores the later write when two tabs edit the same animal directly at the adapter`
  exists at `src/storage/__tests__/crossTabLockAndReload.test.ts:415`; `saveAnimal` upserts the row
  (`src/storage/webSqliteEntityWrites.ts:207-210`); the adapter is a writer, not a conflict engine.

### Notes

- The browser observations in lines 63-69 are recorded state from the run (wire entry at 2026-12-14
  18:12 CST and the two-tab state pages); this read did not re-drive two tabs or a built preview.
- The old findings page `TWO_TABS.md` is newer (2026-12-16) than the state page's last edit
  (2026-12-15 00:32 UTC). Its corrected leftover-writes paragraph and its `ac21514e9` reference are
  the current account; the state page's claim that `TWO_TABS.md` says the same is true only of the
  pre-`ac21514e9` version of the old page (the diff at `92c74b579` shows the correction).
- Current `origin/main` has drifted past the page's readings: the five named test files now total
  121 tests (later commits added tests to `animalsCrud`, `animalEditor.deep.render` and
  `animalProfileView.render`), and later builds have moved the entry chunk. The page's 97-test and
  380,923 B readings belong to `de78f2892`; this read did not measure a current keeper entry chunk.
- The `docs/README.md` state-index bullet for `TWO_TABS_FIX.md` still describes it with older
  wording ("the failing check written first ... the one test a second browser tab would still
  need"); that is an index row outside the source page, noted, not counted and not edited.

## PART 2 — FOR AI / DEVELOPERS

**Base.** Fresh `origin/main` `bcb3934a40ff8fce7373e671f461b84f3b87449f` (`bcb3934a4`), fetched
2026-12-17. `docs/agent/state/TWO_TABS_FIX.md` is 81 lines (67 non-blank), 5,119 bytes, blob
`02f331612d79cf4f7f0324c93f17830244d3161e`; last content commit `de78f2892` (2026-12-15 00:32:12
UTC). Read-only on the source page; docs only. Old findings page
`docs/agent/findings/TWO_TABS.md` is 176 lines, 11,207 bytes, blob
`e0a3d89b1fda7a39b5450fd97ccae424f805cd7b`; last content commit `92c74b579` (2026-12-16 02:32:42
UTC).

**Evidence read.**
- `docs/agent/state/TWO_TABS_FIX.md` (81 lines), `docs/agent/findings/TWO_TABS.md` (176 lines),
  `docs/agent/PHONE_TEST_LIST.md`, `docs/agent/state/two-tab-2026-12-14.md`,
  `docs/agent/state/two-tabs-at-tip-2026-12-15.md`, `docs/README.md`, `docs/agent/README.md`,
  `docs/agent/team/wire/bo.md`.
- `src/hooks/workspaceStore/useAnimalsCrud.ts`, `src/domain/animalConflicts.ts`,
  `src/hooks/useWorkspaceStore.ts`, `src/hooks/workspaceStore/slicePorts.ts`,
  `src/hooks/workspaceStore/useEntityAdapters.ts`,
  `src/hooks/workspaceStore/useCareLogActions.ts`, `src/hooks/workspaceStore/useSnapshotReload.ts`,
  `src/components/AnimalEditorModal.tsx`, `src/components/herd/AnimalProfileView.tsx`,
  `src/storage/webSqliteEntityWrites.ts`, `scripts/chunk-budget.json`.
- `src/hooks/__tests__/twoTabsSameAnimal.test.ts`, `src/hooks/__tests__/twoTabsLeftovers.test.tsx`,
  `src/hooks/__tests__/twoTabsPhotos.test.tsx`, `src/hooks/__tests__/animalsCrud.test.ts`,
  `src/hooks/__tests__/animalsCrudResiduals.test.ts`,
  `src/components/__tests__/animalEditor.deep.render.test.tsx`,
  `src/components/__tests__/animalProfileView.render.test.tsx`,
  `src/storage/__tests__/crossTabLockAndReload.test.ts`.
- Commits `604c71fc9`, `f19453a11`, `ccf92ccb7`, `993e02db6`, `4bf9dd359`, `cdaba05c`,
  `de78f2892`, `73944561a`, `ac21514e9`, `92c74b579`.

**Probes run.**
- `npm run rules:load` PASS; `npm run verify:plans -- --mine ceb1817` printed `PLANS mine=none
  claimed=0 quiet=1 open=18`.
- `git fetch origin main`; base `bcb3934a40ff8fce7373e671f461b84f3b87449f`; `wc -l -c` and
  `git hash-object` gave the page, findings and blob figures above; `git log -1` confirmed both last
  content commits.
- Work-shape fetch: `https://raw.githubusercontent.com/AskKim/buffy/main/agent/IDLE_WORK_SHAPES.md`
  HTTP 200, 11,422 bytes.
- Ancestry and landing: `git merge-base --is-ancestor` exit 0 for `604c71fc9`, `f19453a11`,
  `ccf92ccb7`, `993e02db6`, `de78f2892`, `73944561a`, `ac21514e9` and `92c74b579`;
  `73944561a` is the merge of `517c42f1` and `de78f2892` at 2026-12-15 00:35:21 UTC;
  `git show --stat 73944561a` lists 8 files (the five named plus `KNOWLEDGE_BASE.md`,
  `docs/agent/team/wire/bo.md`, `docs/agent/team/wire/INDEX.md`).
- Symbol probe: `git grep -n loadedAnimal -- src` empty on current main and at `73944561a`;
  `git log -S'loadedAnimal' --oneline -- src/hooks/workspaceStore/useAnimalsCrud.ts` shows
  `ccf92ccb7` and `993e02db6`; current lines 93-97 use `base`.
- Keeper builds (`npx vite build --base /` in detached `/tmp` worktrees with shared
  `node_modules`):
  - `4bf9dd359`: exit 0, entry `index-nU3QnUDz.js` **380,777 B**.
  - `cdaba05c` (main `4bf9dd359` plus first draft `ccf92ccb7`): exit 0, entry
    `index-BwBPmcb9.js` **381,058 B**; 130 B over the 380,928 B / 372 KiB ceiling; +281 B over
    380,777 B.
  - `de78f2892`: exit 0, entry `index-nUZ-DsV6.js` **380,923 B**; `GITHUB_REPOSITORY=AskKim/A3-5
    npx tsx scripts/verify-chunk-graph.ts` exit 0: `110 chunks, 630 static edges, 0 distinct
    cycle(s)`, largest code chunk 372 KiB, precache 130 entries / 4380 KiB, boot 26 chunks / 1189
    KiB, `PASS — no new circular chunk imports, every bundle budget held.`
- Test runs (`npx vitest run` on the five files named in the state page):
  - `de78f2892`: 5 files, **97 tests** passed (`animalsCrudResiduals` 21, `animalsCrud` 23,
    `twoTabsSameAnimal` 6, `animalProfileView.render` 29, `animalEditor.deep.render` 18).
  - `ccf92ccb7`: 5 files, **95 tests** passed (`animalProfileView.render` 27).
  - `f19453a11` with the final `twoTabsSameAnimal.test.ts`: 6 tests, 2 failed (lost rename:
    received `Shared Doe`, expected `Edited In A`; stale save returned `shared-1`, expected
    `null`) and 4 passed.
  - Current `origin/main`: 5 files, 121 tests passed; `twoTabsLeftovers` (4), `twoTabsPhotos` (3)
    and `crossTabLockAndReload` (9) 16 tests passed.
- Source and code probes: `AnimalEditorModal.tsx:1774-1806` full warning text; `AnimalProfileView`
  one-click labels at 391 and 1194 call `onSaveAnimal`; `useAnimalsCrud.ts:93-97,166-184,234-266,
  276-279`; `useWorkspaceStore.ts:327-335` queue pre-sync; `slicePorts.ts:101-106`; `useEntityAdapters.ts:259,283`;
  `animalConflicts.ts:943-1002` uses `_rev` and `updatedAt`; `webSqliteEntityWrites.ts:207-210`;
  `crossTabLockAndReload.test.ts:415`; `chunk-budget.json` at `de78f2892` has keeper
  `largestChunkKiB` 372 and dev preview 373.
- Diff check of old findings page: `git diff 73944561a HEAD -- docs/agent/findings/TWO_TABS.md`
  shows the leftover-writes paragraph corrected at `92c74b579`; state page diff between
  `73944561a` and `HEAD` is empty, so its lines 71-75 remain stale.
- Standing checks on this findings branch: `npm run audit:docs -- --check`,
  `npm run verify:agent-doc-links`, `git diff --check`; results are in the landing report.

**Coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-16 | Title, Last-Edited, intro, chat/plan, goal pointer | 81 lines/67 non-blank/5,119 bytes match; Last-Edited matches CST commit date; links resolve; no plan file; phone-test defect 4 matches |
| 16-21 | What was already true, quoted warning, buttons, walk | commits exist and are ancestors; buttons and behavior match; warning quote omits `Your typed entries are kept.` → break 1; browser walk not re-run |
| 22-26 | What this run fixes (one-click whole-record save) | labels and call sites match; merge toast and refusal toast strings match; editor path matches |
| 27-33 | In flight, waits, files touched, next step | landing already done at `73944561a` and phone list updated → break 2; files list omits `KNOWLEDGE_BASE.md`, wire `bo.md`, wire `INDEX.md` → break 3; waits on nobody holds |
| 35-56 | Part 2 chat/plan, `saveAnimalAction` description, six checks, 95 tests, stored shape | `base`/merge logic and no stored shape match; `loadedAnimal` absent at page commit and current → break 4; 97 tests at `de78f2892`, not 95 → break 5; two red-first failures match |
| 58-61 | Cost measured, final and first draft | final 380,777 → 380,923 (+146, 5 B slack), PASS, 372 ceiling, boot 26/1189, no lazy split or new boot chunk match; first-draft sentence mixes old 284 B with merged 130 B over → break 6 |
| 63-69 | Seen in a browser | labels and toast format exist; recorded walk not re-run; one-click stale case matches the page's own stated limit |
| 71-75 | Still not compared leftovers and old findings pointer | stale since `ac21514e9`; queue pre-sync, four leftover checks and parent-link `latestSnapshot` in `saveAnimalAction` show current tree is covered; `TWO_TABS.md` disagrees with these lines → break 7 |
| 77-81 | Adapter writer, next exact step | adapter test and upsert match; next step already done → break 2 |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. The read changed no source page, old findings page, code, copy, gate,
script, test or workflow. The next job this reveals is the fix round for these seven source-page
breaks.
