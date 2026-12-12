<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# Release Recovery Plan | 2026-12-12T22:15:00Z | freebuff | freebuff/b1bd829b6220b459481c6e0f@d526f8d8
ANCHORS: site=UNVERIFIED version=0.1.0-alpha.3 schema=6 apk=2 tag=none
- **Live site commit:** `HUMAN-ONLY (no token / private repository)` — this sandbox has no `gh` and no
  token. The page to open: `github.com/AskKim/Pedigree` → Actions → **Deploy Pages** → the last
  successful run; read its `headSha` and its conclusion, not just its date.
- **Previous version:** `git show d526f8d8:public/version.json` → `appVersion` **0.1.0-alpha.3**,
  `schemaVersion` **6**, `minDirectUpgradeSchema` **4**.
- **Previous APK:** `git show d526f8d8:android-wrapper/gradle.properties` → `versionCode` **2**,
  `versionName` **0.1.0-alpha.3**. No release asset could be listed here (no token).
- **Last tag:** `git tag --sort=-v:refname` prints nothing and `git describe --tags --abbrev=0` fails
  with `No names found` — **this tree carries no tags at all**. alpha.2 was released from the home repo,
  so its tag is an anchor there, not here.
- **This commit:** `d526f8d8d84e4b58671092cbb774d470dd0316c5`, publishing `0.1.0-alpha.3`.
ROUTES: site=revert the offending commit on `dev_branch` and let the Pages workflow republish, or re-run
the Pages workflow at the last good revision from the Actions UI (owner); a revert is a *new*
deployment and costs one pipeline | tag=forward-only: the next patch `v0.1.0-alpha.4` (never delete or
move `v0.1.0-alpha.3`; the release workflow starts only from a tag, never from a branch) | apk=versionCode 3, a new
`fastlane/metadata/android/en-US/changelogs/3.txt`, a new asset (an existing asset is never replaced in
place without the owner).
HOTFIX: `hotfix/0.1.0-alpha.4` @ `d526f8d8` | `package.json`, `public/version.json`,
`src/domain/upgradeGate.ts`, `android-wrapper/gradle.properties`, `android-wrapper/app/build.gradle.kts`,
`fastlane/metadata/android/en-US/changelogs/3.txt` | run `release-check-p1` and `release-check-p2` on the
hotfix commit before its tag is dispatched.
ROLLBACK-READY: yes — the site route and the forward-only tag route are both written down, and nothing
here is a rewrite of a published tag.
OWNER: HUM-13 (`release-recovery-accepted`) — accept the unpublish/revert path, the next patch number
and the signing certificate; `release-plan` only points at it.
SCOPE: anchors measured from this tree; the live-site commit and the release assets need the owner's
logged-in Actions session, and are recorded as UNVERIFIED rather than guessed.
