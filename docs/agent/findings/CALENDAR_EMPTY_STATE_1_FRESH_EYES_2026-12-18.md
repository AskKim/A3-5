SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# CALENDAR-EMPTY-STATE-1 state page fresh-eyes read — 2026-12-18

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

This is a read-only fresh-eyes check of
[`docs/agent/state/calendar-empty-state-1-2026-12-18.md`](../state/calendar-empty-state-1-2026-12-18.md)
on fresh `origin/main`, first fetched at `f1e378f394be1efa5030dd4a469cc4c402868a3a`, on 2026-12-19.
While the read was in progress main advanced 16 commits to
`115a90438fe24832334f42fc0861fc5928d68d7c`; that tip was merged into this branch (merge commit
`2287bb10e`) and every claim was rechecked there. The target page is unchanged between
`f1e378f394` and `115a90438` (`git diff` empty), and is still 68 lines (49 non-blank, 3,199 bytes,
blob `9cbcf2e9752e4eee28bf2b615e0c4dd20058425c`). It was added in `2af6b88de` (parent `5c3731238`)
and has only that one commit. The target page, code, workflows, plans and old wire entries were not
edited; only this findings page, one findings row in each README and one wire entry are added.

**Result: 3 breaks.**

| # | What the page says | What the tree has now | Proof |
| ---: | --- | --- | --- |
| 1 | Lines 48–54, **Files touched**, list the source, test, state page, README rows and `chats.md` wire entry. | Commit `2af6b88de` changed 8 paths and also changed `KNOWLEDGE_BASE.md` (regenerated footprint: source lines 258,961 to 258,963; test lines 252,872 to 252,894; `src/components` lines 108,629 to 108,631) and `docs/agent/team/wire/INDEX.md` (rebuilt `chats` row). The page lists neither file. | `git show --name-status --format= 2af6b88de` (8 paths: `KNOWLEDGE_BASE.md`, `docs/README.md`, `docs/agent/README.md`, state page, wire `INDEX.md`, wire `chats.md`, test, `src/components/settings-sync/CalendarSection.tsx`); `git show 2af6b88de -- KNOWLEDGE_BASE.md` (`KNOWLEDGE_BASE.md:125-126,132` at that commit); `git show 2af6b88de -- docs/agent/team/wire/INDEX.md` (`docs/agent/team/wire/INDEX.md:24` at that commit). |
| 2 | Lines 31–35 give the red command `npx vitest run src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx -t "CALENDAR-EMPTY-STATE-1"` and then say "the same focused run after the fix, with the existing zero-task and hidden-tasks cases — **3 passed \| 46 skipped**". | The test file has 49 tests at the tip. The exact command shown gives **1 passed / 48 skipped (49)**, not 3 passed / 46 skipped. The three cases exist (`refuses a task export while no open dated tasks exist` at line 840, `CALENDAR-EMPTY-STATE-1 explains why no dated chores are available and what to do next` at line 856, and `keeps calendar import but hides the task-only controls when tasks is hidden` at line 878); they give 3 passed / 46 skipped only under a filter covering all three, which the page does not show. | `npx vitest run src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx -t "CALENDAR-EMPTY-STATE-1"` at the merged tip -> `Tests 1 passed \| 48 skipped (49)`, exit 0; `src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx:840,856,878`. |
| 3 | Lines 20–22 quote the exact sentence `No open chore has a date yet, so add a date to a chore in Tasks, then come back to export the calendar.`, and line 66 says the test pins that exact sentence. | At `115a90438` the sentence is `No open task has a date yet, so add a date to a task in Tasks, then come back to export the calendar.` in `CalendarSection.tsx:828`; the test pins that new sentence at `settingsAndSyncScreenFlows.render.test.tsx:868`. Commit `184ffd89a` (`Use Task wording instead of Chore across keeper copy`, 2026-12-19T07:11:13Z) changed the keeper copy from Chore to Task across `CalendarSection.tsx`, including this sentence and the test expectation. The target state page was not updated; both state README rows still repeat the old `chore` sentence. | `src/components/settings-sync/CalendarSection.tsx:828`; `src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx:866-870`; `git show 184ffd89a -- src/components/settings-sync/CalendarSection.tsx src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx`; `git diff f1e378f394..115a90438 -- docs/agent/state/calendar-empty-state-1-2026-12-18.md` (empty); `docs/README.md:56`; `docs/agent/README.md:42`. |

Smallest fixes:

