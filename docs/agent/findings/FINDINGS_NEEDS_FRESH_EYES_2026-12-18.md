SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Fresh-eyes read — findings-needs state page, 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/state/findings-needs-2026-12-18.md`](../state/findings-needs-2026-12-18.md)
(all 161 lines) on fresh `origin/main` `ec14bb317`
(`ec14bb31723a56a717f171f70fad67892da9feee`), fetched 2026-12-18. I checked every verdict
(HOME, CARRIED, DECISION) against the plan rows, commits, finding pages, code and tests it cites;
the commit and merge hashes; the three plan-row wordings; the counts (`openSteps` 10 to 13 and
the `REMAINING_WORK.md` counts); the cleanup workflow cron claim; and every line number. No needs
page, findings file, plan, source file or workflow was edited in this read.

**Result: 5 breaks.**

**Fix status (2026-12-18, fix round on fresh `origin/main` `df9088489`, merged through `be33c34c0`).** All 5 breaks are fixed in [`docs/agent/state/findings-needs-2026-12-18.md`](../state/findings-needs-2026-12-18.md): the ORPHAN verdict, DECISION block and detail now say Bea approved the comment correction and `17a68d333` (merge `797696415`) fixed it, with the moved ref at `:126-130`; the page now says the landing changed `src/app/adminPlanRunSummary.ts:98` (`openSteps` 10 to 13, hook-regenerated); the stale `pwaUpdateManager.ts` line refs now name the file and symbols; the wire ref points to the job 39 fixed-build entry at `docs/agent/team/wire/chats.md:1100` on fresh main; and the `TAG_READINESS` coverage ref is `:378-379`. The read below is kept as written and the break count stays 5.

| Line | What it says | What is true | Proof |
| --- | --- | --- | --- |
| 20, 24–40, 103–116 | The orphan cleanup-time comment is an open DECISION: Kim or Bea must approve correcting the two workflow headers and the orphan state page, which still say `02:17 every six hours`; it also says the open pointer is repeated at `:122`. | Bea approved at 13:02, and commit `17a68d333` (2026-12-18 19:51 UTC) already corrected `.github/workflows/orphan-docs-retired-cards.yml:13`, `.github/workflows/weekly-doc-sweep.yml:13` and `docs/agent/state/orphan-docs-retired-cards-2026-12-17.md:19` to `minute 17 every six hours (00:17, 06:17, 12:17, 18:17 UTC)`. The orphan findings page records the approval and fix at `:48-54`. Commit `71068892a` added that fix-status block, so the repeated note is now at `:126-130` and line 122 is blank. The old DECISION is already done. | `git show 17a68d333`; the three current lines at `:13`, `:13` and `:19`; [`ORPHAN_DOCS_AND_RETIRED_WAKE_CARDS_FRESH_EYES_2026-12-17.md`](./ORPHAN_DOCS_AND_RETIRED_WAKE_CARDS_FRESH_EYES_2026-12-17.md):48-54 and `:122`, `:126-130`. |
| 13–14, 155–160 | No code or source file was changed; the commit changed only the state page, README rows, three plan rows, one wire entry and `REMAINING_WORK.md`. The two README rows repeat `no code ... changed`. | Commit `f6c20beb4` also changed `src/app/adminPlanRunSummary.ts:98` from `openSteps: 10` to `openSteps: 13`. The count change itself is true (10 to 13), but the "no source changed" and "not changed: any source or test file" claims are false, and the changed-file list omits it. | `git show --stat f6c20beb4` and its diff for `src/app/adminPlanRunSummary.ts`; `docs/README.md:33`; `docs/agent/README.md:40`. |
| 89–92 | Current code: `pwaUpdateManager.ts:236` is `isAutoUpdateIdle`; `:307` calls `applyPwaUpdateNow({ requireIdle: true })`; `:312` subscribes to database write state; `:355` defers a controllerchange reload until idle; `:720,762,786` re-check idle before swapping. | On fresh `ec14bb317`, `isAutoUpdateIdle` is at `:237`, the call at `:308`, the subscription at `:313`, the deferred reload at `:360`, and the idle guards are at `:738` and `:780`. The old refs hit a blank line, a closing brace, the watcher guard, the first-visit guard, a comment, the reload option and the waiting-worker declaration. The refs matched at the page's basis `b1c17aa1c`; later commits (`92edddd1e`, `19ae14119`, `3f78d33e4` and later J) changed this file and moved the lines. | `rg -n 'isAutoUpdateIdle' src/storage/pwaUpdateManager.ts`; `nl -ba src/storage/pwaUpdateManager.ts`; `git diff --stat b1c17aa1c..ec14bb317 -- src/storage/pwaUpdateManager.ts`. |
| 97 | `docs/agent/team/wire/chats.md:903` records job 39's fixed-build five-scenario re-run. | Line 903 is a different wire entry (`Updated live references from AskKim/Misc to AskKim/staging...`). The job 39 fixed-build entry is at `docs/agent/team/wire/chats.md:1029` on `ec14bb317` (it moves down as new entries are added). Its content does match the claim: +3,028 ms close and +3,100 ms controllerchange for the slowed workspace-name save; +3,077 ms close and +3,247 ms controllerchange for the slowed Add Rabbit save; 294 animals and the rabbit survived; 9/9 checks and `doneConditionMet true`. | `rg -n 'Fixed UPDATE-RELOAD-MID-WRITE-1' docs/agent/team/wire/chats.md`; `nl -ba docs/agent/team/wire/chats.md` at `:903` and `:1029`. |
| 67 | The `TAG_READINESS_2026-12-14.md` readiness pointer at `:380` rests on the phone/Safari coverage line at `:370-371`. | Lines 370-371 are two-tab photo-caption text. The coverage sentence (`The phone, Safari and Firefox are not covered by either walk. Every figure on this page is Chromium at two widths.`) is at `:378-379`, and the desktop-browser pointer is at `:380`. The `:380` half is right; `:370-371` is wrong on fresh main and was already wrong at `f6c20beb4`. | `nl -ba docs/agent/TAG_READINESS_2026-12-14.md` lines 370-371 and 378-381; `git show f6c20beb4:docs/agent/TAG_READINESS_2026-12-14.md` shows the same lines. |

**What matched.** The plan row wordings match exactly at
`docs/plans/workorder-after-tag-tidy.yaml:25,27,29`; the open `[TODO]` count in that plan was 10
before `f6c20beb4` and 13 after, `REMAINING_WORK.md:90` says 13 (and the generated total rose
from 76 to 79), and `src/app/adminPlanRunSummary.ts:98` says `openSteps: 13`; the cleanup cron
at `.github/workflows/cleanup-failed-branches.yml:31` is `"17 */6 * * *"` (00:17, 06:17, 12:17,
18:17 UTC); the cited commits `b1c17aa1c`, `b6e4f36cf`, `6c1315373` and `68a48a74c` exist and
match their descriptions; `f6c20beb4` is the first parent of landing merge `9be258813`; the
WEBKIT HOME, APP_UPDATE CARRIED, PHOTO HOME and ADMIN HOME verdicts hold; and both README rows
exist. Details and the remaining line refs are in PART 2.

**Not re-checked from the repo.** The claim that the focused PWA test passed in that job (no log
in the repo), the browser/Playwright walk results (the 475 vs 463 px header heights, 5/5 re-walk,
9/9 harness, timings, 293-animal database numbers, and the live gallery/dialog messages) were
read from the cited findings and wire entries but were not re-run here. Whether `b1c17aa1c` was
the very latest `origin/main` at the moment the page was written was also not re-checked; it is
in main's history.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `ec14bb317` (`ec14bb31723a56a717f171f70fad67892da9feee`) on
2026-12-18, after `git fetch origin +refs/heads/main:refs/remotes/origin/main && git merge --ff-only origin/main`.
The page was read in full with `nl -ba`. Carrier checks used `git log`, `git show`, `git
merge-base --is-ancestor`, `git diff --stat`, `rg` and `nl -ba` over the five findings pages,
plan, state pages, `docs/decisions/decisions.json`, `src/domain/humanAttentionRegister.ts`,
workflows, wire, code and tests. No edits were made to the needs page, the five findings files,
any plan, any source/test file, decisions, register or workflow.

**Landing and base hashes.** `f6c20beb4` (`docs(state): give the five NEEDS findings a home or
decision`, 2026-12-18T18:48:12Z) added the page and is parent 2 of merge `9be258813`
(2026-12-18T18:51:37Z, `Merge remote-tracking branch 'origin/queue-1797619705914-f6c20beb'`).
`b1c17aa1c` (`2026-12-18T18:23:06Z`) is in main's history. The four other cited commits exist:
`b6e4f36cf` (`2026-12-17T11:26:40Z`, `Fix automatic PWA update during saves and dialogs`),
`6c1315373` (`2026-12-17T19:36:32Z`, `fix(docs): apply
ORPHAN_DOCS_AND_RETIRED_WAKE_CARDS fresh-eyes fixes`), and `68a48a74c`
(`2026-12-18T05:59:30Z`, `fix(admin): keep Add Rabbit Record header inside merged preview
budget`).

### Break 1 — stale orphan DECISION (page lines 20, 24–40, 103–116)

Bea approved the cleanup-comment correction at 13:02 CST and `17a68d333`
(`2026-12-18T19:51:01Z`, `fix(docs): correct cleanup schedule comments to minute 17 every six
hours`) changed the three named files. Current lines:

- `.github/workflows/orphan-docs-retired-cards.yml:13` — `...failed-branch cleanup runs at minute
  17 every six hours (00:17, 06:17, 12:17, 18:17 UTC)...`
- `.github/workflows/weekly-doc-sweep.yml:13` — `...cleanup runs at minute 17 every six hours
  (00:17, 06:17, 12:17, 18:17 UTC)...`
- `docs/agent/state/orphan-docs-retired-cards-2026-12-17.md:19` — `` `cleanup-failed-branches.yml`
  at minute 17 every six hours (00:17, 06:17, 12:17, 18:17 UTC). ``

The findings page records `Fix status (2026-12-18, commit 17a68d333)` at `:48-54`, including Bea's
approval. Commit `71068892a` (`2026-12-18T19:51:52Z`, `docs: record cleanup schedule comment fix
status`) added that block; its seven inserted lines moved the repeated note from `:122` to
`:126-130`. The page's question, plan-row wording and register-row wording are therefore moot,
and its "one open decision" statement is contradicted by fresh main. The supporting fact it
quotes is still true: `.github/workflows/cleanup-failed-branches.yml:31` is
`- cron: "17 */6 * * *"`, which runs at 00:17, 06:17, 12:17 and 18:17 UTC. No `decisions.json`,
owner-register or plan row for this comment exists; the fix landed by commit.

### Break 2 — false "no source changed" and missing changed-file entry (page lines 13–14, 155–160)

`git show --stat f6c20beb4` lists eight files, including
`src/app/adminPlanRunSummary.ts | 2 +-`. The diff is:

```diff
-    openSteps: 10,
+    openSteps: 13,
```

That is a source file under `src/` changed in the same commit, so "No findings file, code,
owner-register row, decision row or workflow file was changed" and "Not changed: ... any source
or test file" are false. The Housekeeping changed-file list also omits it. The counts are true:
`git show f6c20beb4^:docs/plans/workorder-after-tag-tidy.yaml` has 10 `[TODO]` rows, the tip has
13 (lines 4, 5, 7, 9, 11, 13, 15, 17, 19, 21, 25, 27, 29), `REMAINING_WORK.md:90` shows 13, and
the generated count block rose from 76 to 79 open rows. The two README rows
(`docs/README.md:33`, `docs/agent/README.md:40`) also repeat "no code ... changed" and the stale
DECISION wording.

### Break 3 — stale `pwaUpdateManager.ts` line refs (page lines 89–92)

The refs were correct on the page's basis `b1c17aa1c` (checked with `git show
b1c17aa1c:src/storage/pwaUpdateManager.ts`): `isAutoUpdateIdle` at 236, the call at 307, the
subscription at 312, the deferred reload at 355, the idle guards at 720, 762 and 786. On fresh
`ec14bb317`:

| Page ref | What fresh main has |
| --- | --- |
| `:236` | blank line; `function isAutoUpdateIdle()` is at `:237` |
| `:307` | `}`; `void applyPwaUpdateNow({ requireIdle: true });` is at `:308` |
| `:312` | `if (teardownIdleWatchers) return;`; `subscribeDatabaseWriteState` is at `:313` |
| `:355` | `if (!hasController) {`; the deferred reload check is at `:360` |
| `:720` | comment about unregistering; idle check at `:738` |
| `:762` | `if (options?.reloadImpl) {`; idle check at `:780` |
| `:786` | `const waiting = waitingRegistration?.waiting ?? null;` |

`git log --oneline b1c17aa1c..ec14bb317 -- src/storage/pwaUpdateManager.ts` shows `92edddd1e`
(NETWORK-GAIN-LOSS-1-H), `19ae14119` (NETWORK-GAIN-LOSS-1-L), `3f78d33e4`
(NETWORK-GAIN-LOSS-1-J) and their merge; `git diff --stat b1c17aa1c..ec14bb317 -- ...` shows
the file changed by 30 lines total. The behavioral claim (automatic update waits while a write,
dialog or editor is active; manual apply is not blocked) still holds at current lines 237-238,
738-738, 780-784; only the cited line numbers are stale.

### Break 4 — stale wire line ref (page line 97)

On `ec14bb317`, `docs/agent/team/wire/chats.md:903` is the middle of a 2026-12-17 entry about
replacing live `AskKim/Misc` references with `AskKim/staging`, not the job 39 fixed-build entry.
The job 39 fixed-build entry is at `:1029`:

`rg -n 'Fixed UPDATE-RELOAD-MID-WRITE-1' docs/agent/team/wire/chats.md` prints `1029:- Did:
Fixed UPDATE-RELOAD-MID-WRITE-1 ...`. It contains the cited numbers: +3,028 ms close and +3,100
ms controllerchange for the slowed workspace-name save with `Job39 Slow Saved`; +3,077 ms close
and +3,247 ms controllerchange for the slowed Add Rabbit save with 294 animals and 1
`Job39 Slow Saved Rabbit`; 9/9 checks, `doneConditionMet true`, 0 console/page errors. The entry
was at line 903 on `b1c17aa1c`; later wire entries shifted it down.

### Break 5 — wrong `TAG_READINESS` line ref (page line 67)

The page says the readiness pointer at `TAG_READINESS_2026-12-14.md:380` rests on the
phone/Safari coverage line at `:370-371`. On `ec14bb317`:

- `:370-371` are the two-tab photo-caption text (`**The photo caption, primary-cover and delete
  paths are covered on the landed tree:** ...`).
- `:378-379` are the coverage sentence (`**The phone, Safari and Firefox are not covered by
  either walk.** Every figure on this page is Chromium at two widths.`).
- `:380` is the `[the desktop browsers state page](./state/browser-engines-firefox-webkit-2026-12-16.md)`
  link.

The same wrong `:370-371` ref is in the WEBKIT findings page at line 10; the needs page repeated
it. The pointer at `:380` itself is correct.

### Verdicts and other claims checked

- **WEBKIT — HOME (stands).** WEBKIT findings `:242` (Bea's 17:02 CST Option 1 ruling), `:266-274`
  (post-tag real-device rechecks), `:387` (two wording fixes) match. `TAG_READINESS:380` has the
  desktop-browser pointer. `browser-engines-firefox-webkit-2026-12-16.md:16-19,180-186` matches
  the desktop-only scope, WebKit console message and pale native selects; no recheck row was
  found there. The closest register rows are the browser-floor rows around
  `humanAttentionRegister.ts:293-310` and `proof-ios-iphone-15` at `:1097-1104`; no decisions,
  register or plan row existed for these rechecks before the added row. Plan row line 25 matches
  page line 47 exactly.
- **APP_UPDATE — CARRIED (stands).** Finding `:12` (done condition not met), `:32` (missing
  automatic write/dialog guard), `:40` and `:49` (`doneConditionMet: false`) match; `:45` is the
  code-path paragraph, not a doneConditionMet line (citation note below). `b6e4f36cf` has the
  cited timestamp/title and changes `pwaUpdateManager.ts`, `databaseChange.ts`, `databaseStore.ts`,
  `sw.ts` and tests. `UPDATE-RELOAD-MID-WRITE-1` appears in
  `pwaUpdateAutoApply.test.ts:150-213`, `:10`, and the wire. `databaseChange.ts:34,63` exposes
  `isDatabaseWritePending`/`beginDatabaseWrite`; `databaseStore.ts:195,285,393` calls
  `beginDatabaseWrite`. Wire content at `:1029` matches; only the line ref is stale.
- **ORPHAN — DECISION is stale; the rest matches.** `6c1315373` changes only
  `docs/agent/rules/ORPHAN_DOCS_AND_RETIRED_WAKE_CARDS.md` (9 insertions, 7 deletions); current
  lines 30-31, 42-43 and 48-50 carry the three fixes, and the findings page `:24-38` records
  them. No decisions, register or plan row for the cleanup comment exists; cron line 31 matches.
- **PHOTO — HOME (stands).** Finding `:18`, `:50`, `:57`, `:68` match. `AnimalPhotoGallery.tsx`
  still declares `failedNames` at `:356`, catches at `:364` and pushes only `files[i].name` at
  `:366`, and shows the generic `Could not decode ... Try exporting HEIC/RAW images as JPG or
  PNG.` at `:387-389`. `webImageOptimizer.ts:315` produces the specific pixel-limit message and
  `AnimalEditorModal.tsx:543` uses the first failure for its dialog error. `git log --all
  --grep=PHOTO-GALLERY-DIM-1` found no fix commit; recent `AnimalPhotoGallery.tsx` history has no
  fix; `coverage-backlog-animalphotogallery-2026-12-18.md` is tests only. Plan row line 27
  matches page line 48 exactly.
- **ADMIN — HOME (stands).** `68a48a74c` touches `AnimalEditorModal.tsx`, `AdminQuickAddPanel.tsx`,
  `useDiagnosticsMaintenance.ts` and the admin tests. Finding `:36-40`, `:78-81`, `:113` record
  both fixes, the 5/5 re-walk and the two open nits. The reset toast string is still
  `Local database connection reset (N animals & P photos intact).` at
  `useDiagnosticsMaintenance.ts:297`, with the singular `1 animal` fix in its tests. The feature
  state page `admin-quick-add-1-2026-12-18.md:81-84` still leaves the human browser/phone walk
  and has no nit row. Plan row line 29 matches page line 49 exactly.
- **Counts and cron.** The page itself does not contain the token `openSteps`; the 10 to 13
  change is in `src/app/adminPlanRunSummary.ts:98` and `REMAINING_WORK.md:90`, and both match
  the three added plan rows. `cleanup-failed-branches.yml:31` is `"17 */6 * * *"` (00:17, 06:17,
  12:17, 18:17 UTC), so the page's cron statement is true.
- **README rows.** Both exist: `docs/README.md:33` and `docs/agent/README.md:40`. Both repeat
  the stale DECISION wording and the false "no code ... changed" sentence (part of breaks 1 and
  2); they were not edited here.

### Citation notes (not counted as separate breaks)

- **APP_UPDATE finding `:45`:** line 45 is `Code path verified by the run: ...`, not a
  doneConditionMet line. `:40` and `:49` both say `doneConditionMet: false`; no line says "no
  defect id" (the finding has no defect id; the later fix/test/wire assign
  `UPDATE-RELOAD-MID-WRITE-1`). The CARRIED verdict still holds.
- **PHOTO gallery catch ref:** the `catch` keyword is at `AnimalPhotoGallery.tsx:364`; the cited
  `:365-367` starts at the comment and includes the `failedNames.push(...)` at `:366`. The
  behavior claim is supported.
- **ADMIN finding `:39`:** the "re-walk passes all five checks" sentence is at `:37`; `:39` names
  the remaining open nits. The fixed/pass rows at `:78-81` and the geometry note at `:113`
  support the claim.
- **Register range `:296-310`:** starts inside `decision-browser-middle-band` (lines 293-302) and
  runs into `decision-legacy-browser-session` (lines 304-310); both are browser-floor-adjacent
  rows, so "the closest rows ... both different" still stands.

### Not re-checked from the repo

- "Focused test passed in this job" (page line 96): no in-repo log of that run; not re-run here.
- Browser/walk measurements and outputs: the 475 vs 463 px header height, 5/5 re-walk, 9/9
  harness checks, timings, 293-animal/8-care-log database numbers, and live gallery/dialog
  messages were read from the findings and wire, not re-run in a browser here.
- Whether `b1c17aa1c` was the tip of `origin/main` exactly when the page was written: `b1c17aa1c`
  is in main's history (18:23:06Z, before the page commit at 18:48:12Z), but that minute-by-minute
  freshness was not reconstructed.
