SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — four branches landed tonight, 2026-12-14

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

All four finished branches are on `main`. They went one at a time, in the order asked for: the
`Share .HTM` fix, the import counts, the Settings section names, then the sample-row measurement page.

Each one was merged with `origin/main`, given its `LANDED.md` bullet at the end of the day's list, and
queued through the chat's cloud git as a `queue-<unix_ms>-<shortsha>` branch. The Merge Train drained
that queue. Nothing was forced and `main` was never edited by hand.

One branch was parked once. The import-counts branch was 1 KiB over the entry-chunk ceiling, so the
train quarantined it. The fix was a measured 1 KiB raise in `scripts/chunk-budget.json`, with the bytes
written in each `reason` field, and one re-queue.

## PART 2 — FOR AI / DEVELOPERS

### The four branches, in order

| # | Branch | Tip | Queue branch | Commit | Merge on `main` |
| --- | --- | --- | --- | --- | --- |
| 1 | `fix/f10-2-share-htm` | `ef77befff` | `queue-1797283790326-f625b5f` | `f625b5f1a` | `1aa753f32` |
| 2 | `freebuff/f10-7-import-counts` | `6279d84bd` | `queue-1797284725838-23705c4` | `23705c4ce` | `e09c6fa82` |
| 3 | `fix/f10-3-settings-section-name` | `33929b6a9` | `queue-1797285272077-520846a` | `520846aeb` | `dfc0e6aed` |
| 4 | `measure/sample-row-counts` | `480bec802` | `queue-1797285719574-c139116` | `c13911607` | `c9b018304` |

`origin/main` at the start of the job: `6252172b2`. Every tip above is an ancestor of `origin/main`
now, checked with `git merge-base --is-ancestor`.

### Gates on each landed tip

| # | Tip verified | `npm run verify:gates` | `npm run audit:docs -- --check` |
| --- | --- | --- | --- |
| 1 | `1e904c63e` | PASS | 0 findings, 2,275 files |
| 2 | `e09c6fa82` | PASS | 0 findings, 2,286 files |
| 3 | `dfc0e6aed` | PASS | 0 findings, 2,292 files |
| 4 | `4b9ae3f46` | PASS | 0 findings, 2,314 files |

The same two checks ran on each branch before it was queued. `verify:coverage` is CI-owned and was
not run here.

### The one quarantine

Branch 2's first queue branch, `queue-1797284283106-bb4b4d7` (commit `bb4b4d784`), was parked as
`failed-1797284283106-bb4b4d7` by the train's fourth step, `verify:bundle-budget`:

> dev preview (base /A3-5/): largest chunk (index-FVR15Qg1.js): 374KiB exceeds the 373KiB budget

Measured here on the same tree: dev preview entry 382,455 B = 373.49 KiB (503 B over), keeper entry
381,716 B = 372.77 KiB (800 B over), against `main`'s 381,671 B and 380,916 B. The whole cost is the
counting code, which runs in the store and cannot leave the entry chunk without a new chunk or a new
precache entry — both at their own ceiling. The fix is a measured 1 KiB raise in
`scripts/chunk-budget.json` (keeper 372 → 373, dev preview 373 → 374), each `reason` naming the bytes.
`npm run verify:bundle-budget` then passed in both directions. The branch was re-queued once, never
forced, and the failed branch is kept.

The other three landed on their first queue branch. The merges of `origin/main` conflicted once, in
`docs/agent/README.md` on branch 2: both rows were kept and `main`'s newer `V3_TAG.md` line was taken.

### What is left

Nothing on the four branches. Two things are still open and are not this job's to decide:

- branch 2's state page names two owner decisions (the merge button still says `0 Records` for a file
  whose weights land, and a spreadsheet weight still makes no dated weight-history entry);
- branch 4's state page names one open defect: Getting Started says Goat's sample herd is 326 records
  while the Goat row counts 325.
