SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Merge Train stall — 2026-12-20

**Last-Edited Timestamp:** 2026-12-20
**Base:** fresh `origin/main` from `AskKim/A3-5`, `ac46a1d01`, fetched 2026-12-20 08:48 UTC.
**Job:** find why the Merge Train stopped moving `main` while `queue-*` branches waited, make the smallest fix, and land it through the same train.

## PART 1 — FOR HUMANS

**Cause proved:** the drain step of the Merge Train itself was failing. Two kinds of failure froze `main`:

1. **The drain crashed with `FATAL` on a queue branch it could not quarantine.** Some `queue-*` branches have 244-character names (mostly underscores). A `queue-*` name that long is a legal ref (255 bytes with `refs/heads/`), but its `failed-*` twin is one byte longer (`failed-` is 7 letters, `queue-` is 6) and GitHub refuses refs over 255 bytes. The drain merged everything else, then died pushing `failed-*` and landed nothing.
2. **The drain crashed with `FATAL` when a queue branch vanished mid-run.** Another run deleted one enqueue branch between the listing and the fetch; `git fetch` failed and the whole drain stopped with nothing landed.

The other red runs did not crash: they hit the 15-minute soft budget while bisecting a combined batch whose `verify:wire` or `verify:merge-integrity` gate failed, landed 0 or 1 branch, and exited red with the rest still queued.

**Not the main cause:** runs piling up behind the concurrency group. It is real that 175 of 295 push runs were cancelled while pending, because GitHub keeps only one pending run per concurrency group and cancels the older pending one even with `cancel-in-progress: false`. But those runs never started a job. Every run that did start was the one that failed as above. Also, the `*/5` schedule fired only 5 times in about 20 hours, so removing the push trigger would starve the queue.
It is also not one drain stuck on one old branch: the drain spent its time re-running gates during the bisect fallback over 15–18 branches.

**Change made in `scripts/merge-train.ts`:**

- When several queue branches share a commit, the shortest branch name is now the primary, so the `failed-*` quarantine name fits.
- A quarantine push is refused cleanly (branch left queued, recorded as not landed) when its `failed-*` ref would exceed 255 bytes, instead of crashing the whole drain.
- A queue branch deleted while the drain runs is skipped with a warning instead of crashing the drain.

No gate, budget, workflow, prompt or scorecard changed.

## PART 2 — FOR AI / DEVELOPERS

### Run evidence (GitHub Actions API, `land-queue.yml`)

Window: the newest 300 runs, 2026-12-19T12:58:13Z to 2026-12-20T08:43:15Z.

| Event | success | failure | cancelled | pending |
| --- | ---: | ---: | ---: | ---: |
| `push` | 70 | 48 | 175 | 2 |
| `schedule` | 3 | 1 | 1 | 0 |

Only five `schedule` runs exist in the window: 50500119226 (12-19 14:40), 50525776268 (18:48), 50543573354 (21:44), 50557091351 (12-20 00:03, cancelled), 50582247309 (04:44, failure). The `*/5` cron is running about every 3–4 hours in practice.

`main` commit gaps around the freeze:

| Main commit | Committer time (UTC) | Gap |
| --- | --- | --- |
| `9dd454af2` | 07:06:06 | — |
| `2625c6f1f` | 07:16:25 | 10m19s |
| `f70bd9775` / `f33a2b1a2` | 07:52:42 / 07:52:43 | 36m17s |
| `ac46a1d01` | 08:11:28 | 18m45s |

The drain runs that covered this window, all `push` runs and all `failure`:

