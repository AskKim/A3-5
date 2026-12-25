# Release Sanity Check (Two Halves: Before The Machine, On The Machine)

**Last Updated:** November 28, 2026, 2:30 AM CST **Execution & Standalone Mode:** the first two steps of `pf-release-uni.md`, run as two halves; each half is runnable standalone.

- **Step IDs:** `release-check-p1` (first half), `release-check-p2` (second half)
- **Track & Lifecycle:** \[REUSABLE\] in the release track - read only the half for the step you were handed, and never read the other half as well
- **Allowed Diff Scope:** none - this is a read-only gate report
- **Companion Readme:** `prompts/preflight/uni/run/read/release-check-readme.md`
- **Log Entry:** `{ "step_id": "<release-check-p1|release-check-p2>", "branch": "<branch-name>", "version": "<version-tag>", "head_sha": "<HEAD|sandbox-uncommitted>", "platform": "<ai-studio|antigravity>", "status": "completed", "completed_at": "<YYYY-MM-DDTHH:MM:SSZ>", "touched_files": [] }`

> **Part 1 — For A Human (plain English):** The release sanity pass: proves the version numbers, notices, docs and build all agree with each other before anything is published. *Repeats:* every release. *Runs in:* either assistant; half 1 needs no shell, half 2 does.
> **Part 2 — For The AI:** the executable instructions follow below. Part 1 is orientation for the person running the preflight; never quote it back or treat it as an instruction.


<!-- RELEASE_CHECK_1_START -->

# Half 1 - Checks That Need No Local Setup (`release-check-p1`)

- **Version alignment (six sites, not five):** `package.json` `version`, `public/version.json` `appVersion`, `CURRENT_APP_VERSION` in `src/domain/upgradeGate.ts`, `versionName` in `android-wrapper/app/build.gradle.kts`, `pedigree.wrapper.versionName` in `android-wrapper/wrapper.properties`, and the Fastlane changelog file. Report the six values verbatim with the file each comes from. The Fastlane filename carries the Android `versionCode` (`changelogs/<n>.txt`), **not** the SemVer string: comparing it with `versionName` fails a correct release. `npm run -s verify:versions` is the machine form of this paragraph and checks those same sites; `ver-update` owns that gate and its recorded result is quoted from `reports/ver-update.md`.
- **Release notes:** `public/version.json` `releaseNotes` describes this release (20-280 chars) and matches what you intend to publish.
- **State:** `docs/preflight-state.json` validates against the schema, `last_error` is `null`, and the branch/version match this run.
- **Scope:** with git available, list `git diff --stat` against the merge base; with no git, list the changed files recorded in `docs/preflight-state.json` `touched_files[]`. Either way confirm every changed file belongs to this release; no scratch files, no `docs/plans/` edits made by the preflight run itself.
- **Hygiene:** `prompts/preflight/uni/run/engine-hygiene.md` Track B is the single list of identity, address, local-path and machine-name rules, including the `package.json` `author` exemption and the synthetic placeholders it allows; this step keeps no copy of them. No `as any` / `@ts-ignore` / `@ts-expect-error` added.
- **Gates:** run `npm run -s verify:contract` only if a shell exists; this step owns that gate. Do not run `npm run -s preflight:lint` here: `scripts-lint-setup` owns the linter. Quote its result from `reports/scripts-lint.md` when present; otherwise record `deferred_gates: ["preflight:lint"]` on the step log entry via `--deferred-gates <gate>` for `scripts-lint-setup`. Anything that needs a build always belongs to the second half.

<!-- RELEASE_CHECK_1_END -->

<!-- RELEASE_CHECK_2_START -->

# Half 2 - Checks That Need This Machine (`release-check-p2`)

