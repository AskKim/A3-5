SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Doc reachability — 2026-12-16

**Last-Edited Timestamp:** 2026-12-16

## PART 1 — FOR HUMANS

This is a look job from the reusable idle work shapes: which Markdown pages under `docs/` can a reader reach from another page or from an index?

On fresh `origin/main` at `13d1efe64` (fetched 2026-12-16; the tree moved from `dffb6a12c` during the check, and the counts were re-checked unchanged after merging it), I checked **497** tracked Markdown pages under `docs/` (409 under `docs/agent/`, 88 elsewhere). **25** pages have no inbound Markdown link from another page and no mention in `docs/README.md`, `docs/agent/README.md`, or `docs/agent/MEMORY_JOGGER.md` (27 at first measurement; the 2026-12-16 follow-up added two pointers in `docs/README.md`, to `docs/archive/README.md` and `AskKim/buffy` `plans/claims/README.md`, which removed those two pages from the orphan set):

- **19** under `docs/archive/`
- **6** under `docs/plans/`

No page under `docs/agent/state/`, `docs/agent/rules/`, `docs/agent/findings/` or `docs/agent/reports/` is an orphan. `docs/agent/state/IDLE_WORK.md` (now `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`), the page that started this check, is named in the memory jogger and both indexes, so it is not one of the 25.

**Follow-up pointers (2026-12-16).** Two orphans are now named in `docs/README.md`: `docs/archive/README.md` (the archive map, under Archive) and `AskKim/buffy` `plans/claims/README.md` (the claim procedure, under Plans and handoffs). `MEMORY_JOGGER.md` was not touched, and no other index line was rewritten. The original look job added only one row in `docs/README.md` for this findings page itself, because `npm run audit:docs -- --check` fails a findings page missing from that index. The docs tree, app code and copy are otherwise unchanged; no wire entry was signed.

### What the counts mean

- **Inbound link:** a non-image Markdown link in another tracked `.md` file that resolves to the page. Fenced code and inline code are ignored, as in `verify:agent-doc-links`. A backticked path is a name, not a link.
- **Index mention:** the page is linked or named in `docs/README.md`, `docs/agent/README.md` or `docs/agent/MEMORY_JOGGER.md`.
- **Orphan:** no inbound link and no index mention.

Coverage beside the gap:

- 472 of 497 pages have at least one inbound Markdown link; 25 do not.
- `docs/README.md` names 467 of 497; `docs/agent/README.md` names 166; `MEMORY_JOGGER.md` names 16.
- 30 pages are missing from `docs/README.md`: the 25 orphans and 5 pages that still have an inbound link (the two wake cards and three archived pages that the index gate allows to stay out).
- **Caveat about folder tables:** `docs/archive/README.md` lists 17 of the 25 orphans by filename, without links. `docs/agent/state/REMAINING_WORK.md` names the five prep-set plans in a caveat, and `docs/MISSION_GOALS.md` names `AskKim/buffy` `plans/claims/README.md` in passing. I did not count those as standing-index mentions because they are not links and the archive table is itself unlinked. If `docs/archive/README.md` is counted as an index, the strict count is 8.

### Top three worth naming in an index

1. `AskKim/buffy` `plans/claims/README.md` — the live claim procedure for every plan; only `docs/MISSION_GOALS.md` mentions it in backticks. Cheapest: one row in `docs/README.md`.
2. `docs/archive/README.md` — the map of the archive, itself unlinked; one `docs/README.md` line pointing at it makes 17 archived pages reachable.
3. `AskKim/buffy` `plans/v4-engine-prep-set-1-of-5-boundary-hooks.md` — the start of the five open V4 prep-set plans that `REMAINING_WORK.md` says are outside the plan gate; cheapest: link the five from that state index's existing caveat.

The 2026-12-16 follow-up named the first two in `docs/README.md`; the third is still open.

### What to do next

The follow-up named two of the 27 in `docs/README.md`; the jogger was not changed. If Kim wants any of the remaining 25 named, the table's last column gives the cheapest place. The archive map and the claims page are now reachable from the main docs index.

