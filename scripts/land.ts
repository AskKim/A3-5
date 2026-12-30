#!/usr/bin/env tsx
// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * PART 1 — FOR HUMANS: Lands this chat's commit on `main` through the single-writer Merge Train.
 * `main` refuses direct pushes, so this script parks the commit on its own `queue-*` branch, waits
 * for the train to merge it, rebuild the renders, run the gates and fast-forward `main`, and then
 * reports where it landed. Nothing is forced, and a branch the train quarantines is preserved as
 * `failed-*` so no commit is ever lost.
 * PART 2 — FOR AI / DEVELOPERS: `npm run land` — the only landing path.
 *
 * `main` has one writer: `askkim-merge-train[bot]`, driven by `.github/workflows/land-queue.yml` and
 * `scripts/merge-train.ts`. This script enqueues and then polls the published result:
 *
 *   1. refuses a dirty tree, a tree carrying `<<<<<<<` lines, and a test-made file (a download, a
 *      demo archive, a screenshot a harness wrote, an exported backup) through
 *      `scripts/verify-landing-tree.ts`, the same check CI runs as `verify:landing-tree`;
 *   2. pushes the sha to `refs/heads/queue-<unix_ms>-<shortsha>` (the name has no `/`: `branches:
 *      ["*"]` does not match a branch with a slash, so a slash would never start the train);
 *   3. polls `origin/main` for the sha's ancestry, and the `failed-<id>` branch plus the `merge-train`
 *      commit status for a quarantine — a quarantined branch is reported by name and never touched.
 *      An `error` status whose description starts with `held:` is not a quarantine: the branch stays
 *      queued and the Merge Train retries it on its next pass, so polling waits and says HELD.
 *
 * Usage:
 *   npm run land -- --dry-run        # print what would be enqueued; change nothing
 *   npm run land                     # enqueue HEAD and poll until it lands or is quarantined
 *   npm run land -- --no-wait        # enqueue and return
 *   npm run land -- --sha <sha> --repo <owner/name> --timeout <ms>
 *   npm run land:batch -- <sha> <sha> [...]
 *                                    # push 1-6 commits to queue branches in one push so one
 *                                    # Merge Train run carries the batch; poll each outcome
 *
 * Token: `GH_TOKEN`/`GITHUB_TOKEN` (or `gh auth`) is used to read the `merge-train` commit status;
 * the push itself uses the remote. Exit: 0 landed · 1 refused, quarantined or timed out · 2 usage or
 * environment problem.
 */

import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  assertPushAllowedInTestOrProbe,
  buildQueueBranchName,
  isValidQueueBranchName,
} from './lib/pushGuard.ts';

const API = 'https://api.github.com';
const POLL_INTERVAL_MS = 15_000;
const DEFAULT_TIMEOUT_MS = 25 * 60_000;
const MAIN = 'main';
/**
 * Most commits one `land:batch` push queues. The Merge Train tries up to 16 clean branches in one
 * combined check, then falls back by bisecting or by chunks of 6. Six keeps a full batch inside one
 * combined check and one fallback chunk, and keeps the wait short beside the train's 22-minute
 * soft budget.
 */
export const MAX_BATCH_BRANCHES = 6;

class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly path: string,
    readonly body: unknown,
  ) {
    super(`HTTP ${status} on ${path}`);
  }
}

const argv = process.argv.slice(2);

function flag(name: string, fallback: string | null = null): string | null {
  const index = argv.indexOf(name);
  if (index === -1) return fallback;
  const next = argv[index + 1];
  if (!next || next.startsWith('--')) return fallback;
  return next;
}

function has(flagName: string): boolean {
  return argv.includes(flagName);
}

function fail(code: number, message: string): never {
  console.error(`[land] ${message}`);
  process.exit(code);
}

