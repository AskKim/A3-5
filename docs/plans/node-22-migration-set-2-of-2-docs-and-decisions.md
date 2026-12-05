# Node 22 Migration Set — Part 2 of 2: Sync Docs, Knowledge Chapters, Decisions & Cleanup

- **Set:** `node-22-migration` (Part 2 of 2)
- **Order:** Run **second** (only after Part 1 has landed on `main` and post-merge CI is green on Node 22.x).
- **Previous in set:** `docs/plans/node-22-migration-set-1-of-2-runtime-and-guardrails.md`

---

## Prompt (copy/paste)

```text
TASK: Align runtime documentation, knowledge chapters, sweep runbooks, and `docs/decisions/decisions.json` with Node 22 (major-only), regenerate `KNOWLEDGE_BASE.md`, and remove both completed `node-22-migration-set-*-of-2-*.md` prompt files.

PRECONDITION: Part 1 (`node-22-migration` 1/2) must already be landed on `origin/main` (`.nvmrc` is `22` and `package.json#engines.node` is `>=22`).

STARTUP & GUARDRAILS (mandatory before any edit):
1. Ensure dependencies exist: `[ -d node_modules ] || npm ci`.
2. Load project rules: `npm run rules:load`.
3. Sync to latest main: `git fetch origin main && git status --short`. If behind `origin/main`, merge `origin/main` first; if working tree is dirty, stop and report.
4. NEVER edit `prompts/master_system_prompt.md`, `src/`, `scripts/`, `package.json`, `package-lock.json`, `.github/workflows/deploy-pages.yml`, `.github/workflows/release.yml`, or the `release` branch.
5. NEVER falsify dated historical records! Leave dated past measurements untouched as history (e.g. `Measured on Node 24.22.1` on 2026-12-01/02 in `docs/agent/FULL_SWEEP_RUNBOOK.md`, `docs/agent/RULE_DETAILS.md`, `docs/agent/MERGE_INTEGRITY.md`, `docs/agent/SWEEP_ALREADY_RULED_OUT.md`, `docs/agent/PLATFORM_RULES_FINDINGS.md`, `prompts/preflight/uni/reports/ai-baseline.md`). Update ONLY current-state runtime declarations.
6. Preserve `PART 1 — FOR HUMANS` above `PART 2 — FOR AI / DEVELOPERS` in every edited `docs/` file.
7. NEVER hand-edit `KNOWLEDGE_BASE.md` — always regenerate with `npm run knowledge:write`.

EXACT CHANGES:

1. Check today's real date (`date -u +%Y-%m-%d` or Central USA date) before editing docs and `decisions.json`.

2. Edit `docs/WORKFLOW_DEPLOYMENT.md` (bullet `Node comes from .nvmrc` near line 12):
   - Update the current-state values from `24` / `^24` / `>=24` / `24.x` to `22` / `^22` / `>=22` / `22.x`.
   - Update the parenthetical history note to record that the declared major moved from `26` to `24` on `2026-12-04` and from `24` to `22` on `<YYYY-MM-DD>`, keeping `.nvmrc` bare-major so platforms running slightly different `22.x` minors stay compatible while `setup-node` resolves the newest `22.x` LTS.

3. Edit `docs/knowledge/06-platform-build-release.md` (`**Runtime requirement.**` near line 146):
   - Update to **Node 22** (`.nvmrc` `22`, `engines.node >= 22`); CI installs `22.x`.
   - Note that keeping `.nvmrc` and `engines.node` major-only (with no `engine-strict=true` in `.npmrc`) keeps platforms on varied `22.x` minor versions compatible, while `verify:sweep-hygiene` fails on a minor/patch pin or `engine-strict=true` and warns when a runner's major differs.

4. Edit `docs/knowledge/07-engineering-system.md` (near line 26):
   - Change `Node 24 is the supported runtime.` to `Node 22 is the supported runtime.`