## PART 2 — FOR AI / DEVELOPERS

**Base:** fresh `origin/main` `13d1efe649490e58a4abcc9f1da7f0ce9b6469a9` (`13d1efe64`), fetched 2026-12-16 from `AskKim/A3-5`. The tree advanced from `dffb6a12c` during the check with a single `docs/agent/state/IDLE_WORK.md` change (`25e05baae`); after fast-forwarding to `13d1efe64` I re-ran the count and got the same 497 / 470 / 27.
**Follow-up (2026-12-16):** added two pointers in `docs/README.md` (archive map and claims procedure); re-measured on the same 497 pages: 472 inbound, 25 orphans (19 archive, 6 plans), 467 named in `docs/README.md`, 30 missing from it; strict count 8 if `docs/archive/README.md` counts as an index. The two former orphan rows were removed from the table.
**Scope:** 497 tracked `docs/**/*.md` files, including `docs/agent/**` (409) and docs outside `docs/agent/` (88). This count is before this findings page was added.
**Method:** read all 666 tracked Markdown files as link sources. Parse inline Markdown links with the same fence and inline-code handling as `verify:agent-doc-links`; ignore images, external URLs and site-root paths; resolve each relative path from the source file's folder. A page has an inbound link when at least one other tracked Markdown file resolves a link to it. Code-ticked paths and prose filenames are not links. For index mentions, read links and path-like `.md` tokens in `docs/README.md`, `docs/agent/README.md` and `docs/agent/MEMORY_JOGGER.md`. A page is an orphan when it has no inbound link and no mention in those three files.

**Counts:** 497 pages checked; 472 have at least one inbound link; 25 have none; 25 are orphans; 30 are missing from `docs/README.md` (25 orphans plus 5 pages with an inbound link: `docs/agent/team/wake/TEMPLATE.md`, `docs/agent/team/wake/c4912ab.md`, `docs/archive/agent/COVERAGE_DARK_LINES.md`, `docs/archive/agent/LANDING_WINDOW.md`, `docs/archive/agent/SWEEP_ALREADY_RULED_OUT.md`). The same 25 pages have no inbound link when the source set is limited to `docs/**/*.md`. No root or prompt Markdown page links any of them either.

### Orphans (25)

The 2026-12-16 follow-up named two former orphans in `docs/README.md` (`docs/archive/README.md` and `AskKim/buffy` `plans/claims/README.md`); their rows are removed from this table.

Last changed is the date of the last commit touching the path (`git log -1 --format=%cs`). The reader column names direct readers; repo-wide word scans (`verify:naming`, `verify:cold-store`) read every tracked file outside `docs/archive/`, so the six `docs/plans/*.md` pages are named as generic scans when nothing reads them directly.

