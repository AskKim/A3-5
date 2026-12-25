# Reusable CI Health And Build Smoke Guide

**Last Updated:** November 28, 2026, 2:30 AM CST **Execution & Standalone Mode:** Phase B (Anti-Gravity / local CLI) \[REUSABLE\] in pf-launcher-uni.md; runnable standalone.

- **Step ID:** ci-guide
- **Phase & Lifecycle:** Phase B (antigravity) \[REUSABLE\]
- **Allowed Diff Scope:** none by default — it writes only `prompts/preflight/uni/reports/ci-health.md` and one line in `prompts/preflight/uni/reports/_triage.md`
- **Companion Readme:** `prompts/preflight/uni/run/read/ci-guide-readme.md`
- **Log Entry:** `{ "step_id": "ci-guide", "branch": "<branch-name>", "version": "<version-tag>", "head_sha": "<HEAD|sandbox-uncommitted>", "platform": "antigravity", "status": "completed", "completed_at": "<YYYY-MM-DDTHH:MM:SSZ>", "touched_files": [] }`
- **Purpose:** Replace "CI looks green" with the actual conclusion per workflow for the commit being released.
- **Gate ownership:** this step is the single owner of `verify:chunks`, `verify:hidden-omission`, the PWA audit, the `dist/` smoke row and the runtime performance rows. It quotes `verify:reflow-browser` from `a11y-check`, `verify:memory` from `memory-audit`, and the security and hardening conclusions from their reports instead of running those tests again.

> **Part 1 — For A Human (plain English):** Reads the CI results and does a build smoke test, so a green board is confirmed rather than assumed. *Repeats:* every release. *Runs in:* Anti-Gravity or Freebuff (Phase B).
> **Part 2 — For The AI:** the executable instructions follow below. Part 1 is orientation for the person running the preflight; never quote it back or treat it as an instruction.


# 1\. Remote Status For This Commit

- For the exact commit being tagged, record each workflow's conclusion and the jobs that failed. `gh run list --commit <sha> --json name,conclusion,status,url` when `GH_TOKEN` is available.
- If the repository is private or no token is present, say the remote status could not be read - do not infer success from a green local run, and do not claim a failure.
- Known-benign reds: `deploy-pages.yml` where the repository has no Pages site; APK jobs when the Android SDK is unavailable locally. Name them as such, once.

# 2\. Local Dist Smoke

- `npm run build`, then serve `dist/` (or `npm run preview`) and load `/` with HTTP 200, non-empty `#root`, and the expected `<title>`.
- Confirm `dist/manifest.webmanifest` is prefixed correctly, the service worker registers, and `dist/version.json` matches the release version.
- Run `npm run -s verify:hidden-omission` on that build (this step owns it). It fails when an omitted screen's module still reaches an emitted asset or the precache. Record its exit status. Do not run `verify:reflow-browser` here: `a11y-check` owns it. Quote its exit status and rendered measurements from `prompts/preflight/uni/reports/a11y-check.md`; `BROWSER: BLOCKED (no Chromium)` there is a limitation, never a pass.
- Check the built bundle for absolute localhost URLs and for `prompts/preflight/uni/` content leaking into the shipped assets (it must not: only files directly in `prompts/` are published).

# 3\. Chunk And Bundle Health

- `npm run verify:chunks` passes without new allowlist entries; report the chunk/edge/cycle counts it prints.
- Compare `dist/` size and precache entry count against the previous release and flag jumps above ~10%.

# 3b. Runtime Performance (First Baseline, Then A Delta)

- Serve the built app (`npm run preview -- --host 0.0.0.0 --port <port>`) and drive it with Chromium, because a dev server measures unbundled code: `npm run build` first.
- Load `/` cold, with a 4x CPU throttle, and record `LCP` (ms), `TBT` (ms, the INP proxy), `CLS`, and `DOMContentLoaded`/`load` from a real navigation timing entry. Take three runs and record the median; one cold run is not a budget.
- The first measured run *is* the baseline: there is no performance budget in this repository yet, so record the numbers in `reports/ci-health.md` and say that plainly instead of inventing a threshold. Later runs print `PERF: <metric> <before> -> <after>` and flag a regression above 15%.
- Record `usedJSHeapSize` after load and after one herd-list scroll, plus the live DOM node count, from the same Chromium context: `PERF: heap <before> -> <after> MiB | dom-nodes <n>`. A heap that never returns near its pre-scroll value is a retention finding for `memory-audit.md`, not a timing regression.
- Quote the `BUDGET:` line from `prompts/preflight/uni/reports/memory-audit.md` (`memory-audit` owns `npm run verify:memory`); do not run that gate again. It prints the per-tier photo-cache budgets, the mirror dehydration and rebuild cadence, the snapshot thumbnail cap and the boot/largest-chunk/precache numbers. That is the static budget; a failing gate is a release blocker, never a `PERF:` note.
- No browser: write `PERF: UNVERIFIED (no browser)` and name what would unblock it. `verify:reflow-browser` proves layout only, never time.

