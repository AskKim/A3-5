SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# NEW_GUIDANCE_PAGES_WIRED state page fresh-eyes read — 2026-12-18

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

This is a read-only fresh-eyes check of
[`docs/agent/state/new-guidance-pages-wired-2026-12-18.md`](../state/new-guidance-pages-wired-2026-12-18.md)
on fresh `origin/main` `d4e36294862c64f0afb8fe0af21d0dc2546f10a8` (`d4e362948`), fetched 2026-12-19.
All 35 lines (29 non-blank, 1,942 bytes, blob `5bdf43147089c66d8f5727decc1058b820d7aa49`) were read.
The page names no test names, line numbers or commits; every file, path, count, timestamp and quoted
wording it names was checked against the A3-5 tree, git history and `AskKim/buffy` `main`
`99d55b66f164a574b62ef965617ecee5049cbaf4`. The source state page was not edited; only this findings
page, one findings row in each README and one `chats` wire entry are added.

**Result: 4 breaks.**

| # | Lines | What the page says | What the tree has now | Proof |
| ---: | --- | --- | --- | --- |
| 1 | 10–12, 20–24 | `docs/agent/rules/START_FAST.md` and `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md` were changed to point at the two guidance pages, with Last-Edited Timestamp 2026-12-18. | Those two A3-5 paths no longer exist at the tip. Batch 4 commit `a1dc8c987` (2026-12-19 02:03:04 UTC) deleted both and moved them to `AskKim/buffy` `agent/START_FAST.md` and `agent/START_AS_A_NEW_ASSISTANT.md` (buffy commit `4aa2e49`). The buffy copies at `main` `99d55b66f` still hold the two pointers and the 2026-12-18 timestamp. The page's claim was true at `970a5b23a`, but it does not record the move and the A3-5 paths it names are dead. | `git show --name-status --format= a1dc8c987` shows both paths deleted; `git ls-tree -r --name-only HEAD docs/agent/rules` has neither; `AskKim/buffy` `main` `99d55b66f` has both files with the guidance pointers (raw files read 2026-12-19); `git show 970a5b23a -- docs/agent/rules/START_FAST.md docs/agent/rules/START_AS_A_NEW_ASSISTANT.md` shows the original edits at lines 43–44 and 97 / 121–122. |
| 2 | 27–29 | In `docs/README.md` and `docs/agent/README.md`, the `START_AS_A_NEW_ASSISTANT.md` description now says fourteen pages and names the two guidance pages. | Both READMEs have zero occurrences of `fourteen pages` at the tip, and neither has a `START_AS_A_NEW_ASSISTANT.md` description row. Batch 4 removed the moved-page rows and left a `Buffy team pages (Batch 4, 2026-12-18)` pointer instead. The state-page rows themselves still exist at `docs/README.md:85` and `docs/agent/README.md:61`. | `grep -c "fourteen pages" docs/README.md docs/agent/README.md` gives `0` and `0`; `docs/README.md:496,679` and `docs/agent/README.md:474` hold the Batch 4 moved-page pointers; `git show a1dc8c987 -- docs/README.md docs/agent/README.md` shows the fourteen-page rows removed; `git show 970a5b23a -- docs/README.md docs/agent/README.md` shows they existed at that commit. |
| 3 | 19–29 | The **Changed** list names `START_FAST.md`, `START_AS_A_NEW_ASSISTANT.md`, `AGENT_READING_MAP.md`, `docs/README.md` and `docs/agent/README.md`. | Commit `970a5b23a` changed 9 paths (`64 insertions, 7 deletions`). It also changed `docs/agent/team/LANDED.md` (landing line with the check results), `docs/agent/team/wire/INDEX.md` (rebuilt `chats` row) and `docs/agent/team/wire/chats.md` (new entry), and added the state page itself. The page names none of the first three under **Changed**; the wire entry is only alluded to in **Proof**. | `git show --name-status --format= 970a5b23a` lists 9 files; `git show 970a5b23a -- docs/agent/team/LANDED.md docs/agent/team/wire/INDEX.md docs/agent/team/wire/chats.md` shows the three unlisted changes. |
| 4 | 32–33 | **Proof:** docs checks and `verify:gates` ran on this branch; “see the wire entry and the final report for the result.” | The wire entry has no check or result line: it holds only `Did`, `Ref`, `Do not repeat` and `Chat`. No final report exists in the tree. The check results recorded at this landing sit in the `docs/agent/team/LANDED.md` entry added by the commit (now moved to `AskKim/buffy` after Batch 4), not in the wire entry. | `docs/agent/team/wire/chats.md:716-721` has no `PASS`, check or result line; `git show 970a5b23a -- docs/agent/team/LANDED.md` shows the named docs checks `PASS` and says `verify:gates` was reported separately; `test ! -e docs/agent/team/LANDED.md` at the tip. |