| Orphan page | Last changed | Read by a gate, rule or test? | Cheapest index to name it in |
| --- | --- | --- | --- |
| `docs/archive/agent/ARCHITECTURE_PASS_1.md` | 2026-12-14 | Rule names it as merged source (`docs/agent/rules/ARCHITECTURE_PASS.md`); no gate or test. | `docs/README.md` — archive pointer (already listed in `docs/archive/README.md`). |
| `docs/archive/agent/ARCHITECTURE_PASS_TEMPLATE.md` | 2026-12-14 | Rule names it as merged source (`docs/agent/rules/ARCHITECTURE_PASS.md`); no gate or test. | `docs/README.md` — archive pointer (already listed in `docs/archive/README.md`). |
| `docs/archive/agent/BROWSER_GATES_ROOTLESS.md` | 2026-12-14 | Rule names it as merged source (`docs/agent/rules/BROWSER_EVIDENCE.md`); no gate or test. | `docs/README.md` — archive pointer (already listed in `docs/archive/README.md`). |
| `docs/archive/agent/BROWSER_SCREEN_CHECKS.md` | 2026-12-14 | Rule names it as merged source (`docs/agent/rules/BROWSER_EVIDENCE.md`); no gate or test. | `docs/README.md` — archive pointer (already listed in `docs/archive/README.md`). |
| `docs/archive/agent/CLICK_THROUGH_EVIDENCE.md` | 2026-12-14 | Rule names it as merged source (`docs/agent/rules/BROWSER_EVIDENCE.md`); no gate or test. | `docs/README.md` — archive pointer (already listed in `docs/archive/README.md`). |
| `docs/archive/agent/COVERAGE_POST_SPLIT_BASELINE.md` | 2026-12-14 | Rule names it as merged source (`docs/agent/rules/COVERAGE.md`); no gate or test. | `docs/README.md` — archive pointer (already listed in `docs/archive/README.md`). |
| `docs/archive/agent/EDGE_CASE_SWEEP.md` | 2026-12-14 | No gate, rule or test reads it. | `docs/README.md` — archive pointer (already listed in `docs/archive/README.md`). |
| `docs/archive/agent/FIRST_RUN_WALK.md` | 2026-12-14 | No gate, rule or test reads it. | `docs/README.md` — archive pointer (already listed in `docs/archive/README.md`). |
| `docs/archive/agent/FIRST_TEN_MINUTES_WALK.md` | 2026-12-14 | No gate, rule or test reads it. | `docs/README.md` — archive pointer (already listed in `docs/archive/README.md`). |
| `docs/archive/agent/FULL_SWEEP_PHASES.md` | 2026-12-14 | Rules name it as merged source (`docs/agent/rules/FULL_SWEEP_RUNBOOK.md`, `docs/agent/rules/SWEEP_RULED_OUT_AND_PHASES.md`); no gate or test. | `docs/README.md` — archive pointer (already listed in `docs/archive/README.md`). |
| `docs/archive/agent/HEAVY_USE_EDGES.md` | 2026-12-14 | No gate, rule or test reads it. | `docs/README.md` — archive pointer (already listed in `docs/archive/README.md`). |
| `docs/archive/agent/KEEPER_WALK_2026-12-13.md` | 2026-12-14 | No gate, rule or test reads it. | `docs/README.md` — archive pointer (already listed in `docs/archive/README.md`). |
| `docs/archive/agent/MERGE_INTEGRITY.md` | 2026-12-14 | Rule carries its merged body (`docs/agent/rules/LANDING.md` part 3) and names it; no gate or test reads the archived file. | `docs/README.md` — archive pointer (already listed in `docs/archive/README.md`). |
| `docs/archive/agent/MERGE_TRAIN_FACTS.md` | 2026-12-14 | Rule carries its merged body (`docs/agent/rules/LANDING.md` part 2) and names it; no gate or test reads the archived file. | `docs/README.md` — archive pointer (already listed in `docs/archive/README.md`). |
| `docs/archive/agent/PR_REVIEW_27_AND_31.md` | 2026-12-14 | Gate reads it: `verify:human-register` checks two evidence anchors in it; no rule or test. | `docs/README.md` — archive pointer (already listed in `docs/archive/README.md`). |
| `docs/archive/agent/QUEUE_SURVEY.md` | 2026-12-14 | No gate, rule or test reads it (`docs/agent/state/REMAINING_WORK.md` names it in prose). | `docs/README.md` — archive pointer (already listed in `docs/archive/README.md`). |
| `docs/archive/agent/WALK_FIRST_TIME_KEEPER.md` | 2026-12-14 | No gate, rule or test reads it (`docs/agent/reports/WALK_FINDINGS.md` part W2 carries the merged body). | `docs/README.md` — archive pointer (already listed in `docs/archive/README.md`). |
| `docs/archive/aistudio-exports/README.md` | 2026-11-30 | Gate only: `audit:docs` reads every `README.md` for stale citations; no rule or test. | `docs/README.md` — archive pointer; add a `docs/archive/README.md` row. |
| `docs/archive/sweep-ledger-2026-12-04.md` | 2026-12-13 | No gate or rule reads it; test `coldStoreGlossary.test.ts` only asserts archive pages are skipped by the cold-store scan. | `docs/README.md` — archive pointer; add a `docs/archive/README.md` row. |
| `AskKim/buffy` `plans/ai-studio-secrets-setup-guide.md` | 2026-12-05 | Generic word scans only (`verify:naming`, `verify:cold-store`); no gate, rule or test reads it directly. | `docs/README.md` — plan row (or delete if finished). |
| `AskKim/buffy` `plans/v4-engine-prep-set-1-of-5-boundary-hooks.md` | 2026-12-08 | Generic word scans only (`verify:naming`, `verify:cold-store`); no gate, rule or test reads it directly. | `docs/agent/state/REMAINING_WORK.md` — link the five from its existing caveat. |
| `AskKim/buffy` `plans/v4-engine-prep-set-2-of-5-diagnostic-sink-and-event-bus.md` | 2026-12-08 | Generic word scans only (`verify:naming`, `verify:cold-store`); no gate, rule or test reads it directly. | `docs/agent/state/REMAINING_WORK.md` — link the five from its existing caveat. |
| `AskKim/buffy` `plans/v4-engine-prep-set-3-of-5-schema-migrator.md` | 2026-12-08 | Generic word scans only (`verify:naming`, `verify:cold-store`); no gate, rule or test reads it directly. | `docs/agent/state/REMAINING_WORK.md` — link the five from its existing caveat. |
| `AskKim/buffy` `plans/v4-engine-prep-set-4-of-5-content-importer-exporter.md` | 2026-12-08 | Generic word scans only (`verify:naming`, `verify:cold-store`); no gate, rule or test reads it directly. | `docs/agent/state/REMAINING_WORK.md` — link the five from its existing caveat. |
| `AskKim/buffy` `plans/v4-engine-prep-set-5-of-5-route-descriptors.md` | 2026-12-08 | Generic word scans only (`verify:naming`, `verify:cold-store`); no gate, rule or test reads it directly. | `docs/agent/state/REMAINING_WORK.md` — link the five from its existing caveat. |

