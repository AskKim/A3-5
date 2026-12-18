SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State pages fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of the state-page index on fresh `origin/main` `f25f42878`. The brief named
`docs/agent/state/STATE_PAGES.md` as the index that says which state page holds what. That path does
not exist. The only `STATE_PAGES.md` is `docs/agent/STATE_PAGES.md`: it is the standing state-page
rule (81 lines, 53 non-blank), not an index of state pages. The real index is the `state/` table in
`docs/agent/README.md` (lines 30-122, 83 entries). Both were checked, and no state page was edited;
no code or copy changed.

**Result: 7 breaks.**

**Fix status (2026-12-17, commit `b03fda559`):** all 7 breaks are fixed in `b03fda559`; the read
above is kept as written and the brief-path note stays.

| Lines or entry | What it says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| Brief path `docs/agent/state/STATE_PAGES.md` | "the index that says which state page holds what" | No file at `docs/agent/state/STATE_PAGES.md` exists (`git cat-file -e origin/main:docs/agent/state/STATE_PAGES.md` fails). The only file of that name is `docs/agent/STATE_PAGES.md`, titled `Dev — State Pages`, created by `a8515771c` as the standing state-page rule from Kim, not an index of pages. The state-page index is the `state/` table in `docs/agent/README.md` lines 30-122. | Point the next look at `docs/agent/README.md` (or give the index its own page at this path); do not call `docs/agent/STATE_PAGES.md` an index. |
| `docs/agent/STATE_PAGES.md` 31-34 and 68-69 | "It goes into every brief." / "it is named in every brief" | `ASSISTANT_ROUND.md:18-20` says briefs vary and a state page is one possible brief shape, not every brief; `ASSISTANT_ROUND.md:48` requires the state page for `AR:` work orders, and the `WO:` docs-and-small-jobs round (`:50-54`) has no state-page requirement (this brief is a `WO:` and asks for no state page). | Say it is named in `AR:` work-order briefs, not every brief. |
| `docs/agent/README.md` row 92, `BUDGET_DIRECTIONS.md` | dev preview "118 chunks", `devPreview.largestChunkKiB` "372", keeper "112 chunks" and "371", "why the same 372 KiB passes one and fails the other" | The page's current table (`BUDGET_DIRECTIONS.md:10-18,41-43,47-48`) says the 2026-12-14 ceilings are **372** keeper and **373** dev preview, with dev preview **117** chunks and keeper **110** chunks; the same **381 KiB** passes the preview and fails the keeper. | Update the row to 117 / 373 for dev preview and 110 / 372 for keeper, and to 381 KiB. |
| `docs/agent/README.md` row 96, `FRIEND_READY_FLOOR.md` | "7 that must be true before the V3 tag and 21 that can wait" | The page has **10** musts, all closed (`FRIEND_READY_FLOOR.md:25,69`), and **22** can-waits, 14 closed and 8 open (`:49,84`). | Change the counts to 10 musts and 22 can-waits. |
| `docs/agent/README.md` row 99, `idle-a6.md` | "the pushed branch waits on Kim's merge train and is not landed" | Commit `4ddeb1214` ("docs: measure the add-animal form's Tab order and focus") is on `origin/main` (`git merge-base --is-ancestor 4ddeb1214 origin/main` exits 0). The state page still says the branch is not landed at `idle-a6.md:9,28`. | Say the job landed as `4ddeb1214` (and update the state page's status in its own pass). |
| `docs/agent/README.md` row 106, `REMAINING_WORK.md` | "every open plan item grouped by claim state, with the next action, files, commands, acceptance and blocker for each, the ledger corrections, and the owner-only decisions" | The page says row-level detail lives in the plan file, never here (`REMAINING_WORK.md:80`); its table is one row per plan, and §5 is now a pointer to `src/domain/humanAttentionRegister.ts` (`:38-40,169-172`), not an owner-decision list. | Describe the current page: a plan-level queue index, ledger corrections, and a pointer to the owner queue. |
| `docs/agent/README.md` state table, lines 30-122 | 83 entries for the state folder | All 83 links resolve, and the pages the jogger names are present (`REMAINING_WORK` row 106, `IDLE_WORK` (now `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`) row 98, `FRIEND_READY_FLOOR` row 96; `MODULE_KEEP_OFF` row 100 too). But two state pages named by current rule pages have no row: `repeat-questions-2026-12-16.md` (`AGENTS.md:36`, `IDLE_WORK.md` job 17) and `nightly-upkeep-2026-12-16.md` (`NIGHTLY_UPKEEP.md:41`); both files exist under `docs/agent/state/`. | Add rows for those two rule-named state pages, or say plainly that this table is a selection, not a full index. |

### What matched

- All 83 state rows in `docs/agent/README.md` lines 34-122 link to existing files under
  `docs/agent/state/`; 0 missing links and 0 duplicate entries.
- The three state pages the jogger names are all in the index: `REMAINING_WORK.md` (row 106),
  `IDLE_WORK.md` (row 98) and `FRIEND_READY_FLOOR.md` (row 96); `MODULE_KEEP_OFF.md` is row 100.
- `docs/agent/STATE_PAGES.md` names only `docs/decisions/decisions.json`, which exists. Its claim
  that no decision row exists for the state-page rule is true: `decisions.json` has no row for this
  rule; the only row that mentions state pages is the 2026-12-16 team-prose decision for a different
  rule. Both halves of the state-page rule agree on the six fields and the trust condition.
- `docs/agent/state/` holds 236 Markdown files; every page the index names is in that folder.
- No Markdown link in `docs/agent/STATE_PAGES.md` is dead.

### Notes (not counted as breaks)

- `docs/agent/STATE_PAGES.md` lines 26-27 and 65-66 allow a state page "in the repo, or in the agent's
  own folder". All 236 state Markdown files are under `docs/agent/state/`, and `MEMORY_JOGGER.md:31`
  says running state lives in `docs/agent/state/`; no page in that folder lives in an agent's own
  folder here. The wording is broader than the tree.
- Blank lines inside the `docs/agent/README.md` state table (for example lines 60, 62 and 65) split
  the Markdown table into separate pieces in a renderer. They are not missing links or stale entries.

### Fix status (2026-12-17, commit `b03fda559`)

- **Brief path / `docs/agent/STATE_PAGES.md` — fixed in `b03fda559`:** the page now says it is the
  rule, not the state-page index, and that the real index is the `state/` table in
  `docs/agent/README.md`; the brief-path note stays in the read above.
- **`docs/agent/STATE_PAGES.md` 31-34 and 68-69 — fixed in `b03fda559`:** both places now say the
  state page is named in `AR:` work-order briefs, not every brief.
- **`docs/agent/README.md` row 92, `BUDGET_DIRECTIONS.md` — fixed in `b03fda559`:** the row now says
  117 chunks and 373 for the dev preview, 110 chunks and 372 for the keeper, and 381 KiB.
- **`docs/agent/README.md` row 96, `FRIEND_READY_FLOOR.md` — fixed in `b03fda559`:** the row now says
  10 musts and 22 can-waits.
- **`docs/agent/README.md` row 99, `idle-a6.md` — fixed in `b03fda559`:** the row now says it landed
  as `4ddeb1214`; the state page itself was not edited.
- **`docs/agent/README.md` row 106, `REMAINING_WORK.md` — fixed in `b03fda559`:** the row now
  describes the plan-level queue index, the ledger corrections, and the pointer to the owner queue.
- **`docs/agent/README.md` state table — fixed in `b03fda559`:** rows were added for
  `repeat-questions-2026-12-16.md` and `nightly-upkeep-2026-12-16.md`.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `f25f42878`. `docs/agent/state/STATE_PAGES.md` is absent.
`docs/agent/STATE_PAGES.md` is 81 lines (53 non-blank); the `state/` table in
`docs/agent/README.md` spans lines 30-122 with 83 entries (lines 34-122); `docs/agent/state/` holds
236 Markdown files. Read-only; no state page, code or copy edited.

**Commands run.**

| Command | Result |
| --- | --- |
| `git cat-file -e origin/main:docs/agent/state/STATE_PAGES.md` | exit 128 — path does not exist |
| `git cat-file -e origin/main:docs/agent/STATE_PAGES.md` | exit 0 — file exists |
| `git log --oneline --follow -- docs/agent/STATE_PAGES.md` | one commit, `a8515771c` "docs: record the state-page rule and three team rules from Kim" |
| Python scan of `docs/agent/README.md` lines 30-122 | 83 state rows, 0 missing files, 0 duplicates, 236 Markdown files in the folder |
| `git merge-base --is-ancestor 4ddeb1214 origin/main` | exit 0 — the `idle-a6` commit is on `main` |
| Scan of `docs/decisions/decisions.json` for the state-page rule | no rule row; one unrelated 2026-12-16 row mentions state pages |

**Line-by-line coverage.**

| Part | Checked | Result |
| --- | --- | --- |
| `docs/agent/state/STATE_PAGES.md` | named path | absent (break 1) |
| `docs/agent/STATE_PAGES.md` 1-81 | title, rule, six fields, enforcement, trust condition, status, decisions pointer | break at 31-34 and 68-69 ("every brief"); rest matches; location note at 26-27 and 65-66 |
| `docs/agent/README.md` 30-122 | 83 entries: link existence, duplicates, row claims against pages | 4 stale rows (92, 96, 99, 106); 2 named state pages missing from the table; all links resolve |
| `MEMORY_JOGGER.md` 31, 33, 37 | state pages named by the jogger | all three indexed |
| `ASSISTANT_ROUND.md` 18-20, 43-54 | brief shapes and state page | `AR:` work orders require it; `WO:` and other briefs do not |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. No state-page edit, code or copy change.
