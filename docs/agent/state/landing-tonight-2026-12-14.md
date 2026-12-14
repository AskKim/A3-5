SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — four branches landed tonight, 2026-12-14

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

Four finished branches are going onto `main` tonight, one at a time, in this order: the `Share .HTM`
fix, the import counts, the Settings section names, then the sample-row measurement page.

Each one is merged with `origin/main`, given its `LANDED.md` bullet at the end of the day's list, and
queued through the chat's cloud git as a `queue-<unix_ms>-<shortsha>` branch. The Merge Train drains
that queue. Nothing is forced and `main` is never edited by hand.

This page is the memory of the job: what landed, as which merge, with which gate results, and what is
left.

## PART 2 — FOR AI / DEVELOPERS

### The four branches, in order

| # | Branch | Tip | State |
| --- | --- | --- | --- |
| 1 | `fix/f10-2-share-htm` | `ef77befff` | landing |
| 2 | `freebuff/f10-7-import-counts` | `6279d84bd` | waiting |
| 3 | `fix/f10-3-settings-section-name` | `33929b6a9` | waiting |
| 4 | `measure/sample-row-counts` | `480bec802` | waiting |

`origin/main` at the start of the job: `6252172b2`.

### The routine for each branch

1. `git checkout -B land/<name> origin/<branch>`, then `git merge --no-ff origin/main`.
2. Regenerate the renders the merge left stale (`npm run knowledge:write`, `npm run rules:load`,
   `npm run wire:index` when their gate is red).
3. Write the `docs/agent/team/LANDED.md` bullet at the **end** of the `### 2026-12-14` section, never
   the first line under the heading.
4. `npm run verify:gates` and `npm run audit:docs -- --check`.
5. Commit, push the tip to `queue-<unix_ms>-<shortsha>` through the chat's cloud git.
6. Poll `git fetch origin main` with `git merge-base --is-ancestor`, and read the `merge-train` commit
   status. A `failed-*` branch is quarantine: read the reason, merge current `origin/main` into the
   branch, fix, re-queue once.

### Landings

Nothing landed yet.

### What is left

All four branches.
