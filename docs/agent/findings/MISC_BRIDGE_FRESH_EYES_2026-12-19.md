SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# MISC_BRIDGE state page fresh-eyes read — 2026-12-19

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

This is a read-only fresh-eyes check of
[`docs/agent/state/misc-bridge-2026-12-16.md`](../state/misc-bridge-2026-12-16.md) on fresh
`origin/main` `3a97d5603d1f502eecd5a243d6e2a7504b0b2ad5` (`3a97d5603d`), fetched 2026-12-19. All 67
lines (50 non-blank, 2,994 bytes, blob `bd4379b0ea4849bf21bafd555f030e4c3e0e21bf`) were read. The
page names no test names or line numbers; every file, path, commit, command, date and wording it
names was checked against the A3-5 tree and git history. The target page has two commits: it was
added in `aeee8df92` and changed by Batch 4 `a1dc8c987` (four lines rewired to `AskKim/buffy`). The
source page was not edited; only this findings page, one findings row in each README, one `chats`
wire entry and the rebuilt wire index are added.

**Result: 5 breaks.**

| # | Lines | What the page says | What the tree has now | Proof |
| ---: | --- | --- | --- | --- |
| 1 | 4, 16–17 | The bridge repo is `AskKim/Misc` (title “AskKim/Misc bridge page”, and the page “documents the bridge repo `AskKim/Misc`”). | The public bridge repo `AskKim/Misc` was renamed to `AskKim/staging` on 2026-12-17. The team README and live README row name `AskKim/staging`, and the rename pass changed every live mention to the new name; dated state pages were left unchanged as history. | `docs/agent/state/staging-repo-rename-2026-12-17.md:10-13,22`; `docs/agent/team/README.md:20,45-48`; `docs/README.md:313`; `docs/agent/team/wire/chats.md` rename entry (2026-12-17). |
| 2 | 18–19 | The bridge has “`kim/` for files Kim downloads herself” beside `staging/<job>/` and its `MANIFEST.md`. | The `kim/` folder has been deleted. The knowledge-base refresh folded in “old `kim/` gone” on 2026-12-16, the older misc-bridge row says “the `kim/` folder named then has since been deleted”, and current team docs name only `AskKim/staging` `staging/<job>/` plus `todo/`, `logs/`, `memory.md`, `tasks.md` and `scratch.md`. | `docs/agent/team/wire/bo.md:363` (2026-12-16 09:43 CST entry: “old kim/ gone”); `docs/README.md:326`; `docs/agent/state/kb-refresh-2026-12-16.md:85-88` (“updated the `kim/` history note in the two `misc-bridge` rows”); `docs/agent/team/README.md:45-54`. |
| 3 | 54–56 | **Files touched** lists `docs/agent/team/MISC_BRIDGE.md`, `docs/agent/team/CHANNEL.md` and `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md` as edited A3-5 paths. | All three A3-5 paths no longer exist at the tip. Batch 4 commit `a1dc8c987` (2026-12-19 02:03:04 UTC) deleted them and moved them to `AskKim/buffy` `agent/team/MISC_BRIDGE.md`, `agent/team/CHANNEL.md` and `agent/START_AS_A_NEW_ASSISTANT.md` (buffy commit `4aa2e49`). The same page already names the buffy copies at lines 10, 16 and 31–33, but its Files touched list still gives the dead A3-5 paths. | `git show --name-status --format= a1dc8c987` deletes all three; `test ! -e` for each path passes; `docs/agent/state/buffy-team-pages-move-batch-4-2026-12-18.md:15,22,27`; `docs/agent/team/README.md:20`; `docs/README.md:496` (Batch 4 pointer row); `git show a1dc8c987 -- docs/agent/state/misc-bridge-2026-12-16.md` shows the pointer rewire. |
| 4 | 47–48 | The branch “was pushed and not queued through the Merge Train.” | The branch was later queued and landed. Its tip `d3b243d3b` is merged through `e87880b03` and queue `queue-1797407316659-e87880b` into main in merge `27e64038b` (2026-12-16 07:49:07 UTC); `d3b243d3b`, `e87880b03` and `aeee8df92` are all ancestors of `origin/main`. The remote branch still points at `d3b243d3b`, but the commits are on main. | `git show -s --format='%H %cI %s%nparents: %P' e87880b03 27e64038b d3b243d3b`; `git merge-base --is-ancestor d3b243d3b origin/main` exits 0; `git ls-remote origin refs/heads/docs/misc-bridge-2026-12-16` shows `d3b243d3b`. |
| 5 | 6 | **Last-Edited Timestamp:** 2026-12-16. | The page was last edited on 2026-12-19 by Batch 4 commit `a1dc8c987` (4 insertions, 4 deletions: lines 10, 16 and 31–33 rewired to `AskKim/buffy`), and it is unchanged after that commit. The timestamp was not updated with that edit. | `git show --numstat --format='%H %cI %s' a1dc8c987 -- docs/agent/state/misc-bridge-2026-12-16.md` gives `4 4` and `2026-12-19T02:03:04+00:00`; `git log --oneline origin/main -- docs/agent/state/misc-bridge-2026-12-16.md` lists `a1dc8c987` then `aeee8df92`; `git diff a1dc8c987..HEAD -- docs/agent/state/misc-bridge-2026-12-16.md` is empty. |

