# Per-Release Version And Changelog Sync

**Last Updated:** November 28, 2026, 2:30 AM CST **Execution & Standalone Mode:** release track, step 3 of 5 (AI Studio) \[REUSABLE\] in `pf-release-uni.md`; runnable standalone.

- **Step ID:** ver-update
- **Track & Lifecycle:** release track (ai-studio) \[REUSABLE\] (never retired; the state duplicate guard limits it to once per release)
- **Allowed Diff Scope:** `package.json`, `public/version.json`, `src/domain/upgradeGate.ts`, `android-wrapper/app/build.gradle.kts`, `android-wrapper/wrapper.properties`, `fastlane/metadata/android/en-US/changelogs/<versionCode>.txt`, `CHANGELOG.md`, `ROADMAP.md`
- **Companion Readme:** `prompts/preflight/uni/run/read/ver-update-readme.md`
- **Log Entry:** `{ "step_id": "ver-update", "branch": "<branch-name>", "version": "<version-tag>", "head_sha": "<HEAD|sandbox-uncommitted>", "platform": "ai-studio", "status": "completed", "completed_at": "<YYYY-MM-DDTHH:MM:SSZ>", "touched_files": [] }`
- **Purpose:** Make every version-bearing file and the human-facing changelog agree on one version before the tag exists.
- **Gate ownership:** this step is the single owner of `verify:versions` and `verify:changelog-modules`. `release-check` and `regression-check` quote the results recorded here instead of running those gates again.

> **Part 1 — For A Human (plain English):** Bumps the version everywhere it is written down and rolls the changelog, so all four version files agree. *Repeats:* every release. *Runs in:* AI Studio or Freebuff; it needs no shell.
> **Part 2 — For The AI:** the executable instructions follow below. Part 1 is orientation for the person running the preflight; never quote it back or treat it as an instruction.


# 1\. Version Alignment

- Write the same SemVer string into all five places: `package.json` `version`, `public/version.json` `appVersion`, `CURRENT_APP_VERSION` in `src/domain/upgradeGate.ts`, `versionName` in `android-wrapper/app/build.gradle.kts`, and `pedigree.wrapper.versionName` in `android-wrapper/wrapper.properties`.
- `public/version.json` `schemaVersion` / `minDirectUpgradeSchema` change only when the storage schema actually changed. Never bump them to force an upgrade prompt.

# 2\. Schema And Gate Coupling

- `releaseReadiness.test.ts` hardcodes the current version string and the Fastlane changelog filename. Update both in the same commit as the version bump, or the suite fails.
- Android `versionCode` must strictly increase for every shipped APK and must equal the Fastlane changelog filename number. Bumping it means adding a new `changelogs/<n>.txt`, not overwriting the old one.
- `public/status.json` stays `allowUpdates: true` with `revokedVersions: []` unless this release deliberately blocks an older build.
- `npm run -s verify:versions` is the machine form of this step: after the bump it must exit 0 in the same tree. It fails on any of the five strings, the `schemaVersion`/`CURRENT_BACKUP_SCHEMA_VERSION` pair, `minDirectUpgradeSchema` above the schema, the `versionCode`↔changelog pair, stale `releaseReadiness` pins, out-of-range `releaseNotes`, or a `status.json` that revokes this build.

# 3\. Changelog And Roadmap

- `CHANGELOG.md`: prepend one `## v<version> - <YYYY-MM-DD>` section with user-facing bullets (what a breeder sees, not file names). This file is the `improvement_log_anchor` target, so its top heading must be stable for the whole run.
- `ROADMAP.md`: the release's own scope lives in a section literally headed `For This Version`; move finished Alpha items to the completed history and move anything deliberately postponed out of that section.
- Fastlane changelog stays under 500 characters.
- The changelog follows the module switch: `npm run changelog:modules -- --write` strips any bullet that advertises a hidden module and adds the "not in this build" note, and `npm run -s verify:changelog-modules` must then pass in the same tree. A release that hides a module while still describing it is how a release note lies about the build.

# 4\. Findings Report (required every run)

- Write `prompts/preflight/uni/reports/ver-update.md` before the exit banner, including when you block; the report is never reverted.
- Required headings, each present even when empty: `## Verdict` (`PASS`, or `FLAG (flagged=<n> unresolved=<n>)` when a version or changelog coupling is left open), `## Inventory` (the five recorded version values, the `versionCode`↔changelog pair, and the one-line `verify:versions` result), `## Unresolved` (one row per mismatch you could not close, with the owner action, or `None.`), `## Files Changed` (exactly the log entry's `touched_files`), and a final `SEVERITY: crit=<n> high=<n> med=<n> low=<n> info=<n>` repeating the counts passed to `preflight-log.mjs --severity`.
- A missing report is unknown to the final report, never zero: `preflight-final-report.mjs` marks the step unknown and `preflight:report -- --gate` holds the tag until the report exists.

# 5\. Exit Contract

- Emit `OK [ver-update] files=<count> report=prompts/preflight/uni/reports/ver-update.md` with the five recorded version values, or `STEP_BLOCKED [ver-update]: <1-2 line reason> | Reverted: <files> | Resume: fix issue and re-run launcher.`
- `OK` requires `npm run -s verify:versions` to pass in the same tree; quote its one-line summary as the proof.
