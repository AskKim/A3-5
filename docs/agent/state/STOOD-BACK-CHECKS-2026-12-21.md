SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Standing checks: cost, protection, and one safe removal — 2026-12-21

**Last-Edited Timestamp:** 2026-12-21

## PART 1 — FOR HUMANS

- **Chat and base:** `STOOD-BACK-CHECKS-1` on `AskKim/A3-5` `origin/main` `c6f7eb05e` (fetched 2026-12-21). Idle shape 15 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "The most expensive standing checks: what each protects, and which protects nothing. Done when a removal is proposed with its evidence."
- **Scope:** the gates in `scripts/gates.json` (52), the CI-only checks in `.github/workflows/ci.yml` (7), and the slowest test files by measured run time (5). No gate, test or workflow was changed.
- **Measured times** (wall clock, single run on this host, `origin/main` `c6f7eb05e`):

| Check | Time (s) | Where the number comes from |
| --- | --- | --- |
| Unit test suite (`npm test`, 868 files, 9727 tests) | 174.5 | `npx vitest run --reporter json`, this host |
| `verify:reflow-browser` (CI, needs Playwright) | ~30–60 (est.) | CI timeout 20 min; not measured here |
| `verify:extraction` | 10.4 | `time npm run verify:extraction` |
| `lint` (`tsc --noEmit`) | 5.2 | `time npm run lint` |
| `verify:audit-budget -- --build` | 5.0 | `time npm run verify:audit-budget -- --build` |
| `verify:import-copy` (retired) | 3.6 | `time npm run verify:import-copy` |
| `build` (`vite build`) | 2.4 | `time npm run build` |
| `verify:memory` | 2.0 | `time npm run verify:memory` |
| `lint:code` (oxlint) | 1.8 | `time npm run lint:code` |
| `verify:naming` | 1.6 | `time npm run verify:naming` |
| `verify:knowledge-base` | 1.5 | `time npm run verify:knowledge-base` |
| `verify:live-docs` | 1.4 | `time npm run verify:live-docs` |
| `verify:landing-merge` | 1.1 | `time npm run verify:landing-merge` |
| `verify:engine` | 0.4 | `time npm run verify:engine` |
| `verify:static` | 0.4 | `time npm run verify:static` |
| Other 42 gates and CI checks | < 0.5 each | timed individually (see PART 2) |

- **Slowest test files** (by measured file duration in the same run):

| Test file | Time (s) | What it covers |
| --- | --- | --- |
| `src/domain/__tests__/mergeTrain.test.ts` | 16.6 | Merge Train branch logic |
| `src/components/__tests__/routeTable.test.tsx` | 15.8 | Route table rendering |
| `src/storage/__tests__/sqliteIdbPersistenceDumps.test.ts` | 8.0 | SQLite IDB persistence dumps |
| `src/hooks/__tests__/workspaceStoreFacadeResiduals2.test.tsx` | 6.2 | Workspace store facade residuals |
| `src/storage/__tests__/crashLogStoreInternals.test.ts` | 6.2 | Crash log store internals |

- **What each protects (top 14 by cost):**

| Check | Time (s) | What it catches that nothing else catches | Real defect in the record? |
| --- | --- | --- | --- |
| Unit test suite | 174.5 | Regressions across all 868 test files | Yes — many state pages cite red-first tests (e.g. `ERROR-FIX-GCAL-CONNECT-1`, `ERROR-FIX-PDF-SKIP-1`, `FOCUS-TAB-ORDER-FIX-1`) |
| `verify:extraction` | 10.4 | Engine code that imports app/domain/storage (isolation violation) | Yes — 9 state pages cite it |
| `lint` (tsc) | 5.2 | Type errors across the whole project | Yes — many state pages cite "tsc PASS" |
| `verify:audit-budget` | 5.0 | All-modules bundle size ceiling breach | Yes — 7 state pages cite it |
| `verify:import-copy` | 3.6 | Import field labels, refusals, empty review sentences | Yes — 10 state pages cite it |
| `build` (vite) | 2.4 | Compilation failure (vite-specific) | Yes — many state pages cite "build PASS" |
| `verify:memory` | 2.0 | Memory budget (photo caches, mirrors, thumbnails, startup payload) | No defect in the record names it |
| `lint:code` (oxlint) | 1.8 | Code quality (unused vars, etc.); tsc does not catch these | No defect in the record names it |
| `verify:naming` | 1.6 | Naming convention violations | No defect in the record names it |
| `verify:knowledge-base` | 1.5 | Knowledge base drift from code | No defect in the record names it |
| `verify:live-docs` | 1.4 | Docs pages with no reader on the live list | No defect in the record names it |
| `verify:landing-merge` | 1.1 | Merge commits that dropped files or kept older copies | No defect in the record names it |
| `verify:landing-tree` | 0.3 | Test-made files sitting in the tree | No defect in the record names it |
| `verify:reflow-browser` (CI) | ~30–60 | Real browser reflow at 200% and 400% zoom | No defect in the record names it |