### Pages named in the memory jogger (16)

These 16 pages are named in `docs/agent/MEMORY_JOGGER.md`: 16 of the 497 checked pages. The jogger also names three Markdown files outside `docs/` (`AGENTS.md`, `GEMINI.md`, `prompts/master_system_prompt.md`) and a placeholder path `todo/<assistant>.md` that is not a repo page.

| Page | What the jogger names it for |
| --- | --- |
| `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md` | Read once after the jogger. |
| `docs/agent/rules/WORKING_TOGETHER.md` | Shared working rules read on every poll. |
| `docs/agent/rules/OFF_HOURS.md` (now `AskKim/buffy` `agent/TOKEN_FREE_WORK.md`) | Off-hours chat rules. |
| `docs/agent/rules/BROWSER_EVIDENCE.md` | Browser screen-walk recipe. |
| `docs/agent/rules/MEMORY_AND_JUDGEMENT.md` | Artifact is scratch; the repo is the record. |
| `docs/agent/team/CHANNEL.md` | Wire and chat-box channel. |
| `docs/agent/rules/LANDING.md` | Landing path. |
| `docs/agent/team/LANDED.md` | Kim gets the tip. |
| `docs/agent/team/DECISIONS.md` | Decisions, fix naming and never claiming verification. |
| `docs/agent/rules/ASSISTANT_ROUND.md` | Vary the shape of briefs. |
| `docs/agent/state/REMAINING_WORK.md` | Queue index. |
| `docs/agent/rules/NIGHTLY_UPKEEP.md` | Nightly upkeep issue. |
| `docs/agent/state/IDLE_WORK.md` | Free-time job list. |
| `docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md` | Lessons from the seat before you. |
| `docs/agent/team/MISC_BRIDGE.md` | `AskKim/Misc` and `AskKim/buffy` pointers. |
| `docs/agent/team/wake/README.md` | Wake-card home. |

### Checks

- `npm run audit:docs -- --check` — PASS
- `npm run verify:agent-doc-links` — PASS
- `git diff --check` — clean
