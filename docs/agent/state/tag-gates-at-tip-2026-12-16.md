SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — tag gates and tests at fresh main tip, 2026-12-16

**Last-Edited Timestamp:** 2026-12-16
**Chat:** Freebuff (this chat)
**Branch:** `check/tag-gates-at-tip-2026-12-16`
**Checked tip:** `f8333a83bf8293fce73b75fca32ee3a552585dc5` (`f8333a83b`), fresh `origin/main` on a clean checkout
**Scope:** report only. No code, budgets, decisions, `TAG_READINESS`, screenshots or verdict were changed.
**Current re-check tip:** `1909ebfbeb4ec5a9c844ff3cc6056f95498b1a79` (`1909ebfbe`), fresh `origin/main` on a clean checkout. See "Re-checked at tip" below; the earlier run at `f8333a83b` is kept as history.

## Re-checked at tip — 2026-12-16

**Checked tip:** `1909ebfbeb4ec5a9c844ff3cc6056f95498b1a79` (`1909ebfbe`), fresh `origin/main` on a clean checkout, branch `check/tag-gates-recheck-2026-12-16`. This tip includes the 2B test fix `1909ebfbe` and the live-proof lines on rows 1 and 3 `8fac4f5f7`.

**Result: all checks are green at `1909ebfbe`.** No gate failed, no test failed, and no new red test appeared. The earlier run at `f8333a83b` remains below as history.

| Check | Command | Result | What it reported |
| --- | --- | --- | --- |
| Static gates | `npm run verify:gates` | PASS (exit 0) | `[verify:gates] PASS — every gate in this half is green.` The list in `scripts/gates.json` holds 56 entries. The coverage floor is not run by this command; the test suite was run separately below. |
| Docs audit | `npm run audit:docs -- --check` | PASS (exit 0) | 4,483 files scanned, 70 READMEs, 0 findings; all checks OK, including 448 pages with both halves. |
| Agent doc links | `npm run verify:agent-doc-links` | PASS (exit 0) | 3,016 Markdown links across 442 files and 216 `#fragment` targets resolve. |
| Doc claims | `npm run check:doc-claims` | PASS (exit 0) | 1,322 sources read; every claimed path, `npm run` name, `?route=` value and page is backed by the tree. |
| Wire entries | `npm run verify:wire` | PASS (exit 0) | 7 author files, 315 entries; newest 2026-12-16 14:05 CST by casey. Legacy warnings named older entries that predate the base-and-direction rule; none failed. |
| Wire index | `npm run verify:wire-index` | PASS (exit 0) | `INDEX.md` matches 7 author files holding 315 entries. |
| Chunk budget | `npm run verify:chunks` | PASS (exit 0) | Keeper: 108 chunks, 630 static edges, 0 cycles, largest code chunk 370 KiB (`index-Duf1LIeE.js`), precache 128 entries / 4,397 KiB, boot 25 chunks / 1,212 KiB. Warnings: boot closure 25 is under 29; four allowlisted names differ because 28 modules are hidden. Every bundle budget held. |
| Bundle budget, both directions | `npm run verify:bundle-budget` | PASS (exit 0) | Dev preview and keeper are both under their ceilings. Keeper matches `verify:chunks` above; dev preview passed too. |
| Production build | `npm run build` | PASS (exit 0) | 2,775 modules transformed; entry `assets/index-Duf1LIeE.js`, 378,394 B (Vite printed 378.39 kB); built in 2.68s. |
| Test suite | `npm test` | PASS (exit 0) | 764 test files passed; 8,306 tests passed; 0 failed; 0 skipped. |

### Test suite and known red tests

- `npm test` (`vitest run`) finished with exit 0:
  `Test Files  764 passed (764)`, `Tests  8306 passed (8306)`, and no failed or skipped lines.
- `docs/agent/known-red-tests.json` holds `"tests": []`. Nothing is recorded there as known red. Because no test failed, there is nothing to compare and no new red test.
- Duration: `325.93s` (tests 53%, environment 29%, import 11%, setup 3%, transform 3%).

### Production build and ceiling

- Entry bundle: `assets/index-Duf1LIeE.js`, **378,394 bytes** (369.53 KiB; Vite printed `378.39 kB`).
- `dist/build.json` after the checks:
  `{"entry":"assets/index-Duf1LIeE.js","appVersion":"0.1.0-alpha.3","builtAt":"2026-12-16T21:09:51.164Z","commit":"1909ebfb","dev":false}`.
