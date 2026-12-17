SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Start page fresh-eyes read — 2026-12-16

**Last-Edited Timestamp:** 2026-12-16

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/rules/START_AS_A_NEW_ASSISTANT.md`](../rules/START_AS_A_NEW_ASSISTANT.md) on fresh `origin/main` `c62346436`. All 151 lines were read word for word and each path, command and rule was checked against the tree. The starter page was not edited; no code, copy, `TAG_READINESS` or verdict changed.

**Result: 6 breaks in the starter page and 1 stale cited rule page.** The line 114 row is the stale cited rule page; the other six rows are breaks in the starter page. Each row names the line and a one-sentence fix.

**Follow-up (2026-12-17):** the six starter-page breaks and the stale `RECAP.md` rule are fixed in `96656ccb7`; the read above is kept as written.

| Line | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 84 | "Bea, Bo and Casey are Kim's senior coding team." | `docs/agent/team/README.md` § *The ladder* says Bea is senior, Bo has less time in the code base, and Casey is junior with the least; `START_FAST.md` names Bea's final authority and Casey's queue work. | Align the sentence with the ladder, or say "the three coding assistants" and leave rank to `team/README.md`. |
| 87-88 | "Push back once, with evidence, then follow her call." | `docs/agent/team/README.md` § *The two-round rule on pushback (2026-12-14)* says the rule is not "say it once, then follow the call" at every size: a second round is wanted when the thing could break something or a central tenet; `START_FAST.md` lines 39-41 carries it. | Add the second-round exception and cite `team/README.md`, as `START_FAST.md` does. |
| 114 | The recap is "in the shape of `team/RECAP_TEMPLATE.md`" and the rule is in `rules/RECAP.md`. | `docs/agent/team/RECAP_TEMPLATE.md` has nine sections (1-9, including 8 Timer and watcher check and 9 Where I was cold) and says "The nine sections below are the whole shape. Do not add a tenth."; `docs/agent/rules/RECAP.md` still says "seven sections ... no eighth" (lines 11-12, 25-27), and `team/README.md` line 28, `docs/README.md` line 302 and `docs/agent/README.md` line 154 also say seven. | Update `RECAP.md` and the index rows to nine sections, or point the starter line at the template as the shape source. |
| 126 | "The page names Bea's log at `docs/agent/LESSONS_BEA_2026-12-13.md`, but that file is not in the repo tree." | The archived log header (`docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md` lines 8-9) names Bea's log as `LESSONS_BEA_2026-12-13.md` (not in the repo tree), with no `docs/agent/` prefix; the file is absent as the line says. | Drop the `docs/agent/` prefix or say the old path is gone. |
| 131 | "A claim is three commands. `npm run plans:claim -- claim` before you start, `touch` on every later run ..., and `release` when you finish." | Bare `npm run plans:claim -- claim` exits 1 with `[plans:claim] claim needs --plan <plan-name>, e.g. workorder-<topic>`; `docs/agent/rules/PLAN_LIFECYCLE.md` gives the full form `npm run plans:claim -- claim|touch|release --plan workorder-<topic> --mine <label>`. | Name the full command form with `--plan` and `--mine`, or point to `PLAN_LIFECYCLE.md`'s command line. |
| 137, 139 | "Land with `npm run land`, one branch at a time" and "commit and land again". | `docs/agent/rules/LANDING.md` Part 2 says a cloud chat shell has no GitHub credentials, so `npm run land` cannot push its branch and the train never sees it: push the `queue-*` branch through the connected GitHub push and the train lands it. | Add the cloud-chat path (push the `queue-*` branch through the connected GitHub tool) or point to `LANDING.md`'s note. |
| 141 | "Append with `npm run wire:append` or `npm run ask:append` in your own file", with only `--author chats --chat "<label>"` shown. | Bare `npm run wire:append` and `npm run ask:append` exit 1 with usage; `wire:append` needs `--author <author> "did" "claim" "waits"` and `ask:append` needs `--author <author> --question "…"` (or `--answer ...`). | Show the full forms or point to `WIRE_HOWTO.md` and `ASK.md`, which are already in the reading list. |

**Fix status (2026-12-17).** All six starter-page breaks and the stale cited rule page are fixed in `96656ccb7`:

- Line 84 — fixed in `96656ccb7` (the sentence now gives the ladder from `team/README.md`).
- Lines 87-88 — fixed in `96656ccb7` (the second-round exception and `team/README.md` link added).
- Line 114 — fixed in `96656ccb7` (`RECAP.md` and the three index rows now say nine sections and no tenth).
- Line 126 — fixed in `96656ccb7` (the `docs/agent/` prefix is dropped).
- Line 131 — fixed in `96656ccb7` (the full `plans:claim` form with `--plan` and `--mine`).
- Lines 137, 139 — fixed in `96656ccb7` (line 137 adds the cloud-chat push path and `LANDING.md` Part 2 link; line 139's "land again" follows it).
- Line 141 — fixed in `96656ccb7` (the full `wire:append` and `ask:append` forms, with the answer form in `ASK.md`).

### What matched

- All named paths exist, except the two the page itself says are absent: `docs/agent/LESSONS_BEA_2026-12-13.md` and `scripts/hidden-boot-allowlist.json`.
- All named commands exist. `npm run rules:load`, its fallback `npx tsx scripts/agent-rules.ts --load`, `npm run start:here`, `npm run verify:human-register`, `npm run land -- --dry-run`, and the memory-map commands match their lines; the claim, land-in-cloud and append forms are the breaks above.
- The reading list (lines 99-112) matches the tree: `AGENT_READING_MAP.md`, `ASSISTANT_ROUND.md`, `team/README.md`, `STATE_OF_PLAY.md`, `OWNERSHIP.md`, `DECISIONS.md`, `wire/INDEX.md`, `WIRE_HOWTO.md`, `WIRE.md` (signpost), `ASK.md`, `ask/INDEX.md`, `CHANNEL.md`, `RULINGS_2026-12-13.md` (the only rulings page), `CROSS_TALK_FINDINGS.md` and `LANDED.md` all exist and still hold what the lines say.
- The poll list, wake-card shape (`TEMPLATE.md`, three single-line fields, `verify:wake-cards`), the seven wire authors (`bea`, `bo`, `terry`, `jamie`, `frank`, `casey`, `chats`) and six ask people, the `failed-*` cleanup rule (including the two protected branches and the grace period), the hidden-boot allowlist rule, the docs halves/`docs/README.md` row rule, the floor-row rule, the decision-row fields and the human-register `hard`/`soft` tiers match the tree.
- The external pages the page names exist and match: `AskKim/Misc` `logs/README.md` and `todo/README.md`, and `AskKim/buffy` (read via raw GitHub; `agent/IDLE_WORK_SHAPES.md` was read). The `AskKim/Misc` `logs/` and `todo/` rules match the starter page.
- The memory block (lines 116-124) matches `MEMORY_MAP.md`, `memory-map/README.md`, `RESTORE_RETAINERS.md` and the five commands in `memory-map/README.md`.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `c623464364d8fe5efe105d589749d3be91ca9a43` (`c62346436`). The checks ran at `11fff66a4`; the branch was rebased onto `c62346436` before landing. `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md` is 151 lines and unchanged from `13d1efe64` through `c62346436`; between `11fff66a4` and `c62346436` only `docs/README.md` (one row) and a new findings page changed, and between `13d1efe64` and `11fff66a4` the only cited pages changed were `docs/agent/rules/AGENT_READING_MAP.md` and `docs/agent/team/wire/INDEX.md` (size/index lines, no claim change). Read-only on the starter page; docs only.

**Commands run.**

| Command | Result |
| --- | --- |
| `npm run rules:load` | PASS; receipt written to `/tmp/pf-rules-receipt.*.json` |
| `npx tsx scripts/agent-rules.ts --load` | PASS; same receipt |
| `npm run start:here -- --no-gates` | exit 0; printed branch, tree, plans, owner rows, gates, coverage and install budget |
| `npm run plans:claim -- claim` | exit 1: `[plans:claim] claim needs --plan <plan-name>, e.g. workorder-<topic>` |
| `npm run wire:append` | exit 1: usage line with `--author <bea|bo|terry|jamie|frank|casey|chats> [--chat "<label>"] "what I did" "what I claim" "what waits on whom"` |
| `npm run ask:append` | exit 1: usage lines with `--author <...> --question "your question"` and the answer form |
| `npm run land -- --dry-run` | exit 0: would push `HEAD` to `refs/heads/queue-<ms>-<sha>` and poll; `LANDING.md` Part 2 notes the cloud-chat credential limit |
| `npm run verify:human-register` | PASS — 61 open rows across 5 sections (10 hard, 51 soft), 93 evidence anchors, 3 tracked plans, 9 workflow-read names |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-10 | SPDX, title, `START_HERE.md`, `npm run start:here`, `START_FAST.md` | match |
| 12-68 | two duties, public cleaning, private repo, `AskKim/Misc` staging, `AskKim/buffy`, recovery logs, scratch pads | match |
| 70-74 | app, people, wire/ask/channel/memory-map pointers | match |
| 76-89 | how we work together | breaks at 84 and 87-88 |
| 91-97 | `rules:load` and fallback, hour marker, poll list, wake card, `WORKING_TOGETHER.md` | match |
| 99-112 | reading order 1-12 | match |
| 114 | recap rule | cited `RECAP.md` stale against the template |
| 116-124 | memory block and app pages | match |
| 126 | lessons log | path attribution break |
| 128-134 | five things a new agent gets wrong | match |
| 136-147 | hard rules | breaks at 137/139 and 141; rest match |
| 149 | numbers and hidden-boot allowlist | match |
| 151 | stuck pointer | match |

**Related stale text outside the starter page (fixed in `96656ccb7`).** `docs/agent/rules/RECAP.md` lines 11-12 and 25-27 said seven sections and no eighth; `docs/agent/team/README.md` line 28, `docs/README.md` line 304 and `docs/agent/README.md` line 154 said seven sections; `docs/agent/team/RECAP_TEMPLATE.md` has nine sections and says nine. All now say nine sections and no tenth. This is the mismatch tied to line 114.

**Checks for this findings page.** `npm run audit:docs`, `npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results are in the landing report. Follow-up checks on `96656ccb7`: `npm run audit:docs -- --check`, `npm run verify:agent-doc-links` and `git diff --check` passed. No code, copy, `TAG_READINESS` or verdict changed.
