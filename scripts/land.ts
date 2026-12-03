#!/usr/bin/env tsx
// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * PART 1 — FOR HUMANS: Lands this chat's commit on `main` even when `main` refuses a
 * direct push, and never by force. It parks the commit on its own branch, waits for the
 * checks the ruleset requires, then moves `main` forward only if that is a fast-forward.
 * PART 2 — FOR AI / DEVELOPERS: `npm run land` — the landing path that survives required checks.
 *
 * A ruleset that requires status checks refuses a direct push of a sha no run has seen, and
 * the checks only run once the commit is on a branch. This script breaks that chicken-and-egg
 * without a pull request and without git credentials, because it talks to the API instead:
 *
 *   1. refuses a dirty tree, or a tree that does not contain `origin/main`;
 *   2. runs the merged-tree gate chain (`pre-merge:check --merged`) unless `--skip-gates`;
 *   3. creates `refs/heads/land/<sha>` at `HEAD` — a branch creation fires the same `push`
 *      event a `git push` would, so the required workflows start on that sha;
 *   4. polls the sha's check runs until every required check is green;
 *   5. re-reads `main` and moves it to the sha ONLY if the sha still contains it
 *      (`force: false`, so GitHub refuses anything but a fast-forward), then deletes the branch.
 *
 * Every refusal keeps the branch and names it: the gate run behind it is not thrown away.
 *
 * Usage:
 *   npm run land -- --dry-run        # print the plan and the checks now on the sha; change nothing
 *   npm run land                     # land HEAD
 *   npm run land -- --skip-gates     # when the merged-tree gates already ran in this window
 *   npm run land -- --require "Preflight CI,Validate Workflows, Protected Folders & Architecture"
 *
 * Token: `GH_TOKEN` or `GITHUB_TOKEN` with `contents:write` (and `repo` for a private repo).
 * Exit: 0 landed · 1 refused or failed · 2 environment or usage problem.
 */

import { execFileSync } from 'node:child_process';

const API = 'https://api.github.com';
const POLL_INTERVAL_MS = 15_000;
const DEFAULT_TIMEOUT_MS = 20 * 60_000;
const MAIN = 'main';
const DEFAULT_REQUIRED: readonly string[] = [
  'Preflight CI',
  'Validate Workflows, Protected Folders & Architecture',
];

interface CheckRun {
  id: number;
  name: string;
  status: string;
  conclusion: string | null;
  html_url: string | null;
  started_at: string | null;
}

interface CheckRunsResponse {
  total_count: number;
  check_runs: CheckRun[];
}

interface RefResponse {
  object: { sha: string };
}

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

/** Newer runs win: the API returns many runs per name when a sha was pushed more than once. */
function latestByName(runs: readonly CheckRun[]): Map<string, CheckRun> {
  const byName = new Map<string, CheckRun>();
  const ordered = [...runs].sort((a, b) => (a.started_at ?? '').localeCompare(b.started_at ?? ''));
  for (const run of ordered) byName.set(run.name, run);
  return byName;
}

async function checksFor(repo: string, sha: string): Promise<Map<string, CheckRun>> {
  const response = (await api(
    `/repos/${repo}/commits/${sha}/check-runs?per_page=100&filter=all`,
  )) as CheckRunsResponse;
  return latestByName(response.check_runs ?? []);
}

/** Returns the problems left on the sha; an empty array means every required check is green. */
async function waitForChecks(
  repo: string,
  sha: string,
  required: readonly string[],
  timeoutMs: number,
): Promise<string[]> {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const byName = await checksFor(repo, sha);
    const problems: string[] = [];
    const pending: string[] = [];
    for (const name of required) {
      const run = byName.get(name);
      if (!run) {
        pending.push(name);
        continue;
      }
      if (run.status !== 'completed') {
        pending.push(`${name} (${run.status})`);
        continue;
      }
      if (run.conclusion === 'success' || run.conclusion === 'skipped') continue;
      problems.push(`${name} → ${run.conclusion ?? 'no conclusion'}${run.html_url ? ` ${run.html_url}` : ''}`);
    }
    if (problems.length > 0) return problems;
    if (pending.length === 0) return [];
    if (Date.now() > deadline) {
      return pending.map((entry) => `${entry} — not reported within ${Math.round(timeoutMs / 1000)}s`);
    }
    const seen = [...byName.keys()].join(', ') || 'none yet';
    console.log(`[land] waiting — pending: ${pending.join('; ')} — checks on this sha: ${seen}`);
    await sleep(POLL_INTERVAL_MS);
  }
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

async function mainBranchSha(repo: string): Promise<string> {
  const ref = (await api(`/repos/${repo}/git/ref/heads/${MAIN}`)) as RefResponse;
  return ref.object.sha;
}

