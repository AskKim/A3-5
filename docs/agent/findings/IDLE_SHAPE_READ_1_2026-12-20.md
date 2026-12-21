SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Idle shape read 1 — open work-order rows, stale paths and retired commands — 2026-12-20

**Last-Edited Timestamp:** 2026-12-20

## PART 1 — FOR HUMANS

Read-only check of every open row (`[TODO]`/`[WIP]`) in `AskKim/staging` `plans/`
against `AskKim/A3-5` `origin/main` (`25d07ca12`) and `AskKim/staging` `origin/main`
(`daef977`). Shape 19 of `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` (sweep of the open
list for stale paths/commands). No source, plan, gate or branch was changed by this read.

Totals: open rows checked: 92; rows with a stale path or retired command: 19.

Bad rows (one line each):

- `handoff-v4-post-extraction-launch-readiness.yaml:12` — stale path scripts/verify-shareable-identifiers.ts
- `handoff-v4-post-extraction-launch-readiness.yaml:13` — stale path scripts/verify-opt-in-exports.ts
- `handoff-v4-post-extraction-launch-readiness.yaml:14` — stale path android-wrapper/BRIDGE_CONTRACT.md; stale path scripts/verify-bridge-contract.ts; stale path scripts/verify-wrapper-config.ts; stale path res/values/strings.xml
- `handoff-v4-post-extraction-launch-readiness.yaml:15` — stale path scripts/verify-starter-demo.ts
- `handoff-v4-post-extraction-launch-readiness.yaml:16` — stale path scripts/verify-readme-claims.ts
- `handoff-v4-post-extraction-launch-readiness.yaml:17` — stale path android-wrapper/BRIDGE_CONTRACT.md; stale path scripts/verify-agent-entry.ts
- `handoff-v4-post-extraction-launch-readiness.yaml:18` — stale path .github/workflows/pages.yml; stale path android-wrapper/BRIDGE_CONTRACT.md; stale path scripts/verify-pages-showcase.ts
- `handoff-opfs-sahpool-hardening.yaml:8` — stale path src/engine/storage/sqliteOpfsVfsAdapter.ts
- `handoff-opfs-sahpool-hardening.yaml:10` — stale path scripts/verify-syntax-floor.ts
- `handoff-opfs-sahpool-hardening.yaml:11` — stale path src/engine/storage/README.md
- `handoff-v4-barrel-and-import-cleanup.yaml:8` — stale path src/engine/render/index.ts; stale path src/features/viewport/index.ts
- `handoff-v4-barrel-and-import-cleanup.yaml:9` — stale path src/engine/render/pdfWriter.ts
- `handoff-v4-barrel-and-import-cleanup.yaml:11` — stale path src/engine/__tests__/binaryEncoding.test.ts; stale path src/features/document-export/__tests__/printPreviewHelpers.test.ts
- `workorder-after-tag-tidy.yaml:5` — retired command npm run verify:plan-freshness
- `handoff-v4-boot-lock-shims-and-cutover.yaml:8` — stale path packages/engine/vitest.config.ts
- `workorder-network-gain-loss-1.yaml:35` — stale path docs/plans/workorder-after-tag-tidy.yaml
- `handoff-v4-engine-extraction.yaml:16` — retired command npm run verify:plans
- `handoff-v4-engine-extraction.yaml:17` — retired command npm run verify:remaining-work
- `handoff-v4-engine-extraction.yaml:20` — stale path src/engine/storage/sqliteOpfsVfsAdapter.ts

## PART 2 — FOR AI / DEVELOPERS

Read-only check. Method: enumerate every `[TODO]`/`[WIP]` row in `AskKim/staging` `plans/`
(92 rows), extract paths and `npm run` commands, test each against `AskKim/A3-5` and
`AskKim/staging` `origin/main` file sets and the A3-5 `package.json` scripts. A row is bad if any
named path is absent from both repos or any named `npm run` script is absent. New-file targets
explicitly marked "New page/file" were excluded. No source, plan, gate, branch or README row
semantics were changed beyond indexing this page.
