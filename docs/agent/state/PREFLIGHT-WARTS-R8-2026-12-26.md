SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Preflight warts — row R8 (2026-12-25 order, run 2026-12-26)

**Last-Edited Timestamp:** 2026-12-26

**Row:** `R8` of `AskKim/staging` `plans/workorder-preflight-warts-2026-12-25.yaml` (Security: security-setup MED 1, LOW 3, INFO 2 + security-check LOW 3, INFO 1). Add the private key and signing/Google config patterns to `.gitignore`, drop the `--legacy-peer-deps` fallback in `.github/workflows/release.yml`, and add the one-line rotation procedure to `SECURITY.md`.

**Proof line:** `git status --short` reports a probe file for each new pattern as ignored, and `SECURITY.md` names the rotation step. `release.yml` is left alone as held.

**Base:** `AskKim/A3-5` `origin/main` `0ad0303e6`.

## PART 1 — FOR HUMANS

The two file parts were already on `origin/main` when this run started, landed by `bf7c0c8f7` (Bo, 2026-12-25): `.gitignore` adds `*.pem`, `*.p12`, `*.pfx`, `*.key`, `keystore.properties` and `google-services.json`, and `SECURITY.md` adds the one-line rotation step under *How this project handles a confirmed issue*. This run re-checked both on the base and closed the row with the proof and the missing docs page. It changed no config or workflow file.

1. **`.gitignore` patterns.** The six new patterns sit at the end of the file under `# Private keys and signing/Google config never belong in the tree.`, matching the file's plain pattern style. The existing `/desktop-wrapper/updater-signing.key` line stays above them. The repo does not track that path (`git ls-files` finds no file), so `*.key` ignoring it leaves no tracked file unreachable.
2. **Probe proof.** Empty probe files `probe.pem`, `probe.p12`, `probe.pfx`, `probe.key`, `keystore.properties` and `google-services.json` at the repo root each showed as ignored (`!!` in `git status --short --ignored=matching`); all six were then removed.
3. **`SECURITY.md` rotation line.** Item 5 of the confirmed-issue steps names the maintainer as the rotator, the provider as the place the key is rotated, and GitHub Actions secrets (`Settings → Secrets and variables → Actions`) as where the matching value is updated; it also says never commit the new value.
4. **Left alone.** `.github/workflows/release.yml` was not touched — the `--legacy-peer-deps` fallback removal is held until Kim gives the yes. The MED `NativeBackupVault.kt` plaintext row and the blocked settings-reads / `settings-rotate-leaked-key` rows are owner rows and were not edited, and no accepted risk was recorded for the owner. No gate, prompt, `AGENTS.md`, engine pin, deploy script, source code or new automated test changed.

## PART 2 — FOR AI / DEVELOPERS

- Landed earlier on `origin/main` in `bf7c0c8f7bfa7316a408310c3ea8d7f1931fc7d9`: `.gitignore` lines 62–68 and `SECURITY.md` line 51.
- `git check-ignore -v desktop-wrapper/updater-signing.key` at `0ad0303e6`: `.gitignore:66:*.key`; `git ls-files --error-unmatch desktop-wrapper/updater-signing.key` fails, so the path is untracked.
- Probe at base `0ad0303e6`: `git status --short --ignored=matching` listed `!! google-services.json`, `!! keystore.properties`, `!! probe.key`, `!! probe.p12`, `!! probe.pem`, `!! probe.pfx`; probes removed right after.
- Changed in this run: this page, its row in `docs/README.md` and its line in `docs/agent/LIVE_DOCS.txt` only.

### Limits

- The `security-setup.md` and `security-check.md` reports are not present in this workspace (the reports folder is gitignored and absent on this checkout), so the cited findings were checked against the row text and the landed files, not the raw reports.
- The `release.yml` fallback stays present on purpose; the row's workflow proof does not hold yet and waits for Kim's yes.
