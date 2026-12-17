# Start here — a person at a terminal

**For a human at a terminal.** An AI agent reads [`START_AS_A_NEW_ASSISTANT.md`](./START_AS_A_NEW_ASSISTANT.md) for the reading order and the rules; this page is the state of the checkout you are in.

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

Run one command before you touch anything:

```bash
npm run start:here
```

It prints the state of this checkout, not advice about it: the `main` tip and whether your working
tree is clean, how many plans are open and how many are claimed or quiet, how many owner rows still
need Kim, how many gates exist and whether they pass now, the coverage floors, and the install
ceilings. Lines come from files in this repo and from git, and the gate outcome is measured live.
The default run can rebuild `dist/`, but tracked files do not change.

It also prints the reading order, and the one file to read first: `AGENTS.md`.

Run it again whenever you come back after a merge, and before you claim a plan.

## The night's record

`NIGHT_RUN_2026-12-13.md` in `AskKim/buffy` (`archive/agent/NIGHT_RUN_2026-12-13.md`) is the durable account of the run that
ended on `main` `034ae1bfc`: what landed and what it changed for a keeper, what is red at rest and
why, the hard owner rows with their ids (37 open in all), the tools that now exist, the guidance
added that night, and the numbers — suite, coverage, chunks, boot, precache — each with the command
it came from.
Read it before you tighten code or quote a size, and add the next night's record beside it rather
than editing this one.

## PART 2 — FOR AI / DEVELOPERS

`npm run start:here` → `scripts/start-here.ts`; the parsing and the report live in
`scripts/lib/start-here.ts` and are tested by `src/app/__tests__/startHere.test.ts`.

| Line it prints | Read from |
| --- | --- |
| Reading order | `docs/agent/rules/AGENT_READING_MAP.md` §1 |
| Branch, this tree, `main`, working tree | git |
| Plans open / claimed / quiet / free | `docs/plans/*.yaml`, `docs/plans/claims/*.json`, `src/domain/planClaims.ts` |
| Owner rows | `src/domain/humanAttentionRegister.ts` |
| Gate count and outcome | `scripts/gates.json`, then `npm run verify:gates` (`--no-gates` skips it and says so) |
| Coverage floors and last run | `vitest.config.ts`, `coverage/vitest-report.json` when present |
| Install numbers and built `dist/` | `scripts/chunk-budget.json`, `dist/sw.js` |

A missing source stops the command with that path and exit 2. A source that exists but cannot be
parsed stops it with an error and exit 1. It never prints a zero in its place.

**After it prints.** Read `AGENTS.md`, then `prompts/master_system_prompt.md`, then `GEMINI.md` (a
Freebuff session also reads `FREEBUFF.md`), and run `npm run rules:load` once in the session.
[`AGENT_EXPECTATIONS.md`](../../../src/app/adminDocs/AGENT_EXPECTATIONS.md) is the one-page how-to for
picking up work — queue, claim, the four commands, landing, and what needs the owner.
[`WORK_ORDER_PROTOCOL.md`](./WORK_ORDER_PROTOCOL.md) holds the plan-file rules,
[`PLAN_LIFECYCLE.md`](./PLAN_LIFECYCLE.md) the claim lifetimes,
[`LANDING.md`](LANDING.md) how a landing happens, and why a landing merge can drop a file. Read the one your
task names; this page does not repeat them.