5. Edit `docs/knowledge/09-evaluation-and-review.md` (near line 31):
   - Keep the historical fact that the dated pass measured on Node `26.14.0` in an image shipping `24.22.1`, while updating the current-state phrase from `.nvmrc (24) and engines.node (>= 24)` to `.nvmrc (22) and engines.node (>= 22)` (noting the declared runtime later moved to Node 22).

6. Edit `docs/agent/FULL_SWEEP_RUNBOOK.md` (near lines 68–72):
   - Keep `Measured on Node 24.22.1: ...` (dated historical run timing) intact.
   - Update the bold current-state rule right after it from `(`.nvmrc` 24, `engines.node` `>=24`): CI installs 24.x` to `(`.nvmrc` 22, `engines.node` `>=22`): CI installs 22.x`.

7. Edit `docs/agent/FULL_SWEEP_PHASES.md` (near lines 52–54):
   - Update `.nvmrc`/`engines.node` to name **22** (bare major so any `22.x` minor matches without error; if a runner ships a different major such as Node 24, install 22 into `$HOME/.local` only when strict CI-major parity is needed).

8. Edit `docs/decisions/decisions.json`:
   - Append ONE new `gated` decision row at the end of `decisions` (using today's real `YYYY-MM-DD` for both `id` prefix and `decidedOn`):
     - `id`: `"<YYYY-MM-DD>-node-22-major-only-pin"`
     - `decidedOn`: `"<YYYY-MM-DD>"`
     - `decision`: `"The supported runtime is Node 22 declared major-only in .nvmrc (22) and package.json#engines.node (>=22) with @types/node ^22 and no engine-strict=true in .npmrc, so platforms on slightly different 22.x minors stay compatible while CI resolves the latest 22.x."`
     - `why`: `"Pinning a minor or patch version in .nvmrc or engines.node, or enabling engine-strict, breaks agent sandboxes and developer machines running nearby 22.x releases while adding no CI safety beyond setup-node resolving 22.x."`
     - `level`: `"gated"`
     - `status`: `"active"`
     - `where`: `".nvmrc"`
     - `gate`: `"verify:sweep-hygiene"`
     - `invariants`:
       - `{ "filePath": ".nvmrc", "requiredSubstrings": ["22"] }`
       - `{ "filePath": "package.json", "requiredSubstrings": ["\"node\": \">=22\""] }`
       - `{ "filePath": ".npmrc", "requiredSubstrings": ["legacy-peer-deps=true"], "forbiddenSubstrings": ["engine-strict=true"] }`
   - Do NOT edit or delete existing decision rows.

9. Regenerate `KNOWLEDGE_BASE.md`:
   - Run `npm run knowledge:write`.

10. Self-cleanup — remove both completed prompt-set files:
    - `git rm docs/plans/node-22-migration-set-1-of-2-runtime-and-guardrails.md docs/plans/node-22-migration-set-2-of-2-docs-and-decisions.md`

VERIFICATION, LANDING & CLEANUP:
1. Run `npm run verify:gates` (must exit 0 — verifies `verify:decisions`, `verify:sweep-hygiene`, `verify:knowledge-base`, `audit:docs`, `verify:agent-config`, etc.).
2. Run `npx vitest run src/domain/__tests__/verifyDecisions.test.ts src/domain/__tests__/sweepHygiene.test.ts`.
3. Skip full `verify:coverage` per the docs/plans/rules-only rule in `AGENTS.md` §5.3 and report `verify:coverage` as skipped (docs-only).
4. Check `git status --short` — confirm only the intended doc/decision edits, regenerated `KNOWLEDGE_BASE.md`, and deletion of the 2 prompt-set files remain; delete any `/tmp` scratch you created.
5. Commit (e.g. `docs(runtime): sync docs and decision ledger to Node 22 and clean up prompt set`) and land via `npm run land`.
6. Confirm landing: `git fetch origin main && git merge-base --is-ancestor HEAD origin/main && git rev-parse --short origin/main`.
7. Report concisely with `Verified: PASS (verify:coverage skipped — docs-only)`, `Landed: <sha> on main`, and `Need from you:`.
```
