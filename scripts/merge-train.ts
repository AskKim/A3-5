#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Drains all `queue-*` branches onto `main` one at a time in FIFO order
 * (oldest timestamp first). Generated files are rebuilt from the merged sources, and any branch
 * with a real conflict or red gate
 * is quarantined intact to `failed-<id>` without ever touching `main` or losing commits. After the
 * drain it asks for one dev GitHub Pages publish, on the tip `main` ended at.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Dev Pages publish: one "run workflow" request per drain, sent in a `finally` so a failed branch
 * cannot skip it, retried, and annotated plus marked on the commit when it is refused. It was one
 * request per landing before 2026-12-11, which made each landing cancel the build its predecessor
 * had just asked for, and a refusal was only a warning on a green run.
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
import { summariseBudgetFailure } from './verify-bundle-budget.ts';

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
  /** Override the post-landing Pages publish (used by tests; defaults to GitHub REST API when token is set). */
  publishPages?: (update: PagesPublishUpdate) => Promise<void>;
}

export interface PagesPublishUpdate {
  /** The new `main` tip the Pages workflow is dispatched on. */
  sha: string;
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

/**
 * A network blip right after a push must not lose the publish: retry a short, idempotent git call
 * (`fetch`) instead of letting one failed read abort the drain with the landing already on `main`.
 */
function gitWithRetry(cwd: string, args: string[], attempts = 3): boolean {
  for (let attempt = 0; attempt < attempts; attempt++) {
    if (git(cwd, args).status === 0) return true;
    if (attempt < attempts - 1) spawnSync('sleep', ['2'], { cwd, encoding: 'utf8' });
  }
  return false;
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
    // The merged tree's own gate run: one parallel pass over `scripts/gates.json`, which already
    // carries `verify:merge-integrity` in its first wave.
    { label: 'verify:gates', cmd: 'npm', args: ['run', 'verify:gates'] },
    { label: 'preflight:lint', cmd: 'npm', args: ['run', 'preflight:lint'] },
    { label: 'gen-preflight', cmd: 'node', args: ['prompts/preflight/uni/scripts/gen-preflight.mjs'] },
    // The bundle ceiling, measured on the tree that is about to land. `verify:chunks` reads a
    // `dist/`, and the Pages deploy used to be the only place one existed — so a branch could land
    // over a budget and leave `main` red until the next deploy. This builds the deploy's own tree
    // and checks it here, last, so a cheap gate fails first and the 90-second build is paid once per
    // branch that is otherwise clean. A failure names the ceiling, the measurement and the file.
    { label: 'verify:bundle-budget', cmd: 'npm', args: ['run', 'verify:bundle-budget'] },
  ];
  for (const step of steps) {
    const res = runCmd(step.cmd, step.args, cwd);
    if (res.status !== 0) {
      const combined = `${res.stdout}\n${res.stderr}`;
      // The bundle gate prints the count line first and the ceiling line after it, so the generic
      // first-FAIL scan below quarantined a branch with "1 bundle budget failure(s)" and dropped the
      // number twice on 2026-12-13. Its own summary builder keeps the ceiling, the measured value,
      // the cap and the file; the label is dropped instead, because the status already names the
      // failed branch and 140 characters is the whole budget here.
      if (step.label === 'verify:bundle-budget') {
        return { ok: false, detail: summariseBudgetFailure(combined).slice(0, 140) };
      }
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

/**
 * Publishing the dev GitHub Pages site is one "run workflow" request (a dispatch) for the otherwise
 * manual-only `deploy-pages.yml`, sent once per drain on the `main` tip the drain ended at. This is
 * the only automatic publish path: `land-queue.yml` has no publish job of its own.
 *
 * Why the request is retried and why it throws: this call needs the Merge Train GitHub App's
 * `actions: read and write` permission, and before 2026-12-11 a refusal was only a `console.warn` on
 * an otherwise green run — so 31 landings that morning published nothing and nothing in Actions said
 * so. A retry rides out a blip; a throw lets the caller annotate the run and mark the commit.
 *
 * The `workflow_call` tripwire stays: it is how a copy that carries no automatic start is skipped
 * (the live repo's Pages file is the manual press). A dispatch is not a call, so this check is a
 * marker, not a permission boundary — the boundary is that the request only ever names the repo the
 * train is running in (`GITHUB_REPOSITORY`), never another one.
 */
async function defaultPublishPages(update: PagesPublishUpdate): Promise<void> {
  const token = process.env.GH_TOKEN ?? process.env.GITHUB_TOKEN ?? '';
  const repo = process.env.GITHUB_REPOSITORY ?? '';
  const workflow = path.join(process.cwd(), '.github', 'workflows', 'deploy-pages.yml');
  if (!token || !repo) return;
  if (!fs.existsSync(workflow)) return;
  if (!fs.readFileSync(workflow, 'utf8').includes('workflow_call')) {
    console.log('[merge-train] deploy-pages.yml has no workflow_call, so this repo has no dev publish step.');
    return;
  }
  let lastStatus = 0;
  for (let attempt = 1; attempt <= PUBLISH_ATTEMPTS; attempt += 1) {
    const response = await fetch(`https://api.github.com/repos/${repo}/actions/workflows/deploy-pages.yml/dispatches`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ ref: 'main' }),
    });
    if (response.ok) {
      console.log(`[merge-train] PUBLISH queued: deploy-pages.yml on main (${update.sha.slice(0, 7)}).`);
      return;
    }
    lastStatus = response.status;
    if (attempt < PUBLISH_ATTEMPTS) spawnSync('sleep', [String(attempt * 2)], { cwd: process.cwd() });
  }
  throw new Error(`the "run workflow" request for deploy-pages.yml was refused (HTTP ${lastStatus})`);
}

