#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Drains all `queue-*` branches onto `main` one at a time in FIFO order
 * (oldest timestamp first). Generated files are rebuilt from the merged sources, colliding `IMP-NNN`
 * entries are automatically renumbered and claimed, and any branch with a real conflict or red gate
 * is quarantined intact to `failed-<id>` without ever touching `main` or losing commits.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Single-writer Merge Train engine (`scripts/merge-train.ts`).
 *
 * Designed to run both inside `.github/workflows/land-queue.yml` and against throwaway local bare
 * `origin` repositories in `src/domain/__tests__/mergeTrain.test.ts` via exported `drainQueue()`.
 *
 * Hard guardrails:
 *   - Zero `-s ours` / `-X ours` on real files; only `scripts/merge-integrity.json#regeneratedPaths`
 *     may be reset to `origin/main` before regeneration.
 *   - `refs/heads/queue-<id>` is deleted ONLY after (a) `<incoming_sha>` is confirmed an ancestor
 *     of `origin/main`, OR (b) `refs/heads/failed-<id>` is pushed at `<incoming_sha>`.
 *   - Never `--force` push to `main`.
 */

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export interface CommitStatusUpdate {
  sha: string;
  state: 'pending' | 'success' | 'failure' | 'error';
  context: string;
  description: string;
}

export interface DrainOptions {
  cwd: string;
  /** Override GitHub commit status reporting (used by tests; defaults to GitHub REST API when token is set). */
  setCommitStatus?: (update: CommitStatusUpdate) => Promise<void>;
  /** Override the check commands after merge+commit (defaults to the full Spec 2 guardrail suite). */
  runChecks?: (cwd: string) => { ok: boolean; detail: string };
  /** Skip `npm run prepare` / `npm ci` when testing in a synthetic repo without full npm setup. */
  skipNpmInstall?: boolean;
  /** Skip `npm run rules:load` in synthetic repos that do not carry the full rules chain. */
  skipRulesLoad?: boolean;
}

export interface DrainItemResult {
  branch: string;
  incomingSha: string;
  outcome: 'landed' | 'quarantined';
  landedSha?: string;
  failedBranch?: string;
  reason?: string;
}

export interface DrainSummary {
  processed: DrainItemResult[];
  landed: number;
  quarantined: number;
}

interface ExecResult {
  status: number;
  stdout: string;
  stderr: string;
}

function runCmd(cmd: string, args: string[], cwd: string, extraEnv?: Record<string, string>): ExecResult {
  const res = spawnSync(cmd, args, {
    cwd,
    encoding: 'utf8',
    env: extraEnv ? { ...process.env, ...extraEnv } : process.env,
  });
  return {
    status: res.status ?? 1,
    stdout: res.stdout ?? '',
    stderr: res.stderr ?? '',
  };
}

function git(cwd: string, args: string[]): ExecResult {
  return runCmd('git', args, cwd);
}

function gitOrThrow(cwd: string, args: string[]): string {
  const res = git(cwd, args);
  if (res.status !== 0) {
    throw new Error(`git ${args.join(' ')} failed (${res.status}): ${res.stderr || res.stdout}`);
  }
  return res.stdout.trim();
}

function loadRegeneratedPatterns(cwd: string): RegExp[] {
  const configPath = path.join(cwd, 'scripts', 'merge-integrity.json');
  if (!fs.existsSync(configPath)) return [];
  const parsed = JSON.parse(fs.readFileSync(configPath, 'utf8')) as { regeneratedPaths?: string[] };
  return (parsed.regeneratedPaths ?? []).map((pattern) => new RegExp(pattern));
}

function isRegeneratedPath(relPath: string, patterns: RegExp[]): boolean {
  return patterns.some((re) => re.test(relPath));
}

function fileHash(filePath: string): string {
  if (!fs.existsSync(filePath)) return '';
  return createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function listQueueBranches(cwd: string): string[] {
  const out = gitOrThrow(cwd, ['ls-remote', '--heads', 'origin', 'queue-*']);
  if (!out) return [];
  return out
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const ref = line.split(/\s+/)[1] ?? '';
      return ref.replace(/^refs\/heads\//, '');
    })
    .filter((name) => name.startsWith('queue-'))
    .sort((a, b) => a.localeCompare(b));
}

function failedBranchName(queueBranch: string): string {
  return queueBranch.replace(/^queue-/, 'failed-');
}

function hasConflictMarkersInRef(cwd: string, ref: string): boolean {
  const res = git(cwd, ['grep', '-l', '-E', '^<{7}(\\s|$)', ref]);
  return res.status === 0 && res.stdout.trim().length > 0;
}

