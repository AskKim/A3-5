# Merge Train Cleanup Set — Part 2 of 3: Retire Legacy Direct-Push Hooks & Scripts

- **Set:** `merge-train-cleanup` (Part 2 of 3)
- **Order:** Run **second** (only after Part 1 has landed on `main`). Wait until this lands on `main` before starting Part 3.
- **Previous in set:** `docs/plans/merge-train-cleanup-set-1-of-3-ci-and-parallel-gates.md`
- **Next in set:** `docs/plans/merge-train-cleanup-set-3-of-3-sync-rules-and-docs.md`

---

## Prompt (copy/paste)

```text
TASK: Retire legacy direct-push landing-window checks in `.githooks/pre-push`, `scripts/handoff-sync.ts`, `scripts/pre-merge-check.ts`, and `scripts/land.ts` now that the single-writer Merge Train owns `main`.

PRECONDITION: Part 1 (`merge-train-cleanup` 1/3) must already be landed on `origin/main` (`scripts/gates.json` and `scripts/run-gates.ts` exist).

STARTUP & GUARDRAILS (mandatory before any edit):
1. Ensure dependencies exist: `[ -d node_modules ] || npm ci`.
2. Load project rules: `npm run rules:load`.
3. Sync to latest main: `git fetch origin main && git status --short`. If behind `origin/main`, merge `origin/main` first; if working tree is dirty, stop and report.
4. NEVER use `as any`, `@ts-ignore`, or `@ts-expect-error`.
5. NEVER edit `prompts/master_system_prompt.md`, `src/main.tsx`, `src/App.tsx`, `index.html`, `.github/workflows/deploy-pages.yml`, `.github/workflows/release.yml`, or the `release` branch.
6. Preserve `PART 1 — FOR HUMANS` / `PART 2 — FOR AI / DEVELOPERS` headers in every edited script, zero fixed `/tmp/...` paths, and a written comment inside every `catch` block that does not rethrow.

EXACT CHANGES:

1. Replace `.githooks/pre-push` with a fast, non-racy local guard (keep it executable, `chmod +x .githooks/pre-push`):
   - Keep `PART 1 — FOR HUMANS` / `PART 2 — FOR AI / DEVELOPERS` shell comments explaining that Merge Train owns the authoritative merged-tree gate run, so `pre-push` stays fast and non-racy.
   - Read stdin ref lines (`while read -r local_ref local_sha remote_ref remote_sha; do ... done`): if `$remote_ref` is `refs/heads/main` and `${MERGE_TRAIN:-}` is not `1`, print `[pre-push] BLOCKED — direct pushes to main are disabled. Use 'npm run land' to enqueue onto the Merge Train.` to stderr and exit 1.
   - Check tracked files for unresolved conflict markers via `git grep -l -E '^<{7}(\s|$)' -- .`. If any match, print `[pre-push] BLOCKED — unresolved conflict markers found:` + the filenames to stderr and exit 1.
   - Do NOT fetch `origin/main` and do NOT invoke `pre-merge:check` or `--require-tip`.

2. Update `scripts/install-git-hooks.mjs`:
   - Update the PART 2 header comment (lines 23–25) so it describes `.githooks/pre-push` accurately (blocks direct pushes to `main` and conflict markers locally; Merge Train runs the merged-tree gates). Do NOT alter any git config writes.

3. Update `scripts/handoff-sync.ts`:
   - Add opt-in flag `const CHECK_MAIN = args.includes('--check-main');`.
   - Only run `preMergeReport(mainSha)` when `behind > 0 && CHECK_MAIN` (instead of whenever `behind > 0`).
   - Update PART 1 / PART 2 header comments to state that `origin/main` is gate-green via the Merge Train, so `pre-merge:check` runs only when `--check-main` is passed.
   - Preserve all existing exit codes (`0` green, `1` behind or unlanded ahead, `2` unreachable origin or `--check-main` unevaluated), `--allow-unlanded`, and stale plan-claim warnings.

4. Clean up `scripts/pre-merge-check.ts`:
   - Remove the obsolete `--require-tip` CLI flag, `REQUIRE_TIP`, `START_TIP`, and the post-gate re-fetch tip-moved refusal block (lines ~78–97 and ~504–525).
   - Keep `pre-merge:check` working cleanly as an opt-in diagnostic tool (`--ref`, `--no-fetch`, `--merged`, `--parallel`, `--keep`), and update its PART 1 / PART 2 header comments to remove references to `.githooks/pre-push` and `--require-tip`.

5. Clean up `scripts/land.ts`:
   - Delete the dead legacy `--direct` (`land-<sha>`) code path and its now-unused symbols (`DEFAULT_REQUIRED`, `CheckRun`, `CheckRunsResponse`, `RefResponse`, `latestByName`, `checksFor`, `waitForChecks`, `mainBranchSha`, `direct`, `skipGates`, `requireArg`, `required`, and the entire `if (!direct) { ... }` wrapper — make the `queue-<ts>-<sha>` Merge Train flow the single top-level flow in `main()`).
   - Keep: `detectRepo`, `conflictMarkers`, `pushBranch`, `remoteBranchExists`, `mergeTrainStatus` (with both `GH_TOKEN`/`GITHUB_TOKEN` via `api()` and `gh api` fallback), `fastForwardable`, `sleep`, `--dry-run`, `--no-wait`, `--branch`, `--sha`, `--timeout`, `--repo`.
   - Update the PART 1 / PART 2 file header to accurately describe `npm run land` (enqueues `refs/heads/queue-<unix_ms>-<shortsha>` for `.github/workflows/land-queue.yml`, polls `origin/main` and `failed-*`, supports `--dry-run` and `--no-wait`).
   - Remove any unused helpers or types so `tsc --noEmit` is completely clean.

6. Update `scripts/README.md` and regenerate `KNOWLEDGE_BASE.md`:
   - Update the rows for `npm run pre-merge:check` and `npm run handoff:sync`, and add a row for `npm run land` (`land.ts`) under Remote tooling or Read-only/Landing tools.
   - Run `npm run knowledge:write` to refresh `KNOWLEDGE_BASE.md`.

VERIFICATION, LANDING & CLEANUP:
1. Smoke-test `npm run land -- --dry-run` (must print the dry-run queue branch plan and exit 0, changing nothing).
2. Smoke-test `.githooks/pre-push` directly in a subshell without modifying the repo:
   - `printf 'refs/heads/main 0000000 refs/heads/main 0000000\n' | sh .githooks/pre-push` must exit 1 mentioning `npm run land`.
   - `printf 'refs/heads/queue-test 0000000 refs/heads/queue-test 0000000\n' | sh .githooks/pre-push` must exit 0.
3. Run `npm run verify:gates` and fix any failure until green.
4. Run `npm run verify:coverage` (confirm `mergeTrain.test.ts`, `postGitMergeHook.test.ts`, and full suite pass under coverage floors).
5. Check `git status --short` and clean up any `/tmp` scratch you created.
6. Commit (e.g. `chore(landing): retire legacy pre-push window checks and dead --direct land path`) and land via `npm run land`.
7. Confirm landing: `git fetch origin main && git merge-base --is-ancestor HEAD origin/main && git rev-parse --short origin/main`.
8. Report concisely with `Verified: PASS`, `Landed: <sha> on main`, and `Need from you:`.
```
