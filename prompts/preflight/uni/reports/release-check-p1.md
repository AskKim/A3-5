<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# Release Check, half 1 | 2026-12-25T03:48:00Z | nora | 0.1.0-alpha.4@2826c9cc1

## Verdict
FLAG (flagged=1 unresolved=1) — the six version sites, release notes, scope and the shell gates agree at `2826c9cc1`; `docs/preflight-state.json` still names `active_branch` `preflight-alpha4-sweep-2026-12-24`, not the `main` this run checked.

## Inventory
- Version, six sites: `package.json` `version` = `0.1.0-alpha.4` · `public/version.json` `appVersion` = `0.1.0-alpha.4` · `src/domain/upgradeGate.ts` `CURRENT_APP_VERSION = '0.1.0-alpha.4'` · `android-wrapper/app/build.gradle.kts` `versionName = wrapperVersionName` · `android-wrapper/wrapper.properties` `pedigree.wrapper.versionName=0.1.0-alpha.4` · Fastlane `changelogs/3.txt` (the file name carries Android `versionCode` 3; it does not carry the SemVer string). `npm run verify:versions` PASS (12 checks: alpha.4, schema 6, versionCode 3, changelog 204 chars, Cargo 0.1.0-alpha.4, WiX 0.1.0.4). `npm run preflight:lint` OK. `npm run verify:contract` PASS.
- Release notes: `public/version.json` `releaseNotes` is 204 characters (range 20-280): "Alpha 4: next installer build after v0.1.0-alpha.3 (cut 2026-12-21). Tighter offline handling, two-tab edit protection, full-storage recovery and Back Up Now. Device-to-device QR exchange is not included." It matches the Alpha 4 items in `changelogs/3.txt`.
- State: `docs/preflight-state.json` `last_error` is `null`, validation errors are empty, `target_version` is `0.1.0-alpha.4` (matches this release). `active_branch` is `preflight-alpha4-sweep-2026-12-24`; this run is on `main` at `2826c9cc1` — **branch mismatch**. `node prompts/preflight/uni/scripts/preflight-state.mjs --require-sweep --branch main --version 0.1.0-alpha.4` exits 1 with `branch_mismatch` and `phase_a_scope_delta` (see half 2).
- Scope: tree clean at `2826c9cc1`; no repo file was changed by the run. Two local clone faults were fixed before the run: `node_modules` held engine alpha.3 (ran `npm ci`) and the `packages/engine` submodule was checked out at `9dc381f` instead of the pinned `b0d65fc` (checked out the pinned commit). Both made gates red before the fix; neither is a repo fault.
- Hygiene: no source, test, config or fixture file changed by this run; no `as any`, `@ts-ignore` or `@ts-expect-error` added. This rewrite changes only the two release-check reports.
- Gates run in this half: `npm run verify:versions` PASS (12 checks as above), `npm run preflight:lint` OK, `npm run verify:contract` PASS.

## Unresolved
| Finding | Why | Owner action |
| --- | --- | --- |
| `docs/preflight-state.json` `active_branch` is `preflight-alpha4-sweep-2026-12-24`, not `main` (gap 1) | Read-only gate: this run must not edit state, and the stamped sweep is at offset `84e2d5c05` with 322 Phase-A-scope paths changed since it. The plain-path alpha.4 sweep on current `main` did not finish in this turn, so the state file was left alone | Run the full 17-step alpha.4 sweep on `main` and stamp `docs/preflight-state.json` so it names `main` with no `branch_mismatch` and no `phase_a_scope_delta`, then re-run half 2 |

## Files Changed
- `prompts/preflight/uni/reports/release-check-p1.md`

SEVERITY: crit=0 high=0 med=1 low=0 info=1