/** Commit targets after `--batch`, skipping the value of known value-taking flags. */
export function batchTargetsFromArgs(args: readonly string[]): string[] {
  const valueFlags = new Set(['--timeout', '--repo', '--sha', '--branch']);
  const targets: string[] = [];
  let inBatch = false;
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === '--batch') {
      inBatch = true;
      continue;
    }
    if (valueFlags.has(arg)) {
      index += 1;
      continue;
    }
    if (arg.startsWith('--')) continue;
    if (inBatch) targets.push(arg);
  }
  return targets;
}

function git(args: string[]): string {
  try {
    return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    // A missing ref or unreachable remote reads as empty; every caller treats empty as unknown.
    return '';
  }
}

function gitStatusPorcelain(): string {
  try {
    return execFileSync('git', ['status', '--porcelain'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
  } catch (error) {
    // git status failed; fail closed instead of treating the unreadable tree as clean.
    const detail = error as { stderr?: string; stdout?: string };
    fail(2, `could not read git status; refusing to treat an unreadable tree as clean:\n${(detail.stderr || detail.stdout || '').trim()}`);
  }
}

function conflictMarkers(): string {
  try {
    return execFileSync('git', ['grep', '-l', '-e', '^<<<<<<< ', '--', '.'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
  } catch (error) {
    const detail = error as { status?: number; stderr?: string; stdout?: string };
    // `git grep` exits 1 when nothing matches, which is the healthy answer here.
    if (detail.status === 1) return '';
    fail(2, `could not search for conflict markers; refusing to treat an unreadable tree as clean:\n${(detail.stderr || detail.stdout || '').trim()}`);
  }
}

function token(): string {
  const value = process.env.GH_TOKEN ?? process.env.GITHUB_TOKEN ?? '';
  if (!value) fail(2, 'no GH_TOKEN or GITHUB_TOKEN in the environment — the API path needs one.');
  return value;
}

async function api(path: string, method = 'GET', body?: unknown): Promise<unknown> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token()}`,
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(`${API}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      // Error bodies are sometimes plain text; the raw text is kept for the failure message.
      parsed = text;
    }
  }
  if (!response.ok) throw new ApiError(response.status, path, parsed);
  return parsed;
}

function describeError(error: unknown): string {
  if (error instanceof ApiError) {
    const body =
      typeof error.body === 'string' ? error.body : JSON.stringify(error.body ?? {}).slice(0, 300);
    return `${error.message} — ${body}`;
  }
  return error instanceof Error ? error.message : String(error);
}

