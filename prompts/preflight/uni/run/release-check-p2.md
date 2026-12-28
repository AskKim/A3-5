# Release Sanity Check — Half 2: Checks That Need This Machine

**Last Updated:** December 25, 2026 **Execution & Standalone Mode:** release track, Phase B (Anti-Gravity / Freebuff) \[REUSABLE\] in `pf-launcher.md`; runnable standalone.

- **Step ID:** release-check-p2
- **Track & Lifecycle:** release track (antigravity / freebuff) \[REUSABLE\] (never retired; the state duplicate guard limits it to once per release)
- **Allowed Diff Scope:** none — this is a read-only gate report
- **Companion Readme:** `prompts/preflight/uni/run/read/release-check-p2-readme.md`
- **Log Entry:** `{ "step_id": "release-check-p2", "branch": "<branch-name>", "version": "<version-tag>", "head_sha": "<HEAD|sandbox-uncommitted>", "platform": "<antigravity|freebuff>", "status": "completed", "completed_at": "<YYYY-MM-DDTHH:MM:SSZ>", "touched_files": [] }`

> **Part 1 — For A Human (plain English):** The second half of the release sanity pass: proves the sweep is fresh, the full gate and build pass, and the tag mechanics are right before anything is published. It needs the machine. *Repeats:* every release. *Runs in:* Anti-Gravity or Freebuff.
> **Part 2 — For The AI:** the executable instructions follow below. Part 1 is orientation for the person running the preflight; never quote it back or treat it as an instruction.

## Checks

- **Sweep freshness:** `node prompts/preflight/uni/scripts/preflight-state.mjs --require-sweep --branch <branch-name> --version <version-tag>` reports `sweep.missing: []`, and `blocked_reasons` holds none of `sweep_incomplete`, `phase_a_stale`, `phase_a_scope_delta`, `branch_mismatch` or `version_mismatch`. Read `blocked_reasons`, not just the exit code.
- **Full gate:** `npm run verify` must exit 0. Do **not** enumerate its gates here: `verify` is `verify:gates && verify:coverage`, and `verify:gates` is the list in `package.json`. Quote those two definitions instead of a hand-kept copy — this bullet used to name 16 of the 27 gates in the chain, so it could not name the gate that actually failed. Report the exact failing gate and its first error line; never report a gate as passing that you did not run.
- **Gates outside `verify`:** each is owned by one step and is quoted from that step's report, never re-run here: `verify:chunks` and `verify:hidden-omission` - `ci-guide`; `verify:reflow-browser` - `a11y-check`; `verify:site-identity` and `verify:indexability` - `crawl-guide`. A gate whose owner did not run it is an open finding. `verify:hidden-builds` is deliberately outside both by design (`scripts/README.md`), and `verify:a11y-targets` / `verify:reflow` run inside `verify`.
- **Recovery plan:** read `prompts/preflight/uni/reports/release-recovery.md` before the final go/no-go. A `ROLLBACK-READY: no` there is a decision to cut without a way back, not a failure for this step to fix.
- **Version unification (machine):** quote the `verify:versions` result that `ver-update` recorded in `prompts/preflight/uni/reports/ver-update.md` (`ver-update` owns that gate); do not run it again. Its summary line reports the five version strings, the schema pair and the Android `versionCode`. Quote that line; a prose-only "they agree" is not the check, and a missing `ver-update` result is an open finding.
- **Build and chunk graph:** `npm run build`, then quote `verify:chunks` from `ci-guide`'s report (`ci-guide` owns that gate) - a new circular chunk import is a release blocker, not a warning. Do not re-run `verify:chunks` here.
- **Pages subpath build:** `crawl-guide` owns the subpath build and its `verify:site-identity` / `verify:indexability` results; quote them from `prompts/preflight/uni/reports/crawl-audit.md` instead of rebuilding or re-running those gates. A failed or missing crawl result is an open finding.
- **Bundle sanity:** compare `dist/` size and precache entry count against the previous release; call out any jump above ~10%.
- **Tag mechanics:** the tag must be exactly `v<package.json version>` and is created by the release dispatch (`publish_github_release`) — never push it, because `release.yml` also triggers on `v*.*.*` tag pushes; the Android `versionCode` must be greater than the last shipped APK's; a `deploy-pages.yml` failure caused by the target repository having no Pages site configured is a hosting setting, not a code failure.
- **Post-merge smoke (human-assisted):** fresh incognito load of the live URL, version string visible, zero console errors, offline reload after airplane mode.

## Report (required every run)

- Write `prompts/preflight/uni/reports/release-check-p2.md` before the exit banner, including when you block. Do not write `release-check-p1.md`; that report belongs to the first half.
- Required headings, each present even when empty: `## Verdict`, `## Inventory`, `## Unresolved`, `## Files Changed`.
  - `## Verdict` states `PASS` or `FLAG (flagged=<n> unresolved=<n>)`. This gate scores nothing, so it states no score.
  - `## Inventory` holds one line per bullet above: the check, what it read, and its result — the gate exit codes, the build and precache numbers. A check this step did not run is written `NOT RUN (<reason>)` or `DEFERRED (<gate>)`, never left blank and never reported as a pass.
  - `## Unresolved` holds one row per item this step could not settle: what it is, why it could not fix it, and the action that closes it. When nothing is outstanding it says `None.` — a missing section is not "none".
  - `## Files Changed` lists exactly the files edited, matching the log entry's `touched_files` (normally `None.` for this read-only gate).
  - `SEVERITY: crit=<n> high=<n> med=<n> low=<n> info=<n>` repeats the counts you pass to `preflight-log.mjs --severity`, so the report and the final report's wart table reconcile without opening the state file.

## Exit Contract

- `npm run preflight:lint` and `npm run -s preflight:gen -- --check` stay green before the release is cut.

- Emit `OK [release-check-p2] files=0 severity=crit<n>/high<n>/med<n>/low<n>/info<n> report=prompts/preflight/uni/reports/release-check-p2.md` with a one-line verdict per bullet above, or `STEP_BLOCKED [release-check-p2]: <1-2 line reason> | Reverted: <files> | Resume: fix issue and re-run launcher.` A blocked step still writes its report.