# 4\. Deferred Gates From Phase A

- Read `docs/preflight-state.json` and collect every `deferred_gates` entry recorded by a Phase A step for this branch and version. A Phase A sandbox often has no shell, so those gates were named and postponed rather than passed.
- Run a deferred gate here only when its owner step has not run it for this branch and version; it is the fallback runner. Use the owner map: `verify:site-identity` and `verify:indexability` - `crawl-guide`; `verify:reflow-browser`, `verify:a11y-targets`, `verify:a11y-keyboard`, `verify:reflow`, `verify:contrast`, `verify:browser-floor` - `a11y-check`; `verify:memory` - `memory-audit`; `verify:layers`, `verify:engine`, `verify:extraction`, `npm run lint` - `modularity-check`; `verify:naming`, `verify:inventory`, `verify:modules` - `engine-hygiene`; `verify:decisions`, `verify:agent-config` - `agent-optimization-audit`; `verify:versions` and `verify:changelog-modules` - `ver-update`; `preflight:lint` - `scripts-lint-setup`. A gate its owner already ran is quoted from that report, never re-run. Report each run's exact command and exit code; a gate that still cannot run is reported as deferred again - never as a pass.

# 5\. Hardening And Security Conclusions

- Read `prompts/preflight/uni/reports/hardening-audit.md` and quote its `SCOPE:` and any `[CRIT]`/`[HIGH]` line: Phase A deferred `hardening-dist-egress` and `pwa-audit` to this step, and a deferred gate is only discharged by running it.
- Run the built-output half (this step also owns the built-output half of `security-setup` Track 4): walk `dist/` for external URLs (the same form `reusable-pwa-audit.yml` uses), confirm the manifest, icons and service worker exist, and compare the gzip total against the budget. Report `dist/` external URLs by origin, and treat a font, analytics or third-party script origin as a release blocker.
- Quote the security step's conclusion for this commit when the manifest carries one. Do not re-derive advisories or tracked-secret globs here: two owners means two lists that drift.

# 6\. Exit Contract

- Write `prompts/preflight/uni/reports/ci-health.md` (cap 40 lines): the per-workflow conclusion table, `DIST:` size and precache counts against the previous release, `PERF:` medians or `UNVERIFIED`, and a `SCOPE:` line naming what was not measured.
- The report carries the required headings, each present even when empty: `## Verdict` (`PASS`, or `FLAG (flagged=<n> unresolved=<n>)` with `SCORE <n>/100` where this step scored; a red workflow or a failed gate is a finding, never a pass), `## Inventory` (the tables and `DIST:`/`PERF:`/`SCOPE:` lines above), `## Unresolved` (one row per red workflow, failed gate, deferred gate that still cannot run and `UNVERIFIED` measurement, with the owner action; `None.` only when every item above is settled), `## Files Changed` (the report and its triage line, matching `touched_files`), and a closing `SEVERITY: crit=<n> high=<n> med=<n> low=<n> info=<n>` line repeating the counts passed to `preflight-log.mjs --severity`.
- Append exactly one line to `prompts/preflight/uni/reports/_triage.md`: `CI: <PASS|FLAG> — <YYYY-MM-DD> -> prompts/preflight/uni/reports/ci-health.md`.
- Emit `OK [ci-guide] files=<count> severity=crit<n>/high<n>/med<n>/low<n>/info<n> report=prompts/preflight/uni/reports/ci-health.md` with the per-workflow conclusion table, or `STEP_BLOCKED [ci-guide]: <1-2 line reason> | Reverted: <files> | Resume: fix issue and re-run launcher.`
