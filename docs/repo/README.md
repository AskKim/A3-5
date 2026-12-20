SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Repo-admin documents that stay in AskKim/A3-5

**Last-Edited Timestamp:** 2026-12-20

## PART 1 — FOR HUMANS

The pages listed here are read by the repo's own checks and by the other AI platforms' instruction
files. They are load-bearing and do not leave `AskKim/A3-5`.

The rules folder stays where agents load it from: `docs/agent/rules/`. Do not move it under
`docs/repo/` or any other folder. This page is a signpost, not a move.

**Where the documents sit.** The tree has 147 Markdown pages under `docs/` (100 under
`docs/agent/` and 14 under `docs/app/`). 33 are app docs: 14 live under `docs/app/`
(`docs/app/README.md` and the 13 Admin pages under `docs/app/admin/`), and 19 are the app docs the
old list named (the 10 `docs/knowledge/` chapters, `docs/WIRING_GUIDE.md`, `docs/THREAT_MODEL.md`,
`docs/contracts/store-contract.md`, `docs/fixtures/import-samples/README.md`,
`docs/plans/suggestions-backlog.md`, and `docs/decisions/0001`–`0004`). 73 are the repo-admin pages
named below (including the 40 pages in `docs/agent/rules/`). This README is the repo-admin
signpost. The remaining 40 are agent process pages. These groups are counted from the tree with
`find docs -name '*.md'`: 33 app docs + 73 repo-admin pages + 40 agent process pages + this README =
147. `docs/agent/state/` now holds only reader-held pages (15 at this writing), and the other state
pages moved to `AskKim/buffy` `agent/archive/state/`. `docs/agent/LIVE_DOCS.txt` and the
instruction files outside `docs/` are listed below but are not in the 147-page count.

## PART 2 — FOR AI / DEVELOPERS

One line per page: its path, its reader, and why it stays.

