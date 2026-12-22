SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Merge Train batch queue — 2026-12-21

**Last-Edited Timestamp:** 2026-12-21
**Base:** fresh `origin/main` from `AskKim/A3-5`, `ed1fb1806`, fetched 2026-12-21 10:12 UTC.
**Job:** `TRAIN-BATCH-QUEUE-1` from Bea, in `AskKim/staging` `plans/workorder-post-tag-structural-deferred.yaml`: let one Merge Train run carry several queued branches, keep the integrity guard and every gate, and prove the batch success, batch failure and single-branch paths with real runs.

## PART 1 — FOR HUMANS

**Batch command.** `npm run land:batch -- <sha-or-ref> [...]` takes 1 to 6 commits or refs and pushes all their `queue-<unix_ms>-<shortsha>` branches in one `git push`. One Merge Train run then sees the whole batch. The command polls each branch and prints each result: landed on `main`, or quarantined as `failed-<id>`.

**The limit: 6 commits per push.** The Merge Train already tries up to 16 clean branches in one combined check, then falls back by bisecting or by chunks of 6 with a 22-minute soft budget. Six keeps a full batch inside one combined check and one fallback chunk, and keeps the wait short. The command refuses more than 6 commits, duplicate commits, or a target that does not resolve to a commit.

**How a batch handles one bad branch.** A batch is never all-or-nothing, and a bad branch never rides into `main` silently. The train merges the accepted branches into one local candidate and runs the fast gates, preflight lint, preflight generation and build checks once on that candidate. If any check fails, the candidate is reset to `origin/main` and the batch is bisected (or split into chunks of 6, then bisected) until each bad branch sits alone. Each clean branch or clean sub-batch then lands with a full push to `main`; the bad branch is pushed to its own `failed-<id>` branch with its commits intact, its commit gets a `merge-train` failure status, and the run exits non-zero. Preflight-failing branches are drained after clean branches so they cannot poison a clean batch. `land:batch` exits 1 when any branch is quarantined or still waiting at its timeout; clean branches in the same batch still land and are reported as landed.

**Guardrails kept.** The integrity guard is unchanged: no `-X ours` on real files, only `regeneratedPaths` may reset to `origin/main`, additive README rows are the only row conflict resolution, `failed-*` is written only with its commits intact, `main` is never force-pushed, and `success` is written only after the incoming commit is proved an ancestor of the fetched `origin/main`. No gate was added, removed or weakened. `scripts/gates.json`, `.github/workflows/land-queue.yml`, `release.yml`, `deploy-pages.yml`, the live repo, ceilings, prompts and the scorecard are untouched.

## PART 2 — FOR AI / DEVELOPERS

**Code**
- `scripts/land.ts`: `MAX_BATCH_BRANCHES = 6`, `batchTargetsFromArgs()`, `pushBatchBranches()`, `landBatch()`. The new mode is selected by `--batch`; `package.json` exposes it as `npm run land:batch`. The single-branch `npm run land` path is unchanged. Batch mode reuses the same clean-tree, conflict-marker and `verify:landing-tree` checks, builds `queue-<unix_ms>-<shortsha>` names per commit in input order, uses the shared push guard, and polls `origin/main` ancestry plus the `failed-*` branch and `merge-train` status for each branch.
- `src/domain/__tests__/landBatch.test.ts`: argument and limit tests.
- Train-side batching already on main (`scripts/merge-train.ts`): `TRY_COMBINED_MAX_BRANCHES = 16`, `CHUNK_SIZE = 6`, bisect fallback, per-branch quarantine.

**Real-run proof**
- Batch success (two or more queue branches in one train run): GitHub Actions run `50779002582` (2026-12-21 10:19:40 to 10:20:50 UTC, conclusion success) drained the two-branch push from `land:batch`: `queue-1797848377098-9cd96ad` (`9cd96ad`) and `queue-1797848377099-745ca4d` (`745ca4d`). The log shows both processed in one combined check, then `LANDED queue-1797848377098-9cd96ad (9cd96ad) -> main (467ecaa)`, `LANDED queue-1797848377099-745ca4d (745ca4d) -> main (467ecaa)`, and `Done — 3 landed, 0 quarantined.` (a third queue branch, `queue-1797848391818-9fa6f3009`, arrived during the run and also landed). `land:batch` printed `BATCH ALL LANDED 2/2: queue-1797848377098-9cd96ad -> main 467ecaaaa, queue-1797848377099-745ca4d -> main 467ecaaaa` and exited 0. Push at 2026-12-21 10:19:35 UTC; landing at 2026-12-21 10:20:42 UTC; wait 1 min (66 s).
- Batch with one failing branch: GitHub Actions run `50777756742` (2026-12-21 10:12:32 to 10:15:17 UTC, conclusion failure) processed the two-branch push from `land:batch`: code branch `queue-1797847998334-fc1aeda` (`fc1aeda`) and state-page branch `queue-1797847998335-827920b` (`827920b`). The log says `Combined batch check failed across 2 branches (verify:gates: [verify:gates] FAIL verify:silent-catches); falling back to one-by-one landing.` and `Bisecting 2 branches into [1, 1].` It then logged `QUARANTINED queue-1797847998334-fc1aeda -> failed-1797847998334-fc1aeda (verify:gates: [verify:gates] FAIL verify:silent-catches)`, skipped build checks on the surviving docs-only branch, and logged `LANDED queue-1797847998335-827920b (827920b) -> main (db520aa)`. The run ended with `NOT GREEN` lines and non-zero exit, so the bad branch stayed off `main` and the clean branch still landed. The two silent catches were fixed and `npm run verify:gates` passed locally before the next queue.
- Single-branch path: this final state-page and `bea.md` wire update is one commit on one `queue-*` branch, pushed and landed with `npm run land`, which keeps the unchanged single-branch code path and lands in one train run.

**Checks**
- Local: `npx tsc --noEmit` PASS; focused Vitest (`landBatch`, `mergeTrain`, `landStatusFreshness`, `landBranchGuard`) 4 files / 42 tests PASS; `npm run verify:gates` PASS; `npm run preflight:lint` PASS; `npm run verify:landing-tree` PASS; `npm run audit:docs -- --check` 0 findings; `npm run verify:live-docs` PASS; `npm run verify:agent-config` PASS.
- Merge Train runs its full checks on each merged tree: run `50779002582` ran the fast gates and build checks on the two-branch code batch and finished `Done — 3 landed, 0 quarantined.`; run `50777756742` documented the failing-branch path.