function hasConflictMarkersInTree(cwd: string): string[] {
  const res = git(cwd, ['grep', '-l', '-E', '^<{7}(\\s|$)']);
  if (res.status !== 0) return [];
  return res.stdout
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

function defaultRunChecks(cwd: string): { ok: boolean; detail: string } {
  const steps: { label: string; cmd: string; args: string[] }[] = [
    { label: 'verify:merge-integrity', cmd: 'npm', args: ['run', 'verify:merge-integrity'] },
    {
      label: 'pre-merge:check',
      cmd: 'npm',
      args: ['run', 'pre-merge:check', '--', '--no-fetch', '--ref', 'HEAD', '--parallel'],
    },
    { label: 'preflight:lint', cmd: 'npm', args: ['run', 'preflight:lint'] },
    { label: 'gen-preflight', cmd: 'node', args: ['prompts/preflight/uni/scripts/gen-preflight.mjs'] },
  ];
  for (const step of steps) {
    const res = runCmd(step.cmd, step.args, cwd);
    if (res.status !== 0) {
      const combined = `${res.stdout}\n${res.stderr}`;
      const firstLine =
        combined
          .split('\n')
          .map((l) => l.trim())
          .find((l) => /FAIL|error|Error:|✕/.test(l)) ??
        combined
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean)
          .pop() ??
        `${step.label} exited ${res.status}`;
      return { ok: false, detail: `${step.label}: ${firstLine}`.slice(0, 140) };
    }
  }
  return { ok: true, detail: 'all checks passed' };
}

async function defaultSetCommitStatus(update: CommitStatusUpdate): Promise<void> {
  const token = process.env.GH_TOKEN ?? process.env.GITHUB_TOKEN ?? '';
  const repo = process.env.GITHUB_REPOSITORY ?? '';
  if (!token || !repo) return;
  const response = await fetch(`https://api.github.com/repos/${repo}/statuses/${update.sha}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      state: update.state,
      context: update.context,
      description: update.description.slice(0, 140),
    }),
  });
  if (!response.ok) {
    console.warn(`[merge-train] WARN: failed to set commit status on ${update.sha}: HTTP ${response.status}`);
  }
}

/**
 * When two queued branches independently create the same new `IMP-NNN` module (`AA` conflict on
 * `entries/imp-NNN.ts`, `prose/imp-NNN.ts`, `claims/IMP-NNN.json`), park the incoming entry/prose
 * under a temporary high number (`imp-9NNN.ts`) and keep `origin/main`'s files at `imp-NNN.ts` so
 * `registry-entries.ts --fix-ids --auto-claim` can renumber the incoming entry cleanly.
 */
function stageCollidingImpAddAdd(cwd: string, unmerged: string[], branchRef: string): string[] {
  const impConflictRe = /^src\/domain\/improvements\/(?:entries\/imp-|prose\/imp-|claims\/IMP-)(\d{3,})\.(?:ts|json)$/;
  const statusOut = gitOrThrow(cwd, ['status', '--porcelain']);
  const bothAdded = new Set<string>();
  for (const line of statusOut.split('\n')) {
    if (line.startsWith('AA ')) bothAdded.add(line.slice(3).trim());
  }

  const collidingNums = new Set<number>();
  const handled = new Set<string>();
  for (const rel of unmerged) {
    const m = impConflictRe.exec(rel);
    if (m && bothAdded.has(rel)) {
      collidingNums.add(Number(m[1]));
    }
  }
  if (collidingNums.size === 0) return unmerged;

  let tempNum = 9000;
  for (const num of collidingNums) {
    const padOld = String(num).padStart(3, '0');
    while (
      fs.existsSync(path.join(cwd, `src/domain/improvements/entries/imp-${tempNum}.ts`)) ||
      fs.existsSync(path.join(cwd, `src/domain/improvements/prose/imp-${tempNum}.ts`))
    ) {
      tempNum += 1;
    }
    const padTmp = String(tempNum).padStart(3, '0');
    tempNum += 1;

    const entryRel = `src/domain/improvements/entries/imp-${padOld}.ts`;
    const proseRel = `src/domain/improvements/prose/imp-${padOld}.ts`;
    const claimRel = `src/domain/improvements/claims/IMP-${padOld}.json`;

    if (bothAdded.has(entryRel)) {
      const incoming = gitOrThrow(cwd, ['show', `${branchRef}:${entryRel}`]);
      const parked = incoming
        .replace(new RegExp(`id:\\s*'IMP-${padOld}'`), `id: 'IMP-${padTmp}'`)
        .replace(new RegExp(`export const IMP_${padOld}:`, 'm'), `export const IMP_${padTmp}:`);
      fs.writeFileSync(path.join(cwd, `src/domain/improvements/entries/imp-${padTmp}.ts`), parked, 'utf8');
      gitOrThrow(cwd, ['checkout', '--ours', '--', entryRel]);
      gitOrThrow(cwd, ['add', entryRel, `src/domain/improvements/entries/imp-${padTmp}.ts`]);
      handled.add(entryRel);
    }

    if (bothAdded.has(proseRel)) {
      const incomingProse = gitOrThrow(cwd, ['show', `${branchRef}:${proseRel}`]);
      const parkedProse = incomingProse.replace(new RegExp(`\\bPROSE_IMP_${padOld}\\b`, 'g'), `PROSE_IMP_${padTmp}`);
      fs.writeFileSync(path.join(cwd, `src/domain/improvements/prose/imp-${padTmp}.ts`), parkedProse, 'utf8');
      gitOrThrow(cwd, ['checkout', '--ours', '--', proseRel]);
      gitOrThrow(cwd, ['add', proseRel, `src/domain/improvements/prose/imp-${padTmp}.ts`]);
      handled.add(proseRel);
    }

    if (bothAdded.has(claimRel)) {
      gitOrThrow(cwd, ['checkout', '--ours', '--', claimRel]);
      gitOrThrow(cwd, ['add', claimRel]);
      handled.add(claimRel);
    }

    // Remap incoming rationale keys for IMP-<padOld># if rationales.ts was modified on incoming branch.
    const ratRel = 'src/domain/improvements/rationales.ts';
    const ratPath = path.join(cwd, ratRel);
    if (fs.existsSync(ratPath)) {
      const ratText = fs.readFileSync(ratPath, 'utf8');
      // If rationales.ts also conflicted, abort will handle it; if it merged cleanly, check if both keys exist.
      if (ratText.includes(`'IMP-${padOld}#`) && !unmerged.includes(ratRel)) {
        // Leave existing keys; auto-claim only moves keys for tempNum if present.
      }
    }
  }

  return unmerged.filter((p) => !handled.has(p));
}