| Page | Reader | Why it stays |
| --- | --- | --- |
| `docs/agent/LIVE_DOCS.txt` | `scripts/verify-live-docs.ts` (`verify:live-docs`) | The allowlist read by the live-docs check; every `docs/` page must be listed there or have a reader. |
| `docs/agent/state/MODULE_KEEP_OFF.md` | `scripts/verify-keep-off-modules.ts` (`verify:keep-off`) and `src/app/moduleHiderIds.ts` | The keep-off table the check reads; a listed module must stay hidden in the keeper build. |
| `docs/agent/state/ARCHIVE.md` | `docs/agent/LIVE_DOCS.txt` live entry (archive signpost) | Tells readers where moved pages went and where Tier 2 state and findings pages will go. |
| `docs/agent/findings/DOC_REACHABILITY_2026-12-16.md` | `docs/agent/rules/ORPHAN_DOCS_AND_RETIRED_WAKE_CARDS.md` | The full reachability method the weekly orphan-docs rule names. |
| `docs/agent/state/MEMORY_MAP.md` | `docs/agent/rules/MEASURING.md` | The measuring rule names this page as the place memory readings land. |
| `docs/agent/state/REMAINING_WORK.md` | `scripts/remaining-work.ts` (`verify:remaining-work`) and `ENGINE_DIGEST.md` / `LANDING.md` / `READING_CYCLE.md` / `SWEEP_RULED_OUT_AND_PHASES.md` | The generated queue read by the check and named by the rules. |
| `docs/agent/state/SITE_FIELD_GUIDE.md` | `docs/agent/rules/ARCHITECTURE_PASS.md` | The rule tells a coder to re-check this screen snapshot. |
| `docs/agent/state/doc-index-check-2026-12-17.md` | `docs/agent/rules/DOC_INDEX_ROWS.md` | The job state page named by the doc-index rule. |
| `docs/agent/state/nightly-upkeep-2026-12-16.md` | `docs/agent/rules/NIGHTLY_UPKEEP.md` | The job state page named by the nightly-upkeep rule. |
| `docs/agent/state/orphan-docs-retired-cards-2026-12-17.md` | `docs/agent/rules/ORPHAN_DOCS_AND_RETIRED_WAKE_CARDS.md` | The job state page named by the orphan-docs rule. |
| `docs/agent/state/owner-register-digest-2026-12-17.md` | `docs/agent/rules/OWNER_REGISTER_DIGEST.md` | The job state page named by the owner-register digest rule. |
| `docs/agent/state/weekly-doc-sweep-2026-12-17.md` | `docs/agent/rules/WEEKLY_DOC_SWEEP.md` | The job state page named by the weekly doc sweep rule. |
| `docs/agent/state/repeat-questions-2026-12-16.md` | `AGENTS.md` §1 | The standing repeat-question answers that `AGENTS.md` links by path. |
| `docs/agent/state/windows-shell-updater-1-2026-12-18.md` | `src/domain/__tests__/windowsShellUpdater.test.ts` | The test reads this state page and asserts the open real-Windows proof record. |
| `docs/README.md` | `scripts/audit-docs.ts` and `scripts/check-doc-index.ts` | The docs index read by `audit:docs`; a missing docs row fails the checks. |
| `docs/AGENT_RULES_GENERATED_FILES.md` | `AGENTS.md` §6 | The generated-files map named by the canonical rules. |
| `docs/DEPLOY_WHAT_PUBLISHES_WHAT.md` | `AGENTS.md` §8 | The deployment map named by the landing rules. |
| `docs/FULL_SWEEP_SKILL.md` | `AGENTS.md` *Full sweep* | The portable full-sweep skill named by the canonical rules. |
| `docs/HOW_TO_UPDATE_RELEASE_FROM_MAIN.md` | `src/domain/humanAttentionRegister.ts` (`verify:human-register`) | The owner register cites this release procedure; the register check verifies the path. |
| `docs/MISSION_GOALS.md` | `prompts/master_system_prompt.md` §1 | The paste-ready mission form named by the protected master prompt. |
| `docs/RECEIPTS_SKILL.md` | `AGENTS.md` *Receipts* | The receipts block spec named by the canonical rules. |
| `docs/agent/README.md` | `scripts/audit-docs.ts` and `scripts/check-doc-index.ts` | The agent docs index; its state and findings tables are checked by `verify:agent-index`. |
| `docs/agent/MEMORY_JOGGER.md` | `scripts/lib/teamWake.ts` / `verify:wake-cards`, and every poll | Read first on every poll; the wake-card check reads its jogger pointer line. |
| `docs/agent/V3_TAG.md` | `docs/agent/rules/ALPHA_3_RELEASE_READINESS.md` | The release-readiness rule points to this tag state page. |
| `docs/archive/ai-studio-qa-run-a.md` | `prompts/preflight/uni/run/agent-optimization-audit.md` | The protected preflight prompt names it as the run behind the platform facts. |
| `docs/archive/antigravity-qa-run-a.md` | `prompts/preflight/uni/run/agent-optimization-audit.md` | The protected preflight prompt names it as the run behind the platform facts. |
| `docs/agent/platforms/claude.md` | `scripts/regen-agent-config.ts` (`verify:agent-config`) | Source delta for `CLAUDE.md`; the check requires the generated primer to match it. |
| `docs/agent/platforms/cline.md` | `scripts/regen-agent-config.ts` (`verify:agent-config`) | Source delta for `.clinerules`; the check requires the generated primer to match it. |
| `docs/agent/platforms/copilot.md` | `scripts/regen-agent-config.ts` (`verify:agent-config`) | Source delta for `.github/copilot-instructions.md`; the check requires the generated primer to match it. |
| `docs/agent/platforms/cursor.md` | `scripts/regen-agent-config.ts` (`verify:agent-config`) | Source delta for `.cursor/rules/project.mdc`; the check requires the generated primer to match it. |
| `docs/agent/platforms/freebuff.md` | `scripts/regen-agent-config.ts` (`verify:agent-config`) | Source delta for `FREEBUFF.md`; the check requires the generated primer to match it. |
| `docs/agent/platforms/gemini.md` | `scripts/regen-agent-config.ts` (`verify:agent-config`) | Source delta for `GEMINI.md`; the check requires the generated primer to match it. |
| `docs/agent/platforms/roo.md` | `scripts/regen-agent-config.ts` (`verify:agent-config`) | Source delta for `.roorules` and `.roo/rules/project.md`; the check requires both primers to match it. |
| `docs/agent/platforms/windsurf.md` | `scripts/regen-agent-config.ts` (`verify:agent-config`) | Source delta for `.windsurfrules`; the check requires the generated primer to match it. |
| `docs/agent/rules/` (40 Markdown pages) | `scripts/check-doc-index.ts` (`verify:agent-index`), `scripts/regen-agent-config.ts` (`verify:agent-config`), and the reading cycle | Agents load the rules from this folder; its pages explain `AGENTS.md` and feed the generated platform primers. It stays at `docs/agent/rules/`. |
| `AGENTS.md` | `scripts/agent-rules.ts` (`rules:load`), `scripts/verify-agent-config.ts`, and every platform instruction file | The canonical rules file; it is loaded on every task and every platform primer names it as the source. |
| `GEMINI.md` | `scripts/verify-agent-config.ts` and `scripts/regen-agent-config.ts` | Gemini loads its rule file at the repo root; it is generated from `AGENTS.md` plus the Gemini delta. |
| `FREEBUFF.md` | `scripts/verify-agent-config.ts` and `AGENTS.md` §1 | The Freebuff runner reads its rules from the repo root; `AGENTS.md` points to this file. |
| `CLAUDE.md` | `scripts/verify-agent-config.ts` and `scripts/regen-agent-config.ts` | Claude Code loads its rule file at the repo root; it is generated with the engine digest and Claude delta. |
| `.github/copilot-instructions.md` | `scripts/verify-agent-config.ts` and `scripts/regen-agent-config.ts` | GitHub Copilot loads it at this fixed path; it is generated with the engine digest and Copilot delta. |
| `.cursor/rules/project.mdc` | `scripts/verify-agent-config.ts` and `scripts/regen-agent-config.ts` | Cursor loads it at this fixed path; it carries the pointer to `AGENTS.md` and the Cursor delta. |
| `.cursor/rules/engine-and-features.mdc` | `scripts/verify-agent-config.ts` | Path-scoped Cursor rule; the check requires its canonical `AGENTS.md` §3 pointer. |
| `.cursor/rules/android-wrapper.mdc` | `scripts/verify-agent-config.ts` | Path-scoped Cursor rule; the check requires its canonical `AGENTS.md` §2 pointer. |
| `.windsurfrules` | `scripts/verify-agent-config.ts` and `scripts/regen-agent-config.ts` | Windsurf loads it at the repo root; it is generated with the engine digest and Windsurf delta. |
| `.clinerules` | `scripts/verify-agent-config.ts` and `scripts/regen-agent-config.ts` | Cline loads it at the repo root; it is generated with the engine digest and Cline delta. |
| `.roorules` | `scripts/verify-agent-config.ts` and `scripts/regen-agent-config.ts` | Older Roo releases load it at the repo root; it is generated with the engine digest and Roo delta. |
| `.roo/rules/project.md` | `scripts/verify-agent-config.ts` and `scripts/regen-agent-config.ts` | Current Roo releases load it at this fixed path; it is the byte-identical twin of `.roorules`. |
| `prompts/master_system_prompt.md` | `scripts/agent-rules.ts` (`rules:load`) and `scripts/verify-agent-config.ts` | The protected core prompt loaded with the other binding rules; the platform checks require its directive and pointers. |
