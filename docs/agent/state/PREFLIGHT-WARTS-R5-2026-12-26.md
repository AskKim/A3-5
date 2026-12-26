SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Preflight warts — row R5 (2026-12-25 order, run 2026-12-26)

**Last-Edited Timestamp:** 2026-12-26

**Row:** `R5` of `AskKim/staging` `plans/workorder-preflight-warts-2026-12-25.yaml` (CI health: ci-guide HIGH 1, MED 2). All three items of the row were already fixed on `origin/main` before this run; this page records the re-check evidence and closes the row.

**Base:** `AskKim/A3-5` `origin/main` `f17463645`.

## PART 1 — FOR HUMANS

All three R5 items are already on `main`. No source, build or test edit was needed in this run.

1. **Mock herd fixture test.** The two failing big-herd cases in the recorded sweep were caused by the backup seal change to canonical JSON (`03619a933`) landing before the last two fixtures were resealed (`14b71a772`, `d2f46b22c`, both after the sweep base `20a707d0d` at 19:00 UTC on 2026-12-25). On current `main`, `npx vitest run src/domain/__tests__/mockHerdsFixtures.test.ts` passes 7 of 7, three runs in a row. Nothing was allowlisted.
2. **Preflight exclusion.** `prompts/preflight/uni/` is excluded from `scanPromptsFolderOnDisk` (`vite.config.ts:70`) and from the published prose corpus (`scripts/vite-plugin-prompts-prose.ts:80`), landed in `c8729abfb`. The prompt corpus tests (`promptsCatalog`, `promptsDirectory`) pass 17 of 17.
3. **Gzip budget.** The same `c8729abfb` trim also drops the unreferenced hashed sqlite wasm asset and the browser-chrome favicons/mask icon from the precache. The keeper build (`npm run build`, base `/`) now measures **2,589.4 KB gzip total** (raw 6,744.4 KB), down from 3,097.4 KB in the order and under the unchanged 2,900 KB advisory budget.

## PART 2 — FOR AI / DEVELOPERS

- Keeper build: `npm run build`, base `/`, entry `assets/index-CPhYxAnj.js`, `builtAt` `2026-12-26T02:05:52.024Z`, `dev: false`.
- `npm run verify:indexability` — PASS (10 pages, 10 sitemap URLs, no reachable artifact above 100 KB outside JS/CSS).
- `npm run verify:bundle-budget` — PASS for both directions: dev preview (base `/A3-5/`) and keeper (base `/`).
- No gate, ceiling, workflow, prompt or `AGENTS.md` change; the 2,900 KB budget and `fail-on-exceed: false` stay as they are.

### Limits

- The 2-of-7 local failure was recorded in the order against the stale sweep tree; it was not reproduced on current `main`.
- The gitignored sweep report under `prompts/preflight/uni/reports/` was not present or rewritten.
