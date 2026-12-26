SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Preflight warts — row R12 (2026-12-25 order, run 2026-12-26)

**Last-Edited Timestamp:** 2026-12-26

**Row:** `R12` of `AskKim/staging` `plans/workorder-preflight-warts-2026-12-25.yaml` (INFO-only records: seed-handshake 1, ci-setup 2, memory-audit 10, hardening-setup 1, backup-setup 1). Observations, not defects. Record only: no code, gate, workflow, prompt, `AGENTS.md`, engine pin, deploy script or test change.

**Base:** `AskKim/A3-5` `origin/main` `4984604af`.

## PART 1 — FOR HUMANS

The five report counts are recorded as accepted observations, unchanged. One Node version question is open and waits on Kim.

1. **Accepted INFO observations (counts from the row text, unchanged).**

   | Report | INFO count |
   | --- | --- |
   | seed-handshake | 1 |
   | ci-setup | 2 |
   | memory-audit | 10 |
   | hardening-setup | 1 |
   | backup-setup | 1 |
   | **Total** | **15** |

2. **Reports absent.** The `prompts/preflight/uni/reports/` folder is not in this workspace and is gitignored. The report files were not recreated. Every count above was read from the row text only, so the counts are unverified against the reports.
3. **Node numbers on current `main`.** `.nvmrc` says `22`. Trusted CI and Merge Train runs install Node from `.nvmrc` (`node-version-file: .nvmrc`), so they run Node 22. The Freebuff runner where the sweep ran reports `node -v` = `v24.22.1`. The seed-handshake warning is that 24.22.1 against `.nvmrc` 22 mismatch; it is still real on current `main`.
4. **Open choice for Kim.** Either move trusted runs to Node 22 to match `.nvmrc`, or accept the warning and keep the newer Node. The one fact to pick with: hosted CI and the Merge Train already use Node 22 from `.nvmrc`; the warning comes only from the Freebuff cloud runner's Node 24.22.1. This run changed no workflow and did not pin Node 22.

## PART 2 — FOR AI / DEVELOPERS

- Row text: `AskKim/staging` `plans/workorder-preflight-warts-2026-12-25.yaml` lines 161-168.
- `.nvmrc` = `22`. Workflows that set `node-version-file: .nvmrc`: `ci.yml`, `land-queue.yml`, `release.yml`, `preflight.yml`, `security-audit.yml`, `codeql.yml`, `nightly-upkeep.yml`, `queue-preflight.yml`, `generated-files-check.yml`, `owner-register-digest.yml`, `weekly-doc-sweep.yml`, `ai-studio-1-launch-dev-repo.yml`, `cleanup-failed-branches.yml`, `orphan-docs-retired-cards.yml`, `doc-index-check.yml`; reusable workflows pass `node-version-file` as an input. Runner reading on this run: `node -v` → `v24.22.1`.
- Changed in this run: this page, its row in `docs/README.md` and its line in `docs/agent/LIVE_DOCS.txt` only.

### Limits

- The `prompts/preflight/uni/reports/` folder is absent and gitignored, so no INFO count was read from a report; all counts are unverified and come from the row text.
- `npm run verify:live-docs` did not exist on `main` at the time of this run (deleted by `78c9839bf`; restored 2026-12-26); `npm run verify:docs` was the docs check.
