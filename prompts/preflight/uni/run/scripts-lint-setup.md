# One-Time Preflight Script Verification

**Last Updated:** November 28, 2026, 2:30 AM CST **Execution & Standalone Mode:** Phase B (Anti-Gravity / local CLI) \[FIRST-TIME-SINGLE-USE\] in pf-launcher-uni.md; can also be read and run standalone.

- **Step ID:** scripts-lint-setup
- **Phase & Lifecycle:** Phase B (antigravity) \[FIRST-TIME-SINGLE-USE\] (retires via AGENT\_SKIP\_LINE)
- **Allowed Diff Scope:** none - verification only
- **Companion Readme:** `prompts/preflight/uni/run/read/scripts-lint-setup-readme.md`
- **Log Entry:** `{ "step_id": "scripts-lint-setup", "branch": "<branch-name>", "version": "<version-tag>", "head_sha": "<HEAD|sandbox-uncommitted>", "platform": "antigravity", "status": "completed", "completed_at": "<YYYY-MM-DDTHH:MM:SSZ>", "touched_files": [] }`
- **Purpose:** Prove the launcher's own tooling is complete before trusting any step it schedules.

> **Part 1 — For A Human (plain English):** Confirms the preflight helper scripts themselves run correctly on this machine, before you rely on them. *Repeats:* once, then it ticks itself off and never runs again. *Runs in:* Anti-Gravity or Freebuff (Phase B).
> **Part 2 — For The AI:** the executable instructions follow below. Part 1 is orientation for the person running the preflight; never quote it back or treat it as an instruction.


# 0\. Check First (never assume a cold start)

- List `prompts/preflight/uni/scripts/` and the manifest before checking anything.
- **Already done** — every named script exists, `node --check` parses each one, and `preflight:lint` prints `PREFLIGHT_LINT_OK` as you read this: report that, change nothing.
- **Not applicable** — this copy carries no launcher scripts (`prompts/preflight/uni/scripts/` absent): nothing to verify.
- **Done** — not reachable here: the step writes no file, so a passing check is `Already done` and a failing one is `STEP_BLOCKED`, never `Done`.


# 1\. Script Inventory

- Every script the launcher names must exist in `prompts/preflight/uni/scripts/`: `preflight-run-context.mjs`, `preflight-state.mjs`, `preflight-log.mjs`, `preflight-rollback.mjs`, `preflight-lint.mjs`, `preflight-reset.mjs`, plus `gen-preflight.mjs`.
- Each must start on line 1 with `#!/usr/bin/env node` and parse: `node --check <file>` for every one.

# 2\. Step Inventory

- For every entry in `prompts/preflight/uni/manifest/preflight.manifest.json`, the referenced prompt file must exist under `prompts/preflight/uni/run/` and have its `*-readme.md` mate in `prompts/preflight/uni/run/read/`.
- Run `npm run -s preflight:lint` (and `-- --check-prefix`) and require `PREFLIGHT_LINT_OK`. A silent skip is a failure: if `run/read/` or `templates/pf-launcher-uni-clean.md` is missing, the linter checks nothing while still printing OK - report that as `STEP_BLOCKED`.

# 3\. Config Sanity

- `prompts/preflight/uni/preflight.config.json` must carry real values for `repo_url`, `live_url`, `subpath`, `dev_branch`, and `release_branch`; a `<placeholder>` left in it blocks the run at step 1 of the launcher.
- `stale_hours` must be present and sane (default 24), and `phase_a_scope_paths` must still cover `src/`, `public/`, `index.html`, `package.json`, `manifest*`.

# 4\. Findings Report (required every run)

- Write `prompts/preflight/uni/reports/scripts-lint.md` before the exit banner, including when you block; it is a completion record, not an audit.
- Headings, present even when empty: `## Verdict` (first word `Done`, `Already done` or `Not applicable`, then `PASS`, or `FLAG (flagged=<n> unresolved=<n>)` when a script is missing or a mate readme is absent), `## Inventory` (each script with its `node --check` result, each manifest step with prompt and readme presence, the linter and prefix-linter verdicts, the config keys checked), `## Unresolved` (`None.` or one row per gap with the owner action), `## Files Changed` (`None.` — this step writes no repository file).
- Close with `SEVERITY: crit=<n> high=<n> med=<n> low=<n> info=<n>`, the same counts you pass to `preflight-log.mjs --severity`.

# 5\. Exit Contract

- Emit `OK [scripts-lint-setup] verdict=<Done|Already done|Not applicable> files=<count> report=prompts/preflight/uni/reports/scripts-lint.md` or `STEP_BLOCKED [scripts-lint-setup]: <1-2 line reason> | Reverted: <files> | Resume: fix issue and re-run launcher.`
