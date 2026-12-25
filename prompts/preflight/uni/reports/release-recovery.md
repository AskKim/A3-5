<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# Release Recovery Plan | 2026-12-24T15:34:36Z | freebuff | docs/scorecard-release-2026-12-24@9a73e26ae
ANCHORS: site=UNVERIFIED version=0.1.0-alpha.4 schema=6 apk=3 tag=none
ROUTES: site=revert/re-run | tag=forward-only: next=v0.1.0-alpha.5 | apk=versionCode 4
HOTFIX: hotfix/0.1.0-alpha.5 @ 9a73e26ae (main HEAD; no version tag in this tree) | package.json, public/version.json, src/domain/upgradeGate.ts, android-wrapper/wrapper.properties, fastlane/metadata/android/en-US/changelogs/4.txt, src/domain/__tests__/releaseReadiness.test.ts | run release-check-p1 and release-check-p2 first
ROLLBACK-READY: yes — all three route sequences are written; the live-site anchor and signing fingerprint are UNVERIFIED.
OWNER: HUM-13 (`release-recovery-accepted`, soft) in `src/domain/humanAttentionRegister.ts`.

## Verdict
FLAG (flagged=2 unresolved=2) — routes are ready, but the live-site anchor and signing fingerprint are not measured here.

## Inventory
- **Live site commit:** `UNVERIFIED` — this sandbox has no `gh` CLI and this run does not read `AskKim/Pedigree`. Check `github.com/AskKim/Pedigree` → Actions → **Deploy Pages** → last successful run; read its conclusion and `headSha`.
- **Previous version:** live-sha unknown; `cat public/version.json` at HEAD → `appVersion` **0.1.0-alpha.4**, `schemaVersion` **6**, `minDirectUpgradeSchema` **4**.
- **Previous APK:** live-sha unknown; `grep pedigree.wrapper android-wrapper/wrapper.properties` → `versionCode` **3**, `versionName` **0.1.0-alpha.4**. Prompt path `android-wrapper/gradle.properties` now holds no wrapper keys; the values moved to `wrapper.properties`. Release asset list `UNVERIFIED` (no `gh`).
- **Last tag:** `git tag --sort=-v:refname` lists only `main` (not a version tag) and `git describe --tags --abbrev=0` returns `main`; no `v*` tag exists in this tree → `tag=none`.
- **This commit:** `9a73e26ae72e0f8526bd144b13241b76eed2b4bd`; `package.json` `version` and `public/version.json` `appVersion` both `0.1.0-alpha.4`.
- **Signing certificate:** `prompts/preflight/uni/reports/security-baseline.md:148` says the certificate fingerprint is unrecorded (`MED`); installability over the shipped APK is `UNVERIFIED`.
- **Routes:** site = revert the offending commit on `main` and let Deploy Pages republish, or owner re-runs Deploy Pages at the last good revision (GitHub Pages serves the newest successful deployment); tag = never move/delete a published tag, ship `v0.1.0-alpha.5` (versionCode 4, new `changelogs/4.txt`) from the release dispatch; APK = new artifact with `versionCode` 4 signed by the recorded certificate (an existing asset is not replaced without the owner).

## Unresolved
| Anchor / route | State | Owner action |
| --- | --- | --- |
| Live-site commit, previous version and APK | UNVERIFIED | Open `AskKim/Pedigree` → Actions → Deploy Pages, read last successful `headSha` and conclusion |
| Android signing certificate fingerprint | UNVERIFIED | Confirm the signing key matches the recorded fingerprint before shipping an update |

## Files Changed
- `prompts/preflight/uni/reports/release-recovery.md`

SEVERITY: crit=0 high=1 med=1 low=0 info=2
