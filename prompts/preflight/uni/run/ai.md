# One-Time Environment Baseline

**Last Updated:** November 28, 2026, 2:30 AM CST **Execution & Standalone Mode:** Phase B (Anti-Gravity / local CLI) \[FIRST-TIME-SINGLE-USE\] in pf-launcher-uni.md; can also be read and run standalone.

- **Step ID:** ai-baseline
- **Phase & Lifecycle:** Phase B (antigravity / freebuff) \[FIRST-TIME-SINGLE-USE\]; moved out of Phase A because it runs `npm ci`, `tsc`, and a dev-server probe
- **Allowed Diff Scope:** none - environment verification, `docs/preflight-state.json` logging only
- **Companion Readme:** `prompts/preflight/uni/run/read/ai-readme.md`
- **Log Entry:** `{ "step_id": "ai-baseline", "branch": "<branch-name>", "version": "<version-tag>", "head_sha": "<HEAD|sandbox-uncommitted>", "platform": "antigravity", "status": "completed", "completed_at": "<YYYY-MM-DDTHH:MM:SSZ>", "touched_files": [] }`
- **Purpose:** Establish once what the AI Studio sandbox can and cannot do, so later steps route correctly instead of guessing.

> **Part 1 — For A Human (plain English):** Records what this machine can actually do - which tools are installed and which are missing - so later steps know what can be verified here and what must wait for CI. *Repeats:* once, then it ticks itself off and never runs again. *Runs in:* Anti-Gravity or Freebuff (Phase B).
> **Part 2 — For The AI:** the executable instructions follow below. Part 1 is orientation for the person running the preflight; never quote it back or treat it as an instruction.


# 0\. Check First (never assume a cold start)

- Declare which runner you are, then read `docs/preflight-state.json` before probing anything.
- **Already done** — the state file already carries this runner's platform classification and `npm --version` / `node --version` still answer: confirm both, change nothing.
- **Not applicable** — the runner has no shell (a Phase A sandbox): the environment cannot be measured there, so the step waits for Phase B and writes nothing.
- **Done** — the classification was written and the checks in §2 ran against the current machine.


# 1\. Platform Classification

- Record which runner you are (`ai-studio`, `antigravity` or `freebuff`) and whether local Git CLI, Node, and `npm` are actually available. The runner identity is a declaration; the shell check is the observable that decides whether this step's checks can run at all. Write both to `docs/preflight-state.json`; never re-detect mid-run.

# 2\. Baseline Checks (read-only)

- `npm --version` and `node --version` answer; if `node_modules/` is missing, run `npm ci` and note the exit status.
- `npm run -s preflight:lint` prints `PREFLIGHT_LINT_OK`. The linter is owned by `scripts-lint-setup`; this baseline only records the output it observes here, and later steps quote that step's result.
- Do not run `npm run -s lint` (`tsc --noEmit`) here: `modularity-check` owns that gate. Quote its reported exit status; when it has not run for this branch and version, record the typecheck as `NOT RUN` rather than running it again.
- Confirm `.env.example` exists and still says no required environment variables; there is no backend and no required secret.
- Confirm `/import/` and `/old/` are unreachable: the dev server returns 403 for both paths, and no `src/` file imports them.

# 3\. Recording

- Update `docs/preflight-state.json` with the platform classification and clear `last_error`. Do not edit application code in this step; if a check fails, log the exact command and the first failure line.

# 4\. Findings Report (required every run)

- Write `prompts/preflight/uni/reports/ai-baseline.md` before the exit banner, including when you block; it is a completion record, not an audit.
- Headings, present even when empty: `## Verdict` (first word `Done`, `Already done` or `Not applicable`, then `PASS`, or `FLAG (flagged=<n> unresolved=<n>)` when a baseline check failed), `## Inventory` (runner identity, the shell observables — git, node, npm — `npm ci` status, `preflight:lint`, `lint`, `.env.example`, and the `/import/` + `/old/` 403 probes), `## Unresolved` (`None.` or one row per failing check with the exact command, first failure line and owner action), `## Files Changed` (the state file only, matching `touched_files`).
- Close with `SEVERITY: crit=<n> high=<n> med=<n> low=<n> info=<n>`, the same counts you pass to `preflight-log.mjs --severity`.

# 5\. Exit Contract

- Emit `OK [ai-baseline] verdict=<Done|Already done|Not applicable> files=0 report=prompts/preflight/uni/reports/ai-baseline.md` plus a one-line environment summary, or `STEP_BLOCKED [ai-baseline]: <1-2 line reason> | Reverted: <files> | Resume: fix issue and re-run launcher.`
