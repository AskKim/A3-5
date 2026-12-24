<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# Release Check, half 1 | 2026-12-24T15:55:00Z | freebuff | 0.1.0-alpha.4@d89fef4b

## Verdict
FLAG (flagged=1 unresolved=1) — the version sites, notes, schema, scope and both shell gates agree; `docs/preflight-state.json` names a different `active_branch` than this run.

## Inventory
- Version, six sites: `package.json` `version` = `0.1.0-alpha.4` · `public/version.json` `appVersion` = `0.1.0-alpha.4` · `src/domain/upgradeGate.ts:21` `CURRENT_APP_VERSION = '0.1.0-alpha.4'` · `android-wrapper/app/build.gradle.kts:85` `versionName = wrapperVersionName` (value read from Gradle properties) · `android-wrapper/gradle.properties` `pedigree.wrapper.versionName=0.1.0-alpha.4` · Fastlane `fastlane/metadata/android/en-US/changelogs/3.txt` (the file name carries Android `versionCode` 3; it does not carry the SemVer string). `npm run -s verify:versions` exit 0: `[verify:versions] PASS — 12 checks: 0.1.0-alpha.4 (alpha), schema 6 (min direct 4), Android versionCode 3, changelogs/3.txt 204-char release notes, desktop Cargo.toml 0.1.0-alpha.4 and WiX 0.1.0.4`.
- Release notes: `public/version.json` `releaseNotes` is 204 characters (range 20-280): "Alpha 4: next installer build after v0.1.0-alpha.3 (cut 2026-12-21). Tighter offline handling, two-tab edit protection, full-storage recovery and Back Up Now. Device-to-device QR exchange is not included." It matches the Alpha 4 items in `changelogs/3.txt`.
- State: `docs/preflight-state.json` validates against `prompts/preflight/uni/preflight-state.schema.json` (Ajv draft 2020-12: `schema_valid=true`, no errors), `last_error` is `null`, `target_version` is `0.1.0-alpha.4` (matches this release). `active_branch` is `freebuff/e7e1770682ef472fb1e8c1f7`; this run is on branch `freebuff/b817bfa267a888f20c373f7a` at `origin/main` `d89fef4bc` — **branch mismatch**. `node prompts/preflight/uni/scripts/preflight-state.mjs --require-sweep --branch freebuff/b817bfa267a888f20c373f7a --version 0.1.0-alpha.4` exits 1 with `blocked_reasons` including `branch_mismatch` (also `sweep_incomplete`, `phase_a_incomplete`, `phase_a_timestamp_missing`; see half 2).
- Scope: git merge base `HEAD`/`origin/main` is `d89fef4bc55fc1c53ba725911240d92a1763331c`; before this report the only changed files against it are the two release-check reports, no untracked files, no `docs/plans/` edits. Every file this run changes is the two release-check reports only.
- Hygiene: no source, test, config or fixture file changed; no `as any`, `@ts-ignore` or `@ts-expect-error` added. Track B rules in `prompts/preflight/uni/run/engine-hygiene.md` were applied to the changed surface (two report files) and to `releaseNotes`: no personal email, phone, street/city/postal address, local path or machine name; the declared maintainer `package.json` `author` identity is untouched.
- Gates run in this half: `npm run -s preflight:lint` exit 0 → `PREFLIGHT_LINT_OK: lowercase names, 1-to-1 mate links, dual-audience blocks, JSON schemas, anchors, clean paths, report ownership, triage freshness and gate coverage verified.` `npm run -s verify:contract` exit 0 → `[verify:contract] PASS — store contract snapshot matches its documented changelog.`

## Unresolved
| Finding | Why | Owner action |
| --- | --- | --- |
| `docs/preflight-state.json` `active_branch` is `freebuff/e7e1770682ef472fb1e8c1f7`, not this run's branch `freebuff/b817bfa267a888f20c373f7a` | Read-only gate: this run must not edit state, and the state holds another chat's active preflight branch | Run the release check on the branch named in `active_branch` (`freebuff/e7e1770682ef472fb1e8c1f7`), or have that preflight set `active_branch` to the branch being released before certifying |

## Files Changed
- `prompts/preflight/uni/reports/release-check-p1.md`

SEVERITY: crit=0 high=0 med=1 low=0 info=1