- **Sweep freshness:** `node prompts/preflight/uni/scripts/preflight-state.mjs --require-sweep --branch <branch-name> --version <version-tag>` reports `sweep.missing: []`, and `blocked_reasons` holds none of `sweep_incomplete`, `phase_a_stale`, `phase_a_scope_delta`, `branch_mismatch` or `version_mismatch`. Read `blocked_reasons`, not just the exit code.
- **Full gate:** `npm run verify` must exit 0. Do **not** enumerate its gates here: `verify` is `verify:gates && verify:coverage`, and `verify:gates` is the list in `package.json`. Quote those two definitions instead of a hand-kept copy — this bullet used to name 16 of the 27 gates in the chain, so it could not name the gate that actually failed. Report the exact failing gate and its first error line; never report a gate as passing that you did not run.
- **Gates outside `verify`:** each is owned by one step and is quoted from that step's report, never re-run here: `verify:chunks` and `verify:hidden-omission` - `ci-guide`; `verify:reflow-browser` - `a11y-check`; `verify:site-identity` and `verify:indexability` - `crawl-guide`. A gate whose owner did not run it is an open finding. `verify:hidden-builds` is deliberately outside both by design (`scripts/README.md`), and `verify:a11y-targets` / `verify:reflow` run inside `verify`.
- **Recovery plan:** read `prompts/preflight/uni/reports/release-recovery.md` before the final go/no-go. A `ROLLBACK-READY: no` there is an owner decision to cut without a way back, not a failure for this step to fix.
- **Version unification (machine):** quote the `verify:versions` result that `ver-update` recorded in `prompts/preflight/uni/reports/ver-update.md` (`ver-update` owns that gate); do not run it again. Its summary line reports the five version strings, the schema pair and the Android `versionCode`. Quote that line; a prose-only "they agree" is not the check, and a missing `ver-update` result is an open finding.
- **Build and chunk graph:** `npm run build`, then quote `verify:chunks` from `ci-guide`'s report (`ci-guide` owns that gate) - a new circular chunk import is a release blocker, not a warning. Do not re-run `verify:chunks` here.
- **Pages subpath build:** `crawl-guide` owns the subpath build and its `verify:site-identity` / `verify:indexability` results; quote them from `prompts/preflight/uni/reports/crawl-audit.md` instead of rebuilding or re-running those gates. A failed or missing crawl result is an open finding.
- **Bundle sanity:** compare `dist/` size and precache entry count against the previous release; call out any jump above ~10%.
- **Tag mechanics:** the tag must be exactly `v<package.json version>` and is created by the release dispatch (`publish_github_release`) — never push it, because `release.yml` also triggers on `v*.*.*` tag pushes; the Android `versionCode` must be greater than the last shipped APK's; a `deploy-pages.yml` failure caused by the target repository having no Pages site configured is a hosting setting, not a code failure.
- **Post-merge smoke (human-assisted):** fresh incognito load of the live URL, version string visible, zero console errors, offline reload after airplane mode. These rows live in `src/domain/humanAttentionRegister.ts` (`release-post-merge-smoke`, `release-offline-reload`, `account-search-console`, `account-bing`); they are shown and closed there, never in a second checklist, and they never hold this run open.

<!-- RELEASE_CHECK_2_END -->

# Report (required every run)

- Each half writes its own report and neither overwrites the other: `prompts/preflight/uni/reports/release-check-p1.md` for `release-check-p1`, `prompts/preflight/uni/reports/release-check-p2.md` for `release-check-p2`. Write it before the exit banner, including when you block.
- Required headings, each present even when empty: `## Verdict`, `## Inventory`, `## Unresolved`, `## Files Changed`.
  - `## Verdict` states `PASS` or `FLAG (flagged=<n> unresolved=<n>)`. This gate scores nothing, so it states no score.
  - `## Inventory` holds one line per bullet above: the check, what it read, and its result — the six version values with their files, the gate exit codes, the build and precache numbers. A check this half did not run is written `NOT RUN (<reason>)` or `DEFERRED (<gate>)`, never left blank and never reported as a pass.
  - `## Unresolved` holds one row per item this half could not settle: what it is, why the half could not fix it, and the owner action that closes it. When nothing is outstanding it says `None.` — a missing section is not "none".
  - `## Files Changed` lists exactly the files edited, matching the log entry's `touched_files` (normally `None.` for this read-only gate).
  - `SEVERITY: crit=<n> high=<n> med=<n> low=<n> info=<n>` repeats the counts you pass to `preflight-log.mjs --severity`, so the report and the final report's wart table reconcile without opening the state file.
- A human-only item that is still open (`HUM-1`, `HUM-2`, `HUM-11`) is `## Unresolved`, not a pass, and it keeps those counts nonzero.

# Exit Contract

- Emit `OK [<step_id>] files=0 severity=crit<n>/high<n>/med<n>/low<n>/info<n> report=prompts/preflight/uni/reports/<step_id>.md` with a one-line verdict per bullet above, or `STEP_BLOCKED [<step_id>]: <1-2 line reason> | Reverted: <files> | Resume: fix issue and re-run launcher.` A blocked half still writes its report.