function detectRepo(): string {
  const explicit = flag('--repo');
  if (explicit) return explicit;
  const remote = git(['remote', 'get-url', 'origin']);
  const match = remote.match(/github\.com[:/]([^/]+)\/([^/]+?)(?:\.git)?$/);
  if (!match) fail(2, 'cannot read owner/name from `git remote get-url origin`; pass --repo owner/name.');
  return `${match[1]}/${match[2]}`;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function fastForwardable(from: string, to: string): boolean {
  if (!from || !to) return false;
  try {
    execFileSync('git', ['merge-base', '--is-ancestor', from, to], { stdio: 'ignore' });
    return true;
  } catch {
    // A non-ancestor (or an object this clone does not have) is exactly what must not be pushed.
    return false;
  }
}

/**
 * A commit nothing has pushed does not exist on the remote, so the branch push is what puts the sha
 * there in the first place. `--no-verify` is deliberate: this pushes a `queue-*` branch, and the
 * Merge Train runs the gates on the merged tree; the local guard would only re-check conflict
 * markers this script has already checked.
 */
function pushBranch(repo: string, branch: string, sha: string): void {
  if (!isValidQueueBranchName(branch)) {
    fail(2, `refusing to push malformed queue branch name "${branch}" — expected queue-<digits>-<sha>.`);
  }
  const secret = process.env.GH_TOKEN ?? process.env.GITHUB_TOKEN ?? '';
  const remote = secret ? `https://x-access-token:${secret}@github.com/${repo}.git` : 'origin';
  const remoteUrl = remote === 'origin' ? git(['remote', 'get-url', 'origin']) || 'origin' : remote;
  try {
    assertPushAllowedInTestOrProbe(remoteUrl);
  } catch (error) {
    // fail(2) exits with the guard's message, so this catch records the refusal and never swallows it.
    fail(2, error instanceof Error ? error.message : String(error));
  }
  try {
    execFileSync('git', ['push', '--quiet', '--no-verify', remote, `${sha}:refs/heads/${branch}`], {
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
    });
  } catch (error) {
    // git's own refusal is the useful part; redact any token if present.
    const raw = error instanceof Error && 'stderr' in error ? String(error.stderr) : '';
    const detail = (secret ? raw.split(secret).join('***') : raw).trim().split('\n').slice(-3).join('\n');
    fail(1, `could not push ${sha.slice(0, 7)} to ${branch} — nothing was enqueued and ${MAIN} is untouched.${detail ? `\n${detail}` : ''}`);
  }
}

function pushBatchBranches(repo: string, items: readonly { branch: string; sha: string }[]): void {
  for (const item of items) {
    if (!isValidQueueBranchName(item.branch)) {
      fail(2, `refusing to push malformed queue branch name "${item.branch}" — expected queue-<digits>-<sha>.`);
    }
  }
  const secret = process.env.GH_TOKEN ?? process.env.GITHUB_TOKEN ?? '';
  const remote = secret ? `https://x-access-token:${secret}@github.com/${repo}.git` : 'origin';
  const remoteUrl = remote === 'origin' ? git(['remote', 'get-url', 'origin']) || 'origin' : remote;
  try {
    assertPushAllowedInTestOrProbe(remoteUrl);
  } catch (error) {
    // fail(2) exits with the guard's message, so this catch records the refusal and never swallows it.
    fail(2, error instanceof Error ? error.message : String(error));
  }
  const refspecs = items.map((item) => `${item.sha}:refs/heads/${item.branch}`);
  try {
    execFileSync('git', ['push', '--quiet', '--no-verify', remote, ...refspecs], {
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
    });
  } catch (error) {
    // git's own refusal is the useful part; redact any token if present.
    const raw = error instanceof Error && 'stderr' in error ? String(error.stderr) : '';
    const detail = (secret ? raw.split(secret).join('***') : raw).trim().split('\n').slice(-3).join('\n');
    fail(
      1,
      `could not push ${items.length} queue branches — nothing was enqueued and ${MAIN} is untouched.${detail ? `\n${detail}` : ''}`
    );
  }
}

function remoteBranchExists(branch: string): boolean {
  const out = git(['ls-remote', '--heads', 'origin', branch]);
  return out.trim().length > 0;
}

interface BatchItem {
  sha: string;
  branch: string;
  failedBranch: string;
  landed: boolean;
  landedSha: string;
  failed: boolean;
  detail: string;
}

async function landBatch(params: {
  repo: string;
  shas: readonly string[];
  dryRun: boolean;
  noWait: boolean;
  timeoutMs: number;
}): Promise<void> {
  const { repo, shas, dryRun, noWait, timeoutMs } = params;
  const now = Date.now();
  const items: BatchItem[] = shas.map((sha, index) => {
    const branch = buildQueueBranchName(sha, now + index);
    return {
      sha,
      branch,
      failedBranch: branch.replace(/^queue-/, 'failed-'),
      landed: false,
      landedSha: '',
      failed: false,
      detail: '',
    };
  });

  if (dryRun) {
    git(['fetch', '-q', 'origin', '+refs/heads/main:refs/remotes/origin/main']);
    const remoteMain = git(['rev-parse', '--short', 'origin/main']);
    console.log(
      `[land] dry run — would push ${items.length} commit(s) to ${items
        .map((item) => `refs/heads/${item.branch}`)
        .join(', ')} in one push and ${
        noWait ? 'exit (--no-wait)' : `poll until each lands on ${MAIN} or appears as failed-*`
      }.`
    );
    console.log(
      `[land] origin/main is at ${remoteMain || 'unknown'}; the Merge Train carries the batch in one run, so no ancestry check happens here.`
    );
    return;
  }

  const pushedAt = Date.now();
  pushBatchBranches(repo, items);
  console.log(
    `[land] enqueued ${items.length} commit(s) in one push: ${items
      .map((item) => `${item.branch}@${item.sha.slice(0, 7)}`)
      .join(', ')}.`
  );
  if (noWait) {
    console.log(
      `[land] ENQUEUED ${items.length} batch branch(es) — not waiting (--no-wait): ${items
        .map((item) => item.branch)
        .join(', ')}`
    );
    return;
  }

  const deadline = Date.now() + timeoutMs;
  const pending = new Set(items.map((item) => item.sha));
  while (Date.now() < deadline && pending.size > 0) {
    git(['fetch', '-q', 'origin', '+refs/heads/main:refs/remotes/origin/main']);
    const tipShort = git(['rev-parse', '--short', 'origin/main']);
    for (const item of items) {
      if (!pending.has(item.sha)) continue;
      if (fastForwardable(item.sha, 'origin/main')) {
        item.landed = true;
        item.landedSha = tipShort;
        pending.delete(item.sha);
        const elapsedSec = Math.round((Date.now() - pushedAt) / 1000);
        console.log(
          `[land] BATCH LANDED ${item.branch} (${item.sha.slice(0, 7)}) -> ${MAIN} ${tipShort} after ${elapsedSec}s`
        );
        continue;
      }
      const statuses = await mergeTrainStatuses(repo, item.sha);
      const status = statuses.find((candidate) => statusBelongsToPush(candidate, item.branch, pushedAt));
      const held = status !== undefined && isHeldTrainStatus(status);
      const quarantined =
        remoteBranchExists(item.failedBranch) ||
        status?.state === 'failure' ||
        (status?.state === 'error' && !held);
      if (quarantined) {
        item.failed = true;
        item.detail = status?.description ?? '';
        pending.delete(item.sha);
        console.log(
          `[land] QUARANTINED ${item.branch} (${item.sha.slice(0, 7)}) as ${item.failedBranch}${
            item.detail ? ` — ${item.detail.trim()}` : ''
          }`
        );
      } else if (status !== undefined && held && item.detail !== status.description) {
        item.detail = status.description;
        console.log(
          `[land] HELD ${item.branch} (${item.sha.slice(0, 7)}) — ${status.description}; it stays queued and the Merge Train will retry it on the next pass.`
        );
      }
    }
    if (pending.size === 0) break;
    const elapsedSec = Math.round((Date.now() - pushedAt) / 1000);
    console.log(`[land] waiting for merge-train on ${pending.size}/${items.length} queue branch(es) (${elapsedSec}s)...`);
    await sleep(POLL_INTERVAL_MS);
  }

  const unresolved = items.filter((item) => !item.landed && !item.failed);
  const landedCount = items.filter((item) => item.landed).length;
  const failedItems = items.filter((item) => item.failed);
  if (unresolved.length > 0) {
    fail(
      1,
      `timed out after ${Math.round(timeoutMs / 1000)}s: ${landedCount} landed, ${failedItems.length} quarantined, ${unresolved.length} still waiting (${unresolved
        .map((item) => item.branch)
        .join(', ')})`
    );
  }
  if (failedItems.length > 0) {
    console.error(
      `[land] batch summary: ${landedCount} landed, ${failedItems.length} quarantined; clean branches landed and quarantined branches stayed off ${MAIN}.`
    );
    fail(
      1,
      `${failedItems.length} of ${items.length} batch branch(es) quarantined: ${failedItems
        .map((item) => item.failedBranch)
        .join(', ')}`
    );
  }
  console.log(
    `[land] BATCH ALL LANDED ${landedCount}/${items.length}: ${items
      .map((item) => `${item.branch} -> main ${item.landedSha}`)
      .join(', ')}`
  );
}

interface TrainStatus {
  state: string;
  description: string;
  createdAt: string;
}

/** Clock skew allowance between this machine and GitHub, in milliseconds. */
const STATUS_SKEW_MS = 60_000;

/**
 * A status counts only if this push is what produced it.
 *
 * The commit status API is keyed by sha, and a retry of an unchanged commit pushes the same sha
 * again. On 2026-12-13 that made `npm run land` print the first attempt's `failed-…` failure
 * immediately, before the train had even started on the second `queue-…` branch, and no retry of
 * that commit could ever have cleared. So a status is this push's when its description names the
 * queue branch, or when GitHub created it at or after the push (less a small skew allowance).
 */
export function statusBelongsToPush(
  status: TrainStatus,
  branch: string,
  pushedAtMs: number,
  skewMs = STATUS_SKEW_MS
): boolean {
  if (status.description.includes(branch)) return true;
  const created = Date.parse(status.createdAt);
  if (Number.isNaN(created)) return false;
  return created >= pushedAtMs - skewMs;
}

/**
 * True for the plain held status the Merge Train writes while main CI is red. `holdBranch` writes
 * `state: 'error'` so the branch is visibly waiting, but it is not quarantined: the queue branch is
 * untouched and the next pass retries it. Treating it as a failure made `npm run land` exit 1 and
 * print a `failed-*` branch that does not exist (run 51545595422, 2026-12-24).
 */
export function isHeldTrainStatus(status: Pick<TrainStatus, 'state' | 'description'>): boolean {
  return status.state === 'error' && /^held:/.test(status.description.trim());
}

async function mergeTrainStatuses(repo: string, sha: string): Promise<TrainStatus[]> {
  try {
    if (process.env.GH_TOKEN || process.env.GITHUB_TOKEN) {
      const data = (await api(`/repos/${repo}/commits/${sha}/statuses`)) as {
        context: string;
        state: string;
        description?: string;
        created_at?: string;
      }[];
      return data
        .filter((s) => s.context === 'merge-train')
        .map((s) => ({ state: s.state, description: s.description ?? '', createdAt: s.created_at ?? '' }));
    }
    const raw = execFileSync(
      'gh',
      [
        'api',
        `repos/${repo}/commits/${sha}/statuses`,
        '--jq',
        '[.[] | select(.context == "merge-train") | {state, description: (.description // ""), createdAt: .created_at}]',
      ],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }
    ).trim();
    if (!raw || raw === 'null') return [];
    const parsed = JSON.parse(raw) as TrainStatus[];
    return parsed.filter((s) => typeof s.state === 'string');
  } catch {
    // Status lookup is best-effort; remoteBranchExists and origin/main ancestry remain authoritative.
    return [];
  }
}