- Keeper ceiling: 372 KiB = **380,928 bytes** in `scripts/chunk-budget.json`; headroom is **2,534 bytes** (about 2.5 KiB). Dev preview ceiling: 373 KiB.
- Chunk ceilings: 112 chunks, 641 static edges, 132 precache entries, 4,488 KiB precache, 29 boot chunks, 1,213 KiB boot. Measured keeper: 108 chunks, 630 edges, 128 entries / 4,397 KiB, 25 boot chunks / 1,212 KiB. Every count is under its ceiling.
- `npm run verify:bundle-budget` also passed its dev preview build: 115 chunks, 673 static edges, largest code chunk 371 KiB (`index-0Xd-bS1W.js`), precache 130 entries / 4,403 KiB, data prompts-prose 308 KiB of 352 KiB / 308 KiB precached, boot 25 chunks / 1,217 KiB.

### Scope of the re-check

This re-check changed only this state page. No code, tests, budgets, decisions, `TAG_READINESS`, screenshots, verdict or wire entry changed.

## PART 1 — FOR HUMANS

**Result: all checks are green at `f8333a83b`.** No gate failed, no test failed, and no new red test appeared.

### Checks

| Check | Command | Result | What it reported |
| --- | --- | --- | --- |
| Static gates | `npm run verify:gates` | PASS (exit 0) | `[verify:gates] PASS — every gate in this half is green.` The list in `scripts/gates.json` holds 56 entries. The coverage floor is not run by this command; the test suite was run separately below. |
| Docs audit | `npm run audit:docs -- --check` | PASS (exit 0) | 4,419 files scanned, 70 READMEs, 0 findings; all checks OK, including 444 pages with both halves. |
| Agent doc links | `npm run verify:agent-doc-links` | PASS (exit 0) | 2,943 Markdown links across 438 files and 216 `#fragment` targets resolve. |
| Doc claims | `npm run check:doc-claims` | PASS (exit 0) | 1,318 sources read; every claimed path, `npm run` name, `?route=` value and page is backed by the tree. |
| Wire entries | `npm run verify:wire` | PASS (exit 0) | 7 author files, 315 entries; newest 2026-12-16 14:05 CST by casey. Legacy warnings named older entries that predate the base-and-direction rule; none failed. |
| Wire index | `npm run verify:wire-index` | PASS (exit 0) | `INDEX.md` matches 7 author files holding 315 entries. |
| Chunk budget | `npm run verify:chunks` | PASS (exit 0) | Keeper: 108 chunks, 630 static edges, 0 cycles, largest code chunk 370 KiB (`index-CoJ9FCLu.js`), precache 128 entries / 4,397 KiB, boot 25 chunks / 1,212 KiB. Warnings: boot closure 25 is under 29; four allowlisted names differ because 28 modules are hidden. Every bundle budget held. |
| Bundle budget, both directions | `npm run verify:bundle-budget` | PASS (exit 0) | Dev preview and keeper are both under their ceilings. Keeper matches `verify:chunks` above; dev preview passed too. |
| Production build | `npm run build` | PASS (exit 0) | 2,775 modules transformed; entry `assets/index-CoJ9FCLu.js`, 378,394 B (Vite printed 378.39 kB); built in 1.10s. |
| Test suite | `npm test` | PASS (exit 0) | 764 test files passed; 8,305 tests passed; 0 failed; 0 skipped. |

### Test suite and known red tests

- `npm test` (`vitest run`) finished with exit 0:
  `Test Files  764 passed (764)`, `Tests  8305 passed (8305)`, and no failed or skipped lines.
- `docs/agent/known-red-tests.json` holds `"tests": []`. Nothing is recorded there as known red. Because no test failed, there is nothing to compare and no new red test.
- Duration: `182.38s` (tests 54%, environment 27%, import 11%, transform 5%, setup 3%).

### Production build and ceiling

- Entry bundle: `assets/index-CoJ9FCLu.js`, **378,394 bytes** (369.53 KiB; Vite printed `378.39 kB`).
- `dist/build.json` after the checks:
  `{"entry":"assets/index-CoJ9FCLu.js","appVersion":"0.1.0-alpha.3","builtAt":"2026-12-16T20:30:01.181Z","commit":"f8333a83","dev":false}`.
- Keeper ceiling: 372 KiB = **380,928 bytes** in `scripts/chunk-budget.json`; headroom is **2,534 bytes** (about 2.5 KiB). Dev preview ceiling: 373 KiB.
- Chunk ceilings: 112 chunks, 641 static edges, 132 precache entries, 4,488 KiB precache, 29 boot chunks, 1,213 KiB boot. Measured keeper: 108 chunks, 630 edges, 128 entries / 4,397 KiB, 25 boot chunks / 1,212 KiB. Every count is under its ceiling.

