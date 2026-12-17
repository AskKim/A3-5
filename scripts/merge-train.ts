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
 *   - A conflict in `docs/README.md` or `docs/agent/README.md` may resolve only by concatenating
 *     complete table rows added by both sides inside an existing Markdown table. Any edit or
 *     deletion of an existing line, non-row text, malformed row, or other file quarantines.
 *   - `refs/heads/queue-<id>` is deleted ONLY after (a) `<incoming_sha>` is confirmed an ancestor
 *     of `origin/main`, OR (b) `refs/heads/failed-<id>` is pushed at `<incoming_sha>`.
 *   - Never `--force` push to `main`.
 *   - A `merge-train` `success` status is written ONLY after `<incoming_sha>` is proved an ancestor
 *     of the `origin/main` this run just fetched. There is no fallback to the local `HEAD`; when the
 *     proof cannot be made, the run ends non-green instead of claiming a landing.
 *   - An empty merge state is not a failure: a branch whose commit `main` already holds is reported
 *     as already landed and deleted, never quarantined for "nothing to commit".
 *   - A run that quarantined a branch, or that ends with a queue branch it neither landed nor
 *     parked as `failed-*`, exits non-zero and prints one line per branch naming it and why.
 */

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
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

/**
 * `landed` — this run merged it and proved the commit an ancestor of the `origin/main` it fetched.
 * `already-landed` — `main` already held the commit, so there was nothing to merge: the branch is
 * deleted and the run says so instead of failing a commit on an empty tree.
 * `quarantined` — a real conflict or a red gate parked it as `failed-*`, commits intact.
 * `unverified` — the train could not prove the commit is on `main`. It is never reported as landed,
 * and it makes the run non-green.
 */
export type DrainOutcome = 'landed' | 'already-landed' | 'quarantined' | 'unverified';

export interface DrainItemResult {
  branch: string;
  incomingSha: string;
  outcome: DrainOutcome;
  landedSha?: string;
  failedBranch?: string;
  reason?: string;
}