### Claims checked

| # | Page line(s) | Claim checked | Result at tip |
| ---: | --- | --- | --- |
| 1 | 1–6, 35 | Page header, title date 2026-12-18, **Last-Edited Timestamp:** 2026-12-18, and page size. | Match: 35 lines, 29 non-blank, 1,942 bytes, blob `5bdf43147089c66d8f5727decc1058b820d7aa49`; added only in `970a5b23a` (parent `46672c14d`, 2026-12-18 22:36:26 UTC); unchanged at `d4e362948`. |
| 2 | 10–11 | The two `AskKim/buffy` guidance pages were already in the memory jogger. | Match: parent `46672c14d:docs/agent/MEMORY_JOGGER.md:30-31` names `agent/work-chat-guidance.md` and `agent/chat-with-buffy-guidance.md`; current `docs/agent/MEMORY_JOGGER.md:32-35` still names both. |
| 3 | 10–12 | They were missing from the new-assistant reading path before this change. | Match: at parent `46672c14d`, `START_FAST.md`, `START_AS_A_NEW_ASSISTANT.md` and `AGENT_READING_MAP.md` each had zero matches for `work-chat-guidance` or `chat-with-buffy-guidance`. |
| 4 | 11–12 | The start pages and the reading map now point to them, each naming the chat it is for. | Partial: `docs/agent/rules/AGENT_READING_MAP.md:34,103-104` still names both pages and chats; the start pages moved to `AskKim/buffy` and their buffy copies keep the pointers. The A3-5 paths named by the page are dead: **Break 1**. |
| 5 | 12 | No guidance text was copied into A3-5. | Match: commit `970a5b23a` adds only pointer sentences, README/state summaries, a wire entry and a LANDED line (`64 insertions, 7 deletions`); no guidance body text is added. |
| 6 | 16–18 | **Sources:** `AskKim/buffy` `agent/work-chat-guidance.md` (how the team briefs and manages A3-5 work chats) and `agent/chat-with-buffy-guidance.md` (how Bea, Bo and Casey talk with Kim in the Buffy chat). | Match: both files exist in `AskKim/buffy` `main` `99d55b66f`; their intros say “How we brief and manage the A3-5 work chats” and “How Bea, Bo and Casey behave in the chat here with Kim.” |
| 7 | 20–21 | `docs/agent/rules/START_FAST.md`: one-line pointers in “How the team works” for each guidance page, each naming its chat; Last-Edited Timestamp 2026-12-18. | At `970a5b23a` true: `START_FAST.md:34` heading, `:43-44` two pointers, `:6` timestamp. At the tip the A3-5 path is gone: **Break 1**; the buffy copy keeps the same pointers. |
| 8 | 22–24 | `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md`: one pointer paragraph in “How we work together” and reading-order items 13 and 14, each naming its chat; Last-Edited Timestamp 2026-12-18. | At `970a5b23a` true: `START_AS_A_NEW_ASSISTANT.md:82` heading, `:97` pointer paragraph, `:121-122` items 13 and 14, `:10` timestamp. At the tip the A3-5 path is gone: **Break 1**; the buffy copy keeps the paragraph and items 13 and 14. |
| 9 | 25–26 | `docs/agent/rules/AGENT_READING_MAP.md`: one required-reading line in §1 and two rows in §4, with exact `AskKim/buffy` paths; Last-Edited 2026-12-18. | Match: `AGENT_READING_MAP.md:14` is `**Last-Edited:** 2026-12-18`; `:34` is the required-reading line; `:103-104` are the two §4 rows with `AskKim/buffy` `agent/work-chat-guidance.md` and `agent/chat-with-buffy-guidance.md`. |
| 10 | 27–29 | `docs/README.md` and `docs/agent/README.md`: state-page rows added. | Match: `docs/README.md:85` and `docs/agent/README.md:61` hold rows for `new-guidance-pages-wired-2026-12-18.md` with summaries matching the page. |
| 11 | 27–29 | The `START_AS_A_NEW_ASSISTANT.md` description in both READMEs now says fourteen pages and names the two guidance pages. | **Break 2**: both READMEs have `0` occurrences of `fourteen pages` and no `START_AS_A_NEW_ASSISTANT.md` description row at the tip; Batch 4 replaced the rows with moved-page pointers. |
| 12 | 19–29 | The **Changed** list names all files changed by the job. | **Break 3**: commit `970a5b23a` also changed `docs/agent/team/LANDED.md`, `docs/agent/team/wire/INDEX.md`, `docs/agent/team/wire/chats.md` and added the state page; the list names none of the three earlier files. |
| 13 | 30–31 | Untouched: `AskKim/Pedigree`, `release.yml`, the live deploy, gates, ceilings, budgets, `prompts/` and the master prompt. | Match for this commit: `git show --name-status --format= 970a5b23a` has only 9 paths, all under `docs/`; no workflow, gate, ceiling, budget, prompt, release or deploy file is in it. |
| 14 | 32–33 | **Proof:** docs checks and `verify:gates` ran on this branch; see the wire entry and final report for the result. | **Break 4**: the wire entry at `chats.md:716-721` has no check result; no final report is in the tree; the LANDED entry added by the commit records the docs checks and says `verify:gates` was reported separately. The historical check run was not replayed in this read. |
| 15 | 34–35 | **Housekeeping:** no temp branch, worktree, claim file, scratch file or test data created; tracked repo test data and other chats' worktrees/branches left in place. | Match for the repo footprint: commit `970a5b23a` adds no claim, scratch or test file and changes only docs; current `git worktree list` still shows the other chats' worktrees. Creation of scratch files or extra temp branches outside the commit is not reconstructable from the tree. |

