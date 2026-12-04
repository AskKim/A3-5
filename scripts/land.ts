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
 *   1. refuses a dirty tree, and warns when the tree does not yet contain `origin/main` —
 *      pushing the branch is harmless either way, and the promotion step re-checks ancestry;
 *   2. runs the merged-tree gate chain (`pre-merge:check --merged`) unless `--skip-gates`;
 *   3. pushes the sha to `refs/heads/land-<sha>` with the API token — the branch is what
 *      puts the commit on GitHub at all, so the required workflows can start on it (the name
 *      has no `/`: `branches: ["*"]` does not match a branch with a slash, so `land/<sha>`
 *      would silently never start `Preflight CI` and nothing could ever be promoted);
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
 *   npm run land -- --require "preflight|Validate Workflows, Protected Folders & Architecture"
 *
 * Token: `GH_TOKEN` or `GITHUB_TOKEN` with `contents:write` (and `repo` for a private repo).
 * Exit: 0 landed · 1 refused or failed · 2 environment or usage problem.
 */

import { execFileSync } from 'node:child_process';

const API = 'https://api.github.com';
const POLL_INTERVAL_MS = 15_000;
const DEFAULT_TIMEOUT_MS = 20 * 60_000;
const MAIN = 'main';
// These are check contexts, not workflow or job titles: `Preflight CI` is the workflow's display
// name, while the context GitHub reports (and a ruleset must require) is the job id, `preflight`.
const DEFAULT_REQUIRED: readonly string[] = [
  'preflight',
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

/**
 * A commit nothing has pushed does not exist on the remote, so a `POST /git/refs` at it fails
 * with `No commit found for SHA` — the branch push is what puts the sha there in the first place.
 * `--no-verify` is deliberate: the gate decision is this script's own step above (or the caller's
 * `--skip-gates`), and the pre-push hook would re-refuse on a `main` that moved mid-wait.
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
    fail(1, `could not push ${sha.slice(0, 7)} to ${branch} — nothing was promoted and ${MAIN} is untouched.${detail ? `\n${detail}` : ''}`);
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
  const skipGates = has('--skip-gates');
  const direct = has('--direct');
  const noWait = has('--no-wait');
  // `|` and not `,`: a real check name contains a comma (`Validate Workflows, Protected Folders &
  // Architecture`), so splitting on commas would ask for two checks that do not exist.
  const requireArg = flag('--require');
  const required = requireArg
    ? requireArg.split('|').map((entry) => entry.trim()).filter(Boolean)
    : [...DEFAULT_REQUIRED];
  const timeoutMs = Number(flag('--timeout') ?? DEFAULT_TIMEOUT_MS);
  const sha = flag('--sha') ?? git(['rev-parse', 'HEAD']);
  if (!sha) fail(2, 'cannot read HEAD; commit something first.');

  const dirty = git(['status', '--porcelain']);
  if (dirty) fail(1, `working tree is not clean — commit or discard first:\n${dirty}`);

  // A resolved-looking tree can still carry `<<<<<<<` lines: `git add -A` clears the unmerged
  // state, so the commit looks ordinary and every gate behind it runs on a broken file.
  const marked = conflictMarkers();
  if (marked) fail(1, `these tracked files still contain conflict markers — resolve them first:\n${marked}`);

  if (!direct) {
    const branch = flag('--branch') ?? `queue-${Date.now()}-${sha.slice(0, 7)}`;
    const failedBranch = branch.replace(/^queue-/, 'failed-');
    if (dryRun) {
      console.log(`[land] dry run — would push ${sha.slice(0, 7)} to refs/heads/${branch} and ${noWait ? 'exit (--no-wait)' : `poll until landed on ${MAIN} or ${failedBranch}`}.`);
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

  // No `/` in the name, for the reason in the header: `branches: ["*"]` does not match it.
  const branch = flag('--branch') ?? `land-${sha.slice(0, 7)}`;

  git(['fetch', '-q', 'origin', '+refs/heads/main:refs/remotes/origin/main']);
  const remoteMain = git(['rev-parse', '--short', 'origin/main']);
  if (!remoteMain) fail(2, 'cannot read origin/main; is `origin` reachable?');
  if (!fastForwardable('origin/main', sha)) {
    // Pushing the branch is harmless when main is ahead (nothing is promoted here), and main
    // moves every minute or two, so this is a note rather than a refusal: the promotion step
    // re-reads main and refuses unless the sha still contains it.
    console.log(
      `[land] note — origin/main (${remoteMain}) is ahead of ${sha.slice(0, 7)}; merge it and re-run the gates before relying on this promotion.`,
    );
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
    console.log(`[land] dry run — would push ${sha.slice(0, 7)} to refs/heads/${branch}, wait for:`);
    try {
      const byName = await checksFor(repo, sha);
      console.log(
        required
          .map((name) => {
            const run = byName.get(name);
            if (!run) return `  - ${name}: no run on this sha`;
            return `  - ${name}: ${run.status}${run.conclusion ? ` (${run.conclusion})` : ''}`;
          })
          .join('\n'),
      );
      const seen = [...byName.keys()];
      if (seen.length > 0) console.log(`[land] check names on this sha: ${seen.join(', ')}`);
    } catch (error) {
      // A local-only commit has no check runs and the API says so; that is the expected answer.
      if (error instanceof ApiError && error.status === 422) {
        console.log(`[land] this sha is not on GitHub yet, so it has no check runs — the push creates it.`);
      } else {
        throw error;
      }
    }
    console.log(`[land] then PATCH refs/heads/${MAIN} to ${sha.slice(0, 7)} (force:false) and delete ${branch}.`);
    return;
  }

  pushBranch(repo, branch, sha);
  console.log(`[land] pushed ${branch} at ${sha.slice(0, 7)} — waiting for ${required.length} check(s).`);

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
