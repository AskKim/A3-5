## 07 — The engineering system

This repository treats its own correctness as a product. Almost every rule has a script that fails when
the rule is broken, and almost every generated document has a gate that fails when the document drifts.
The result is a codebase that is unusually safe to change — once you know which check answers which
question.

### PART 1 — FOR HUMANS

**Why there are so many checks.** The app holds someone's breeding records. A silent data loss, a
half-applied restore or a cached old version is much worse than a failed build. So the project encodes
each past accident as a small automatic test: "this error must never be swallowed silently", "this file
must never be edited without re-locking it", "a hidden feature must actually be absent from the
download". The checks are fast enough to run on every change, and CI runs the same list.

**What a change looks like.** Install once, make the change, run the checks, run the build, and commit.
If the change adds a dependency, a screen, a database table or a script, the knowledge base and the
generated indexes must be regenerated in the same commit; a gate tells you if you forgot.

**Where to look when something fails.** The failure message names the file and the rule. `scripts/README.md`
explains every gate in one table. This chapter explains how the pieces fit and which checks need a build.

### PART 2 — FOR AI / DEVELOPERS

**Install and run.** `npm ci` (lockfile is the contract), `npm run prepare` (git hooks), `npm run dev`
(`0.0.0.0:3000`). Node 22 is the supported runtime. Verification is two-tier: the local inner loop
runs `npm run verify:fast` (`tsc --noEmit`, `vitest run --changed --passWithNoTests`, and
`verify:gates`, ~20 s), while the outer `verify:coverage` gate (whole suite + coverage floors,
measured 109–265 s on Freebuff / ~200 s on CI) runs in GitHub Actions (`.github/workflows/ci.yml` on
`push`, `pull_request`, and `workflow_dispatch`) and locally only at explicit milestone sign-off.
`npm run verify` still chains `verify:gates` + `verify:coverage` for full local runs.
`npm run build`, `verify:chunks`, `verify:hidden-omission`, `verify:reflow-browser` and
`verify:indexability` need `dist/` and sit outside `verify` deliberately.

**The gate chain (generated).**

<!-- KB:GENERATED:GATES -->

**All npm scripts (generated).**

<!-- KB:GENERATED:SCRIPTS -->

**Dependencies (generated).**

<!-- KB:GENERATED:DEPENDENCIES -->

**Tests.** Test files live beside their subject in `__tests__/` folders (the live count is generated in chapter 01) and run under Vitest. Suites default to the `node` environment, and a file that needs a DOM opts in per file with an `@vitest-environment jsdom` pragma; `fake-indexeddb` supplies storage to those. Coverage is enforced by `verify:coverage` with per-area floors and collected by the `v8` provider, never `istanbul`; the shard
commands (`coverage:domain|components|storage|hooks|engine|native`) measure one area and enforce no floor, so
they are a diagnostic, never a substitute.

**The floor measured on main (2026-12-11).** A full `verify:coverage` on `main` at `2d1b046c` took **256 s** over **577 files** and passed: global **93.76% statements / 82.51% branches / 90.97% functions / 95.21% lines** against floors of 87/75/82/89, every per-area floor held with 3 to 9 points to spare (domain 95.55/82.48/96.46/97.28 of 92/78/93/94, components 91.97/83.27/87.10/93.20 of 84/75/77/84, storage 92.87/78.68/92.08/94.62 of 90/76/90/91, hooks 98.40/87.44/97.32/98.93 of 89/76/84/89, engine 93.41/84.91/94.47/95.41 of 85/75/90/88), and `verify:zero-coverage` found no `src/` file of 50 or more statements at 0%. CI still owns the schedule, not a different check: `npm run verify:coverage` is the same command with the same `vitest.config.ts` floors, and since 2026-12-13 CI runs it once in the required job as a report-only step (see below). The global floors now sit about 7 points under main, but their replacement belongs to P4 of `AskKim/staging/plans/handoff-v4-package-shell-and-gate-split.yaml`, which is post-release and still `[TODO]`; the raise this file's own rule implies (floor = measured − 1) is 92/81/89/94.

