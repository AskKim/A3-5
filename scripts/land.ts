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
 *   1. refuses a dirty tree and a tree carrying `<<<<<<<` lines;
 *   2. pushes the sha to `refs/heads/queue-<unix_ms>-<shortsha>` (the name has no `/`: `branches:
 *      ["*"]` does not match a branch with a slash, so a slash would never start the train);
 *   3. polls `origin/main` for the sha's ancestry, and the `failed-<id>` branch plus the `merge-train`
 *      commit status for a quarantine — a quarantined branch is reported by name and never touched.
 *
 * Usage:
 *   npm run land -- --dry-run        # print what would be enqueued; change nothing
 *   npm run land                     # enqueue HEAD and poll until it lands or is quarantined
 *   npm run land -- --no-wait        # enqueue and return
 *   npm run land -- --branch <name>  # enqueue under this name instead of queue-<ts>-<sha>
 *   npm run land -- --sha <sha> --repo <owner/name> --timeout <ms>
 *
 * Token: `GH_TOKEN`/`GITHUB_TOKEN` (or `gh auth`) is used to read the `merge-train` commit status;
 * the push itself uses the remote. Exit: 0 landed · 1 refused, quarantined or timed out · 2 usage or
 * environment problem.
 */

import { execFileSync } from 'node:child_process';

const API = 'https://api.github.com';
const POLL_INTERVAL_MS = 15_000;
const DEFAULT_TIMEOUT_MS = 20 * 60_000;
const MAIN = 'main';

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

function git(args: string[]): string {
  try {
    return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    // A missing ref or unreachable remote reads as empty; every caller treats empty as unknown.
    return '';
  }
}

function conflictMarkers(): string {
  try {
    return execFileSync('git', ['grep', '-l', '-e', '^<<<<<<< ', '--', '.'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    // `git grep` exits 1 when nothing matches, which is the healthy answer here.
    return '';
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
  const secret = process.env.GH_TOKEN ?? process.env.GITHUB_TOKEN ?? '';
  const remote = secret ? `https://x-access-token:${secret}@github.com/${repo}.git` : 'origin';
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

function remoteBranchExists(branch: string): boolean {
  const out = git(['ls-remote', '--heads', 'origin', branch]);
  return out.trim().length > 0;
}

async function mergeTrainStatus(repo: string, sha: string): Promise<{ state: string; description: string } | null> {
  try {
    if (process.env.GH_TOKEN || process.env.GITHUB_TOKEN) {
      const data = (await api(`/repos/${repo}/commits/${sha}/statuses`)) as {
        context: string;
        state: string;
        description?: string;
      }[];
      const match = data.find((s) => s.context === 'merge-train');
      return match ? { state: match.state, description: match.description ?? '' } : null;
    }
    const raw = execFileSync(
      'gh',
      ['api', `repos/${repo}/commits/${sha}/statuses`, '--jq', '[.[] | select(.context == "merge-train")][0]'],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }
    ).trim();
    if (!raw || raw === 'null') return null;
    const parsed = JSON.parse(raw) as { state?: string; description?: string };
    return parsed.state ? { state: parsed.state, description: parsed.description ?? '' } : null;
  } catch {
    // Status lookup is best-effort; remoteBranchExists and origin/main ancestry remain authoritative.
    return null;
  }
}

async function main(): Promise<void> {
  const repo = detectRepo();
  const dryRun = has('--dry-run');
  const noWait = has('--no-wait');
  const timeoutMs = Number(flag('--timeout') ?? DEFAULT_TIMEOUT_MS);
  const sha = flag('--sha') ?? git(['rev-parse', 'HEAD']);
  if (!sha) fail(2, 'cannot read HEAD; commit something first.');

  const dirty = git(['status', '--porcelain']);
  if (dirty) fail(1, `working tree is not clean — commit or discard first:\n${dirty}`);

  // A resolved-looking tree can still carry `<<<<<<<` lines: `git add -A` clears the unmerged
  // state, so the commit looks ordinary and every gate behind it runs on a broken file.
  const marked = conflictMarkers();
  if (marked) fail(1, `these tracked files still contain conflict markers — resolve them first:\n${marked}`);

  // No `/` in the name, for the reason in the header: `branches: ["*"]` does not match it.
  const branch = flag('--branch') ?? `queue-${Date.now()}-${sha.slice(0, 7)}`;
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

  pushBranch(repo, branch, sha);
  console.log(`[land] enqueued ${branch} at ${sha.slice(0, 7)}.`);
  if (noWait) {
    console.log(`[land] ENQUEUED ${branch} (${sha.slice(0, 7)}) — not waiting (--no-wait).`);
    return;
  }

  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    git(['fetch', '-q', 'origin', '+refs/heads/main:refs/remotes/origin/main']);
    if (fastForwardable(sha, 'origin/main')) {
      const mergeSha = git(['rev-parse', '--short', 'origin/main']);
      console.log(`[land] LANDED ${mergeSha} on ${MAIN}`);
      return;
    }
    const status = await mergeTrainStatus(repo, sha);
    const quarantined = remoteBranchExists(failedBranch);
    if (quarantined || status?.state === 'failure' || status?.state === 'error') {
      const detail = status?.description ? `${status.description} ` : '';
      fail(1, `${detail}(preserved branch: ${failedBranch})`);
    }
    console.log(`[land] waiting for merge-train on ${branch}...`);
    await sleep(POLL_INTERVAL_MS);
  }
  fail(1, `timed out after ${Math.round(timeoutMs / 1000)}s waiting for ${branch} to land on ${MAIN}`);
}

main().catch((error: unknown) => {
  fail(1, describeError(error));
});
