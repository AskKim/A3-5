# Mission Goals

## PART 1 — FOR HUMANS

When this project is handed to an automated judge, the goal has to name a real file and a finish line
the judge can actually see. A vague goal such as "finish the handoff" gives the judge nothing to
check. This page explains why, and gives you a goal template you can paste for a `/mission` run.

## PART 2 — FOR AI / DEVELOPERS

`/mission` hands the goal to a judge model that keeps an agent working until the goal is met. The
judge runs in its own fresh context: it sees the transcript and the tool names, never file contents,
and it never edits or runs anything. So a goal is only useful if its target and its finish line are
visible in what the agent writes and does.

Two consequences shape the template below:

- **"The saved handoff" is not resolvable.** `AskKim/staging/plans/` holds a dozen `handoff-*.yaml` files and
  several are claimed. Name the file, in a command the agent actually runs if possible.
- **"Successfully complete it" is not a finish line.** A handoff's `status:` rows are, together with
  the gates and the landing. A finished handoff is *deleted* in the run that finishes it, so the file
  looking done is never the evidence.

## The template

```text
GOAL — <handoff-topic>

Complete AskKim/staging/plans/<handoff-topic>.yaml. Its goal: line and status: list are the
spec; its open rows are the only work in scope.

STEP 0 — before claiming anything:
  git fetch origin main
  git rev-list --count HEAD..origin/main    # >0 → merge origin/main, run the gates
  git rev-list --count origin/main..HEAD    # >0 → land it first (AGENTS.md §8)
Do not claim while either count is non-zero.

THEN, each run:
1. One top-level block per run. A block closes only when its rows are [DONE],
   npm run verify passes, npm run build succeeds (npm run verify:chunks too if
   imports changed), the commit is pushed, and `git fetch origin main` +
   `git log origin/main --oneline` shows it on main.
2. Never tick [DONE] around a row. If a row is wrong or blocked, write why in
   the row and stop.

SELF-SOLVE — default. Fix anything you can fix yourself without asking: red
gates, failing tests, type errors, build failures, flaky specs, resolvable merge
conflicts. A failing check is the next thing to fix, not a reason to stop.
Stop and tell me only when: a credential is missing; the fix changes scope or
the handoff's goal:; a row's premise is factually wrong; a push would rewrite
another chat's commits; or the repo rules forbid the step (release tags,
release.yml, deploy-pages.yml — never yours to run).

DONE means: every row [DONE] except rows marked boot-locked/by design; verify and
build green on the landed tip; the finished plan file deleted in `AskKim/staging` `plans/`
(ask on the wire; A3-5 cannot write or delete plan files) by that same run; origin/main contains it.
```

## Filling it in

| Placeholder | What goes there |
| --- | --- |
| `<handoff-topic>` | The file stem in `AskKim/staging/plans/`, e.g. `handoff-coverage-ratchet`. Never "the saved handoff". |
| `<label>` | `c` + six hex of the chat id, or a kebab slug (`AskKim/buffy` `plans/claims/README.md`). |
| Effort | 4 or 5. A coverage ratchet, a migration or a test-backfill is mechanical work the setting exists for; a low setting is a common cause of early stops. |

## Why the order is claim last

No plan command runs in A3-5: the plan queue was removed on 2026-12-19. Plans live in `AskKim/staging`
`plans/` as read-only copies, and a chat claims one on the wire before its first edit.

`AGENTS.md` §8 says never claim or start a handoff while this run's work is unlanded. Step 0 exists
to clear that before the claim, and landing is not a handoff step, so doing it before the claim is
allowed.

## What the goal cannot fix

A turn that **errors** stops the mission — the harness does not retry it. Nothing in the goal text
changes that. Start `/mission` again with the same goal; repo state and transcript carry over. A
failing check inside an otherwise successful turn is *not* an errored turn, and the judge will
re-prompt on it, which is the loop the self-solve clause is written for.
