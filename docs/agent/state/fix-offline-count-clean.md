SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — the offline readiness counts fixed, 2026-12-14

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

One docs sentence was wrong, and this page is the memory of fixing it and landing it.

`AskKim/buffy` `audits/OFFLINE_READINESS_2026-12-14.md` has a table of the network paths that still reach the network while Manual App Offline Mode is on. The table lists five rows. The sentence under it said "three things still leave". The sentence is the mistake: it was written before the fourth and fifth paths were found, and the table was right.

The sentence now says five. Three other counts on that page disagreed with the list directly under them, and they now agree too.

Nothing else changed. No other page's claims changed, and no app code changed.

### What changed, before and after

| Where on the page | Before | After |
| --- | --- | --- |
| The closing sentence under the "still reaches the network" table | "and three things still leave." | "and five things still leave." |
| The first line of the gate map, PART 2 | "One boolean, three consumers, and one big gap." | "One boolean, six consumers, and one big gap." — six items are listed under it |
| The end of the gate map, PART 2 | "the four things that do are named above" | "the five things that do are named above" |
| "What is left", PART 2 | "four paths still leave with the switch on (four named)" | "five paths still leave with the switch on", and the fifth is named: a shared file arriving through the share sheet |

The table was not edited. The five rows are as they were.

### What the page says now, in one line

With the switch on, five things still leave: the first scan's OCR engine files, every page open's fetch in the worker, the worker's own install and update, the navigations a keeper starts (links out and the two OAuth redirects), and a shared file arriving through the share sheet.

### The landing

One commit became one merge on `main` on the first try: commit `b7cc6541c`, merge `c3f2ba2f1`.
A second one-commit landing then wrote those two shas into this page, because a commit cannot
name its own sha and the merge does not exist until the train runs.

## PART 2 — FOR AI / DEVELOPERS

### The job

| Item | Value |
| --- | --- |
| Chat | `freebuff/2f0447202af4bb4192039c76` |
| Branch | `freebuff/2f0447202af4bb4192039c76` |
| `main` at the start | `604a284b0` (the chat branch was level with `origin/main`, so no merge was needed before queueing) |
| Commit handed to the train | `b7cc6541c`, one commit |
| Queue branch | `queue-1797276261615-b7cc654`, the name `scripts/land.ts` builds (`queue-${Date.now()}-${sha.slice(0, 7)}`), pushed from the chat's cloud git |
| Landed as | merge `c3f2ba2f1`, on the first try. The `merge-train` commit status read `Landed on main as c3f2ba2`, and no `failed-*` branch was made. Prove it any time with `git fetch origin main` and `git merge-base --is-ancestor b7cc6541c origin/main`. |
| Why there are two landings | A sha printed inside a commit changes that sha, and a merge does not exist until the train runs. So the first landing said how to prove itself, and this second one-commit landing writes the two shas in. |
| Files touched | `AskKim/buffy` `audits/OFFLINE_READINESS_2026-12-14.md`, `docs/agent/team/LANDED.md`, `docs/README.md`, `docs/agent/README.md`, this page |

One branch, one commit, one landing. Nothing was squashed into another landing, and nothing was forced.

### The four number edits, as text

1. `and three things still leave.` → `and five things still leave.`
2. `One boolean, three consumers, and one big gap.` → `One boolean, six consumers, and one big gap.`
3. `and the four things that do are named above.` → `and the five things that do are named above.`
4. `four paths still leave with the switch on (OCR first scan, worker navigation fetch, worker install/update, keeper-initiated navigations)` → `five paths still leave with the switch on (the first scan's OCR engine files, every page open's fetch in the worker, worker install and update, keeper-initiated navigations including the OAuth redirects, and a shared file arriving through the share sheet)`

Edit 2 is the one the table alone does not show: the gate map's own list has six answering items (the probe, weather, cloud sync, the update check, the Google push fallback, the install prompt's online dot), and its lead line said three.

Counts on the page that were checked and left alone, because they agree with their own table or list: the nine local actions (nine rows in PART 1 and nine in PART 2), the two further same-origin paths (two items), the two things a keeper should know (two bullets), and the six rows of the "What it holds back" table.

### Gates

| When | `npm run verify:gates` | `npm run audit:docs -- --check` |
| --- | --- | --- |
| Before the first landing, on `b7cc6541c` | PASS | 0 findings over 2235 files |
| On the landed tip `c3f2ba2f1` | PASS | 0 findings over 2235 files |
| Before this landing, on its commit | PASS | 0 findings |
| On this landing's merged tip | PASS | 0 findings |
| On the landed tip, the page says five | line 84 of `AskKim/buffy` `audits/OFFLINE_READINESS_2026-12-14.md` reads "and five things still leave" | the table above it still lists five rows |

`npx tsx scripts/verify-landing-tree.ts` ran before the queue push and passed.

### The landing

`npm run land` cannot push from this sandbox (no token and no credential helper). The push goes through the chat's cloud git to `queue-<unix_ms>-<shortsha>`, which is what the Merge Train drains. The poll is `git fetch` plus `git merge-base --is-ancestor`, which needs no token. A quarantine reason is read from the `merge-train` commit status on the pushed sha.

This run pushed `b7cc6541c` to `queue-1797276261615-b7cc654` and the train merged it on the first try. No `failed-*` branch appeared.

The `docs/agent/team/LANDED.md` bullet sits at the END of the `### 2026-12-14` section, not the first line under the heading. Two landings this morning were quarantined twice each for colliding at the top of that section; the end position went through on the first try both times.

### What is left

- The `docs/README.md` row for `AskKim/buffy` `audits/OFFLINE_READINESS_2026-12-14.md` said "the four network paths"; it says "the five network paths" now, by the owner's word on 2026-12-14. One loose end is recorded and not fixed: the same clause says "with the exact sentence a keeper sees", and the page's list two is thirteen rows of sentences, while the five is the number of paths in the Manual App Offline Mode table. If that row is opened again, the count for the sentence clause is thirteen.
- No wire entry was written. The wire roster is closed (`bea`, `bo`, `terry`, `jamie`, `frank`, `casey`) and this chat's name is not on it, so the `LANDED.md` bullet carries the record.
- Nothing else is open. The page was the whole job.