async function quarantineBranch(
  cwd: string,
  branch: string,
  incomingSha: string,
  reason: string,
  setStatus: (update: CommitStatusUpdate) => Promise<void>
): Promise<DrainItemResult> {
  const failedBranch = failedBranchName(branch);
  gitOrThrow(cwd, ['push', 'origin', `${incomingSha}:refs/heads/${failedBranch}`]);
  gitOrThrow(cwd, ['push', 'origin', '--delete', branch]);
  await setStatus({
    sha: incomingSha,
    state: 'failure',
    context: 'merge-train',
    description: `${failedBranch}: ${reason}`.slice(0, 140),
  });
  console.error(`[merge-train] QUARANTINED ${branch} -> ${failedBranch} (${reason})`);
  return {
    branch,
    incomingSha,
    outcome: 'quarantined',
    failedBranch,
    reason,
  };
}

export async function drainQueue(options: DrainOptions): Promise<DrainSummary> {
  const cwd = path.resolve(options.cwd);
  const setStatus = options.setCommitStatus ?? defaultSetCommitStatus;
  const runChecks = options.runChecks ?? defaultRunChecks;
  const processed: DrainItemResult[] = [];
  const seenBranches = new Set<string>();
  let prevLockHash = fileHash(path.join(cwd, 'package-lock.json'));

  // Re-query once after draining so items enqueued mid-run are also drained before exit.
  for (let pass = 0; pass < 2; pass++) {
    const branches = listQueueBranches(cwd).filter((b) => !seenBranches.has(b));
    if (branches.length === 0) break;

    for (const branch of branches) {
      seenBranches.add(branch);
      console.log(`[merge-train] Processing ${branch}...`);
      gitOrThrow(cwd, ['fetch', 'origin', 'main', branch]);
      gitOrThrow(cwd, ['checkout', '-B', 'main', 'origin/main']);
      gitOrThrow(cwd, ['reset', '--hard', 'origin/main']);
      gitOrThrow(cwd, ['clean', '-fd']);

      const incomingRef = `origin/${branch}`;
      const incomingSha = gitOrThrow(cwd, ['rev-parse', incomingRef]);

      if (hasConflictMarkersInRef(cwd, incomingRef)) {
        processed.push(
          await quarantineBranch(cwd, branch, incomingSha, 'incoming branch contains conflict markers', setStatus)
        );
        continue;
      }

      if (!options.skipNpmInstall) {
        const prep = runCmd('npm', ['run', 'prepare'], cwd);
        if (prep.status !== 0) {
          throw new Error(`npm run prepare failed: ${prep.stderr || prep.stdout}`);
        }
      }

      const mergeRes = git(cwd, ['merge', '--no-ff', '--no-commit', incomingRef]);
      const regeneratedPatterns = loadRegeneratedPatterns(cwd);

      let unmergedOut = gitOrThrow(cwd, ['diff', '--name-only', '--diff-filter=U']);
      let unmerged = unmergedOut
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      const hadUnmerged = unmerged.length > 0;

      if (hadUnmerged) {
        unmerged = stageCollidingImpAddAdd(cwd, unmerged, incomingRef);
      }

      const realConflicts = unmerged.filter((p) => !isRegeneratedPath(p, regeneratedPatterns));
      if (realConflicts.length > 0 || (mergeRes.status !== 0 && !hadUnmerged)) {
        git(cwd, ['merge', '--abort']);
        const reason =
          realConflicts.length > 0
            ? `conflict in ${realConflicts.join(', ')}`
            : `merge failed: ${(mergeRes.stderr || mergeRes.stdout).trim()}`;
        processed.push(await quarantineBranch(cwd, branch, incomingSha, reason, setStatus));
        continue;
      }

      if (unmerged.length > 0) {
        gitOrThrow(cwd, ['checkout', '--ours', '--', ...unmerged]);
        gitOrThrow(cwd, ['add', ...unmerged]);
      }

      if (fs.existsSync(path.join(cwd, 'scripts', 'post-git-merge.sh'))) {
        const postMerge = runCmd('sh', ['scripts/post-git-merge.sh'], cwd);
        if (postMerge.status !== 0) {
          git(cwd, ['merge', '--abort']);
          gitOrThrow(cwd, ['reset', '--hard', 'origin/main']);
          gitOrThrow(cwd, ['clean', '-fd']);
          processed.push(
            await quarantineBranch(
              cwd,
              branch,
              incomingSha,
              `post-git-merge.sh failed: ${(postMerge.stderr || postMerge.stdout).trim()}`,
              setStatus
            )
          );
          continue;
        }
      }

      const markerFiles = hasConflictMarkersInTree(cwd);
      if (markerFiles.length > 0) {
        git(cwd, ['merge', '--abort']);
        gitOrThrow(cwd, ['reset', '--hard', 'origin/main']);
        gitOrThrow(cwd, ['clean', '-fd']);
        processed.push(
          await quarantineBranch(
            cwd,
            branch,
            incomingSha,
            `conflict markers remain in ${markerFiles.join(', ')}`,
            setStatus
          )
        );
        continue;
      }

      const currentLockHash = fileHash(path.join(cwd, 'package-lock.json'));
      if (!options.skipNpmInstall && currentLockHash !== prevLockHash) {
        const ciRes = runCmd('npm', ['ci'], cwd);
        if (ciRes.status !== 0) {
          git(cwd, ['merge', '--abort']);
          gitOrThrow(cwd, ['reset', '--hard', 'origin/main']);
          gitOrThrow(cwd, ['clean', '-fd']);
          processed.push(
            await quarantineBranch(cwd, branch, incomingSha, 'npm ci failed after lockfile update', setStatus)
          );
          continue;
        }
        prevLockHash = currentLockHash;
      }

      gitOrThrow(cwd, ['add', '-A']);
      // Commit merge M first so verify:merge-integrity Leg 4 sees exact single-side blobs on M.
      const commitRes = git(cwd, ['commit', '--no-edit', '--no-verify']);
      if (commitRes.status !== 0) {
        git(cwd, ['merge', '--abort']);
        gitOrThrow(cwd, ['reset', '--hard', 'origin/main']);
        gitOrThrow(cwd, ['clean', '-fd']);
        processed.push(
          await quarantineBranch(
            cwd,
            branch,
            incomingSha,
            `git commit failed: ${(commitRes.stderr || commitRes.stdout).trim()}`,
            setStatus
          )
        );
        continue;
      }

      const regRes = runCmd(
        'npx',
        ['tsx', 'scripts/registry-entries.ts', '--fix-ids', '--auto-claim'],
        cwd,
        { MERGE_TRAIN: '1' }
      );
      if (regRes.status !== 0) {
        gitOrThrow(cwd, ['reset', '--hard', 'origin/main']);
        gitOrThrow(cwd, ['clean', '-fd']);
        processed.push(
          await quarantineBranch(
            cwd,
            branch,
            incomingSha,
            `registry-entries failed: ${(regRes.stderr || regRes.stdout).trim()}`,
            setStatus
          )
        );
        continue;
      }

      if (gitOrThrow(cwd, ['status', '--porcelain']).length > 0) {
        if (fs.existsSync(path.join(cwd, 'scripts', 'post-git-merge.sh'))) {
          const postAuto = runCmd('sh', ['scripts/post-git-merge.sh'], cwd);
          if (postAuto.status !== 0) {
            gitOrThrow(cwd, ['reset', '--hard', 'origin/main']);
            gitOrThrow(cwd, ['clean', '-fd']);
            processed.push(
              await quarantineBranch(
                cwd,
                branch,
                incomingSha,
                `post-git-merge.sh failed after auto-claim: ${(postAuto.stderr || postAuto.stdout).trim()}`,
                setStatus
              )
            );
            continue;
          }
        }
        gitOrThrow(cwd, ['add', '-A']);
        const autoCommit = git(cwd, ['commit', '--no-verify', '-m', 'chore(registry): auto-claim and renumber IMP entries']);
        if (autoCommit.status !== 0) {
          gitOrThrow(cwd, ['reset', '--hard', 'origin/main']);
          gitOrThrow(cwd, ['clean', '-fd']);
          processed.push(
            await quarantineBranch(
              cwd,
              branch,
              incomingSha,
              `auto-claim commit failed: ${(autoCommit.stderr || autoCommit.stdout).trim()}`,
              setStatus
            )
          );
          continue;
        }
      }

      if (!options.skipRulesLoad) {
        const rulesRes = runCmd('npm', ['run', 'rules:load'], cwd);
        if (rulesRes.status !== 0) {
          gitOrThrow(cwd, ['reset', '--hard', 'origin/main']);
          gitOrThrow(cwd, ['clean', '-fd']);
          processed.push(
            await quarantineBranch(cwd, branch, incomingSha, 'npm run rules:load failed', setStatus)
          );
          continue;
        }
      }

      const checkResult = runChecks(cwd);
      if (!checkResult.ok) {
        gitOrThrow(cwd, ['reset', '--hard', 'origin/main']);
        gitOrThrow(cwd, ['clean', '-fd']);
        processed.push(await quarantineBranch(cwd, branch, incomingSha, checkResult.detail, setStatus));
        continue;
      }

      // Strict fast-forward push (never --force).
      const pushRes = git(cwd, ['push', '--no-verify', 'origin', 'main']);
      if (pushRes.status !== 0) {
        gitOrThrow(cwd, ['reset', '--hard', 'origin/main']);
        gitOrThrow(cwd, ['clean', '-fd']);
        processed.push(
          await quarantineBranch(
            cwd,
            branch,
            incomingSha,
            `push to main rejected: ${(pushRes.stderr || pushRes.stdout).trim()}`,
            setStatus
          )
        );
        continue;
      }

      gitOrThrow(cwd, ['fetch', 'origin', 'main']);
      const ancestorCheck = git(cwd, ['merge-base', '--is-ancestor', incomingSha, 'origin/main']);
      if (ancestorCheck.status !== 0) {
        throw new Error(`Invariant violation: ${incomingSha} is not an ancestor of origin/main after push`);
      }
      const landedSha = gitOrThrow(cwd, ['rev-parse', 'origin/main']);

      await setStatus({
        sha: incomingSha,
        state: 'success',
        context: 'merge-train',
        description: `Landed on main as ${landedSha.slice(0, 7)}`,
      });
      gitOrThrow(cwd, ['push', 'origin', '--delete', branch]);
      console.log(`[merge-train] LANDED ${branch} (${incomingSha.slice(0, 7)}) -> main (${landedSha.slice(0, 7)})`);
      processed.push({
        branch,
        incomingSha,
        outcome: 'landed',
        landedSha,
      });
    }
  }

  return {
    processed,
    landed: processed.filter((item) => item.outcome === 'landed').length,
    quarantined: processed.filter((item) => item.outcome === 'quarantined').length,
  };
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const cwd = process.cwd();
  drainQueue({ cwd })
    .then((summary) => {
      console.log(
        `[merge-train] Done — ${summary.landed} landed, ${summary.quarantined} quarantined.`
      );
      if (summary.quarantined > 0) {
        // Exit 0 when the train drained all branches cleanly? Wait: quarantined branches are recorded
        // on GitHub via failed-* and commit status; exit 0 so scheduled/subsequent runs continue cleanly.
      }
    })
    .catch((err: unknown) => {
      console.error(`[merge-train] FATAL: ${err instanceof Error ? err.message : String(err)}`);
      process.exit(1);
    });
}