**Coverage is measured, not gating (owner's decision, 2026-12-11).** The full run takes more than eight minutes even on the largest machine the owner has. It was moved to CI to get it off the merge bottleneck, and then no one watched it there. While agents land in parallel it also fails for reasons that have nothing to do with the change under test. So the required `Test, Typecheck & Build` job runs it once, in a `continue-on-error` step: the step reports a coverage pass or fail and cannot fail the check, so the floor can never block a push or a pull request. That same run writes `coverage/vitest-report.json`, and the next step blocks only on a red test that is not on `docs/agent/known-red-tests.json`. The command and the `vitest.config.ts` floors are unchanged; no check was deleted and nothing moved out of the repo. The twice-daily agent run is still the real watch, and a manual run is one click on `ci.yml` in the Actions tab.

**Measured baseline (2026-12-08).** A full `verify:coverage` run took **275.0 s wall clock** while its
per-file durations summed to **259.0 s** across **491 files** and **4,653 tests** — an effective
parallelism of about **0.94**, so the run is near-serial and the wall time is set by the slowest
worker, not by the suite size (subsequent 2026-12-08/09 runs with `maxWorkers` floor 4 and fake-timer isolation removed measured 109–236 s on Freebuff and 365.56 s on a loaded 2-core VM across 503 files / 4,766 tests). Git hooks (`.githooks/pre-commit`, `.githooks/pre-push`) and the Merge Train (`.github/workflows/land-queue.yml`) intentionally skip `verify:coverage`, while post-merge `.github/workflows/ci.yml` and release workflows run it on 4-core runners. Remaining pre-V3 runtime hotspots uncovered by the 2026-12-08 audit are: uncached `initSqlJs(config)` WASM compilation on every adapter open in `src/storage/webSqliteRuntime.ts` (`createSqlJsStatic`) and `packages/engine/src/engine/storage/sqliteWasmStorageAdapter.ts` (`initialize`); unnecessary `@vitest-environment jsdom` pragmas on 6 zero-DOM worker/props suites and 6 `localStorage`-only storage suites; 16 child Node process spawns (`spawnSync`) in `sweepParity.test.ts` and `mergeTrain.test.ts`; 100k-iteration PBKDF2 fixtures in UI backup/restore and clock-skew suites; and unstubbed `window.scrollTo` stderr stack allocation in `vitest.setup.jsdom.ts`. That baseline is what a pool, worker-count or isolation-heuristic
change is measured against, before and after; it is a measurement, not a target. A change to the SQLite split, a restore path, the store
contract or an engine should add or update a test in the matching folder; the component suites render
real components with only ports mocked. For the V4 framework split, note five gate couplings: (1)
`tsconfig.engine.json` currently inherits `"types": ["vite/client", "vite-plugin-pwa/client"]` and
`"jsx": "react-jsx"` from `tsconfig.json` while `rehearse-engine-extraction.ts` symlinks root
`node_modules` and skips `__tests__`, so standalone `@engine/*` + `@features/*` compilation must tighten
to `"types": []`; (2) the pure framework tests that sat in content folders moved in V4 B7 to
`packages/engine/src/engine/__tests__/binaryEncoding.test.ts` and
`packages/engine/src/features/document-export/__tests__/printPreviewHelpers.test.ts`, so the standalone suite runs
them directly alongside `packages/engine/src/engine` and `packages/engine/src/features`; (3) `vitest.config.ts` pairs per-layer globs with a repo-wide global average floor (`87/75/82/89`) that only passes because `engine`/`domain`/`storage` (`90–93%` functions) pull up `src/components/**` (`41.6%` of repo lines, `84.0%` statements / `77.1%` functions / `85.7%` lines), so `M4` must replace the repo-wide global average with explicit targeted per-layer thresholds (`domain`, `storage`, `hooks`, `app`, `components`, plus standalone `vitest.engine.config.ts` thresholds for `engine` and `features`) before `M5` extracts framework folders; (4) thirteen scripts plus `decisions.json`
`invariants[].filePath` hardcode `src/{engine,features,utils}` paths (`audit-layers.ts`,
`rehearse-engine-extraction.ts`, `list-modules.ts`, `verify-inventory.ts`, `verify-readmes.ts`,
`verify-contrast.ts`, `verify-memory-budget.ts`, `verify-browser-floor.ts` — which regex-reads warning
floors directly out of `deviceCapabilityProfile.ts` — `verify-android.ts`, `lib/module-cycles.ts`,
`verify-a11y-targets.ts`, `verify-reflow.ts` and `knowledge-base.ts`); and (5) `verify:knowledge-base`
and `verify:licence` run on every slice, so any commit adding a package (such as
`@sqlite.org/sqlite-wasm` or `es-check`) must update `DEPENDENCY_PURPOSE`, `THIRD_PARTY_NOTICES.md` and
`npm run knowledge:write` in that same commit.

**The conventions that are gated.**

| Convention | Enforced by |
| --- | --- |
| Layer direction, no sibling-feature imports, no DOM in pure code | `verify:layers`, `modularLayerArchitecture.test.ts` |
| Engine/features/utils compile with no app layers present | `verify:engine`, `verify:extraction` |
| Every `src/**` and `scripts/*.ts` module has a `PART 1 — FOR HUMANS` / `PART 2 — FOR AI / DEVELOPERS` header, Part 1 first | `verify:dual-audience` (ratchet allowlist may only shrink) |
| Every internal doc page has both audience halves and is indexed in `docs/README.md`; every gate is listed in `scripts/README.md` | `npm run audit:docs -- --check` (manual; not in `verify:gates`) |
| Every folder README names its modules; no stale file citation | `verify:readmes` |
| Boot files (`src/main.tsx`, `src/App.tsx`, `index.html`) are SHA-256 locked | `npm run verify:decisions` (`BOOT_ENTRY_LOCK_CHECKSUMS`) |
| No `as any`, `@ts-ignore`, `@ts-expect-error`; root-cause typing only | review + `verify:agent-config` (rule text) |
| A silent `catch` must report or carry a written reason; the baseline may only shrink | `verify:silent-catches` |
| The store's 207-key surface cannot change without a changelog line | `verify:contract` |
| Components use facades, never the store internals | `verify:static` |
| A registered module must be hidable by route, payload, stub or shared-code reason | `verify:module-hidability` |
| Hidden modules must be absent from the bundle, precache, prerender and sitemap | `verify:hidden-omission` + `build` |
| Boot chunk count, largest chunk, precache size, data chunk ceilings | `verify:chunks` + `scripts/chunk-budget.json` |
| Memory budgets (photo caches, mirrors, snapshot thumbnails, startup payload) | `verify:memory` |
| 24px touch targets, accessible names, forced-colors/containment CSS | `verify:a11y-targets` |
| No horizontal overflow at 320/640 px on every deep-linkable route | `verify:reflow`, `verify:reflow-browser` |
| Version strings agree across four files + Gradle + Fastlane | `verify:versions` |
| Local chain, CI, the sweep table and the shipping workflows run the same gates | `verify:sweep-parity` |
| Decision-ledger invariants hold and generated renders agree | `verify:decisions` |
| The module catalogue, extraction inventory and MODULES.md agree | `verify:modules`, `verify:inventory` |
| **The knowledge base agrees with the code** | `verify:knowledge-base` |

**Large files and how to read them (generated).**

<!-- KB:GENERATED:LARGE_FILES -->

**Generated files — never hand-edit.** `MODULES.md` (`npx tsx scripts/list-modules.ts --write`),
`dist/*` (`npm run build`) and `KNOWLEDGE_BASE.md`
(`npm run knowledge:write`). The human queue is the opposite: `src/domain/humanAttentionRegister.ts`
is hand-authored, tiered and gated by `verify:human-register`. Prompt guardrails are `gated` rows in that same ledger. The decision ledger is the one
hand-written record: `docs/decisions/decisions.json`, checked by `npm run verify:decisions`.

**Rule load receipts.** A chat runs `npm run rules:load` for the five startup rule files and gets a startup receipt outside the tree. Only a chat about to land runs `npm run rules:load -- --landing` for `docs/user-terms/LANDING.md`, which writes a separate landing receipt. `npm run land` requires both receipts fresh. Reporting rules live in the Freebuff platform page, rendered into `FREEBUFF.md`.

**Plans, claims and landing.** Work that spans runs is a `workorder-<topic>.yaml` (or legacy
`handoff-<topic>.yaml`) in `AskKim/staging` `plans/` with a `status:` checklist. A3-5 reads that
folder read-only, and a chat claims a plan on the wire before its first edit. No plan command runs in
A3-5: the plan queue was removed on 2026-12-19. A finished plan file is deleted in the run that finishes it
(ask an assistant on the wire to delete it from staging). The owner's standing policy (2026-12-01)
lets any agent commit, push and merge to `main` itself **after** the gates pass; `release`, the Pages
workflow, tags and the live hosting path are out of scope without an explicit request.

**Writing discipline.** Diff-first edits (`str_replace`, never whole-file rewrites), read the window not
the file, batch tool calls, put scratch in `/tmp`, keep `AGENTS.md` under its 40,960-byte budget by
moving detail to a `docs/` page. Report a finished turn as one line: `Verified: PASS` or
`Verified: FAIL — <the check>`, never a command list. Pushback is expected when a premise is wrong or a
gate is being loosened.

**How to add each kind of thing.**

| Adding… | Files to touch | Gates that will tell you |
| --- | --- | --- |
| A module | the file with a dual-audience header, its folder README row, a test if it branches | `npm run audit:docs -- --check` (manual) |
| A screen/route | `src/components/routes/<id>.tsx` + the three records in `routes/index.tsx`; prerender only if deep-linkable | `verify:module-hidability`, `verify:reflow`, `build`+`verify:indexability` |
| A dependency | `package.json` + the `DEPENDENCY_PURPOSE` map in `scripts/knowledge-base.ts` + this document | `verify:knowledge-base` |
| A SQLite table | `sqliteSchema.ts` migration + row mappers/writers/readers + the `TABLE_PURPOSE` map | `verify:knowledge-base`, storage tests, native schema guard |
| A file format | an importer/exporter module, its registry row, a module id, the app CSV schema | `verify:module-hidability`, `verify:layers` |
| A storage backend | an `IStorageAdapter` implementation in `@engine/storage` + the composition-root choice | `verify:engine`, `verify:extraction`, storage tests |
| A gate | `scripts/verify-*.ts` with the dual header, the npm script, `verify:gates` **and** a `ci.yml` step, `scripts/README.md` | `npm run audit:docs -- --check` (manual) |
| A settled decision | a `soft`/`rule`/`gated` row in `docs/decisions/decisions.json`, with `where`, `gate` and `invariants` on a gated row | `verify:decisions` |

**The self-updating knowledge base.** `KNOWLEDGE_BASE.md` is rendered from `docs/knowledge/*.md` plus
live facts. The loop is: change code → `npm run knowledge:write` → commit the regenerated document with
the change. `verify:knowledge-base` runs inside `verify:gates`, so a forgotten regeneration fails the
same way a broken layer rule does. Facts regenerate themselves; the prose is curated, and the gate
refuses a dependency or table with no written purpose.
