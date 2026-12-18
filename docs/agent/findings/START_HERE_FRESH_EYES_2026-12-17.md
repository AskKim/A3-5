SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Start here fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/rules/START_HERE.md`](../rules/START_HERE.md)
on fresh `origin/main` `c794326ff`. All 59 lines (44 non-blank) were read word for word. Every named
path, command, link, count, table row and named commit was checked against the tree, the `start:here`
script and its test, and the pages this page points to: `START_AS_A_NEW_ASSISTANT.md`,
`AGENT_READING_MAP.md`, `AGENT_EXPECTATIONS.md`, `WORK_ORDER_PROTOCOL.md`, `PLAN_LIFECYCLE.md`,
`LANDING.md` and `NIGHT_RUN_2026-12-13.md` in `AskKim/buffy`. The read did not edit the source page;
no code or copy changed. The follow-up fix is recorded under **Fix status** below.

**Result: 4 breaks.**

| Line | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 5 | **Last-Edited Timestamp:** 2026-12-14. | The page changed in commit `a2fe26cb8` on 2026-12-17 (the night's record moved to `AskKim/buffy` and the two landing links became one `LANDING.md` link), so the date is stale. | Set `Last-Edited Timestamp` to 2026-12-17. |
| 18-19 | The report is state "not advice"; "Every line is read from a file in this repo, so the report is only as stale as the tree. It changes nothing." | The Repo block (branch, this tree, `main`, working tree) is read from git, not a file (`scripts/start-here.ts:84-90`). The gate outcome is measured by running `npm run verify:gates` (`scripts/start-here.ts:58-70`), and that gate half includes `verify:audit-budget -- --build` (`scripts/gates.json`), which builds the all-modules bundle and then the release bundle and leaves `dist/` as the release build (`scripts/verify-audit-budget.ts:12-17`), plus ignored build output. Tracked files do not change. | Say lines come from repo files and git, the gate outcome runs live, and the default run can rebuild `dist/` while tracked files stay unchanged. |
| 29 | The night's record has "the open owner rows with their ids". | `NIGHT_RUN_2026-12-13.md` in `AskKim/buffy` ("Open owner rows") counts 37 rows (10 hard, 27 soft) but lists ids only for the 10 hard rows; the 27 soft rows are not named or given ids. | Say the hard owner rows with their ids (37 open in all). |
| 49-50 | "A source it cannot read stops the command with that path and exit 2; it never prints a zero in its place." | A missing required file stops with its path and exit 2 through `read()` and `fail()` (`scripts/start-here.ts:30-38`). A source that exists but cannot be parsed throws from `main()` with no `try/catch` (empty `gates.json` list, bad JSON, no `## 1.` reading order, no coverage floor, missing budget field), so Node exits 1; a `JSON.parse` error names no path (`scripts/start-here.ts:73-109`, `scripts/lib/start-here.ts:104-190`). The tests assert the throws only, not the exit code. | Say a missing source stops with that path and exit 2, and a malformed source throws and exits 1; or say the command stops with a non-zero exit and the path. |

### Fix status — applied 2026-12-17

All four breaks are fixed in commit `98bd29b00` (follow-up WO on fresh `origin/main` `210ce54f5`).
No break needed a ruling and none is left open. No code or `decisions.json` changed.

| Break | Lines | Status | Commit and change |
| --- | --- | --- | --- |
| 1 | 5 | Fixed | `98bd29b00` — `Last-Edited Timestamp` set to 2026-12-17. |
| 2 | 18-19 | Fixed | `98bd29b00` — lines come from repo files and git, the gate outcome is measured live, and the default run can rebuild `dist/` while tracked files do not change. |
| 3 | 29 | Fixed | `98bd29b00` — the night's record line says the hard owner rows with their ids (37 open in all). |
| 4 | 49-50 | Fixed | `98bd29b00` — a missing source stops with that path and exit 2; a source that exists but cannot be parsed stops with an error and exit 1; it never prints a zero in its place. |

**Left open: none.**

### What matched

