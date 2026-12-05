# Merge Train Cleanup Set — Part 1 of 3: CI Trigger Deduplication & Parallel `verify:gates`

- **Set:** `merge-train-cleanup` (Part 1 of 3)
- **Order:** Run **first** (before Part 2 and Part 3). Wait until this lands on `main` before starting Part 2.
- **Next in set:** `docs/plans/merge-train-cleanup-set-2-of-3-retire-legacy-hooks.md`

---

## Prompt (copy/paste)

```text
TASK: Deduplicate CI runs on Merge Train branches and parallelize `npm run verify:gates` from a single declarative gate list.

STARTUP & GUARDRAILS (mandatory before any edit):
1. Ensure dependencies exist: `[ -d node_modules ] || npm ci`.
2. Load project rules: `npm run rules:load`.
3. Sync to latest main: `git fetch origin main && git status --short`. If behind `origin/main`, merge `origin/main` first; if working tree is dirty, stop and report.
4. NEVER use `as any`, `@ts-ignore`, or `@ts-expect-error`.
5. NEVER edit `prompts/master_system_prompt.md`, `src/main.tsx`, `src/App.tsx`, `index.html`, `.github/workflows/deploy-pages.yml`, `.github/workflows/release.yml`, or the `release` branch.
6. Any new `.ts` file under `scripts/` MUST include `@license` / `SPDX-License-Identifier: AGPL-3.0-or-later`, both ` * PART 1 — FOR HUMANS: ...` and ` * PART 2 — FOR AI / DEVELOPERS:` in its top 40 lines, zero hardcoded `/tmp/...` paths, and an explanatory comment inside every `catch` block that does not rethrow.

EXACT CHANGES:

1. Ignore ephemeral Merge Train branches in three GitHub Actions workflows (do NOT add path filters and do NOT change `pull_request` triggers or `concurrency:`):
   - `.github/workflows/ci.yml`: under `on: push:`, add:
       branches-ignore:
         - "queue-*"
         - "failed-*"
   - `.github/workflows/guardrails.yml`: under `on: push:`, add:
       branches-ignore:
         - "queue-*"
         - "failed-*"
   - `.github/workflows/preflight.yml`: under `on: push:`, REPLACE `branches: ["*"]` with:
       branches-ignore:
         - "queue-*"
         - "failed-*"
     (GitHub Actions forbids specifying both `branches` and `branches-ignore` on the same trigger.)

2. Create `scripts/gates.json` containing a JSON array of the exact gate commands currently chained in `package.json#scripts["verify:gates"]` (34 commands, in the same order — verify against `package.json` before writing):
   [
     "lint",
     "lint:code",
     "verify:naming",
     "verify:modules",
     "verify:module-hidability",
     "audit:docs -- --check",
     "verify:inventory",
     "verify:readmes",
     "verify:layers",
     "verify:engine",
     "verify:extraction",
     "verify:android",
     "verify:versions",
     "verify:changelog-modules",
     "verify:dual-audience",
     "verify:knowledge-base",
     "verify:facades",
     "verify:contract",
     "verify:plans",
     "verify:plan-freshness",
     "verify:a11y-targets",
     "verify:contrast",
     "verify:browser-floor",
     "verify:reflow",
     "verify:human-ack",
     "verify:human-register",
     "verify:agent-config",
     "verify:silent-catches",
     "verify:merge-integrity",
     "verify:memory",
     "verify:sweep-parity",
     "verify:sweep-hygiene",
     "verify:pages-publication",
     "verify:decisions"
   ]