export interface DrainSummary {
  processed: DrainItemResult[];
  landed: number;
  quarantined: number;
  /** Branches this run did not land and did not quarantine: reasons a run is never green for. */
  lost: DrainItemResult[];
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

type MainProof = { proved: true; landedSha: string } | { proved: false; why: string };

/**
 * The one proof a landing rests on: `<incomingSha>` is an ancestor of the `origin/main` this run has
 * just fetched. It is deliberately never `HEAD`. A local commit is not `main`, so a lost fetch used
 * to let the train write "Landed on main as <sha>" for a commit `origin/main` did not hold. The
 * proved value is the fetched tip itself, so a ref that moves mid-check cannot make the claim true.
 */
function proveOnMain(cwd: string, incomingSha: string): MainProof {
  if (!gitWithRetry(cwd, ['fetch', 'origin', 'main'])) {
    return {
      proved: false,
      why: 'could not fetch origin/main to prove the landing; a local HEAD is not proof of a landing',
    };
  }
  const tip = git(cwd, ['rev-parse', '--verify', 'origin/main']);
  const landedSha = tip.status === 0 ? tip.stdout.trim() : '';
  if (!landedSha) return { proved: false, why: 'origin/main has no tip after the fetch' };
  if (git(cwd, ['merge-base', '--is-ancestor', incomingSha, landedSha]).status !== 0) {
    return {
      proved: false,
      why: `${incomingSha.slice(0, 7)} is not an ancestor of origin/main ${landedSha.slice(0, 7)}`,
    };
  }
  return { proved: true, landedSha };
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

/** Hand-edited index tables whose simultaneous additive row conflicts have one safe answer. */
const ADDITIVE_ROW_FILES = new Set(['docs/README.md', 'docs/agent/README.md']);
const ROW_MARKER_SIZE = 9;
const ROW_MARK_OURS = `${'<'.repeat(ROW_MARKER_SIZE)} TRAIN_OURS`;
const ROW_MARK_BASE = `${'|'.repeat(ROW_MARKER_SIZE)} TRAIN_BASE`;
const ROW_MARK_SEP = '='.repeat(ROW_MARKER_SIZE);
const ROW_MARK_THEIRS = `${'>'.repeat(ROW_MARKER_SIZE)} TRAIN_THEIRS`;

type RowMergeSegment =
  | { kind: 'text'; lines: string[] }
  | { kind: 'conflict'; ours: string[]; base: string[]; theirs: string[] };

/** The cells of one pipe-delimited Markdown table row, or null when it is not a complete row. */
function tableRowCells(line: string): string[] | null {
  const trimmed = line.trim();
  if (trimmed.length < 3 || !trimmed.startsWith('|') || !trimmed.endsWith('|')) return null;
  const cells: string[] = [];
  let current = '';
  for (let i = 1; i < trimmed.length - 1; i += 1) {
    const char = trimmed[i];
    if (char === '\\' && i + 1 < trimmed.length - 1) {
      current += char + trimmed[i + 1];
      i += 1;
      continue;
    }
    if (char === '|') {
      cells.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  cells.push(current);
  return cells.length >= 2 ? cells : null;
}

function isSeparatorRow(line: string): boolean {
  const cells = tableRowCells(line);
  return cells !== null && cells.every((cell) => /^:?-{3,}:?$/.test(cell.trim()));
}

function isExistingTableLine(line: string): boolean {
  const cells = tableRowCells(line);
  return cells !== null && cells.some((cell) => cell.trim().length > 0);
}

/** A complete data row: every cell is filled, and it is not a header separator row. */
function isCompleteAddedRow(line: string): boolean {
  if (isSeparatorRow(line)) return false;
  const cells = tableRowCells(line);
  return cells !== null && cells.every((cell) => cell.trim().length > 0);
}

function parseRowMergeSegments(text: string): RowMergeSegment[] | null {
  const lines = text.split('\n');
  const segments: RowMergeSegment[] = [];
  let textLines: string[] = [];
  let i = 0;
  const pushText = (): void => {
    segments.push({ kind: 'text', lines: textLines });
    textLines = [];
  };
  while (i < lines.length) {
    if (lines[i] !== ROW_MARK_OURS) {
      textLines.push(lines[i]);
      i += 1;
      continue;
    }
    pushText();
    i += 1;
    const ours: string[] = [];
    while (i < lines.length && lines[i] !== ROW_MARK_BASE) {
      if (lines[i] === ROW_MARK_OURS || lines[i] === ROW_MARK_THEIRS) return null;
      ours.push(lines[i]);
      i += 1;
    }
    if (i >= lines.length) return null;
    i += 1;
    const base: string[] = [];
    while (i < lines.length && lines[i] !== ROW_MARK_SEP) {
      if (lines[i] === ROW_MARK_OURS || lines[i] === ROW_MARK_THEIRS) return null;
      base.push(lines[i]);
      i += 1;
    }
    if (i >= lines.length) return null;
    i += 1;
    const theirs: string[] = [];
    while (i < lines.length && lines[i] !== ROW_MARK_THEIRS) {
      if (lines[i] === ROW_MARK_OURS) return null;
      theirs.push(lines[i]);
      i += 1;
    }
    if (i >= lines.length) return null;
    i += 1;
    segments.push({ kind: 'conflict', ours, base, theirs });
  }
  pushText();
  return segments;
}

/** True only when the insertion point sits inside an existing Markdown table. */
function isInsideExistingTable(previousLines: string[], nextLines: string[]): boolean {
  if (previousLines.length === 0) return false;
  const previous = previousLines[previousLines.length - 1];
  if (!isExistingTableLine(previous)) return false;
  const next = nextLines.length > 0 ? nextLines[0] : '';
  if (next.trim() !== '' && isSeparatorRow(next)) return false;
  for (let i = previousLines.length - 1; i >= 0; i -= 1) {
    if (!isExistingTableLine(previousLines[i])) break;
    if (isSeparatorRow(previousLines[i])) return true;
  }
  return false;
}

type AdditiveRowResult = { ok: true; content: string } | { ok: false; reason: string };

/**
 * Resolve a three-way merge only when every conflict hunk is complete table rows added by both
 * sides inside an existing table. Anything else returns a reason for the quarantine.
 */
function resolveAdditiveRowText(merged: string): AdditiveRowResult {
  const segments = parseRowMergeSegments(merged);
  if (!segments) return { ok: false, reason: 'could not read the conflict hunks' };
  const output: string[] = [];
  let conflicts = 0;
  for (let index = 0; index < segments.length; index += 1) {
    const segment = segments[index];
    if (segment.kind === 'text') {
      output.push(...segment.lines);
      continue;
    }
    conflicts += 1;
    if (segment.base.length > 0) {
      return { ok: false, reason: 'edits or deletes an existing line' };
    }
    if (segment.ours.length === 0 || segment.theirs.length === 0) {
      return { ok: false, reason: 'edits or deletes an existing line' };
    }
    for (const line of [...segment.ours, ...segment.theirs]) {
      if (!isCompleteAddedRow(line)) {
        return { ok: false, reason: 'adds text that is not a complete table row' };
      }
    }
    const nextSegment = segments[index + 1];
    const nextLines = nextSegment && nextSegment.kind === 'text' ? nextSegment.lines : [];
    if (!isInsideExistingTable(output, nextLines)) {
      return { ok: false, reason: 'adds rows outside an existing table' };
    }
    const seen = new Set<string>();
    for (const line of [...segment.ours, ...segment.theirs]) {
      const key = line.trim();
      if (seen.has(key)) return { ok: false, reason: 'adds a duplicate table row' };
      seen.add(key);
    }
    output.push(...segment.ours, ...segment.theirs);
  }
  if (conflicts === 0) return { ok: false, reason: 'no conflict hunks found' };
  return { ok: true, content: output.join('\n') };
}

/** Read the three index stages, validate the conflict strictly, and stage the resolved rows. */
function resolveAdditiveRowFile(
  cwd: string,
  relPath: string
): { ok: true } | { ok: false; reason: string } {
  const base = git(cwd, ['show', `:1:${relPath}`]);
  const ours = git(cwd, ['show', `:2:${relPath}`]);
  const theirs = git(cwd, ['show', `:3:${relPath}`]);
  if (base.status !== 0 || ours.status !== 0 || theirs.status !== 0) {
    return { ok: false, reason: 'one side added or deleted the file, not an additive row conflict' };
  }
  const tempDir = fs.mkdtempSync(path.join(tmpdir(), 'merge-train-rows-'));
  try {
    const oursPath = path.join(tempDir, 'ours');
    const basePath = path.join(tempDir, 'base');
    const theirsPath = path.join(tempDir, 'theirs');
    fs.writeFileSync(oursPath, ours.stdout, 'utf8');
    fs.writeFileSync(basePath, base.stdout, 'utf8');
    fs.writeFileSync(theirsPath, theirs.stdout, 'utf8');
    const mergeRes = runCmd(
      'git',
      [
        'merge-file',
        '--diff3',
        '-p',
        `--marker-size=${ROW_MARKER_SIZE}`,
        '-L',
        'TRAIN_OURS',
        '-L',
        'TRAIN_BASE',
        '-L',
        'TRAIN_THEIRS',
        oursPath,
        basePath,
        theirsPath,
      ],
      cwd
    );
    if (!mergeRes.stdout && mergeRes.status !== 0) {
      return { ok: false, reason: `git merge-file failed: ${(mergeRes.stderr || mergeRes.stdout).trim()}` };
    }
    const merged = resolveAdditiveRowText(mergeRes.stdout);
    if (!merged.ok) return merged;
    fs.writeFileSync(path.join(cwd, relPath), merged.content, 'utf8');
    const addRes = git(cwd, ['add', '--', relPath]);
    if (addRes.status !== 0) {
      return { ok: false, reason: `could not stage the resolved rows: ${(addRes.stderr || addRes.stdout).trim()}` };
    }
    return { ok: true };
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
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

/**
 * A branch whose commit `main` already holds: delete it, say where the commit sits, and write the
 * one status that is true. `main` does not move, so there is nothing to publish.
 */
async function recordAlreadyLanded(
  cwd: string,
  branch: string,
  incomingSha: string,
  landedSha: string,
  setStatus: (update: CommitStatusUpdate) => Promise<void>
): Promise<DrainItemResult> {
  try {
    await setStatus({
      sha: incomingSha,
      state: 'success',
      context: 'merge-train',
      description: `Already on main as ${landedSha.slice(0, 7)}`,
    });
  } catch (err) {
    console.warn(
      `[merge-train] WARN: could not set the landing status: ${err instanceof Error ? err.message : String(err)}`
    );
  }
  try {
    gitOrThrow(cwd, ['push', 'origin', '--delete', branch]);
  } catch (err) {
    // A queue branch left behind is drained again next run, and then reported as already landed.
    console.warn(`[merge-train] WARN: could not delete ${branch}: ${err instanceof Error ? err.message : String(err)}`);
  }
  console.log(
    `[merge-train] ALREADY LANDED ${branch} (${incomingSha.slice(0, 7)}) on main (${landedSha.slice(0, 7)})`
  );
  return { branch, incomingSha, outcome: 'already-landed', landedSha, reason: 'the commit was already on main' };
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

        // A retried commit is the commonest landing there is: the branch was cut before an earlier
        // run merged the same commit, so the merge below would answer "Already up to date" with no
        // MERGE_HEAD and the commit after it fails with "nothing to commit, working tree clean".
        // That quarantined three branches on 2026-12-13 whose work was already on `main`. An empty
        // merge state is not a failure: report it as already landed and delete the branch.
        const already = proveOnMain(cwd, incomingSha);
        if (already.proved) {
          processed.push(await recordAlreadyLanded(cwd, branch, incomingSha, already.landedSha, setStatus));
          continue;
        }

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

        const readUnmerged = (): string[] =>
          gitOrThrow(cwd, ['diff', '--name-only', '--diff-filter=U'])
            .split('\n')
            .map((l) => l.trim())
            .filter(Boolean);
        const unmerged = readUnmerged();
        const hadUnmerged = unmerged.length > 0;
        const realConflicts = unmerged.filter((p) => !isRegeneratedPath(p, regeneratedPatterns));
        if (mergeRes.status !== 0 && !hadUnmerged) {
          git(cwd, ['merge', '--abort']);
          const reason = `merge failed: ${(mergeRes.stderr || mergeRes.stdout).trim()}`;
          processed.push(await quarantineBranch(cwd, branch, incomingSha, reason, setStatus));
          continue;
        }

        let remainingUnmerged = unmerged;
        if (realConflicts.length > 0) {
          if (!realConflicts.every((p) => ADDITIVE_ROW_FILES.has(p))) {
            git(cwd, ['merge', '--abort']);
            const reason = `conflict in ${realConflicts.join(', ')}`;
            processed.push(await quarantineBranch(cwd, branch, incomingSha, reason, setStatus));
            continue;
          }
          let rowFailure: string | null = null;
          for (const relPath of realConflicts) {
            const resolved = resolveAdditiveRowFile(cwd, relPath);
            if (!resolved.ok) {
              rowFailure = `conflict in ${relPath}: ${resolved.reason}`;
              break;
            }
            console.log(`[merge-train] resolved additive table rows in ${relPath}`);
          }
          if (rowFailure !== null) {
            git(cwd, ['merge', '--abort']);
            processed.push(await quarantineBranch(cwd, branch, incomingSha, rowFailure, setStatus));
            continue;
          }
          remainingUnmerged = readUnmerged();
        }

        if (remainingUnmerged.length > 0) {
          const leftoverReal = remainingUnmerged.filter((p) => !isRegeneratedPath(p, regeneratedPatterns));
          if (leftoverReal.length > 0) {
            git(cwd, ['merge', '--abort']);
            processed.push(
              await quarantineBranch(
                cwd,
                branch,
                incomingSha,
                `conflict in ${leftoverReal.join(', ')}`,
                setStatus
              )
            );
            continue;
          }
          gitOrThrow(cwd, ['checkout', '--ours', '--', ...remainingUnmerged]);
          gitOrThrow(cwd, ['add', ...remainingUnmerged]);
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
        // A real merge with nothing staged is still a merge: MERGE_HEAD is there and the commit
        // records both parents, so it is made and pushed like any other. No merge state and nothing
        // staged means `git merge` had nothing to do — an empty merge, never a failed commit.
        const mergeHead = git(cwd, ['rev-parse', '-q', '--verify', 'MERGE_HEAD']);
        const stagedRes = git(cwd, ['diff', '--cached', '--name-only']);
        const mergeInProgress = mergeHead.status === 0 && mergeHead.stdout.trim().length > 0;
        const hasStagedChanges = stagedRes.status === 0 && stagedRes.stdout.trim().length > 0;
        if (!mergeInProgress && !hasStagedChanges) {
          const emptyProof = proveOnMain(cwd, incomingSha);
          if (emptyProof.proved) {
            processed.push(await recordAlreadyLanded(cwd, branch, incomingSha, emptyProof.landedSha, setStatus));
          } else {
            // Nothing merged and nothing proved: pushing moves `main` nowhere, and a landing claim
            // would be false. Keep the branch queued so the next run re-drains it, and end non-green.
            console.error(`[merge-train] NOT LANDED ${branch}: empty merge and ${emptyProof.why}`);
            processed.push({ branch, incomingSha, outcome: 'unverified', reason: `empty merge and ${emptyProof.why}` });
          }
          continue;
        }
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

        // `success` is written for exactly one fact: <incomingSha> is an ancestor of the `origin/main`
        // this run just fetched. There is no HEAD fallback — a local commit is not `main`, and one
        // lost fetch is how a run can claim a landing that never happened. An unproved landing is not
        // green, so the branch stays queued for the next run and this run says why.
        const proof = proveOnMain(cwd, incomingSha);
        if (!proof.proved) {
          try {
            await setStatus({
              sha: incomingSha,
              state: 'error',
              context: 'merge-train',
              description: `not proved on main: ${proof.why}`,
            });
          } catch (err) {
            console.warn(
              `[merge-train] WARN: could not set the status: ${err instanceof Error ? err.message : String(err)}`
            );
          }
          console.error(`[merge-train] NOT LANDED ${branch}: ${proof.why}`);
          processed.push({ branch, incomingSha, outcome: 'unverified', reason: proof.why });
          continue;
        }
        const landedSha = proof.landedSha;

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

  // A queue branch still waiting at the end of a drain is a branch this run did not land. Run
  // 49131309548 finished "0 landed, 0 quarantined" with its commit's status still `pending` and its
  // rows never on `main`, and nothing said so. Silence there is worse than a red run: every
  // remaining branch is recorded, named, and the run ends non-green.
  let remaining: string[] = [];
  try {
    remaining = listQueueBranches(cwd);
  } catch (err) {
    const why = err instanceof Error ? err.message : String(err);
    console.error(`[merge-train] WARN: could not re-read the queue, so the drain cannot say it emptied it: ${why}`);
    processed.push({
      branch: 'queue-* (unreadable)',
      incomingSha: '',
      outcome: 'unverified',
      reason: `could not re-read the queue after the drain: ${why}`,
    });
  }
  const accounted = new Set(processed.map((item) => item.branch));
  for (const branch of remaining) {
    if (accounted.has(branch)) continue;
    processed.push({
      branch,
      incomingSha: '',
      outcome: 'unverified',
      reason: 'still waiting on the queue when the drain ended: not landed, not quarantined',
    });
  }

  return {
    processed,
    landed: processed.filter((item) => item.outcome === 'landed' || item.outcome === 'already-landed').length,
    quarantined: processed.filter((item) => item.outcome === 'quarantined').length,
    lost: processed.filter((item) => item.outcome === 'unverified'),
  };
}

export interface RunVerdict {
  /** 0 only when every branch the run touched landed or was already on `main`. */
  exitCode: 0 | 1;
  /** One line per fact the run page must carry, in order. */
  lines: string[];
}

/**
 * The run's verdict, in one place so the exit code cannot disagree with the log: quarantining a
 * branch, or ending with a branch neither landed nor quarantined, is a red run with a line naming
 * each branch and why. A green run means every branch it touched is on `main`.
 */
export function summariseRun(summary: DrainSummary): RunVerdict {
  const lines = [`[merge-train] Done — ${summary.landed} landed, ${summary.quarantined} quarantined.`];
  const already = summary.processed.filter((item) => item.outcome === 'already-landed');
  if (already.length > 0) {
    lines.push(`[merge-train] already on main: ${already.map((item) => item.branch).join(', ')}.`);
  }
  for (const item of summary.processed) {
    if (item.outcome === 'quarantined') {
      lines.push(
        `[merge-train] NOT GREEN: quarantined ${item.branch} as ${item.failedBranch ?? 'failed-*'}: ${
          item.reason ?? 'no reason recorded'
        }`
      );
    }
  }
  for (const item of summary.lost) {
    lines.push(`[merge-train] NOT GREEN: did not land ${item.branch}: ${item.reason ?? 'no reason recorded'}`);
  }
  const red = summary.quarantined > 0 || summary.lost.length > 0;
  return { exitCode: red ? 1 : 0, lines };
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const cwd = process.cwd();
  drainQueue({ cwd })
    .then((summary) => {
      const verdict = summariseRun(summary);
      for (const line of verdict.lines) console.log(line);
      const summaryFile = process.env.GITHUB_STEP_SUMMARY;
      if (summaryFile) {
        const escapeCell = (value: string): string => value.replace(/[\r\n|]+/g, ' ').trim();
        const rows = summary.processed.map((item) => {
          const target =
            item.outcome === 'quarantined' ? (item.failedBranch ?? '') : (item.landedSha ?? '');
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
      // A red run is the point: a quarantined branch or one that never landed must not pass as green.
      process.exitCode = verdict.exitCode;
    })
    .catch((err: unknown) => {
      console.error(`[merge-train] FATAL: ${err instanceof Error ? err.message : String(err)}`);
      process.exit(1);
    });
}
