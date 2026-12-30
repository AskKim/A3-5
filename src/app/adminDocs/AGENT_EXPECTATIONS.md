# Agent expectations

How work is picked up in this repository, and what any agent working here is held to, in plain language. This page is the readable copy: it ships only with the Admin chunk, so hiding the admin module takes it out of what the app requests.

## 1. Where the queue is

`docs/agent/state/REMAINING_WORK.md` is the queue. Open work is `[TODO]` rows in YAML plans under `AskKim/staging` `plans/`; this page lists each plan's next action, files and what done means. Plan and claim counts are not kept here.

Open work is `[TODO]` rows in YAML plans under `AskKim/staging` `plans/`; a row is taken by writing a claim file in that repo's `claims/`. The retired `npm run plans:index -- --write` and `npm run verify:remaining-work` have no replacement. Queue: `docs/agent/state/REMAINING_WORK.md`. Claim and land: `docs/user-terms/LANDING.md`. Plan file wins on disagreement.

## 2. How to pick up an order

1. **Claim it.** Write a claim file in `AskKim/staging` `claims/`. The retired `npm run plans:claim -- claim --plan workorder-<topic> --mine <label>` is gone. If another chat holds a live claim, take a different plan.
2. **Read the heartbeat.** The claim file records when the holder last touched it. `touch` it on each later run so the claim stays live.
3. **Leave a live claim alone for eight hours.** A claim whose heartbeat is older than eight hours is scored free by the gate, and `claim` then adopts it.
4. **Take one over only if it is older than an hour and `origin/main` has no newer reclaim for that plan.** Then `claim` adopts it and names the claim it replaced. Anything newer belongs to the chat that wrote it.

## 3. The steps, in order

| Command | What it does |
| --- | --- |
| `npm run rules:load` | Hashes the five startup rule files (`prompts/master_system_prompt.md`, `docs/user-terms/USER_TERMS.md`, `docs/user-terms/HOUSEKEEPING.md`, `docs/agent/rules/GUARDRAILS.md` and `docs/agent/rules/AGENT_READING_MAP.md`) for the session receipt. Run it before reading code. Before queuing, read `docs/user-terms/LANDING.md` and run `npm run rules:load -- --landing` for the separate landing receipt. Reporting rules live in `docs/agent/platforms/freebuff.md` (rendered into `FREEBUFF.md`). |
| Claim an order (no command) | Write a claim file in `AskKim/staging` `claims/`. Retired `npm run plans:claim ...` is gone. |
| `npm run verify` | Runs both gate halves. Add `npm run build` when the change touches UI, routes or the bundle. |
| `npm run land` | Puts the commit on a `queue-*` branch. The Merge Train merges it to `main` and runs the gates again. |

## 4. Land, then look

Landing is `npm run land`, never a push to `main`. The train merges the branch, rebuilds the generated files, runs the gates and moves `main` forward itself; a branch that fails is parked as `failed-*` with its commits intact.

Then open the changed screen in a browser with the console open, at 1280 and 390, and read it whole before calling the work done. A green gate is not a look.

## 5. Which repo is live

`AskKim/Pedigree` is the live repo and is off limits: no push, no pull request, no workflow dispatch, no settings change, and never "fix" its site — it is behind on purpose. The repo you work in (`AskKim/A3-5`) has its own Pages site at `/A3-5/`, and that is only our preview.

## 6. What needs the owner

- **A gate that changes direction.** A gate may change direction when the old demand was the defect — but the change needs an owner row and a two-way proof in the same landing, never a quiet edit.
- **The release pin.** Tagging and releasing is the owner's: `v0.1.0-alpha.3` was tagged and published on 2026-12-21 on `AskKim/Pedigree` `release` at `baadeb2`. Never `git tag`, never press **Run workflow**.
- **Owner-only rows.** A `[OWNER]` row in a plan is work only she can do, and the work itself lives in `HUMAN_QUEUE.md` at the repo root (`src/domain/humanAttentionRegister.ts` mirrors it for the app and checks). Read those rows with `npm run owner:queue`, never claim them.

## 7. Two rules that are requirements

Both exist to stop the owner missing something: **how verification is reported**, and **that disagreement is expected**. The binding text is `prompts/master_system_prompt.md` §1 and `AGENTS.md` §1; `PRM-015` and `PRM-016` pin it.

**Verification is one line, not a section:**

```text
Verified: PASS
Verified: FAIL — the one check that failed
```

Never included: the list of gates, the commands, test counts, timings or their order. A number earns its place only when it changes a decision — a budget that moved, coverage that dropped. A check that could not run is a failure line with its reason.

**Pushback is expected, not tolerated.** When a request rests on a wrong premise, weakens a guardrail instead of fixing what it caught, hides a failure, or leaves an obvious hole, say so in one or two sentences: the concern, the evidence (a file, a line, a measurement), and the cheaper alternative. Then build what the owner decides. Silence is not neutrality — agreeing with a flawed request is how a wrong assumption ships.

Neither rule licenses vagueness: reporting stays terse, pushback stays short, and neither overrides a decision once it is made.
