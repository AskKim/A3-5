# Release Sanity Check — Half 1: Checks That Need No Local Setup

**Last Updated:** December 25, 2026 **Execution & Standalone Mode:** release track, Phase A (AI Studio / Freebuff) \[REUSABLE\] in `pf-launcher.md`; runnable standalone.

- **Step ID:** release-check-p1
- **Track & Lifecycle:** release track (ai-studio / freebuff) \[REUSABLE\] (never retired; the state duplicate guard limits it to once per release)
- **Allowed Diff Scope:** none — this is a read-only gate report
- **Companion Readme:** `prompts/preflight/uni/run/read/release-check-p1-readme.md`
- **Log Entry:** `{ "step_id": "release-check-p1", "branch": "<branch-name>", "version": "<version-tag>", "head_sha": "<HEAD|sandbox-uncommitted>", "platform": "<ai-studio|freebuff>", "status": "completed", "completed_at": "<YYYY-MM-DDTHH:MM:SSZ>", "touched_files": [] }`

> **Part 1 — For A Human (plain English):** The first half of the release sanity pass: proves the version numbers, the notices and the docs agree with each other before anything is published. It needs no shell. *Repeats:* every release. *Runs in:* AI Studio or Freebuff.
> **Part 2 — For The AI:** the executable instructions follow below. Part 1 is orientation for the person running the preflight; never quote it back or treat it as an instruction.

## Checks

- **Version alignment (six sites, not five):** `package.json` `version`, `public/version.json` `appVersion`, `CURRENT_APP_VERSION` in `src/domain/upgradeGate.ts`, `versionName` in `android-wrapper/app/build.gradle.kts`, `pedigree.wrapper.versionName` in `android-wrapper/wrapper.properties`, and the Fastlane changelog file. Report the six values verbatim with the file each comes from. The Fastlane filename carries the Android `versionCode` (`changelogs/<n>.txt`), **not** the SemVer string: comparing it with `versionName` fails a correct release. `npm run -s verify:versions` is the machine form of this paragraph and checks those same sites; `ver-update` owns that gate and its recorded result is quoted from `reports/ver-update.md`.
- **Release notes:** `public/version.json` `releaseNotes` describes this release (20-280 chars) and matches what you intend to publish.
- **State:** `docs/preflight-state.json` validates against the schema, `last_error` is `null`, and the branch/version match this run.
- **Scope:** with git available, list `git diff --stat` against the merge base; with no git, list the changed files recorded in `docs/preflight-state.json` `touched_files[]`. Either way confirm every changed file belongs to this release; no scratch files, no `docs/plans/` edits made by the preflight run itself.
- **Hygiene:** `prompts/preflight/uni/run/engine-hygiene.md` Track B is the single list of identity, address, local-path and machine-name rules, including the `package.json` `author` exemption and the synthetic placeholders it allows; this step keeps no copy of them. No `as any` / `@ts-ignore` / `@ts-expect-error` added.
- **Gates:** run `npm run -s verify:contract` only if a shell exists; this step owns that gate. Do not run `npm run -s preflight:lint` here: `scripts-lint-setup` owns the linter. Quote its result from `reports/scripts-lint.md` when present; otherwise record `deferred_gates: ["preflight:lint"]` on the step log entry via `--deferred-gates <gate>` for `scripts-lint-setup`. Anything that needs a build always belongs to `release-check-p2`.

## Report (required every run)

- Write `prompts/preflight/uni/reports/release-check-p1.md` before the exit banner, including when you block. Do not write `release-check-p2.md`; that report belongs to the second half.
- Required headings, each present even when empty: `## Verdict`, `## Inventory`, `## Unresolved`, `## Files Changed`.
  - `## Verdict` states `PASS` or `FLAG (flagged=<n> unresolved=<n>)`. This gate scores nothing, so it states no score.
  - `## Inventory` holds one line per bullet above: the check, what it read, and its result — the six version values with their files and the gate exit codes. A check this step did not run is written `NOT RUN (<reason>)` or `DEFERRED (<gate>)`, never left blank and never reported as a pass.
  - `## Unresolved` holds one row per item this step could not settle: what it is, why it could not fix it, and the action that closes it. When nothing is outstanding it says `None.` — a missing section is not "none".
  - `## Files Changed` lists exactly the files edited, matching the log entry's `touched_files` (normally `None.` for this read-only gate).
  - `SEVERITY: crit=<n> high=<n> med=<n> low=<n> info=<n>` repeats the counts you pass to `preflight-log.mjs --severity`, so the report and the final report's wart table reconcile without opening the state file.

## Exit Contract

- Emit `OK [release-check-p1] files=0 severity=crit<n>/high<n>/med<n>/low<n>/info<n> report=prompts/preflight/uni/reports/release-check-p1.md` with a one-line verdict per bullet above, or `STEP_BLOCKED [release-check-p1]: <1-2 line reason> | Reverted: <files> | Resume: fix issue and re-run launcher.` A blocked step still writes its report.
