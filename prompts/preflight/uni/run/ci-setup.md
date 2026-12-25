# One-Time CI Pipeline Setup

**Last Updated:** November 28, 2026, 2:30 AM CST **Execution & Standalone Mode:** Phase A (AI Studio) \[FIRST-TIME-SINGLE-USE\] in pf-launcher-uni.md; can also be read and run standalone.

- **Step ID:** ci-setup
- **Phase & Lifecycle:** Phase A (ai-studio / freebuff) \[FIRST-TIME-SINGLE-USE\]; reads workflow YAML and `package.json` only, never runs a workflow
- **Allowed Diff Scope:** `.github/workflows/` only, and only when a real gate gap is confirmed
- **Companion Readme:** `prompts/preflight/uni/run/read/ci-setup-readme.md`
- **Log Entry:** `{ "step_id": "ci-setup", "branch": "<branch-name>", "version": "<version-tag>", "head_sha": "<HEAD|sandbox-uncommitted>", "platform": "ai-studio", "status": "completed", "completed_at": "<YYYY-MM-DDTHH:MM:SSZ>", "touched_files": [] }`
- **Purpose:** Make CI run the same gates the human is told to run locally, once, so "green CI" and "green release" mean the same thing.

> **Part 1 — For A Human (plain English):** Writes the GitHub Actions pipelines that run the checks automatically on every push, so a gate cannot be skipped by forgetting to run it. *Repeats:* once, then it ticks itself off and never runs again. *Runs in:* AI Studio (Phase A).
> **Part 2 — For The AI:** the executable instructions follow below. Part 1 is orientation for the person running the preflight; never quote it back or treat it as an instruction.


# 0\. Check First (never assume a cold start)

- Read `.github/workflows/`, `package.json` and `reports/ci-setup.md` before editing anything.
- **Already done** — every `verify` gate is either wired into `ci.yml` or explained in that report: verify, change nothing.
- **Not applicable** — this repository does not run on GitHub Actions (no `.github/workflows/`): nothing to wire.
- **Done** — a missing gate was wired into a workflow, and the report names it.
- **Deploy facts:** `deploy-pages.yml` can never publish the live repo (its first step fails when `github.repository` is `AskKim/Pedigree`), and the live site is published only by the owner's manual press. This step changes neither script.


# 1\. Workflow Inventory

- List every workflow and what it actually runs. Expect: `ci.yml` (tests, improvements, layers, engine, extraction, lint, build, chunks, subpath build), `guardrails.yml` (workflow YAML, protected folders, isolation, allowlist), `preflight.yml` (preflight lint + manifest + context), `security-audit.yml`, `release.yml` (version alignment, bundle, APK, release), `build-android-apk.yml`, `deploy-pages.yml`.

# 2\. Gate Parity Check

- Compare CI against `npm run verify`. Gates CI currently does not run: `verify:modules`, `verify:android`, `verify:contract`, `verify:coverage`. Decide per gate: wire it into `ci.yml`, or state in the step report why it is safe to leave out. Do not silently drop one.
- `verify:chunks` needs a preceding `npm run build`; keep that order.
- Explain any workflow that cannot succeed in the target repository (for example `deploy-pages.yml` when that repository has no Pages site configured) as a hosting setting, not a code defect, and do not "fix" it by deleting the workflow.
- **Gates CI runs outside `npm run verify`:** `verify:indexability` (after a build), the subpath `verify:site-identity -- --base="/<repo-name>/"` and `verify:reflow-browser` (`ci.yml`, `deploy-pages.yml`) are *not* in the chain, so a parity check framed on `verify` alone cannot see them. Name each gate, its local single owner (`crawl-guide` for the crawl pair, `a11y-check` for reflow, `ci-guide` for `verify:chunks` and `verify:hidden-omission`) and whether it fails or only advises. `verify:hidden-builds` is deliberately outside both by design (`scripts/README.md`) — that is a recorded decision, not drift.
- **The hardening workflows are outside the parity net.** `security-audit.yml`, `repo-ops.yml` (which calls `reusable-security-data.yml`) and `ci-reusable.yml` (which calls `reusable-pwa-audit.yml`, `reusable-schema-guard.yml` and `reusable-roundtrip-test.yml`) are not part of `npm run verify`, so `verify:sweep-parity` never compares them. Name each one, say which gate it duplicates locally (`hardening-check` for PWA egress, `attribution-audit` for licences, `backup-check` for round trips) and whether it fails or only advises. A workflow that only advises is not enforcement: say so plainly.

# 3\. Secrets And Permissions

- Expected optional secrets: `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`. Their absence must degrade to an unsigned APK, never fail the run.
- Confirm no workflow writes `NODE_ENV=production` onto `npm ci` and no secret is echoed.
- `permissions:` stays least-privilege (`contents: write` only for release).

# 4\. Findings Report (required every run)

- Write `prompts/preflight/uni/reports/ci-setup.md` before the exit banner, including when you block; it is a completion record, not an audit.
- Headings, present even when empty: `## Verdict` (first word `Done`, `Already done` or `Not applicable`, then `PASS`, or `FLAG (flagged=<n> unresolved=<n>)` when a gate stays out of CI), `## Inventory` (workflows found, every `verify` gate with wired/left-out and why, the gates outside `verify`, the hardening workflows and whether each fails or only advises), `## Unresolved` (`None.` or one row per missing gate with the owner action), `## Files Changed` (exactly the log entry's `touched_files`).
- Close with `SEVERITY: crit=<n> high=<n> med=<n> low=<n> info=<n>`, the same counts you pass to `preflight-log.mjs --severity`.

# 5\. Exit Contract

- Emit `OK [ci-setup] verdict=<Done|Already done|Not applicable> files=<count> report=prompts/preflight/uni/reports/ci-setup.md` with the parity table, or `STEP_BLOCKED [ci-setup]: <1-2 line reason> | Reverted: <files> | Resume: fix issue and re-run launcher.`