1. Add bullets under **Files touched** for `KNOWLEDGE_BASE.md` (generated footprint counts) and
   `docs/agent/team/wire/INDEX.md` (rebuilt wire index).
2. Quote the green command/filter and its 3 passed / 46 skipped count separately, or change the
   green result for the shown `-t "CALENDAR-EMPTY-STATE-1"` command to 1 passed / 48 skipped and
   name the separate three-case run.
3. Update the quoted sentence in lines 20–22 and the test claim in line 66 to the current Task
   wording, and update the two state README rows that repeat the old Chore sentence.

### Claims checked

| # | Page line(s) | Claim checked | Result at tip |
| ---: | --- | --- | --- |
| 1 | 1–68 | Page is 68 lines (49 non-blank, 3,199 bytes), added only in `2af6b88de` (parent `5c3731238`, 2026-12-18T23:39:07Z). | Match: `wc -l -w -c` gives 68 / 459 / 3,199; 49 non-blank lines; blob `9cbcf2e...`; `git log` lists only `2af6b88de`; unchanged through `115a90438`. |
| 2 | 6 | **Last-Edited Timestamp:** 2026-12-18. | Match: commit date is 2026-12-18T23:39:07Z. |
| 3 | 7 | Defect `CALENDAR-EMPTY-STATE-1` is row 1 of `empty-states-and-errors-2026-12-18.md`. | Match: `docs/agent/state/empty-states-and-errors-2026-12-18.md:18` is row 1 and line 20 records the fix by `2af6b88de`. |
| 4 | 8 | Branch `freebuff/25408c2473e90dc2a090e31f` from fresh `origin/main` `5c3731238`. | Match in history: `2af6b88de` parent is `5c3731238`; wire entry at `docs/agent/team/wire/chats.md` names chat `freebuff/25408c2473e90dc2a090e31f` for the fix. |
| 5 | 14–16 | Before the fix the task export row showed `0 open dated tasks available` next to a disabled `Export 0 Open Tasks (.ICS)` button. | Match: parent source `5c3731238:src/components/settings-sync/CalendarSection.tsx:827,829-839` has the count line, `disabled={openDatedTasks.length === 0}` and the button label; the fix diff only replaces the count line. |
| 6 | 20–22 | Exact sentence is shown when there are no open dated tasks. | **Break 3**: at `2af6b88de` it matched; at the fresh merged tip `115a90438` the sentence is the Task wording at `CalendarSection.tsx:828` (changed by `184ffd89a`). |
| 7 | 24 | Disabled `Export 0 Open Tasks (.ICS)` button and its label stay unchanged. | Match: `2af6b88de` leaves the button block untouched; current lines 831–841 keep the disabled prop and `Export {openDatedTasks.length} Open Tasks (.ICS)` label; test lines 872–875 check the disabled button. |
| 8 | 24–25 | When one or more open dated tasks exist, the count line (`N open dated task(s) available`) stays unchanged. | Match: parent line 827 and current line 829 have the same interpolation; test line 832 checks `2 open dated tasks available`. |
| 9 | 26–27 | No other screen, error-message row, layout structure, boot ceiling, budget or gate changed. | Match for the fix commit: `2af6b88de` changes only the ternary line in `CalendarSection.tsx` plus test/docs/generated files; no workflow, gate, ceiling or budget script is in the commit. |
| 10 | 29–33 | Red run on unchanged source: 1 failed / 48 skipped; new sentence not rendered. | Not replayed (source is already fixed); total 49 tests matches the red count, and the new test asserts the sentence at lines 866–870, so it would fail without the fix. |
| 11 | 34–35 | Green: same focused run with zero-task and hidden-tasks cases gives 3 passed / 46 skipped; `npx tsc --noEmit` exited 0. | **Break 2**: exact shown `-t "CALENDAR-EMPTY-STATE-1"` gives 1 passed / 48 skipped at the merged tip; the three named cases exist at lines 840, 856, 878. `tsc` not replayed. |
| 12 | 39–46 | Browser walk at 390 × 844 and 1280 × 900: sentence and disabled button visible, no horizontal overflow, screenshots looked at both widths, sentence wraps and button stays below in the same row. | Not replayed: no screenshots are stored in the repo; the row has `flex-wrap` at `CalendarSection.tsx:825`. Empty-workspace path exists (`GettingStartedScreen.tsx:6,261,673`; current labels `Finish with empty workspace` and `Finish setup`). The exact sentence changed at `115a90438` (Break 3). |
| 13 | 48–54 | **Files touched** lists all touched files. | **Break 1**: omits `KNOWLEDGE_BASE.md` and `docs/agent/team/wire/INDEX.md`, both changed in `2af6b88de`. |
| 14 | 56–57 | No `AskKim/Pedigree`, `release.yml`, live deploy, gate, ceiling, budget, prompt or master prompt changed. | Match: `git show --name-status --format= 2af6b88de` lists only the 8 A3-5 paths inside the repo. |
| 15 | 61 | Source anchor is `src/components/settings-sync/CalendarSection.tsx:823-843` in the walked tree. | Match: current block from `{/* Bulk Export Tasks Button */}` at line 823 through closing `)}` at line 843. |
| 16 | 62–63 | Line is a ternary on `openDatedTasks.length === 0`; count interpolation and button props are untouched. | Match: `CalendarSection.tsx:827-829` is the ternary; `git show 2af6b88de -- src/components/settings-sync/CalendarSection.tsx` replaces only the count line and leaves the button props/label intact; `184ffd89a` only changed the sentence words. |
| 17 | 64–65 | Test case name is `CALENDAR-EMPTY-STATE-1 explains why no dated chores are available and what to do next`. | Match: `src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx:856` still has that exact name (only the expected sentence line changed in `184ffd89a`). |
| 18 | 66 | Test renders a snapshot whose tasks are all open with `dueDateIso: ''`. | Match: test lines 860–862 map every task to `{ ...task, dueDateIso: '', completed: false }`. |
| 19 | 66–68 | Test pins exact sentence, checks `0 open dated tasks available` is gone, and checks disabled `Export 0 Open Tasks (.ICS)` button. | **Break 3** for the sentence: test line 868 now pins the Task sentence, not the page's Chore sentence. Lines 871–872 check the old count is null; lines 873–875 check the disabled button. |
| 20 | 53 | State page has README rows in `docs/README.md` and `docs/agent/README.md`. | Match for existence: `docs/README.md:56` and `docs/agent/README.md:42` describe the fix and page; both still repeat the old Chore sentence (part of Break 3). |
| 21 | 54 | `docs/agent/team/wire/chats.md` has the `chats` wire entry. | Match: entry `2026-12-18 17:33 CST — chats (chat: freebuff/25408c2473e90dc2a090e31f)` exists in `docs/agent/team/wire/chats.md`. |

