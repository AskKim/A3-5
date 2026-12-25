<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# Per-Release Plan, Cut And Sign-Off | 2026-12-24T15:34:36Z | freebuff | docs/scorecard-release-2026-12-24@9a73e26ae

## Verdict
FLAG (flagged=4 unresolved=4) — the cut plan exists, but it cannot be signed off: no finished sweep exists for this branch and version, the wart gate is red, and the release steps are not completed on this tree.

## Inventory
- Cut target: `v0.1.0-alpha.4` = `v<package.json version>`; the tag is created only by the owner's **Run workflow** dispatch (`publish_github_release: true`), never pushed by hand.
- **Sweep precondition: NOT MET for this branch and version.** `node prompts/preflight/uni/scripts/preflight-state.mjs --require-sweep --branch docs/scorecard-release-2026-12-24 --version 0.1.0-alpha.4` exits 1 with `blocked_reasons`: `phase_a_stale`, `phase_a_scope_delta`, `branch_mismatch`, `version_mismatch`, `improvement_log_anchor_changed`. The ledger is stamped `freebuff/c6d4b256055330dd8245c665` @ `0.1.0-alpha.3`; its `sweep` block reports 17/17 completed for that old pair, but this branch @ `0.1.0-alpha.4` has no completed sweep entries. `elapsed_hours` 506.26 against `stale_hours` 24; `phase_a_scope_delta` lists 2949 paths.
- **Earlier release steps:** `docs/preflight-state.json` history has `release-check-p1` and `ver-update` completed, and `release-check-p2` / `release-plan` `awaiting_human`, only for the old branch/version/commit (`a28ca094`). No completed entries exist for `docs/scorecard-release-2026-12-24` @ `0.1.0-alpha.4` @ `9a73e26ae`.
- **Attribution audit:** `prompts/preflight/uni/reports/attribution-audit.md` exists and its `## Unresolved` section says `None.`
- **Recovery plan:** `prompts/preflight/uni/reports/release-recovery.md` states `ROLLBACK-READY: yes`, with live-site anchor and signing fingerprint `UNVERIFIED`.
- **Wart gate:** `npm run -s preflight:report -- --gate` exits 1: `WART_TOTAL crit=0 high=12 med=28 low=20 info=38`, `WARTS_BLOCKERS=9`, `WART_GATE: FAIL — critical or high findings are open.`
- **Checks on this commit:** `verify:versions` PASS (12 checks: `0.1.0-alpha.4`, schema 6, min direct 4, Android versionCode 3, `changelogs/3.txt` 204 chars, desktop `0.1.0-alpha.4` / WiX `0.1.0.4`); `verify:gates` PASS; `build` exit 0 (`dist/` 8.3M, 123 precache entries); `verify:chunks` PASS (106 chunks, 569 static edges, no cycles); `preflight:lint` `PREFLIGHT_LINT_OK`. Full `npm run verify` coverage half not run (CI-owned).
- **Ordered cut plan:** (1) finish the 17-step sweep for this branch and `0.1.0-alpha.4` at this tree and re-stamp the state; (2) resolve or consciously accept the 12 high warts and re-run `preflight:report -- --gate`; (3) re-run `release-check-p1`, `ver-update`, `release-check-p2`, `release-recovery` and `release-plan` on that tree; (4) owner opens/signs the owner rows; (5) owner dispatches **Release PWA & Android Bundle** on `main` with `release_version v0.1.0-alpha.4`, `publish_github_release true`, `mark_prerelease true`, `allow_warts false`; (6) owner runs **Deploy Pages** in `AskKim/Pedigree`; (7) real-device smoke test.
- **Log entry expectation (not written; planning run only):** `preflight-log.mjs --step release-plan --status completed --platform freebuff --severity crit=0,high=2,med=1,low=0,info=2` records `awaiting_human` because this step has a human sign-off gate, with `touched_files: []`.

## Unresolved
| Open precondition / owner check | Closes with |
| --- | --- |
| No finished sweep for `docs/scorecard-release-2026-12-24` @ `0.1.0-alpha.4`; ledger branch/version mismatch, stale 506.26 h, 2949-path scope delta, anchor changed | Run `pf-launcher-uni.md` to the end for this branch and version |
| `preflight:report -- --gate` exits 1 with 12 high warts open | Code fixes or conscious acceptance of each high |
| Earlier release steps not completed for this branch/HEAD; release-recovery anchors `UNVERIFIED` | Re-run the release steps on the swept commit and read the Pages run |
| Final go/no-go, real-device smoke, About/branches, licence notices, recovery acceptance | Owner rows `release-final-go-no-go`, `device-real-device-smoke`, `settings-about-and-branches`, `settings-licence-notices`, `release-recovery-accepted` (HUM-13) in `src/domain/humanAttentionRegister.ts` |

## Files Changed
- `prompts/preflight/uni/reports/release-plan.md`

SEVERITY: crit=0 high=2 med=1 low=0 info=2