- The page is 59 lines (44 non-blank), matching the brief's count.
- Every Markdown link target exists: `./START_AS_A_NEW_ASSISTANT.md`,
  `../../../src/app/adminDocs/AGENT_EXPECTATIONS.md` (resolves to
  `src/app/adminDocs/AGENT_EXPECTATIONS.md`), `./WORK_ORDER_PROTOCOL.md`, `./PLAN_LIFECYCLE.md` and
  `LANDING.md`. `LANDING.md` covers how a landing happens and why a landing merge can drop a file.
- The night's record is named as a plain code path, not a link: `NIGHT_RUN_2026-12-13.md` in
  `AskKim/buffy` (`archive/agent/NIGHT_RUN_2026-12-13.md`). That file exists in `AskKim/buffy` `main`
  and is the record of the run that ended on `main` `034ae1bfc`: landed table with what a keeper
  sees, red-at-rest sections, open owner rows, tools table, guidance and the numbers table (suite,
  coverage, chunks, boot, precache) with commands and trees. The old A3-5 copy moved to
  `AskKim/buffy` in `a2fe26cb8`.
- `npm run start:here` is `tsx scripts/start-here.ts`; `npm run rules:load` is
  `tsx scripts/agent-rules.ts --load` (`package.json:76,84`). `scripts/start-here.ts`,
  `scripts/lib/start-here.ts` and `src/app/__tests__/startHere.test.ts` exist; the test covers the
  lib helpers (parsing, plan arithmetic, loud failures, report text).
- `npm run -s start:here -- --no-gates` on the merged tree (`f4b2491f9`, `main` `c794326ff`) exited 0
  and printed: reading order `AGENTS.md`, `prompts/master_system_prompt.md`, `GEMINI.md` plus
  `npm run rules:load`; branch `docs/start-here-fresh-eyes-2026-12-17`, this tree `f4b2491f9`,
  main `c794326ff`, working tree `clean`; plans 17 plan files, 124 open steps, 0 claimed, 1 quiet,
  16 free; owner rows 61 (10 hard, 51 soft); gates 57 entries, outcome `not run — --no-gates; run
  npm run verify:gates yourself`; coverage 8 areas, lowest lines floor 89% on `src/app/`, last run
  `none`; install keeper 4488 KiB / 132 entries, boot 1213 KiB / 29 chunks, dev preview 4439 KiB /
  131 entries, built dist present. The working tree stayed clean.
- Every row of the sources table matches the script: reading order from
  `docs/agent/rules/AGENT_READING_MAP.md` §1; Repo from git; plans from `docs/plans/*.yaml`,
  `docs/plans/claims/*.json` and `src/domain/planClaims.ts` (quiet window and claim parsing);
  owner rows from `HUMAN_REGISTER_OPEN_ITEMS` in `src/domain/humanAttentionRegister.ts` (line 1056,
  open-only register); gates from `scripts/gates.json` (57 entries) then `npm run verify:gates`
  (`--no-gates` prints the skip notice); coverage floors from `vitest.config.ts` and the report file
  path when present; install numbers from `scripts/chunk-budget.json` and `dist/sw.js`.
- The reading order after the report matches `AGENT_READING_MAP.md` §1: `AGENTS.md`, then
  `prompts/master_system_prompt.md`, then `GEMINI.md`, with `FREEBUFF.md` added for Freebuff; all
  four files exist.
- `src/app/adminDocs/AGENT_EXPECTATIONS.md` covers the queue (section 1), claiming (2), the four
  commands `rules:load`, `plans:claim`, `verify`, `land` (3), landing (4) and what needs the owner (6).
- Commit `034ae1bfc` exists and is an ancestor of `origin/main`.
- `WORK_ORDER_PROTOCOL.md` exists and holds the plan-file rules; `PLAN_LIFECYCLE.md` exists and
  holds the plan-claim lifetimes.

### Notes (not counted as breaks)

- The Repo block's `main` line reads `origin/main`; when that ref is absent it prints
  `no origin/main ref — run git fetch` instead of stopping with exit 2 (`scripts/start-here.ts:87`).