## PART 2 — FOR AI / DEVELOPERS

- **Basis:** fresh `origin/main` was `f1e378f394be1efa5030dd4a469cc4c402868a3a` when first fetched on
  2026-12-19; main then advanced to `115a90438fe24832334f42fc0861fc5928d68d7c` (merge commit
  `2287bb10e` on this branch), and every claim was rechecked at `115a90438`.
- **Target page:** unchanged between `f1e378f394` and `115a90438`; 68 lines, 49 non-blank, 3,199
  bytes, blob `9cbcf2e9752e4eee28bf2b615e0c4dd20058425c`; `git log` has only
  `2af6b88def30f36c20a8478a0928e465a72d1c39` (parent `5c3731238`, 2026-12-18T23:39:07Z).
- **Commit footprint:** `git show --name-status --format= 2af6b88de` has 8 paths (106 insertions,
  5 deletions): `KNOWLEDGE_BASE.md`, `docs/README.md`, `docs/agent/README.md`, the state page,
  `docs/agent/team/wire/INDEX.md`, `docs/agent/team/wire/chats.md`, the render test and
  `src/components/settings-sync/CalendarSection.tsx`.
- **Current sentence:** `src/components/settings-sync/CalendarSection.tsx:828` reads
  `No open task has a date yet, so add a date to a task in Tasks, then come back to export the calendar.`
  (changed from Chore to Task by `184ffd89a`, 2026-12-19T07:11:13Z).
- **Focused test at merged tip:**
  `npx vitest run src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx -t "CALENDAR-EMPTY-STATE-1"`
  -> `Tests 1 passed | 48 skipped (49)`, exit 0. The three named cases are at test lines 840,
  856 and 878.
- **Not replayed:** red-first run on old source (source already fixed), `npx tsc --noEmit`, browser
  walk and screenshots at 390 × 844 and 1280 × 900, and the local dev server. No screenshots are
  stored in the repo.
- **What changed in this read:** this findings page, one findings row in `docs/README.md` and
  `docs/agent/README.md`, one `chats` wire entry and rebuilt `docs/agent/team/wire/INDEX.md`; no
  target page, code, workflow, plan or old wire entry was edited.