/** One retry pass is too few for a call that is a landing's whole publish step. */
const PUBLISH_ATTEMPTS = 3;

/** A run page note, so the publish line is read beside the landing table; a no-op outside Actions. */
function appendSummaryLine(line: string): void {
  const summaryFile = process.env.GITHUB_STEP_SUMMARY;
  if (!summaryFile) return;
  try {
    fs.appendFileSync(summaryFile, `${line}\n`, 'utf8');
  } catch {
    // The summary is a convenience; a read-only or absent file must not fail a landing.
  }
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
  const publishPages = options.publishPages ?? defaultPublishPages;
  const runChecks = options.runChecks ?? defaultRunChecks;
  const processed: DrainItemResult[] = [];
  const seenBranches = new Set<string>();
  let prevLockHash = fileHash(path.join(cwd, 'package-lock.json'));
  let lastLandedSha: string | null = null;

  /**
   * One dev Pages publish per drain, on the tip `main` ends at. It runs in a `finally` so a branch
   * that aborts the drainage after `main` moved cannot skip the publish, and a failure is annotated
   * on the run and marked on the commit instead of scrolling past as a warning.
   */
  const publishDevPages = async (): Promise<void> => {
    if (lastLandedSha === null) return;
    const sha = lastLandedSha;
    try {
      await publishPages({ sha });
      appendSummaryLine(`| Dev Pages publish | queued | \`${sha.slice(0, 7)}\` | \`deploy-pages.yml\` on \`main\` |`);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error(`::error::dev Pages publish failed for ${sha.slice(0, 7)}: ${message}`);
      appendSummaryLine(
        `| Dev Pages publish | **failed** | \`${sha.slice(0, 7)}\` | ${message.replace(/\|/g, '/')} |`
      );
      try {
        await setStatus({
          sha,
          state: 'error',
          context: 'merge-train-pages',
          description: `dev Pages publish failed: ${message}`.slice(0, 140),
        });
      } catch {
        // The annotation above already carries it; a status blip must not fail the drain.
      }
    }
  };

  try {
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

        const unmergedOut = gitOrThrow(cwd, ['diff', '--name-only', '--diff-filter=U']);
        const unmerged = unmergedOut
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean);
        const hadUnmerged = unmerged.length > 0;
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
          const ciRes = runCmd('npm', ['ci', '--no-audit', '--no-fund'], cwd);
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
                `post-git-merge.sh failed: ${(postAuto.stderr || postAuto.stdout).trim()}`,
                setStatus
              )
            );
            continue;
          }
        }

        if (gitOrThrow(cwd, ['status', '--porcelain']).length > 0) {
          gitOrThrow(cwd, ['add', '-A']);
          const autoCommit = git(cwd, [
            'commit',
            '--no-verify',
            '-m',
            'chore(registry): auto-claim, renumber, and rebuild renders',
          ]);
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

        // The push above already succeeded, so a failed fetch here is a warning, not a failed landing:
        // the checked-out commit is what `origin/main` now holds. Falling back to HEAD keeps the
        // publish and the branch cleanup below from being skipped by one lost network read.
        const fetched = gitWithRetry(cwd, ['fetch', 'origin', 'main']);
        if (!fetched) {
          console.warn('[merge-train] WARN: could not fetch origin/main after the push; using the pushed commit.');
        }
        const landedRef = fetched ? 'origin/main' : 'HEAD';
        const ancestorCheck = git(cwd, ['merge-base', '--is-ancestor', incomingSha, landedRef]);
        if (ancestorCheck.status !== 0) {
          throw new Error(`Invariant violation: ${incomingSha} is not an ancestor of ${landedRef} after push`);
        }
        const landedSha = gitOrThrow(cwd, ['rev-parse', landedRef]);

        try {
          await setStatus({
            sha: incomingSha,
            state: 'success',
            context: 'merge-train',
            description: `Landed on main as ${landedSha.slice(0, 7)}`,
          });
        } catch (err) {
          console.warn(`[merge-train] WARN: could not set the landing status: ${err instanceof Error ? err.message : String(err)}`);
        }
        // `main` has moved: remember the tip. The publish itself is sent once, after the drain, so
        // one run cannot cancel the build its own next landing asks for.
        lastLandedSha = landedSha;
        try {
          gitOrThrow(cwd, ['push', 'origin', '--delete', branch]);
        } catch (err) {
          // A queue branch left behind is drained again next run and then lands as a no-op.
          console.warn(`[merge-train] WARN: could not delete ${branch}: ${err instanceof Error ? err.message : String(err)}`);
        }
        console.log(`[merge-train] LANDED ${branch} (${incomingSha.slice(0, 7)}) -> main (${landedSha.slice(0, 7)})`);
        processed.push({
          branch,
          incomingSha,
          outcome: 'landed',
          landedSha,
        });
      }
    }
  } finally {
    await publishDevPages();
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
      const summaryFile = process.env.GITHUB_STEP_SUMMARY;
      if (summaryFile) {
        const escapeCell = (value: string): string => value.replace(/[\r\n|]+/g, ' ').trim();
        const rows = summary.processed.map((item) => {
          const target = item.outcome === 'landed' ? (item.landedSha ?? '') : (item.failedBranch ?? '');
          const reason = item.reason ? escapeCell(item.reason) : '';
          return `| ${escapeCell(item.branch)} | ${item.outcome} | ${escapeCell(target)} | ${reason} |`;
        });
        const md = [
          `### Merge Train (${summary.landed} landed, ${summary.quarantined} quarantined)`,
          '',
          '| Branch | Outcome | Target | Reason |',
          '| --- | --- | --- | --- |',
          ...(rows.length > 0 ? rows : ['| _(none)_ | — | — | — |']),
          '',
        ].join('\n');
        fs.appendFileSync(summaryFile, md, 'utf8');
      }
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