3. Create `scripts/run-gates.ts` (parallel gate runner for `npm run verify:gates`):
   - Include SPDX + PART 1 — FOR HUMANS + PART 2 — FOR AI / DEVELOPERS header.
   - Read `scripts/gates.json` from `process.cwd()` as `string[]` (fail with exit 1 if missing/empty).
   - Helper `runGate(entry: string)`: split on whitespace into `[command, ...rest]`, filter out literal `'--'` from `rest`, spawn `npm` with `['run', '--silent', command, ...(extra.length ? ['--', ...extra] : [])]` in `process.cwd()`, capture combined stdout+stderr, resolve `{ entry, status, output }`.
   - Wave 1 (run concurrently first): entries matching `lint`, `verify:engine`, or `verify:merge-integrity`.
   - Wave 2: remaining entries executed via a bounded 4-worker async pool (same worker-pool pattern used in `scripts/pre-merge-check.ts`).
   - Print results in `gates.json` order. If any gate exited non-zero: for each failed gate print `[verify:gates] FAIL <entry>` followed by its output (or first failing lines clearly visible), then exit 1.
   - If all gates pass, print the exact honest-split notice:
     `\n[verify:gates] PASS — every gate in this half is green.\n[verify:gates] Coverage floor NOT run by this command: this half alone is not a full verification; the verify script runs it next, or run verify:coverage on its own.\n`
     and exit 0.

4. Update `package.json`:
   - Change `"verify:gates"` to `"tsx scripts/run-gates.ts"`.

5. Update the three gate-list readers to read `scripts/gates.json` when `verify:gates` invokes `run-gates.ts`, keeping their existing `package.json` fallback intact:
   - `scripts/verify-sweep-parity.ts`: in `expandWrapper(gate, depth)`, if `body` includes `run-gates.ts` and `path.join(process.cwd(), 'scripts/gates.json')` exists, read `scripts/gates.json` and return each entry's script name (`entry.trim().split(/\s+/)[0]`). Keep existing `npmRuns(body)` fallback so all existing test fixtures pass unchanged.
   - `scripts/knowledge-base.ts`: in `generatedGates()`, if `scripts/gates.json` exists in `ROOT`, read gate names (`entry.trim().split(/\s+/)[0]`) from it; otherwise keep the existing `pkg.scripts['verify:gates']` regex fallback.
   - `scripts/pre-merge-check.ts`: read `gates` from `scripts/gates.json` (in `ROOT`) when present; otherwise keep the existing `packageScripts['verify:gates']` split fallback.

6. Simplify `scripts/merge-train.ts`:
   - In `defaultRunChecks(cwd)`, replace the two steps (`verify:merge-integrity` and `pre-merge:check -- --no-fetch --ref HEAD --parallel`) with one step:
     `{ label: 'verify:gates', cmd: 'npm', args: ['run', 'verify:gates'] }`
   - Keep the `preflight:lint` and `gen-preflight` steps right after it.

7. Add a unit test in `src/domain/__tests__/sweepParity.test.ts` verifying that `verify-sweep-parity.ts` expands `verify:gates` from `scripts/gates.json` when `package.json#scripts["verify:gates"]` calls `tsx scripts/run-gates.ts`.

8. Update docs and regenerate derived files:
   - Update `scripts/README.md`: document `scripts/run-gates.ts` and `scripts/gates.json` under the Gates/Tooling description so `audit:docs -- --check` passes.
   - Run `npm run knowledge:write` to refresh `KNOWLEDGE_BASE.md`.

VERIFICATION, LANDING & CLEANUP:
1. Run `npm run verify:gates`. Fix any failure and re-run until green.
2. Run `npx vitest run src/domain/__tests__/sweepParity.test.ts src/domain/__tests__/mergeTrain.test.ts`.
3. Run `npm run verify:coverage` (since `scripts/` and tests changed). Fix any failure until green.
4. Check `git status --short` — ensure no stray/untracked scratch files exist. Remove any `/tmp` scratch you created.
5. Commit with a clear message (e.g. `chore(ci): parallelize verify:gates and skip CI on queue/failed branches`), then land via `npm run land`.
6. Confirm landing: `git fetch origin main && git merge-base --is-ancestor HEAD origin/main && git rev-parse --short origin/main`.
7. Report concisely with `Verified: PASS`, `Landed: <sha> on main`, and `Need from you:`.
```