### Claims checked

| # | Page line(s) | Claim checked | Result at tip |
| ---: | --- | --- | --- |
| 1 | 1–10 | Header, title, Last-Edited Timestamp, Job `MISC-BRIDGE-PAGE-2026-12-16`, Branch `docs/misc-bridge-2026-12-16`, Base `origin/main` at `10664298f`, Page `AskKim/buffy` `agent/team/MISC_BRIDGE.md`; page shape. | Title repo name is **Break 1** and Last-Edited Timestamp is **Break 5**. The rest matches: 67 lines, 50 non-blank, 2,994 bytes, blob `bd4379b0ea4849bf21bafd555f030e4c3e0e21bf`; added in `aeee8df92`; branch exists remotely at `d3b243d3b`; `10664298f` exists and is the parent of `771346290`; the Page path matches the Batch 4 move record and `a1dc8c987`. |
| 2 | 16–19 | The page at `AskKim/buffy` `agent/team/MISC_BRIDGE.md` documents the bridge repo `AskKim/Misc`, with `kim/` for Kim’s downloads and `staging/<job>/` plus `MANIFEST.md` for a job. | **Breaks 1 and 2** for the old repo name and the deleted `kim/` folder. The `staging/<job>/` layout and `MANIFEST.md` are still correct; the rename pass kept the folder layout (`staging/<job>/`, `todo/`, `logs/`) unchanged. The buffy page itself was not re-read from outside A3-5; its branch edits are recorded in `771346290`, `0fde3de6f`, `90e8a6618` and `a1dc8c987`. |
| 3 | 21–27 | The page gives the `MANIFEST.md` row shape (exact bridge source path, exact A3-5 destination path, small edits written out) and the three-class rule (finished untested files via the bridge; neutral when the chat must read the repo; never code, tests, layout, gates, locks, `App.tsx`, merge-train runs, deploy files, ceilings or private/keeper material). | Matches the recorded branch history: `771346290` added the `MANIFEST.md` row shape and three-class rule to the bridge page (`41 insertions, 24 deletions`), `0fde3de6f` and `90e8a6618` adjusted the pointers, and the `bo` wire entry repeats the same summary. The current buffy file text was not re-read from outside A3-5. |
| 4 | 31–34 | One sentence and a link added to `AskKim/buffy` `agent/team/CHANNEL.md` PART 2 and to `AskKim/buffy` `agent/START_AS_A_NEW_ASSISTANT.md` PART 1; neither page was rewritten. | Matches: `0fde3de6f` added `2` lines to `START_AS_A_NEW_ASSISTANT.md` and a `7`-line pointer edit to `CHANNEL.md`, and `90e8a6618` trimmed the CHANNEL pointer (`5 ++---`) while adjusting the bridge page; no rewrite. Both pages now live in `AskKim/buffy` after Batch 4 `a1dc8c987`. |
| 5 | 38–42 | No app code, test, layout, gate, lock, `App.tsx`, build, prompt, scorecard, budget, keep-off list, ceiling, deploy or `AskKim/Pedigree` file changed; live deploy not touched; wire entry appended with `npm run wire:append` and `INDEX.md` rebuilt with `npm run wire:index`, no hand-edited index. | Matches for the branch: `git diff --name-status 10664298f..d3b243d3b` lists only 7 docs paths (`docs/README.md`, `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md`, `docs/agent/state/misc-bridge-2026-12-16.md`, `docs/agent/team/CHANNEL.md`, `docs/agent/team/MISC_BRIDGE.md`, `docs/agent/team/wire/INDEX.md`, `docs/agent/team/wire/bo.md`); no code, workflow, gate, prompt, deploy or `AskKim/Pedigree` file. `d3b243d3b` changes `bo.md` and `INDEX.md`; both helper scripts exist in `package.json`; the wire entry records the branch commits. That no hand edit occurred is not reconstructable from the tree, and the recorded run was not replayed. |
| 6 | 44–47 | `origin/main` at `10664298f` was red: CI workflow failed while Preflight CI, Repo Guardrails, CodeQL and Deploy to GitHub Pages passed. | Not contradicted: the `bo` wire entry repeats that `origin/main` at `10664298f` is red and CI failed. The GitHub check statuses were not re-queried in this read. |
| 7 | 47–48 | The branch was pushed and not queued through the Merge Train. | **Break 4**: landed through queue `queue-1797407316659-e87880b`, merge `27e64038b`, 2026-12-16 07:49:07 UTC; all branch commits are ancestors of `origin/main`. |
| 8 | 52–59 | **Files touched:** `MISC_BRIDGE.md`, `CHANNEL.md`, `START_AS_A_NEW_ASSISTANT.md`, new state page, `docs/README.md` state row, `docs/agent/team/wire/bo.md` and `INDEX.md`. | **Break 3** for the three dead A3-5 paths. The file set matches the five branch commits: `771346290` and `90e8a6618` changed `MISC_BRIDGE.md`, `0fde3de6f` and `90e8a6618` changed `CHANNEL.md` and `START_AS_A_NEW_ASSISTANT.md`, `aeee8df92` added the state page and `docs/README.md` row, and `d3b243d3b` changed `bo.md` and `INDEX.md`. `docs/README.md:313` still holds the state page row. |
| 9 | 61–67 | **Proof** scripts: `verify:agent-doc-links`, `audit:docs`, `verify:wire`, `verify:wire-index`, `verify:gates`. | The named scripts all exist in `package.json`. The historical run on the branch was not replayed; the two existing state README rows also carry stale wording (`docs/README.md:313` still says the branch was not landed; `docs/agent/README.md:396` names the old A3-5 `MISC_BRIDGE.md` path), but those rows are outside the target page and were not edited. |

