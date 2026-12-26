SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Preflight warts — row R9 (2026-12-25 order, run 2026-12-26)

**Last-Edited Timestamp:** 2026-12-26

**Row:** `R9` of `AskKim/staging` `plans/workorder-preflight-warts-2026-12-25.yaml` (Backup and data lifecycle: backup-check LOW 3 + INFO 2, data-lifecycle INFO 1). All six are device/HUM-3 rows (CSV/photo round trip, OPFS restore, native vault, device-only probes). No agent code change; confirm row `HUM-3` still lists them.

**Proof line:** `reports/backup-check.md` and `reports/data-lifecycle.md` point at `HUM-3`; owner row remains.

**Base:** `AskKim/A3-5` `origin/main` `911642b7e`.

## PART 1 — FOR HUMANS

All six findings are device rows, and the owner row is still in the register. This run changed no code and closed the row with the confirmation and the docs page only.

1. **The two reports.** `prompts/preflight/uni/reports/backup-check.md` and `prompts/preflight/uni/reports/data-lifecycle.md` are not in this workspace and the whole `prompts/preflight/uni/reports/` folder is absent; `.gitignore:46` ignores that folder. They were not recreated. The findings were checked from the row text and the register instead.
2. **The owner row.** `HUM-3` is now carried by `device-real-device-smoke` in `src/domain/humanAttentionRegister.ts`. Its summary says it "Absorbs HUM-3 and the PREFLIGHT-WARTS-2026-12-25 R9 device checks; only a real phone can answer them", its action says to "Record each R9 device check result in the human queue row", and its done-when requires "every R9 device check is recorded". It sits under the `devices` section ("Proofs that need a device").
3. **Covered by kind.** The CSV and photo round trip is covered by the action "export and re-import a backup" and done-when "the backup round-trips cleanly". The OPFS restore is covered by the same backup round trip and the vault restore wording in `prompts/preflight/uni/run/backup-check.md` §3, which names the row as `device-real-device-smoke` (HUM-3). The native vault has its own owner row `hold-native-backup-vault-plaintext` in the same `devices` section, and `prompts/preflight/uni/run/data-lifecycle.md` names the native backup vault as owner row `HUM-3`; `prompts/preflight/uni/run/platform-check.md` §Native vault also names `HUM-3`. The device-only probes are covered by the R9 device-check wording that the row absorbs.
4. **Left alone.** No app or check code, test, prompt, gate, workflow, `AGENTS.md`, engine pin, deploy script or owner row was edited. No finding was moved to a new owner.

## PART 2 — FOR AI / DEVELOPERS

- Register row: `device-real-device-smoke` at `src/domain/humanAttentionRegister.ts:1075-1086`; `hold-native-backup-vault-plaintext` at `:2458-2469`; both in `REGISTER_SECTION_DEFS` `devices` at `:2685-2696`.
- Row text in `AskKim/staging` `plans/workorder-preflight-warts-2026-12-25.yaml` lines 125-133.
- `git check-ignore -v prompts/preflight/uni/reports/backup-check.md prompts/preflight/uni/reports/data-lifecycle.md` names `.gitignore:46:prompts/preflight/uni/reports/`; the folder does not exist in this checkout.
- Changed in this run: this page, its row in `docs/README.md` and its line in `docs/agent/LIVE_DOCS.txt` only.

### Limits

- The `backup-check.md` and `data-lifecycle.md` reports are absent and gitignored, so the six findings were checked against the row text plus the register and run prompts, not the raw reports.
- No device check was run; the six findings stay `UNVERIFIED` under the owner row.