- The coverage block prints only the number of floor areas and the lowest lines floor, not each
  floor; the `last run` line says only whether `coverage/vitest-report.json` exists, not its figures.
- `required()` in `scripts/lib/start-here.ts` is not imported by `scripts/start-here.ts`; the missing
  file guard is `read()`'s existence check.
- Line 3 calls the page "the state of the checkout you are in"; the page itself gives the command
  that prints current state and the dated night's record. The live counts (61 owner rows, 17 plan
  files) come from the command.
- "Add the next night's record beside it" now means in `AskKim/buffy` `archive/agent/`, beside the
  moved record.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `c794326ff`; `docs/agent/rules/START_HERE.md` last changed in
`a2fe26cb8` (2026-12-17) and is 59 lines (44 non-blank). The read started on `69473a9c6` and was
re-read on `c794326ff` after `a2fe26cb8` changed the page. Read-only check; no source page, code,
copy, `TAG_READINESS` or `docs/decisions/decisions.json` edited. The follow-up fix, in `98bd29b00`,
edits only `START_HERE.md` and this findings page.

**Commands run.**

| Command | Result |
| --- | --- |
| `git fetch` and `git rev-parse --short=9 origin/main` | `c794326ff` |
| `git show origin/main:docs/agent/rules/START_HERE.md \| wc -l` / `grep -c .` | 59 lines; 44 non-blank |
| `npm run -s start:here -- --no-gates` | exit 0 on merged tree `f4b2491f9`; output matches the page's list; `git status --short` empty after |
| `node -e` count of `scripts/gates.json` on `origin/main` | 57 entries |
| `git cat-file -t 034ae1bfc` and `git merge-base --is-ancestor 034ae1bfc origin/main` | commit; on `main` |
| `git log -1` on `origin/main -- docs/agent/rules/START_HERE.md` | `a2fe26cb8` 2026-12-17 |
| Raw read of `AskKim/buffy` `archive/agent/NIGHT_RUN_2026-12-13.md` | exists; 37 owner rows with only the 10 hard ids; sections and commands as the page describes |
| Source reads of `scripts/start-here.ts`, `scripts/lib/start-here.ts`, `startHere.test.ts`, `run-gates.ts`, `gates.json`, `chunk-budget.json`, `verify-audit-budget.ts`, `humanAttentionRegister.ts`, `AGENT_EXPECTATIONS.md`, `AGENT_READING_MAP.md`, `LANDING.md`, `WORK_ORDER_PROTOCOL.md`, `PLAN_LIFECYCLE.md` | Results cited above |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-5 | title, audience, `START_AS_A_NEW_ASSISTANT.md` link, Last-Edited date | break at 5 (date says 2026-12-14, last edit `a2fe26cb8` 2026-12-17); link target exists |
| 7-23 | `npm run start:here`, report contents, source claim, "changes nothing", reading order, rerun advice | break at 18-19 (git and live gate run, not only files; default run rebuilds `dist/`); report lines and reading order match with `--no-gates` |
| 25-32 | night's record path in `AskKim/buffy`, commit `034ae1bfc`, contents, numbers with commands | break at 29 (only hard rows carry ids); buffy file exists and matches; commit on `main` |
| 34-47 | script, lib, test, sources table | match; paths, sources, flags and `--no-gates` notice match |
| 49-50 | missing or malformed source behaviour | break (missing file exits 2 with path; malformed source throws and exits 1) |
| 52-59 | after-print reading order, `rules:load`, links to expectations, protocol, lifecycle and landing pages | match; reading order matches; all link targets resolve |

**Could not verify.** Did not run the default `npm run start:here` without `--no-gates`: that runs
the full gates half, including the two builds in `verify:audit-budget -- --build`. Its write effect
is read from `scripts/run-gates.ts`, `scripts/gates.json` and `scripts/verify-audit-budget.ts`. The
malformed-source exit code 1 is read from `main()` having no `try/catch` (Node exits 1 on an
uncaught throw); it was not tested by altering a source. The `AskKim/buffy` copy of the night's
record was read from GitHub raw on `main`, not from a local checkout.

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. No source-page edit, code or copy change.
