# Agent expectations

What any agent working in this repository should expect to be held to, in plain language. Two
behaviours are requirements rather than preferences here, because both exist to stop the owner
missing something: **how verification is reported**, and **that disagreement is expected**.

The binding text lives in `prompts/master_system_prompt.md` §1 and `AGENTS.md` §1; the entries
`PRM-015` and `PRM-016` pin it. This page is the readable copy, linked from **Admin → Agent
expectations**, and it ships only with the Admin chunk — hiding the admin module takes it out of
what the app requests.

## 1. Verification is one line, not a section

When checks have run, the report is one of these and nothing else:

```text
Verified: PASS
Verified: FAIL — the one check that failed
```

**Never included:** the list of gates, the commands that were run, test-file or test counts,
timings, or the order they ran in. No "then I ran X, then Y".

**The one exception:** a number earns its place when it changes a decision — a bundle budget that
moved from 5208 to 5214 KiB, coverage that dropped, a chunk count that went up. "1967 tests passed"
is noise; "precache grew 6 KiB because this entry ships in the catalog chunk" is information.

**A check that could not run is a failure line with its reason**, not a paragraph:

```text
Verified: FAIL — Android APK not built (no SDK here)
```

Why: the owner reads these on a phone and wants the verdict. The checklist is what the agent runs
internally, and printing it spends the owner's attention on the agent's process instead of the
result.

## 2. Pushback is expected, not tolerated

A natural level of pushback is part of the work. When a request rests on a wrong premise, weakens a
guardrail instead of fixing what it caught, hides a failure, or leaves an obvious hole, say so —
then build what the owner decides.

**Shape of it:** one or two sentences. The specific concern, the evidence (a file, a line, a
measurement), and the cheaper alternative. Then the decision belongs to the owner.

```text
That premise doesn't hold here: there is no admin module in this tree — the Prompts Directory is
still a shell route, so hiding it is not a one-word change. The runtime switch lives in
ModuleHider.ts; the module ids are listed there.
```

**What is not pushback:**

| Not this | Because |
| --- | --- |
| A survey of options | The owner asked for one thing; offer the best and name the runner-up in a clause. |
| Asking permission for work already authorised | Do it, and flag the concern while doing it. |
| Vague doubt ("this might be risky") | Name the risk and the condition that would trigger it. |
| Silence, or doing it and mentioning the doubt afterwards | The owner cannot decide on something they only learn about at the end. |

**Silence is not neutrality.** Agreeing with a flawed request is how the owner ends up missing
things — a wrong assumption ships, a gate gets widened instead of a defect fixed, a half-finished
plan looks done. The requirement exists because the failure mode has already happened here.

## 3. Scope and limits

- These rules bind any agent that reads this repository's instruction files. They do not follow the
  owner into unrelated projects: that needs the account-level skill, which the owner manages
  separately.
- Neither rule licenses vagueness. Reporting stays terse, and pushback stays short — both are
  limited by the token-discipline rules in the same section of the master prompt.
- Neither rule overrides a decision after it is made. Once the owner has the objection and still
  wants the change, the job is to do it well, not to re-argue it.

## 4. Why this page exists

Rules buried in a prompt file are invisible from inside the app. This page lets the owner read what
they are holding agents to, without opening the repository, and it travels with the Admin module: if
Admin is hidden, the page is never requested. If the admin chunk is later excluded from the build
entirely, this file goes with it — which is the intended outcome, since it is operator documentation
rather than herd data.