| Run id | Created → updated | Drain step | What the log says |
| --- | --- | --- | --- |
| 50594633260 | 07:06:51Z → 07:27:31Z (1240s) | failure | 20-minute budget drain; no landing |
| 50595684058 | 07:18:34Z → 07:37:17Z (1123s) | failure | 19-minute drain; no landing |
| 50597080446 | 07:34:24Z → 07:57:14Z (1370s) | failure | 23-minute drain; no landing |
| 50598500759 | 07:50:46Z → 08:14:22Z (1416s) | 07:57:48Z–08:14:17Z | **Landed 1** (`queue-1797740164177-619b1fd` -> `main` `ac46a1d01`), **quarantined 1** (`queue-1797752783498-628c574` conflict in `docs/agent/rules/PLATFORM_RULES_FINDINGS.md`, `prompts/master_system_prompt.md`), then `Soft time budget reached; deferring 12 branch(es)`, `Done — 1 landed, 1 quarantined`, 12 lines `NOT GREEN: did not land ... still waiting on the queue when the drain ended`, exit 1. |
| 50600202934 | 08:09:51Z → 08:32:38Z (1367s) | 08:14:50Z–08:32:35Z | Combined batch failed 15 branches (`verify:gates: FAIL verify:merge-integrity`), bisected 15 -> 8/7, 8 failed `verify:wire`, 4 failed `verify:wire`, 2 failed `verify:wire`, 1 branch failed; quarantine push refused: `FATAL: git push origin 4bf1ec3832...:refs/heads/failed-... failed (1): remote: error: GH005: Sorry, refs longer than 255 bytes are not allowed.` **0 landed**. |
| 50602144101 | 08:30:30Z → 08:37:26Z (416s) | 08:33:34Z–08:37:22Z | Combined batch failed 18 branches (`verify:gates: FAIL verify:wire`), bisected 18 -> 9/9, then `FATAL: git fetch origin queue-...d0467d226 failed (128): fatal: couldn't find remote ref`. **0 landed**. |

Pending cancellations in the freeze window (all `push`, `cancelled`, no job ever started, `jobs` API returns an empty list):

| Run id | Created → updated | Head branch |
| --- | --- | --- |
| 50602907239 | 08:38:31Z → 08:39:39Z (68s) | `queue-!0-0-2f9b8f1` |
| 50603002366 | 08:39:38Z → 08:42:08Z (150s) | `queue-1797755971699-a04fa304c` |
| 50603233564 | 08:42:06Z → 08:43:16Z (70s) | `queue-0-9458dbc` |
| 50603339106 | 08:43:15Z → 08:43:16Z (1s) | `queue-1797756178155-41829ebbe` |
| 50602665186 | 08:35:49Z → 08:36:59Z (70s) | long-name branch |
| 50601703929 | 08:25:44Z → 08:30:31Z (287s) | `queue-1797755136191-98f0d71a3` |

Still running when this page was written: run 50602767617 (`push`, started 08:37:33Z, `drain-queue` in step 9 since 08:37:57Z); run 50603855212 (`push`, pending since 08:48:47Z). `origin/main` was still `ac46a1d01` at 08:48 UTC.

### The 255-byte ref fact

`listQueueEntries` sorted with `localeCompare`, which puts the long underscore branch first. The dedup then made that long branch the primary for its SHA (`4bf1ec3` had four queue branches: 16, 93, 213 and 244 characters). `failed-` is 7 bytes against `queue-` 6 bytes, so `refs/heads/failed-` plus a 244-character name is 256 bytes and GitHub rejects it with GH005; `refs/heads/queue-` plus the same name is 255 bytes and is accepted.

### Changes in `scripts/merge-train.ts`

- Duplicate-SHA dedup: primary is the shortest branch name (ties lexicographic), so the quarantine ref fits.
- `quarantineBranch`: refuses a `failed-*` ref over 255 bytes before pushing; leaves the queue branch in place and returns `unverified` with the reason. The run stays red and names the branch, but the rest of the drain is not aborted.
- `tryMergeBranch`: a `git fetch` whose error says `couldn't find remote ref` returns a `gone` attempt; the branch is logged as skipped and is not counted as lost (it no longer exists on origin).

Not changed: `.github/workflows/land-queue.yml`, any gate, the 15-minute soft budget or 20-minute job timeout, any prompt, the scorecard.

### Checks for this page

- YAML parse of every edited workflow file (none edited; `land-queue.yml` re-parsed)
- `npm run verify:gates`
- `npm run verify:landing-tree`
- `npm run verify:workflows-catalog`
- `npx vitest run src/domain/__tests__/mergeTrain.test.ts`