async function ensureBranch(repo: string, branch: string, sha: string): Promise<void> {
  try {
    await api(`/repos/${repo}/git/refs`, 'POST', { ref: `refs/heads/${branch}`, sha });
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 422) throw error;
    // 422 means the ref already exists: reuse it only when it already points at this sha.
    const ref = (await api(`/repos/${repo}/git/ref/heads/${branch}`)) as RefResponse;
    if (ref.object.sha !== sha) {
      fail(
        1,
        `branch ${branch} already exists at ${ref.object.sha.slice(0, 7)}, not ${sha.slice(0, 7)} — delete it or pass --branch.`,
      );
    }
  }
}

async function main(): Promise<void> {
  const repo = detectRepo();
  const dryRun = has('--dry-run');
  const skipGates = has('--skip-gates');
  const required = (flag('--require') ?? DEFAULT_REQUIRED.join(',')).split(',').map((s) => s.trim()).filter(Boolean);
  const timeoutMs = Number(flag('--timeout') ?? DEFAULT_TIMEOUT_MS);
  const sha = flag('--sha') ?? git(['rev-parse', 'HEAD']);
  if (!sha) fail(2, 'cannot read HEAD; commit something first.');
  const branch = flag('--branch') ?? `land/${sha.slice(0, 7)}`;

  const dirty = git(['status', '--porcelain']);
  if (dirty) fail(1, `working tree is not clean — commit or discard first:\n${dirty}`);

  git(['fetch', '-q', 'origin', '+refs/heads/main:refs/remotes/origin/main']);
  const remoteMain = git(['rev-parse', '--short', 'origin/main']);
  if (!remoteMain) fail(2, 'cannot read origin/main; is `origin` reachable?');
  if (!fastForwardable('origin/main', sha)) {
    fail(1, `origin/main (${remoteMain}) is not in ${sha.slice(0, 7)} — merge origin/main, re-run the gates, then land.`);
  }

  if (!skipGates) {
    console.log('[land] running the merged-tree gates (pre-merge:check --merged)…');
    try {
      execFileSync('npm', ['run', '-s', 'pre-merge:check', '--', '--merged'], { stdio: 'inherit' });
    } catch {
      // The gate chain prints its own failing gate; this only adds the landing consequence.
      fail(1, 'the merged-tree gates are not green, so nothing was created and nothing was pushed.');
    }
  } else {
    console.log('[land] --skip-gates: trusting that the merged-tree gates already ran in this window.');
  }

  if (dryRun) {
    const byName = await checksFor(repo, sha);
    const lines = required.map((name) => {
      const run = byName.get(name);
      if (!run) return `  - ${name}: no run on this sha`;
      return `  - ${name}: ${run.status}${run.conclusion ? ` (${run.conclusion})` : ''}`;
    });
    console.log(`[land] dry run — would create refs/heads/${branch} at ${sha.slice(0, 7)}, wait for:`);
    console.log(lines.join('\n'));
    const seen = [...byName.keys()];
    if (seen.length > 0) console.log(`[land] check names on this sha: ${seen.join(', ')}`);
    console.log(`[land] then PATCH refs/heads/${MAIN} to ${sha.slice(0, 7)} (force:false) and delete ${branch}.`);
    return;
  }

  await ensureBranch(repo, branch, sha);
  console.log(`[land] branch ${branch} points at ${sha.slice(0, 7)} — waiting for ${required.length} check(s).`);

  const problems = await waitForChecks(repo, sha, required, timeoutMs);
  if (problems.length > 0) {
    fail(
      1,
      `the required checks are not green, so ${MAIN} was not touched:\n  - ${problems.join('\n  - ')}\nbranch ${branch} is kept so the run behind it is not lost.`,
    );
  }

  git(['fetch', '-q', 'origin', '+refs/heads/main:refs/remotes/origin/main']);
  const nowMain = git(['rev-parse', 'origin/main']);
  if (!fastForwardable(nowMain, sha)) {
    fail(
      1,
      `${MAIN} moved to ${nowMain.slice(0, 7)} while the checks ran, so ${sha.slice(0, 7)} is no longer a fast-forward: merge origin/main, re-run the gates and land again. Branch ${branch} is kept.`,
    );
  }

  try {
    await api(`/repos/${repo}/git/refs/heads/${MAIN}`, 'PATCH', { sha, force: false });
  } catch (error) {
    // The refusal is reported by fail() with GitHub's own message; nothing may run after it.
    fail(1, `the promotion was refused, nothing moved: ${describeError(error)}`);
  }

  const landed = await mainBranchSha(repo);
  if (landed !== sha) fail(1, `${MAIN} reads ${landed.slice(0, 7)} after the promotion, not ${sha.slice(0, 7)}.`);

  try {
    await api(`/repos/${repo}/git/refs/heads/${branch}`, 'DELETE');
    console.log(`[land] deleted ${branch}.`);
  } catch (error) {
    // The landing already happened; a leftover branch is a cleanup note, never a failure.
    console.log(`[land] landed, but ${branch} could not be deleted: ${describeError(error)}`);
  }

  console.log(`[land] LANDED ${sha.slice(0, 7)} on ${MAIN} — ${repo}`);
}

main().catch((error: unknown) => {
  fail(1, describeError(error));
});
