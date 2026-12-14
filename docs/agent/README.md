SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Agent rules reference pages

## PART 1 — FOR HUMANS

The always-loaded rule files stay short on purpose. This folder holds the longer explanations behind
their one-line rules: reading order, plan claims, live hosting, iPhone storage and the full sweep.

## PART 2 — FOR AI / DEVELOPERS

Binding detail behind the one-line rules in `AGENTS.md`, `GEMINI.md` and
`prompts/master_system_prompt.md`. The always-loaded files keep the rules that must bite in the first
few tool calls; these pages hold the tables, edge cases and mechanics those rules point at.

They live in this subfolder so a cleanup pass over `docs/` can remove scratch material without
touching them. A page here is not scratch: deleting one deletes a rule's explanation, so remove it
only together with the pointer to it in the always-loaded file.

| Page | What it holds |
| --- | --- |
| [`AGENT_READING_MAP.md`](./AGENT_READING_MAP.md) | Read order, per-platform file, ledgers to query instead of open, and where each rule's canonical text lives. |
| [`PLAN_LIFECYCLE.md`](./PLAN_LIFECYCLE.md) | Claim lifetimes, parent/child claims, labels, `verify:plans` and why the decision ledger needs no claim pair. |
| [`WORK_ORDER_PROTOCOL.md`](./WORK_ORDER_PROTOCOL.md) | Startup `PLANS:` check, work-order YAML schema, decision-ledger milestone, resume and clear rules. |
| [`HIDE_MODULE.md`](./HIDE_MODULE.md) | The 4-part `hide-module` system (runtime filter, Vite screen/panel stubber, payload pruner, changelog sync) vs `hider-helper`. |
| [`MODULE_FIELD_HOMES.md`](./MODULE_FIELD_HOMES.md) | The rule that a field or a button belongs to the module that displays it, its three homes, and the audit of what is still floating. |
| [`SHAPES_AND_WORDS.md`](./SHAPES_AND_WORDS.md) | The app's shapes and words, for anyone designing a module or the engine: the ten groupings, the two shapes the engine is missing, item versus event, the two kinds of file, and Kim's cull vocabulary. |
| [`MODULES_AND_OVERLAPS.md`](./MODULES_AND_OVERLAPS.md) | The module plan and where modules meet, the companion to `SHAPES_AND_WORDS.md`: which module holds each thing, which module owns it, the calendar versus the breeding calendar, the three Admin charts, and the corrections that cross-check made. |
| [`LIVE_HOSTING_AND_TOPOLOGY.md`](./LIVE_HOSTING_AND_TOPOLOGY.md) | Branch topology, the live-hosting hard stops and the blocked-check remedy format. |
| [`ENGINE_REPO_SETUP.md`](./ENGINE_REPO_SETUP.md) | Owner steps to create the `engine` repository: name, visibility, the three settings, what lands first, and the one command that proves the switch. |
| [`ALPHA_3_RELEASE_READINESS.md`](./ALPHA_3_RELEASE_READINESS.md) | What `main` says about alpha.3 today, what the release gate still refuses, the commands to dispatch, and what to check after. |
| [`IOS_STORAGE_ROUTING.md`](./IOS_STORAGE_ROUTING.md) | WebKit eviction, the mandatory native-SQLite bridge route and desktop-shell parity. |
| [`PLATFORM_SHELLS.md`](./PLATFORM_SHELLS.md) | The browser / Android WebView / Apple / desktop shells and the `@engine/bridge/*` contract each one implements. |
| [`FULL_SWEEP_PHASES.md`](./FULL_SWEEP_PHASES.md) | The repo-inventory (Phase 2) and live-agent-environment (Phase 3) tables behind the full sweep. |
| [`SILENT_CATCH_REASONS.md`](./SILENT_CATCH_REASONS.md) | The durable classification of silent `catch` clauses, so a later sweep starts from written reasons. |
| [`COVERAGE_DARK_LINES.md`](./COVERAGE_DARK_LINES.md) | The ratchet's closing record: dark lines closed by tests, and the ones unreachable by design with the call-site reason. |
| [`COVERAGE_POST_SPLIT_BASELINE.md`](./COVERAGE_POST_SPLIT_BASELINE.md) | Measured 2026-12-10 coverage on both sides of the V4 engine split, the per-layer and per-folder tables, the zero-statement non-targets, the suite-health note and the re-measurement scripts. |
| [`MERGE_INTEGRITY.md`](./MERGE_INTEGRITY.md) | The landing-merge shape that deleted already-landed files, why history simplification hid it, the repair, and the guard's two legs. |
| [`SWEEP_ALREADY_RULED_OUT.md`](./SWEEP_ALREADY_RULED_OUT.md) | The sweep campaign's handoff: what the project is, the state it was verified in, every landed fix and ruled-out surface with the check behind it, what is retired, the open leads and the next entry points. |
| [`PLATFORM_RULES_FINDINGS.md`](./PLATFORM_RULES_FINDINGS.md) | What each assistant platform actually loads and the cap it enforces, the repo's ten rule primers with their measured sizes, the Freebuff-specific mechanics, and what is still to fix in the rule set. |
| [`V4_ENGINE_SHAPE_SURVEY.md`](./V4_ENGINE_SHAPE_SURVEY.md) | Where the code already holds the V4 engine shape and where it drifts, measured 2026-12-12 before the prep sets move a file: layer counts, the 7 relative engine imports, the 7 barrel gaps, the single `import.meta` use, and the V4 counts the docs still quote. |
| [`SAMPLE_DATA_AUDIT.md`](./SAMPLE_DATA_AUDIT.md) | What the built-in sample herd seeds, the validity checks it passes, the defects fixed on 2026-12-12, and the gaps that wait on an owner decision. |
| [`REMAINING_WORK.md`](./REMAINING_WORK.md) | The queue index: every open plan item grouped by claim state, each with why it is open, the next action, files, commands, acceptance and blocker, plus the ledger corrections and the owner-only decisions. |
| [`FULL_SWEEP_RUNBOOK.md`](./FULL_SWEEP_RUNBOOK.md) | The full-sweep routine moved out of `AGENTS.md`: Phase 1 gate table, guardrails, launcher steps, report contract and the live-hosting hard stop. |
| [`ARCHITECTURE_PASS_TEMPLATE.md`](./ARCHITECTURE_PASS_TEMPLATE.md) | The multi-round architecture pass: layer order, the finding bar, the four-line record, the four-part proof, the round close and what it must not grow into. |
| [`AI_STUDIO_FAST_BOOT.md`](./AI_STUDIO_FAST_BOOT.md) | The AI Studio import fast-boot facts and the three-line boot reply, moved out of `AGENTS.md` §0. |
| [`RULE_DETAILS.md`](./RULE_DETAILS.md) | Late-biting rule detail moved out of `AGENTS.md`: coverage timing, baseline builds, budget re-records, skill publishing, landing follow-through. |
| [`ENGINE_DIGEST.md`](./ENGINE_DIGEST.md) | The 2,500 B digest of non-negotiables that every generated primer for a platform without `AGENTS.md` auto-load embeds. |
| [`platforms/freebuff.md`](./platforms/freebuff.md) | Freebuff-only delta: one-line verdict, five-minute shell, sandbox reset, single Cloud browser, `cloud_git`. |
| [`platforms/gemini.md`](./platforms/gemini.md) | Gemini / AI Studio / Antigravity delta: the work-order-protocol pointer, live-hosting pointer, yield-turn and closing-line notes. |
| [`platforms/claude.md`](./platforms/claude.md) | Claude Code delta, embedded after the engine digest in `CLAUDE.md`. |
| [`platforms/copilot.md`](./platforms/copilot.md) | GitHub Copilot delta, embedded after the engine digest in `.github/copilot-instructions.md`. |
| [`platforms/cursor.md`](./platforms/cursor.md) | Cursor delta, the body of `.cursor/rules/project.mdc`. |
| [`platforms/windsurf.md`](./platforms/windsurf.md) | Windsurf delta, embedded after the engine digest in `.windsurfrules`. |
| [`platforms/cline.md`](./platforms/cline.md) | Cline delta, embedded after the engine digest in `.clinerules`. |
| [`platforms/roo.md`](./platforms/roo.md) | Roo Code delta, embedded after the engine digest in `.roorules` and its byte-identical twin `.roo/rules/project.md`. |
| [`PEDIGREE_FROM_BACKUP.md`](./PEDIGREE_FROM_BACKUP.md) | The one plain script that proves the engine runs with no browser: what a novice types, how long it takes, what the printed four-generation tree is made of, and what it does not prove. |
| [`DURABILITY_KILL_POINTS.md`](./DURABILITY_KILL_POINTS.md) | The kill test at a save, an import and an export: what the reopened app showed, the checks that prove each answer, defects DUR-1 (in-place OPFS write lost the last image) and DUR-2 (a byte-short backup was accepted) with their fixes, and the build stamp. |