### Files touched and scope

This page and the two README index rows only. No `TAG_READINESS`, screenshots, app code, tests, budgets, decisions or wire entry changed.

## PART 2 — FOR AI / DEVELOPERS

- **Clean checkout:** `git fetch origin +refs/heads/main:refs/remotes/origin/main`, then `git checkout -B check/tag-gates-at-tip-2026-12-16 origin/main`; `git rev-parse origin/main` printed `f8333a83bf8293fce73b75fca32ee3a552585dc5`. `git status --short` was empty before checks. Node `v24.22.1`, npm `11.19.1`.
- **Static gates:** `npm run verify:gates` exit 0; `scripts/gates.json` has 56 entries; output ended with `[verify:gates] PASS — every gate in this half is green.` and the coverage-floor notice.
- **Docs checks (all exit 0):**
  - `npm run audit:docs -- --check` — `[audit:docs] 4419 files scanned, 70 README(s), 0 finding(s).`
  - `npm run verify:agent-doc-links` — `PASS — 2943 Markdown link(s) across 438 file(s) ... and 216 #fragment(s) match a heading`.
  - `npm run check:doc-claims` — `PASS — 1318 source(s) read, and every path, npm run name, ?route= value and page a sentence claims is backed by the tree`.
  - `npm run verify:wire` — `PASS — 7 author file(s), 315 entry(s); newest 2026-12-16 14:05 CST by casey; read as plain text with no engine loaded, one writer per file.` It printed `LEGACY` warnings for older entries predating the base-and-direction rule (32 more predate the rule; `--verbose` lists them all); exit 0.
  - `npm run verify:wire-index` — `PASS — docs/agent/team/wire/INDEX.md matches 7 author file(s) holding 315 entry(s).`
- **Chunk and bundle budget (both exit 0):**
  - `npm run verify:chunks` — `[verify:chunks] 108 chunks, 630 static edges, 0 distinct cycle(s)`; `budget — 108 chunks, 630 static edges, largest code chunk 370 KiB (index-CoJ9FCLu.js), precache 128 entries / 4397 KiB, data prompts-prose 0 KiB of 352 KiB derived ceiling / 0 KiB precached, boot 25 chunks / 1212 KiB`; `PASS — no new circular chunk imports, every bundle budget held.`
  - `npm run verify:bundle-budget` — dev preview: `115 chunks, 673 static edges, largest code chunk 371 KiB (index-CB1wW5KS.js), precache 130 entries / 4403 KiB, data prompts-prose 308 KiB of 352 KiB derived ceiling / 308 KiB precached, boot 25 chunks / 1217 KiB`, PASS; keeper rebuilt base `/`: `108 chunks, 630 static edges, largest code chunk 370 KiB (index-CoJ9FCLu.js), precache 128 entries / 4397 KiB, boot 25 chunks / 1212 KiB`, PASS; final line `PASS — every direction is under its own ceiling (dev preview (base /A3-5/); keeper (base /)), so a merge of this tree stays inside both budgets.`
- **Build:** `npm run build` exit 0. Log: `✓ 2775 modules transformed.`, `dist/assets/index-CoJ9FCLu.js 378.39 kB`, `✓ built in 1.10s`. Vite also printed the existing `configLoader: 'native'` warning about extensionless imports; it was non-fatal. `dist/build.json` read `{"entry":"assets/index-CoJ9FCLu.js","appVersion":"0.1.0-alpha.3","builtAt":"2026-12-16T20:30:01.181Z","commit":"f8333a83","dev":false}`; `stat -c%s dist/assets/index-CoJ9FCLu.js` printed `378394`. The 372 KiB keeper ceiling is `380928` bytes, leaving `2534` bytes.
- **Tests:** `npm test` (`vitest run`) exit 0; `Test Files  764 passed (764)`, `Tests  8305 passed (8305)`, 0 failed, 0 skipped; `Duration 182.38s`. `docs/agent/known-red-tests.json` has `"tests": []`, so there were no known red rows; with zero failures there are no new red tests.
- **Checks after writing this page and README rows:** `git diff --check`, `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `npm run check:doc-claims`, `npm run verify:wire`, `npm run verify:wire-index`, `npm run verify:gates` — all pass.
- **Files touched:** `docs/agent/state/tag-gates-at-tip-2026-12-16.md`, `docs/README.md`, `docs/agent/README.md`. No `TAG_READINESS`, screenshots, app code, tests, budgets, decisions, deploy files or wire entry changed.