### Not replayed from the repo

- The original docs checks and `verify:gates` run on branch `freebuff/db82c08e5aab7dc946e1d80c`
  was not replayed; only its recorded `LANDED.md` line and the current docs checks were read.
- `AskKim/buffy` was read from its raw `main` files at `99d55b66f`, not cloned; the buffy commit
  `4aa2e49` and moved paths are recorded in `docs/agent/state/buffy-team-pages-move-batch-4-2026-12-18.md`.
- No source state page, code, workflow, gate, ceiling, budget, prompt or live repo file was edited.

## PART 2 — FOR AI / DEVELOPERS

- **Basis:** fresh `origin/main` fetched and fast-forwarded at `d4e36294862c64f0afb8fe0af21d0dc2546f10a8`;
  the target state page is unchanged from `970a5b23a` (35 lines, 29 non-blank, 1,942 bytes, blob
  `5bdf43147089c66d8f5727decc1058b820d7aa49`; `git log -- docs/agent/state/new-guidance-pages-wired-2026-12-18.md`
  has only `970a5b23a`).
- **Commit footprint:** `git show --name-status --format= 970a5b23a` lists 9 paths (64 insertions,
  7 deletions): `docs/README.md`, `docs/agent/README.md`, `docs/agent/rules/AGENT_READING_MAP.md`,
  `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md`, `docs/agent/rules/START_FAST.md`,
  `docs/agent/state/new-guidance-pages-wired-2026-12-18.md`, `docs/agent/team/LANDED.md`,
  `docs/agent/team/wire/INDEX.md`, `docs/agent/team/wire/chats.md`. Parent `46672c14d`; landing
  merge `c87d81404` (second parent `970a5b23a`). It landed on 2026-12-18 before Batch 4
  `a1dc8c987` (2026-12-19 02:03:04 UTC).
- **Moved start pages:** `a1dc8c987` deletes `docs/agent/rules/START_FAST.md` and
  `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md` from A3-5; both exist in `AskKim/buffy` `main`
  `99d55b66f` as `agent/START_FAST.md` and `agent/START_AS_A_NEW_ASSISTANT.md`, with the guidance
  pointers and Last-Edited Timestamp 2026-12-18. `git ls-tree -r --name-only HEAD docs/agent/rules`
  no longer has either path.
- **README change:** `grep -c "fourteen pages" docs/README.md docs/agent/README.md` returns `0` for
  both at the tip. Batch 4 removed the moved-page rows and left `Buffy team pages (Batch 4, 2026-12-18)`
  pointers at `docs/README.md:496` and `:679`, and `docs/agent/README.md:474`. The state-page rows
  remain at `docs/README.md:85` and `docs/agent/README.md:61`.
- **Reading map still matches:** `docs/agent/rules/AGENT_READING_MAP.md:14` (`Last-Edited: 2026-12-18`),
  `:34` required-reading line, `:103-104` two §4 rows.
- **Proof record:** the wire entry at `docs/agent/team/wire/chats.md:716-721` has only `Did`, `Ref`,
  `Do not repeat`, `Chat`; no check result. The `docs/agent/team/LANDED.md` entry added in
  `970a5b23a` says `audit:docs -- --check`, `verify:agent-doc-links`, `verify:readmes`, `verify:wire`,
  `verify:wire-index`, `verify:landing-tree` and `git diff --check` PASS, and `verify:gates` was
  started on the branch and reported separately. That LANDED file later moved to `AskKim/buffy`.
- **What changed in this read:** only this findings page, one README row in `docs/README.md`, one
  README row in `docs/agent/README.md`, one `chats` wire entry and the rebuilt
  `docs/agent/team/wire/INDEX.md`; the target state page and all existing content were left alone.