function queuePosition(branch: string): { position: number; total: number } | null {
  const out = git(['ls-remote', '--heads', 'origin', 'queue-*']);
  if (!out) return null;
  const branches = out
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => (line.split(/\s+/)[1] ?? '').replace(/^refs\/heads\//, ''))
    .filter((name) => name.startsWith('queue-'))
    .sort((a, b) => a.localeCompare(b));
  const idx = branches.indexOf(branch);
  if (idx === -1) return null;
  return { position: idx + 1, total: branches.length };
}

async function main(): Promise<void> {
  try {
    assertPushAllowedInTestOrProbe(git(['remote', 'get-url', 'origin']) || 'origin');
  } catch (error) {
    // fail(2) exits with the guard's message, so this catch records the refusal and never swallows it.
    fail(2, error instanceof Error ? error.message : String(error));
  }
  const repo = detectRepo();
  const dryRun = has('--dry-run');
  const noWait = has('--no-wait');
  const timeoutMs = Number(flag('--timeout') ?? DEFAULT_TIMEOUT_MS);
  const batchMode = has('--batch');
  let batchShas: string[] = [];
  if (batchMode) {
    if (has('--sha')) fail(2, '--sha is not supported with --batch; pass commit SHAs or refs after --batch.');
    const targets = batchTargetsFromArgs(argv);
    if (targets.length === 0) {
      fail(2, `usage: npm run land:batch -- <sha-or-ref> [...] (1 to ${MAX_BATCH_BRANCHES} commits)`);
    }
    if (targets.length > MAX_BATCH_BRANCHES) {
      fail(2, `batch has ${targets.length} commits; the limit is ${MAX_BATCH_BRANCHES} per push.`);
    }
    batchShas = targets.map((target) => {
      const resolved = git(['rev-parse', '--verify', `${target}^{commit}`]);
      if (!resolved) fail(2, `cannot resolve "${target}" to a commit.`);
      return resolved;
    });
    if (new Set(batchShas).size !== batchShas.length) {
      fail(2, 'batch has duplicate commits; queue each commit once.');
    }
  }
  const sha = batchMode ? '' : flag('--sha') ?? git(['rev-parse', 'HEAD']);
  if (!batchMode && !sha) fail(2, 'cannot read HEAD; commit something first.');

  const dirty = gitStatusPorcelain();
  if (dirty) fail(1, `working tree is not clean — commit or discard first:\n${dirty}`);

  // A resolved-looking tree can still carry `<<<<<<<` lines: `git add -A` clears the unmerged
  // state, so the commit looks ordinary and every gate behind it runs on a broken file.
  const marked = conflictMarkers();
  if (marked) fail(1, `these tracked files still contain conflict markers — resolve them first:\n${marked}`);

  // A test-made file can be ignored — `backups/`, `shots/` — so the dirty-tree check above does not see
  // it, and one committed earlier on this branch would land with a clean tree. The check owns both legs.
  let artifacts = '';
  try {
    artifacts = execFileSync('npx', ['tsx', 'scripts/verify-landing-tree.ts'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  } catch (error) {
    // The child reports every problem on its own stderr; exit 1 is its refusal and exit 2 means it
    // could not read the tree, which must never be read as a pass.
    const detail = error as { status?: number; stdout?: string; stderr?: string };
    if (detail.status === 1) fail(1, `a test or a browser run left a file in the landing:\n${detail.stderr ?? ''}`.trim());
    fail(2, `verify:landing-tree could not be evaluated:\n${detail.stderr ?? detail.stdout ?? ''}`.trim());
  }
  void artifacts;

  // Enforce that this session loaded and kept current with the startup binding rules and the
  // separate landing rule before queuing. There is no CI bypass: the Merge Train runs
  // `npm run rules:load` itself, and no workflow calls `npm run land`, so a CI-like environment is
  // never a reason to land without fresh receipts.
  try {
    execFileSync('npx', ['tsx', 'scripts/agent-rules.ts', '--check', '--require'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  } catch (error) {
    // fail(1) exits with the child check's refusal output, so the missing/stale receipt is never swallowed.
    const detail = error as { status?: number; stdout?: string; stderr?: string };
    const msg = (detail.stderr || detail.stdout || '').trim();
    fail(
      1,
      `startup rules not loaded or stale — run \`npm run rules:load\` before queuing${
        msg ? `:\n${msg}` : '.'
      }`
    );
  }
  try {
    execFileSync('npx', ['tsx', 'scripts/agent-rules.ts', '--check', '--landing', '--require'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  } catch (error) {
    // fail(1) exits with the child check's refusal output, so the missing/stale landing receipt is never swallowed.
    const detail = error as { status?: number; stdout?: string; stderr?: string };
    const msg = (detail.stderr || detail.stdout || '').trim();
    fail(
      1,
      `landing rules not loaded or stale — run \`npm run rules:load -- --landing\` and read \`docs/user-terms/LANDING.md\` before queuing${
        msg ? `:\n${msg}` : '.'
      }`
    );
  }

  // No `/` in the name, for the reason in the header: `branches: ["*"]` does not match it.
  // The name is built here and nowhere else; `--branch` is refused so no caller can choose a
  // name that sorts ahead of other chats or falls outside queue-<digits>-<sha>.
  if (has('--branch')) {
    fail(2, '--branch is not supported: npm run land builds queue-<digits>-<shortsha> itself.');
  }
  if (batchMode) {
    await landBatch({ repo, shas: batchShas, dryRun, noWait, timeoutMs });
    return;
  }
  let branch: string;
  try {
    branch = buildQueueBranchName(sha);
  } catch (error) {
    // fail(2) exits with the builder's reason, so this catch records the refusal and never swallows it.
    fail(2, error instanceof Error ? error.message : String(error));
  }
  const failedBranch = branch.replace(/^queue-/, 'failed-');

  if (dryRun) {
    git(['fetch', '-q', 'origin', '+refs/heads/main:refs/remotes/origin/main']);
    const remoteMain = git(['rev-parse', '--short', 'origin/main']);
    console.log(
      `[land] dry run — would push ${sha.slice(0, 7)} to refs/heads/${branch} and ${
        noWait ? 'exit (--no-wait)' : `poll until it lands on ${MAIN} or appears as ${failedBranch}`
      }.`,
    );
    console.log(
      `[land] origin/main is at ${remoteMain || 'unknown'}; the Merge Train merges onto it, so no ancestry check happens here.`,
    );
    return;
  }

  // Read before the push, so every status the train writes for this branch is newer than it.
  const pushedAt = Date.now();
  pushBranch(repo, branch, sha);
  console.log(`[land] enqueued ${branch} at ${sha.slice(0, 7)}.`);
  if (noWait) {
    console.log(`[land] ENQUEUED ${branch} (${sha.slice(0, 7)}) — not waiting (--no-wait).`);
    return;
  }

  const deadline = Date.now() + timeoutMs;
  let lastHeld = '';
  while (Date.now() < deadline) {
    git(['fetch', '-q', 'origin', '+refs/heads/main:refs/remotes/origin/main']);
    if (fastForwardable(sha, 'origin/main')) {
      const mergeSha = git(['rev-parse', '--short', 'origin/main']);
      const elapsedSec = Math.round((Date.now() - pushedAt) / 1000);
      console.log(`[land] LANDED ${mergeSha} on ${MAIN} (${elapsedSec}s)`);
      return;
    }
    const statuses = await mergeTrainStatuses(repo, sha);
    const status = statuses.find((candidate) => statusBelongsToPush(candidate, branch, pushedAt));
    const held = status !== undefined && isHeldTrainStatus(status);
    const quarantined =
      remoteBranchExists(failedBranch) ||
      status?.state === 'failure' ||
      (status?.state === 'error' && !held);
    if (quarantined) {
      const detail = status?.description ? `${status.description} ` : '';
      fail(1, `${detail}(preserved branch: ${failedBranch})`);
    }
    if (status !== undefined && held && status.description !== lastHeld) {
      lastHeld = status.description;
      console.log(
        `[land] HELD ${branch} — ${status.description}; it stays queued and the Merge Train will retry it on the next pass.`
      );
    }
    const elapsedSec = Math.round((Date.now() - pushedAt) / 1000);
    const pos = queuePosition(branch);
    const posLabel = pos ? ` (position ${pos.position}/${pos.total}, ${elapsedSec}s)` : ` (${elapsedSec}s)`;
    console.log(`[land] waiting for merge-train on ${branch}${posLabel}...`);
    await sleep(POLL_INTERVAL_MS);
  }
  fail(1, `timed out after ${Math.round(timeoutMs / 1000)}s waiting for ${branch} to land on ${MAIN}`);
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error: unknown) => {
    fail(1, describeError(error));
  });
}