### What was not re-run

- The historical docs checks and `verify:gates` on branch `docs/misc-bridge-2026-12-16` were not
  replayed; only the recorded branch commits and current docs checks were read.
- The GitHub statuses for `10664298f` (CI, Preflight CI, Repo Guardrails, CodeQL, Deploy to GitHub
  Pages) were not re-queried; the `bo` wire entry corroborates the CI failure.
- `AskKim/buffy` `agent/team/MISC_BRIDGE.md`, `agent/team/CHANNEL.md` and
  `agent/START_AS_A_NEW_ASSISTANT.md` were not fetched from the separate repo; their move and
  pointer edits are checked from A3-5 state pages and branch history.
- The target state page, the two existing state README rows and all code, workflow, gate, ceiling,
  budget, prompt and live repo files were left untouched.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` fetched and fast-forwarded at
`3a97d5603d1f502eecd5a243d6e2a7504b0b2ad5` (`3a97d5603d`). Target page
`docs/agent/state/misc-bridge-2026-12-16.md` is 67 lines, 50 non-blank, 2,994 bytes, blob
`bd4379b0ea4849bf21bafd555f030e4c3e0e21bf`. Its only commits are `aeee8df92` (adds the page and the
`docs/README.md` row) and `a1dc8c987` (Batch 4, 2026-12-19T02:03:04Z, `4 4` lines on the page).
The branch `docs/misc-bridge-2026-12-16` is `d3b243d3b`, built on `aeee8df92`; its commits are
`771346290`, `0fde3de6f`, `90e8a6618`, `aeee8df92`, `d3b243d3b`, based on `10664298f` and merged
into `origin/main` through `e87880b03` and queue commit `27e64038b` (2026-12-16T07:49:07Z). The
A3-5 tree is read-only for this job; no source page, README state row, code, workflow, gate, prompt
or live repo file was edited.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `git rev-parse HEAD origin/main`; `wc -l -c`; non-blank count; `git hash-object` on target; `git log` and `git diff --numstat` for target | `3a97d5603d`; 67 lines / 2,994 bytes / 50 non-blank / blob `bd4379b0e...`; history `a1dc8c987` and `aeee8df92`; `a1dc8c987` changed `4 4` lines at 2026-12-19T02:03:04Z; unchanged after it. |
| `git ls-remote origin refs/heads/docs/misc-bridge-2026-12-16`; `git show -s` on `10664298f`, `771346290`, `d3b243d3b`, `e87880b03`, `27e64038b`; `git merge-base --is-ancestor d3b243d3b origin/main` | Remote branch is `d3b243d3b`; `10664298f` is the parent of `771346290`; `e87880b03` merges main into the branch (`parents: d3b243d3b 6e5387107`); `27e64038b` merges `queue-1797407316659-e87880b` (`parents: 6e5387107 e87880b03`) at 2026-12-16T07:49:07Z; ancestor exit 0. |
| `git diff --name-status 10664298f..d3b243d3b`; `git show --stat` on the five branch commits | 7 docs paths only; per-commit files match the Files touched list (with the three paths moved by Batch 4, **Break 3**). |
| `git show --name-status --format= a1dc8c987`; `test ! -e` for the three Files touched paths; batch 4 state page; live pointers in `docs/agent/team/README.md` and `docs/README.md` | All three A3-5 paths deleted; buffy copies listed at `buffy-team-pages-move-batch-4-2026-12-18.md:15,22,27`; `docs/agent/team/README.md:20` and `docs/README.md:496` point to buffy. |
| `docs/agent/state/staging-repo-rename-2026-12-17.md:10-13,22`; `docs/agent/team/README.md:20,45-54`; `docs/README.md:313,326`; `docs/agent/team/wire/bo.md:363`; `docs/agent/state/kb-refresh-2026-12-16.md:85-88` | `AskKim/Misc` renamed to `AskKim/staging` on 2026-12-17; `kim/` deleted; `staging/<job>/` layout unchanged. |
| `node -e` reading `package.json` scripts for `verify:agent-doc-links`, `audit:docs`, `verify:wire`, `verify:wire-index`, `verify:gates`, `wire:append`, `wire:index` | All seven script names exist. |
| `docs/agent/team/wire/bo.md:691-695`; `git show --numstat d3b243d3b` | Wire entry records the branch and no-code scope; `d3b243d3b` changes `docs/agent/team/wire/bo.md` and `INDEX.md` only. |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1–10 | title, timestamp, Job, Branch, Base, Page | **Breaks 1 and 5** for old repo name and stale timestamp; branch, base, job and buffy page path match. |
| 16–19 | bridge repo, `kim/`, `staging/<job>/` and `MANIFEST.md` | **Breaks 1 and 2** for repo name and deleted `kim/`; staging layout matches. |
| 21–27 | `MANIFEST.md` row shape and three-class rule | Matches the branch diff (`771346290`, `90e8a6618`) and wire summary; buffy content not externally re-read. |
| 31–34 | CHANNEL and START_AS pointers; neither page rewritten | Matches `0fde3de6f` and `90e8a6618`; both paths now buffy. |
| 38–42 | no code / untouched list; wire helper commands | Matches the 7-path docs-only branch diff and `d3b243d3b`; helper scripts exist; historical command run not replayed. |
| 44–48 | main red at `10664298f`; branch pushed and not queued | CI claim not contradicted (wire repeats it; not re-queried); **Break 4** for the landing status. |
| 52–59 | Files touched list | **Break 3** for three moved A3-5 paths; all five branch commits accounted for; state README row exists. |
| 61–67 | proof script names | All five scripts exist in `package.json`; historical run not replayed. |

**Break summary for fix round.** Five wrong or stale claims in the source page: lines 4 and 16–17
name `AskKim/Misc` after the 2026-12-17 rename to `AskKim/staging`; lines 18–19 name the deleted
`kim/` folder; lines 54–56 name three A3-5 paths deleted and moved to `AskKim/buffy` by Batch 4
`a1dc8c987`; lines 47–48 say the branch was not queued though it landed in merge `27e64038b` via
queue `queue-1797407316659-e87880b`; and line 6 keeps Last-Edited Timestamp 2026-12-16 after
`a1dc8c987` edited the page on 2026-12-19. The target page and code were not edited here.
