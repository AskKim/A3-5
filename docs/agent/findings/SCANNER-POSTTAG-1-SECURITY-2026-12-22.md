SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Findings — SCANNER-POSTTAG-1 security hardening, 2026-12-22

**Last-Edited Timestamp:** 2026-12-22
**Job:** Row 8 of `AskKim/staging` `plans/workorder-scanner-posttag.md`.

## PART 1 — FOR HUMANS

Every security item in row 8 is listed below with what happened and what is still owned by you.

- **A3-5 CodeQL alerts (6):** the state in `docs/THREAT_MODEL.md` §10 is unchanged; dismissal still needs your press.
- **Pedigree dependency alerts (3):** still open on the home repo; the fix belongs there, not in this tree.
- **Pedigree old `google_api_key`:** still recorded for the deferred 2027-01-09 probe; history was not rewritten.
- **GitHub Actions settings:** the no-SHA-pinning decision stays; a chat cannot change repository settings.
- **Android debug-signed release:** such a build is now visibly marked and gets a different app id.
- **Android backup vault:** its plaintext risk is documented; encryption or a warning is proposed next.
- **Threat-model egress list:** now includes Microsoft sign-in and the GitHub API, matching the real CSP.
- **Unzip workflow:** now refuses symlink entries before extracting anything.
- **Local npm setting:** the local `audit=false` suppression is gone, so local and CI agree.

## PART 2 — FOR AI / DEVELOPERS

- **CodeQL / A3-5 six dismissal-class alerts:** recorded state in `docs/THREAT_MODEL.md` §10 is unchanged (three fixed-point strip shapes, one `serve`-only plugin, two sanitized raster `data:` values); no new source finding was added by this row; dismissal still needs the owner's press.
- **Pedigree dependency alerts (3 open):** recorded in `docs/THREAT_MODEL.md` §10; the home-repo refresh remains owed and is not a change in A3-5.
- **Pedigree historical `google_api_key` on `b52a5fe`:** recorded in `docs/THREAT_MODEL.md` §10 and owner row `settings-rotate-leaked-key`; history was not rewritten; the alert stays open until the deferred probe on 2027-01-09 returns `API_KEY_INVALID`.
- **Actions policy (`allowed_actions: all`, `sha_pinning_required: false`):** repository settings cannot be changed from a chat; the existing owner decision `2026-12-09-no-action-sha-pinning` is recorded in `docs/decisions/decisions.json` and `docs/THREAT_MODEL.md` §10 (the tree pins actions where practical, including v7 upload-artifact).
- **Android release debug-keystore fallback:** `android-wrapper/app/build.gradle.kts` now marks a debug-signed release with `applicationIdSuffix = ".debugsigned"` and `versionNameSuffix = "-debug-signed"`, so it cannot ship as the release identity; the installable debug fallback itself is kept because unsigned APKs cannot be installed.
- **`NativeBackupVault.kt` unencrypted snapshots:** risk documented in the class KDoc and `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/README.md`; proposed follow-up is encryption or a clear in-app warning; the backup format is unchanged.
- **Threat-model egress drift:** `docs/THREAT_MODEL.md` §4 now lists `login.microsoftonline.com` and `api.github.com`, matching `scripts/vite-plugin-csp.ts` and `desktop-wrapper/src-tauri/tauri.conf.json`.
- **`.github/workflows/unzip.yml` symlink entries:** added a Python `zipfile` guard that rejects any entry with the `S_IFLNK` mode bit before extraction or copy.
- **`.npmrc` local `audit=false`:** removed; local installs now match CI's `npm audit` posture.