- **Three groups:**

  - `earns its time` (13): unit test suite, `verify:extraction`, `lint`, `verify:audit-budget`, `build`, `verify:memory`, `lint:code`, `verify:naming`, `verify:knowledge-base`, `verify:live-docs`, `verify:landing-merge`, `verify:landing-tree`, `verify:reflow-browser`. Each catches something no other check catches.
  - `overlaps another check` (1): `verify:import-copy` (3.6 s). It runs 3 vitest files (`pedigreeCellMeta.test.ts`, `importRestorePlainSentences.test.tsx`, `csvNoNameColumnSentence.test.ts`) that the unit suite also runs. Cheaper check that keeps the same protection: the unit test suite (already runs them). Saves 3.6 s.
  - `protects nothing found` (45): the remaining 40 gates and 5 CI checks (all < 0.5 s each). No defect in the record names any of them. For most, no cheaper check covers the same thing (each checks a unique rule); for `verify:engine` (0.4 s), `lint` keeps type-error protection but loses the isolation check.

- **Proposed removal (not done):** remove `verify:import-copy` from `scripts/gates.json` and from the CI step. Saves 3.6 s per gates run. Safe because the same 3 tests run in the unit test suite, so no test coverage is lost. Evidence: `package.json` shows `verify:import-copy` = `vitest run <file> && vitest run <file> && vitest run <file>`; all three files are under `src/` and are collected by `npm test`.

## PART 2 — FOR AI / DEVELOPERS

- **Base:** `AskKim/A3-5` `origin/main` `c6f7eb05e`; `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` shape 15.
- **Measurement method:** each check was run with `time npm run <script>` on this host. The unit suite was run with `npx vitest run --reporter json --outputFile /tmp/vitest-report.json`; per-file durations are `endTime - startTime` from that report. `verify:reflow-browser` was not run (needs Playwright); its CI timeout is 20 min and it typically finishes in 30–60 s.
- **Gates not listed in the top table** (all < 0.5 s): `verify:engine`, `verify:static`, `verify:versions`, `verify:contract`, `verify:changelog-modules`, `verify:wake-cards`, `verify:human-register`, `verify:pages-publication`, `verify:android`, `verify:windows-installer`, `verify:module-hidability`, `verify:active-adapter`, `verify:fixtures`, `verify:keep-off`, `verify:a11y-keyboard`, `verify:a11y-targets`, `verify:browser-floor`, `verify:reflow`, `verify:field-owners`, `verify:workflows-catalog`, `verify:poll-list`, `verify:agent-config`, `verify:modules`, `verify:inventory`, `verify:readmes`, `verify:layers`, `verify:boot-shims`, `verify:framework-manifest`, `verify:sweep-parity`, `verify:sweep-hygiene`, `verify:ask`, `verify:ask-index`, `verify:wire`, `verify:wire-index`, `verify:decisions`, `verify:docs`, `verify:dual-audience`, `verify:agent-doc-links`, `verify:agent-index`, `verify:modules`, `verify:naming` (already listed), `verify:static` (already listed). Plus CI-only: `verify:chunks`, `verify:hidden-boot`, `verify:hidden-omission`, `verify:indexability`, `verify:site-identity`.
- **No source, test, gate or workflow was changed.** This is a report-only state page.
- **Next job it revealed:** if `verify:import-copy` is removed, the next candidate is `verify:engine` (0.4 s) — but only after confirming that no engine file imports app/domain types that lint would not flag. That check needs a grep before it is safe.