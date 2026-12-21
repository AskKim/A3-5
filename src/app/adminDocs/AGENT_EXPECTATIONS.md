# Agent expectations

How work is picked up in this repository, and what any agent working here is held to, in plain language. This page is the readable copy: it ships only with the Admin chunk, so hiding the admin module takes it out of what the app requests.

## 1. Where the queue is

`docs/agent/state/REMAINING_WORK.md` is the queue. It counts every open plan file in `docs/plans/`, every open row inside them, how many plans are claimed, how many claims have gone quiet, and it lists each plan with the next action, the files it touches and what done means.

Open work now lives as `[TODO]` rows in the YAML plan files under the `AskKim/staging` repo's `plans/` folder, and a row is taken by writing a claim file through that repo's `claims/` folder. The old `npm run plans:index -- --write` and `npm run verify:remaining-work` commands are retired and have no replacement. The queue and how it is counted live in `docs/agent/state/REMAINING_WORK.md`; how a claim is written and a plan is landed live in `docs/agent/rules/LANDING.md`. Do not hand-edit `REMAINING_WORK.md`. If a row on that page disagrees with its plan file, the plan file wins and the page is the bug.

## 2. How to pick up an order

1. **Claim it.** Write a claim file in the `AskKim/staging` repo's `claims/` folder: one file per claimed plan, named `<plan>.md`, with who, chat, claimed time and heartbeat. The retired `npm run plans:claim -- claim --plan workorder-<topic> --mine <label>` command is gone and has no replacement. A claim is not permission; it only shows who is working on the plan. If another chat already holds a live claim, take a different plan and never wait.
2. **Read the heartbeat.** The claim file records when the holder last touched it. `touch` it on each later run so the claim stays live.
3. **Leave a live claim alone for eight hours.** A claim whose heartbeat is older than eight hours is scored free by the gate, and `claim` then adopts it.
4. **Take one over only if it is older than an hour and `origin/main` has no newer reclaim for that plan.** Then `claim` adopts it and names the claim it replaced. Anything newer belongs to the chat that wrote it.

## 3. The steps, in order

| Command | What it does |
| --- | --- |
| `npm run rules:load` | Loads the three binding rule files and prints the reply shape. Run it before reading code. |
| Claim an order (no command) | Write a claim file in the `AskKim/staging` repo's `claims/` folder (one file per plan). The retired `npm run plans:claim -- claim --plan <name> --mine <label>` is gone and has no replacement. |
| `npm run verify` | Runs both gate halves. Add `npm run build` when the change touches UI, routes or the bundle. |
| `npm run land` | Puts the commit on a `queue-*` branch. The Merge Train merges it to `main` and runs the gates again. |

## 4. Land, then look

Landing is `npm run land`, never a push to `main`. The train merges the branch, rebuilds the generated files, runs the gates and moves `main` forward itself; a branch that fails is parked as `failed-*` with its commits intact.

Then open the changed screen in a browser with the console open, at 1280 and 390, and read it whole before calling the work done. A green gate is not a look.

## 5. Which repo is live

`AskKim/Pedigree` is the live repo and is off limits: no push, no pull request, no workflow dispatch, no settings change, and never "fix" its site — it is behind on purpose. The repo you work in (`AskKim/A3-5`) has its own Pages site at `/A3-5/`, and that is only our preview.

## 6. What needs the owner

- **A gate that changes direction.** A gate may change direction when the old demand was the defect — but the change needs an owner row and a two-way proof in the same landing, never a quiet edit.
- **The V3 pin.** Tagging and releasing `0.1.0-alpha.3` is hers: never `git tag`, never press **Run workflow**.
- **Owner-only rows.** A `[OWNER]` row in a plan is work only she can do, and the work itself lives in `src/domain/humanAttentionRegister.ts`. Read those rows, never claim them.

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
