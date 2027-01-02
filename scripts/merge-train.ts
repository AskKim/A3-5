#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Lands finished work from the queue branches onto `main`, one at a time in arrival order. It rebuilds the generated files, and if a branch conflicts or fails a check it parks that branch safely instead of breaking `main`.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Single-writer Merge Train engine (`scripts/merge-train.ts`). Drains `queue-*` branches onto `main`
 * FIFO (oldest first), rebuilds generated files, and quarantines a conflict/red gate intact to
 * `failed-<id>` without touching `main` or losing commits; after a drain it sends one dev Pages
 * publish on the tip `main` ended at unless every landing was docs/non-bundled. The publish is sent
 * in a `finally`, retried, and annotated/marked on the commit on refusal (one per landing before
 * 2026-12-11 cancelled the predecessor's build and only warned). Runs in `land-queue.yml` and local
 * bare-origin tests through `drainQueue()`.
 *
 * Hard guardrails:
 * - A `merge-train` `success` status is written ONLY after `<incoming_sha>` is proved an ancestor of
 *   the fetched `origin/main`; no local `HEAD` fallback, and no proof ends non-green.
 * - An empty merge state is not failure: a branch already held by `main` is reported landed and
 *   deleted, never quarantined for "nothing to commit".
 * - A run that quarantined a branch, or ends with a queue branch neither landed nor parked as
 *   `failed-*`, exits non-zero and prints one line per branch naming it and why.
 */

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { summariseBudgetFailure } from './verify-bundle-budget.ts';
import {
  assertPushAllowedInTestOrProbe,
  failedBranchNameFor,
  isValidQueueBranchName,
  isTestOrProbeRuntime,
} from './lib/pushGuard.ts';

export interface CommitStatusUpdate {
  sha: string;
  state: 'pending' | 'success' | 'failure' | 'error';
  context: string;
  description: string;
}

interface DrainOptions {
  cwd: string;
  /** Override GitHub commit status reporting (used by tests; defaults to GitHub REST API when token is set). */
  setCommitStatus?: (update: CommitStatusUpdate) => Promise<void>;
  /** Override the fast per-branch check commands after merge+commit. */
  runChecks?: (cwd: string, context?: { docsOnly?: boolean; skipExtraction?: boolean }) => { ok: boolean; detail: string };
  /** Override the per-drain build check commands (audit-budget + bundle-budget + test-baseline). */
  runBuildChecks?: (cwd: string) => { ok: boolean; detail: string; failedTestFiles?: string[] };
  /** Override the focused test-file run used to name a test-baseline offender (used by tests). */
  runTestBaselineFiles?: (cwd: string, files: readonly string[]) => { ok: boolean; detail: string };
  /** Skip `npm run prepare` / `npm ci` when testing in a synthetic repo without full npm setup. */
  skipNpmInstall?: boolean;
  /** Skip `npm run rules:load` in synthetic repos that do not carry the full rules chain. */
  skipRulesLoad?: boolean;
  /** Override the post-landing Pages publish (used by tests; defaults to GitHub REST API when token is set). */
  publishPages?: (update: PagesPublishUpdate) => Promise<void>;
  /** Soft wall-clock budget (ms) before deferring remaining queue branches cleanly (0 disables). */
  maxDurationMs?: number;
  /** Optional override to read `queue-preflight` status for a SHA (`success` | `failure` | `unknown`). */
  getPreflightState?: (sha: string) => Promise<'success' | 'failure' | 'unknown'>;
  /** Optional override to read the conclusion of the completed CI run for the current main tip. Returns an object with `conclusion` and `id` (or a string conclusion / null for no run). */
  getMainCiRun?: (mainTipSha?: string) => Promise<unknown>;
  /** Optional override to read the latest `merge-train` commit status description for a SHA (used to rotate red-main branches). */
  getMergeTrainStatusDescription?: (sha: string) => Promise<string>;
  /** Override the unit-suite baseline check that lets a branch land while main CI is red (used by tests). */
  runRedMainCheck?: (cwd: string) => { ok: boolean; detail: string };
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
 * `held` — main CI is red and this branch did not clear the red; the branch stays queued, not quarantined.
 */
type DrainOutcome = 'landed' | 'already-landed' | 'quarantined' | 'unverified' | 'held';

interface DrainItemResult {
  branch: string;
  incomingSha: string;
  outcome: DrainOutcome;
  landedSha?: string;
  failedBranch?: string;
  reason?: string;
}

interface DrainSummary {
  processed: DrainItemResult[];
  landed: number;
  quarantined: number;
  /** Branches this run did not land and did not quarantine: reasons a run is never green for. */
  lost: DrainItemResult[];
  /** True when the drain was held because main's latest CI run was red. */
  held?: boolean;
  /** The id of main's latest completed CI run, when one was read. */
  mainCiRunId?: number | null;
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

const TRANSIENT_NETWORK_PATTERN =
  /fetch failed|ECONNRESET|ETIMEDOUT|EAI_AGAIN|ENOTFOUND|unable to access|HTTP 502|HTTP 503|HTTP 504|\b502\b|\b503\b|\b504\b/i;

function isTransientNetworkError(err: unknown): boolean {
  const message = err instanceof Error ? err.message : String(err);
  return TRANSIENT_NETWORK_PATTERN.test(message);
}

/**
 * Retry a transient network operation (e.g. `git fetch`, `git push`, GitHub REST `fetch()`)
 * with exponential backoff. Never retries 4xx client errors or non-fast-forward rejections.
 */
export async function retryTransient<T>(
  label: string,
  fn: () => Promise<T> | T,
  attempts = 3,
  delayMs = 2000
): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (attempt >= attempts || !isTransientNetworkError(err)) {
        throw err;
      }
      const wait = delayMs * attempt;
      console.warn(
        `[merge-train] transient failure in ${label} (attempt ${attempt}/${attempts}): ${
          err instanceof Error ? err.message : String(err)
        }; retrying in ${wait}ms`
      );
      await new Promise((resolve) => setTimeout(resolve, wait));
    }
  }
  throw lastErr;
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

type MainTipFetch = { ok: true; landedSha: string } | { ok: false; why: string };

/** Fetch `origin/main` with retry and return its tip SHA, never falling back to local `HEAD`. */
function fetchOriginMainTip(cwd: string): MainTipFetch {
  if (!gitWithRetry(cwd, ['fetch', 'origin', 'main'])) {
    return {
      ok: false,
      why: 'could not fetch origin/main to prove the landing; a local HEAD is not proof of a landing',
    };
  }
  const tip = git(cwd, ['rev-parse', '--verify', 'origin/main']);
  const landedSha = tip.status === 0 ? tip.stdout.trim() : '';
  if (!landedSha) return { ok: false, why: 'origin/main has no tip after the fetch' };
  return { ok: true, landedSha };
}

/** Check `<incomingSha>` ancestry against a tip SHA already fetched from `origin/main`. */
function proveOnFetchedMain(cwd: string, incomingSha: string, fetched: MainTipFetch): MainProof {
  if (!fetched.ok) return { proved: false, why: fetched.why };
  if (git(cwd, ['merge-base', '--is-ancestor', incomingSha, fetched.landedSha]).status !== 0) {
    return {
      proved: false,
      why: `${incomingSha.slice(0, 7)} is not an ancestor of origin/main ${fetched.landedSha.slice(0, 7)}`,
    };
  }
  return { proved: true, landedSha: fetched.landedSha };
}

/**
 * The one proof a landing rests on: `<incomingSha>` is an ancestor of the `origin/main` this run has
 * just fetched. It is deliberately never `HEAD`. A local commit is not `main`, so a lost fetch used
 * to let the train write "Landed on main as <sha>" for a commit `origin/main` did not hold. The
 * proved value is the fetched tip itself, so a ref that moves mid-check cannot make the claim true.
 */
function proveOnMain(cwd: string, incomingSha: string): MainProof {
  return proveOnFetchedMain(cwd, incomingSha, fetchOriginMainTip(cwd));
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
/** One-path-per-line doc inventory files whose simultaneous pure additions can be unioned safely. */
const ADDITIVE_PATH_FILES = new Set(['docs/agent/LIVE_DOCS.txt']);
const ADDITIVE_CONFLICT_FILES = new Set([...ADDITIVE_ROW_FILES, ...ADDITIVE_PATH_FILES]);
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

/** A complete additive path entry: non-empty single token with no whitespace or conflict marker. */
function isCompleteAddedPath(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed || /\s/.test(trimmed)) return false;
  return !/^[<=>|]{7,}/.test(trimmed);
}

/**
 * Resolve a three-way merge for one-path-per-line inventories (like `docs/agent/LIVE_DOCS.txt`)
 * only when every conflict hunk is pure additions by both sides, deduplicating identical paths.
 */
function resolveAdditivePathText(merged: string, existingOurs: string): AdditiveRowResult {
  const segments = parseRowMergeSegments(merged);
  if (!segments) return { ok: false, reason: 'could not read the conflict hunks' };
  const existing = new Set(existingOurs.split('\n').map((line) => line.trim()).filter(Boolean));
  const output: string[] = [];
  let conflicts = 0;
  for (const segment of segments) {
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
      if (!isCompleteAddedPath(line)) {
        return { ok: false, reason: 'adds text that is not a single path entry' };
      }
    }
    const addedOurs = new Set(segment.ours.map((line) => line.trim()));
    output.push(...segment.ours);
    for (const line of segment.theirs) {
      const key = line.trim();
      if (addedOurs.has(key) || existing.has(key)) continue;
      existing.add(key);
      output.push(line);
    }
  }
  if (conflicts === 0) return { ok: false, reason: 'no conflict hunks found' };
  return { ok: true, content: output.join('\n') };
}

interface AdditiveFileStages {
  base?: string;
  ours?: string;
  theirs?: string;
}

/** Read every additive conflict file's three index stages in one `git cat-file --batch` process. */
function readAdditiveStages(cwd: string, relPaths: readonly string[]): Map<string, AdditiveFileStages> {
  const stages = new Map<string, AdditiveFileStages>();
  for (const relPath of relPaths) stages.set(relPath, {});
  if (relPaths.length === 0) return stages;
  const request =
    relPaths
      .flatMap((relPath) => [`:1:${relPath}`, `:2:${relPath}`, `:3:${relPath}`])
      .join('\n') + '\n';
  const res = spawnSync('git', ['cat-file', '--batch'], {
    cwd,
    input: request,
    encoding: 'latin1',
    maxBuffer: 64 * 1024 * 1024,
  });
  if (res.status !== 0 || typeof res.stdout !== 'string') return stages;
  const out = res.stdout;
  let offset = 0;
  for (const relPath of relPaths) {
    const file = stages.get(relPath)!;
    for (const key of ['base', 'ours', 'theirs'] as const) {
      const lineEnd = out.indexOf('\n', offset);
      if (lineEnd === -1) return stages;
      const header = out.slice(offset, lineEnd);
      offset = lineEnd + 1;
      const match = /^[0-9a-f]+ blob (\d+)$/.exec(header);
      if (!match) continue;
      const size = Number(match[1]);
      if (offset + size > out.length) return stages;
      file[key] = Buffer.from(out.slice(offset, offset + size), 'latin1').toString('utf8');
      offset += size;
      if (out[offset] === '\n') offset += 1;
    }
  }
  return stages;
}

/** Read the three index stages, validate the conflict strictly, and stage the resolved lines. */
function resolveAdditiveRowFile(
  cwd: string,
  relPath: string,
  stages: AdditiveFileStages
): { ok: true } | { ok: false; reason: string } {
  const { base, ours, theirs } = stages;
  if (base === undefined || ours === undefined || theirs === undefined) {
    return { ok: false, reason: 'one side added or deleted the file, not an additive row conflict' };
  }
  const tempDir = fs.mkdtempSync(path.join(tmpdir(), 'merge-train-rows-'));
  try {
    const oursPath = path.join(tempDir, 'ours');
    const basePath = path.join(tempDir, 'base');
    const theirsPath = path.join(tempDir, 'theirs');
    fs.writeFileSync(oursPath, ours, 'utf8');
    fs.writeFileSync(basePath, base, 'utf8');
    fs.writeFileSync(theirsPath, theirs, 'utf8');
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
    const merged = ADDITIVE_PATH_FILES.has(relPath)
      ? resolveAdditivePathText(mergeRes.stdout, ours)
      : resolveAdditiveRowText(mergeRes.stdout);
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

interface QueueEntry {
  branch: string;
  sha: string;
}

function listQueueEntries(cwd: string): QueueEntry[] {
  const out = gitOrThrow(cwd, ['ls-remote', '--heads', 'origin', 'queue-*']);
  if (!out) return [];
  return out
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [sha = '', ref = ''] = line.split(/\s+/);
      return { branch: ref.replace(/^refs\/heads\//, ''), sha };
    })
    .filter((entry) => isValidQueueBranchName(entry.branch) && entry.sha.length > 0)
    .sort((a, b) => a.branch.localeCompare(b.branch));
}

function listQueueBranches(cwd: string): string[] {
  return listQueueEntries(cwd).map((entry) => entry.branch);
}

function failedBranchName(queueBranch: string): string {
  return failedBranchNameFor(queueBranch);
}

/** Tests and probes may write only to a local bare origin, never the real GitHub remote. */
function assertOriginWritable(cwd: string, verified?: Set<string>): void {
  if (verified?.has(cwd)) return;
  const originUrl = git(cwd, ['remote', 'get-url', 'origin']).stdout.trim();
  assertPushAllowedInTestOrProbe(originUrl);
  verified?.add(cwd);
}

function hasConflictMarkersInRef(cwd: string, ref: string): boolean {
  const res = git(cwd, ['grep', '-l', '-E', '^<{7}(\\s|$)', ref]);
  return res.status === 0 && res.stdout.trim().length > 0;
}

/** Resolve several prefetched queue refs in one `git rev-parse`; null falls back per ref. */
function readPrefetchedBranchShas(cwd: string, branches: readonly string[]): Map<string, string> | null {
  if (branches.length <= 1) return null;
  const refs = branches.map((branch) => `origin/${branch}`);
  const res = git(cwd, ['rev-parse', ...refs]);
  if (res.status !== 0) return null;
  const shas = res.stdout.trim().split('\n').map((line) => line.trim());
  if (shas.length !== branches.length || shas.some((sha) => !/^[0-9a-f]{40,64}$/.test(sha))) return null;
  return new Map(branches.map((branch, index) => [branch, shas[index]]));
}

/** Check several prefetched queue refs for conflict markers in one `git grep`; null falls back per ref. */
function readPrefetchedConflictMarkers(cwd: string, branches: readonly string[]): Map<string, boolean> | null {
  if (branches.length <= 1) return null;
  const refs = branches.map((branch) => `origin/${branch}`);
  const res = git(cwd, ['grep', '-l', '-E', '^<{7}(\\s|$)', ...refs]);
  if (res.status !== 0 && res.status !== 1) return null;
  if (res.status === 1) return res.stdout.trim() === '' ? new Map(branches.map((branch) => [branch, false])) : null;
  const refToBranch = new Map(refs.map((ref, index) => [ref, branches[index]]));
  const found = new Map(branches.map((branch) => [branch, false]));
  for (const line of res.stdout.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const colon = trimmed.indexOf(':');
    if (colon <= 0) return null;
    const branch = refToBranch.get(trimmed.slice(0, colon));
    if (branch === undefined) return null;
    found.set(branch, true);
  }
  return found;
}

function hasConflictMarkersInTree(cwd: string): string[] {
  const res = git(cwd, ['grep', '-l', '-E', '^<{7}(\\s|$)']);
  if (res.status !== 0) return [];
  return res.stdout
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

/**
 * Returns true ONLY for strictly non-bundled files (docs, root Markdown, agent rule primers).
 * Never skips `src/`, `prompts/` (bundled into `prompts-prose`), `scripts/`, `public/`,
 * `index.html`, `package*.json`, `vite.config.*`, or `tsconfig*.json`.
 */
export function isNonBundlePath(relPath: string): boolean {
  const normalized = relPath.replace(/\\/g, '/').replace(/^\.\//, '');
  if (normalized === '') return false;
  if (normalized.startsWith('docs/')) return true;
  if (normalized.startsWith('.cursor/') || normalized.startsWith('.roo/')) return true;
  if (
    normalized === '.windsurfrules' ||
    normalized === '.clinerules' ||
    normalized === '.roorules' ||
    normalized === '.github/copilot-instructions.md'
  ) {
    return true;
  }
  return !normalized.includes('/') && normalized.endsWith('.md');
}

interface CheckStep {
  label: string;
  cmd: string;
  args: string[];
  env?: Record<string, string>;
}

/** One line that names the failing test id (or the BLOCKED cause) rather than only the failure count. */
export function summariseTestBaselineFailure(combined: string): string {
  const failing = combined
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.startsWith('x '))
    .map((line) => line.slice(2).trim())
    .filter(Boolean);
  if (failing.length > 0) {
    const more = failing.length > 1 ? ` (+${failing.length - 1} more)` : '';
    return `not on known-red list: ${failing[0]}${more}`;
  }
  const line = combined
    .split('\n')
    .map((candidate) => candidate.trim())
    .find((candidate) => /\[verify:test-baseline\] (?:FAIL|BLOCKED)/.test(candidate));
  if (line) return line.replace(/^\[verify:test-baseline\]\s*/, '');
  const first = combined
    .split('\n')
    .map((candidate) => candidate.trim())
    .find(Boolean);
  return first ?? 'verify:test-baseline failed without a message';
}

interface CheckResult {
  ok: boolean;
  detail: string;
  /** Test files named by an unlisted `verify:test-baseline` failure, when there are any. */
  failedTestFiles?: string[];
}

/** Test files named by the `  x <file> > <test>` lines of a failing `verify:test-baseline` run. */
function failedTestFilesInBaselineOutput(combined: string): string[] {
  const files = new Set<string>();
  for (const line of combined.split('\n')) {
    const match = line.trim().match(/^x\s+(.+?)\s+>\s+/);
    if (match) files.add(match[1].trim());
  }
  return [...files];
}

function runCheckSteps(cwd: string, steps: readonly CheckStep[]): CheckResult {
  for (const step of steps) {
    const startedAt = Date.now();
    const res = runCmd(step.cmd, step.args, cwd, step.env);
    const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(1);
    if (res.status !== 0) {
      console.warn(`[merge-train] step ${step.label}: FAIL (${elapsedSec}s)`);
      const combined = `${res.stdout}\n${res.stderr}`;
      // The bundle gate prints the count line first and the ceiling line after it, so the generic
      // first-FAIL scan below quarantined a branch with "1 bundle budget failure(s)" and dropped the
      // number twice on 2026-12-13. Its own summary builder keeps the ceiling, the measured value,
      // the cap and the file; the label is dropped instead, because the status already names the
      // failed branch and 140 characters is the whole budget here.
      if (step.label === 'verify:bundle-budget') {
        return { ok: false, detail: summariseBudgetFailure(combined).slice(0, 140) };
      }
      if (step.label === 'verify:test-baseline') {
        const failedTestFiles = failedTestFilesInBaselineOutput(combined);
        return {
          ok: false,
          detail: `verify:test-baseline: ${summariseTestBaselineFailure(combined)}`.slice(0, 140),
          ...(failedTestFiles.length > 0 ? { failedTestFiles } : {}),
        };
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
    console.log(`[merge-train] step ${step.label}: ok (${elapsedSec}s)`);
  }
  return { ok: true, detail: 'all checks passed' };
}

/**
 * Returns true when any changed file can affect `verify:extraction` (the isolated `src/engine` +
 * `src/features` + `src/utils` compile & test rehearsal). Changes solely in `src/components/`,
 * `src/domain/`, `src/hooks/`, `src/app/`, `src/storage/`, `docs/`, `.github/`, or unrelated
 * `scripts/` cannot break the isolated extraction rehearsal, saving ~25-30s per batch.
 */
export function needsExtractionCheck(changedFiles: readonly string[]): boolean {
  if (changedFiles.length === 0) return true;
  return changedFiles.some((file) => {
    const normalized = file.replace(/\\/g, '/').replace(/^\.\//, '');
    return (
      normalized.startsWith('packages/engine') ||
      normalized.startsWith('src/engine/') ||
      normalized.startsWith('src/features/') ||
      normalized.startsWith('src/utils/') ||
      normalized === 'package.json' ||
      normalized === 'package-lock.json' ||
      /^tsconfig.*\.json$/.test(normalized) ||
      /^vitest.*\.config\./.test(normalized) ||
      normalized === 'scripts/rehearse-engine-extraction.ts' ||
      normalized.startsWith('scripts/lib/extraction') ||
      normalized === 'scripts/lib/framework-paths.ts'
    );
  });
}

/** The fast static checks for one accepted tree (~9s): static gates and preflight lint/manifest. */
export function fastCheckSteps(context?: { docsOnly?: boolean; skipExtraction?: boolean }): CheckStep[] {
  const gateArgs = ['run', 'verify:gates', '--', '--skip-build'];
  if (context?.docsOnly) gateArgs.push('--docs-only');
  else if (context?.skipExtraction) gateArgs.push('--skip-extraction');
  return [
    // Fast static gates per batch; build/budget and the unit suite run in `buildCheckSteps` on
    // non-docs-only trees. `MERGE_INTEGRITY_SINCE=origin/main` audits only the new merges in
    // `origin/main..HEAD` (dropping `verify:merge-integrity` from ~285s of full history to <1s).
    { label: 'verify:gates', cmd: 'npm', args: gateArgs, env: { MERGE_INTEGRITY_SINCE: 'origin/main' } },
    { label: 'preflight:lint', cmd: 'npm', args: ['run', 'preflight:lint'] },
    { label: 'gen-preflight', cmd: 'node', args: ['prompts/preflight/uni/scripts/gen-preflight.mjs'] },
  ];
}

function defaultRunFastChecks(
  cwd: string,
  context?: { docsOnly?: boolean; skipExtraction?: boolean }
): { ok: boolean; detail: string } {
  return runCheckSteps(cwd, fastCheckSteps(context));
}

/**
 * The same check that failed on a red main: the whole unit suite compared with the known-red list.
 * A branch may land on a red main only when the merged tree passes this check and its own gates.
 */
function defaultRunRedMainCheck(cwd: string): { ok: boolean; detail: string } {
  const res = runCmd('npm', ['run', 'verify:test-baseline'], cwd);
  if (res.status === 0) return { ok: true, detail: 'unit suite baseline passed' };
  const combined = `${res.stdout}\n${res.stderr}`;
  const failing = combined
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.startsWith('x '))
    .map((line) => line.slice(2).trim())
    .filter(Boolean);
  if (failing.length > 0) {
    const shown = failing.slice(0, 2).join('; ');
    const more = failing.length > 2 ? ` (+${failing.length - 2} more)` : '';
    return { ok: false, detail: `still failing: ${shown}${more}`.slice(0, 140) };
  }
  const firstLine =
    combined
      .split('\n')
      .map((line) => line.trim())
      .find((line) => /FAIL|BLOCKED|error|Error:/.test(line)) ?? `verify:test-baseline exited ${res.status}`;
  return { ok: false, detail: firstLine.slice(0, 140) };
}

/**
 * Non-docs-only build, budget, and unit-suite checks, ordered fastest-first:
 *   1. `verify:audit-budget -- --build` (~4s) — leaves `dist/` as the keeper (base `/`) build;
 *   2. `verify:syntax-floor` (~2s) and `verify:bundle-budget -- --reuse-keeper-dist` (~3s);
 *   3. `verify:test-baseline` (~3m) — runs last so build/budget failures quarantine in ~18s.
 */
export function buildCheckSteps(): CheckStep[] {
  return [
    { label: 'verify:audit-budget', cmd: 'npm', args: ['run', 'verify:audit-budget', '--', '--build'] },
    { label: 'verify:syntax-floor', cmd: 'npm', args: ['run', 'verify:syntax-floor'] },
    { label: 'verify:bundle-budget', cmd: 'npm', args: ['run', 'verify:bundle-budget', '--', '--reuse-keeper-dist'] },
    { label: 'verify:test-baseline', cmd: 'npm', args: ['run', 'verify:test-baseline'] },
  ];
}

function defaultRunBuildChecks(cwd: string): CheckResult {
  return runCheckSteps(cwd, buildCheckSteps());
}

/**
 * Run only the test files a combined batch named, to tell which accepted branch caused the failure.
 * Returns ok=false for any non-zero vitest exit, so a broken import or a red file counts as a hit.
 */
function defaultRunTestBaselineFiles(cwd: string, files: readonly string[]): { ok: boolean; detail: string } {
  const res = runCmd('npx', ['vitest', 'run', '--reporter=dot', ...files], cwd);
  if (res.status === 0) return { ok: true, detail: 'focused tests passed' };
  const combined = `${res.stdout}\n${res.stderr}`;
  const first =
    combined
      .split('\n')
      .map((line) => line.trim())
      .find((line) => /FAIL|Error:|×/.test(line)) ?? `vitest exited ${res.status}`;
  return { ok: false, detail: first.slice(0, 140) };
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
  // Same test-runtime guard as the CI reader: tests inject publishPages when they exercise it.
  if (isTestOrProbeRuntime()) return;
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
  try {
    const response = await retryTransient(
      `commit status ${update.sha.slice(0, 7)}`,
      async () => {
        const res = await fetch(`https://api.github.com/repos/${repo}/statuses/${update.sha}`, {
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
        if (res.status === 502 || res.status === 503 || res.status === 504) {
          throw new Error(`HTTP ${res.status}`);
        }
        return res;
      },
      3,
      1000
    );
    if (!response.ok) {
      console.warn(`[merge-train] WARN: failed to set commit status on ${update.sha}: HTTP ${response.status}`);
    }
  } catch (err) {
    // A commit status is a report, never the landing itself. A network blip posting it (run
    // 50620868675: `FATAL: fetch failed` right after a quarantine push) must not abort the drain.
    console.warn(
      `[merge-train] WARN: failed to set commit status on ${update.sha}: ${
        err instanceof Error ? err.message : String(err)
      }`
    );
  }
}

async function defaultGetPreflightState(sha: string): Promise<'success' | 'failure' | 'unknown'> {
  const token = process.env.GH_TOKEN ?? process.env.GITHUB_TOKEN ?? '';
  const repo = process.env.GITHUB_REPOSITORY ?? '';
  if (!token || !repo) return 'unknown';
  try {
    const response = await fetch(`https://api.github.com/repos/${repo}/commits/${sha}/statuses`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
      },
    });
    if (!response.ok) return 'unknown';
    const statuses = (await response.json()) as Array<{ context?: string; state?: string }>;
    const latest = statuses.find((s) => s.context === 'queue-preflight');
    if (latest?.state === 'success') return 'success';
    if (latest?.state === 'failure' || latest?.state === 'error') return 'failure';
    return 'unknown';
  } catch {
    // Preflight lookup is an advisory ordering hint; falling back to unknown preserves normal FIFO draining.
    return 'unknown';
  }
}

interface MainCiRunRow {
  name?: string;
  status?: string;
  conclusion?: string | null;
  id?: number;
  head_sha?: string;
}

/** Read only the latest completed CI run for the current main tip; an older tip's red/cancelled run is not main's state. */
export function selectMainCiRun(
  runs: readonly MainCiRunRow[],
  mainTipSha: string
): { conclusion: string | null; id: number | null } {
  const run = runs.find(
    (candidate) => candidate.name === 'CI' && candidate.head_sha === mainTipSha && candidate.status === 'completed'
  );
  if (!run) return { conclusion: null, id: null };
  return { conclusion: run.conclusion ?? null, id: run.id ?? null };
}

async function defaultGetMainCiRun(mainTipSha: string): Promise<{ conclusion: string | null; id: number | null }> {
  // Unit tests run inside the Merge Train job, which carries GH_TOKEN and GITHUB_REPOSITORY.
  // Never let a tested drain read the real repository's CI state unless a test injects the reader.
  if (isTestOrProbeRuntime() || !mainTipSha) return { conclusion: null, id: null };
  const token = process.env.GH_TOKEN ?? process.env.GITHUB_TOKEN ?? '';
  const repo = process.env.GITHUB_REPOSITORY ?? '';
  if (!token || !repo) return { conclusion: null, id: null };
  let response: Response;
  try {
    // Read every recent run, not only `status=completed`: an in-progress re-run of this tip must
    // not hide its completed red run behind it and lift the hold by accident. Filtering by the
    // current main tip keeps a cancelled or failed run from an older tip from holding the train.
    response = await fetch(`https://api.github.com/repos/${repo}/actions/runs?branch=main&per_page=100`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
      },
    });
  } catch (err) {
    throw new Error(`cannot list CI runs on main: ${err instanceof Error ? err.message : String(err)}`);
  }
  if (!response.ok) {
    throw new Error(`cannot list CI runs on main: HTTP ${response.status}`);
  }
  const data = (await response.json()) as { workflow_runs?: MainCiRunRow[] };
  return selectMainCiRun(data.workflow_runs ?? [], mainTipSha);
}

/** Latest `merge-train` status text for a SHA; `''` when none or the API cannot be read. */
async function defaultGetMergeTrainStatusDescription(sha: string): Promise<string> {
  if (isTestOrProbeRuntime()) return '';
  const token = process.env.GH_TOKEN ?? process.env.GITHUB_TOKEN ?? '';
  const repo = process.env.GITHUB_REPOSITORY ?? '';
  if (!token || !repo) return '';
  try {
    const response = await fetch(
      `https://api.github.com/repos/${repo}/commits/${sha}/statuses?per_page=100`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28',
        },
      }
    );
    if (!response.ok) return '';
    const statuses = (await response.json()) as Array<{ context?: string; description?: string }>;
    return statuses.find((status) => status.context === 'merge-train')?.description ?? '';
  } catch {
    // Rotation is an ordering hint only; an unreadable status falls back to FIFO and is not a gate.
    return '';
  }
}

async function quarantineBranch(
  cwd: string,
  branch: string,
  incomingSha: string,
  reason: string,
  setStatus: (update: CommitStatusUpdate) => Promise<void>,
  originWritableVerified?: Set<string>
): Promise<DrainItemResult> {
  const failedBranch = failedBranchName(branch);
  assertOriginWritable(cwd, originWritableVerified);
  const failedRef = `refs/heads/${failedBranch}`;
  // GitHub refuses any ref longer than 255 bytes (GH005). `failed-` is one byte longer than `queue-`,
  // so a 244-character `queue-*` branch can exist while its `failed-*` quarantine twin cannot. That
  // is not a reason to abort every other landing in the drain: leave the branch queued and name it.
  if (Buffer.byteLength(failedRef, 'utf8') > 255) {
    const why = `cannot quarantine: failed branch ref is ${Buffer.byteLength(failedRef, 'utf8')} bytes (GitHub limit is 255); queue branch left in place`;
    console.error(`[merge-train] NOT LANDED ${branch}: ${why} (${reason})`);
    return { branch, incomingSha, outcome: 'unverified', reason: why };
  }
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
  setStatus: (update: CommitStatusUpdate) => Promise<void>,
  originWritableVerified?: Set<string>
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
    assertOriginWritable(cwd, originWritableVerified);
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
  const originWritableVerified = new Set<string>();
  assertOriginWritable(cwd, originWritableVerified);
  const setStatus = options.setCommitStatus ?? defaultSetCommitStatus;
  const publishPages = options.publishPages ?? defaultPublishPages;
  const runFastChecks = options.runChecks ?? defaultRunFastChecks;
  const runBuildChecks =
    options.runBuildChecks ??
    (options.runChecks ? () => ({ ok: true, detail: 'skipped (custom runChecks)' }) : defaultRunBuildChecks);
  const runTestBaselineFiles = options.runTestBaselineFiles ?? defaultRunTestBaselineFiles;
  const processed: DrainItemResult[] = [];
  const seenBranches = new Set<string>();
  let prevLockHash = fileHash(path.join(cwd, 'package-lock.json'));
  let lastLandedSha: string | null = null;
  let drainNeedsPublish = false;

  interface AcceptedBranch {
    branch: string;
    incomingSha: string;
  }

  type MergeAttempt =
    | { kind: 'accepted'; item: AcceptedBranch; candidateSha: string }
    | { kind: 'done'; result: DrainItemResult }
    | { kind: 'gone' };

  interface BatchOutcome {
    needsFallback: boolean;
    /** Test files named by a failed `verify:test-baseline` step, for focused offender isolation. */
    testBaselineFiles?: string[];
    /** The failure line shown to the operator and used as the quarantine reason. */
    detail?: string;
  }

  const resetTo = (sha: string): void => {
    gitOrThrow(cwd, ['reset', '--hard', sha]);
    gitOrThrow(cwd, ['clean', '-fd']);
  };

  let redMainRunId: number | null = null;

  /** Leave a branch queued (never quarantined) while main CI is red, with a plain status line. */
  const holdBranch = async (branch: string, incomingSha: string, reason: string): Promise<DrainItemResult> => {
    const description = `held: main CI is red, run ${redMainRunId}; ${reason}`.slice(0, 140);
    try {
      await setStatus({
        sha: incomingSha,
        state: 'error',
        context: 'merge-train',
        description,
      });
    } catch (err) {
      console.warn(`[merge-train] WARN: could not set hold status: ${err instanceof Error ? err.message : String(err)}`);
    }
    console.error(`[merge-train] HELD ${branch}: ${description}`);
    return { branch, incomingSha, outcome: 'held', reason: description };
  };

  /**
   * Merge one `queue-*` branch onto the current local `main` candidate (`lastGoodSha`),
   * rebuild renders via `post-git-merge.sh`, and run fast per-branch checks.
   * On any conflict or fast-check failure, resets local `main` to `lastGoodSha` and quarantines
   * only this branch to `failed-*`.
   */
  const tryMergeBranch = async (
    branch: string,
    lastGoodSha: string,
    holdOnRedMain = false,
    fetchedMainTip?: string,
    prefetchedBranches?: ReadonlySet<string>,
    prefetchedShas?: ReadonlyMap<string, string> | null,
    prefetchedConflictMarkers?: ReadonlyMap<string, boolean> | null
  ): Promise<MergeAttempt> => {
    const failBranch = async (incomingSha: string, reason: string): Promise<MergeAttempt> => {
      if (holdOnRedMain) {
        return { kind: 'done', result: await holdBranch(branch, incomingSha, reason) };
      }
      return {
        kind: 'done',
        result: await quarantineBranch(cwd, branch, incomingSha, reason, setStatus, originWritableVerified),
      };
    };
    console.log(`[merge-train] Processing ${branch}...`);
    let branchGone = false;
    if (!prefetchedBranches?.has(branch)) {
      await retryTransient(
        `fetch ${branch}`,
        () => {
          const res = git(cwd, ['fetch', 'origin', branch]);
          if (res.status === 0) return;
          const detail = `${res.stderr}\n${res.stdout}`.trim();
          if (/couldn't find remote ref/i.test(detail)) {
            branchGone = true;
            throw new Error(`branch ${branch} is gone from origin: ${detail}`);
          }
          throw new Error(detail || `git fetch origin ${branch} failed (${res.status})`);
        }
      ).catch((err: unknown) => {
        if (branchGone) return;
        throw err;
      });
    }
    if (branchGone) {
      // A branch deleted while the drain runs (run 50602144101, 2026-12-20) used to throw FATAL and
      // throw away every other branch's progress. It no longer exists, so it is not this run's loss.
      console.warn(`[merge-train] SKIPPED ${branch}: the branch is no longer on origin (deleted while draining).`);
      return { kind: 'gone' };
    }

    const incomingRef = `origin/${branch}`;
    const incomingSha = prefetchedShas?.get(branch) ?? gitOrThrow(cwd, ['rev-parse', incomingRef]);

    // A retried commit is the commonest landing there is: the branch was cut before an earlier
    // run merged the same commit, so the merge below would answer "Already up to date" with no
    // MERGE_HEAD and the commit after it fails with "nothing to commit, working tree clean".
    // That quarantined three branches on 2026-12-13 whose work was already on `main`. An empty
    // merge state is not a failure: report it as already landed and delete the branch.
    const already = fetchedMainTip
      ? proveOnFetchedMain(cwd, incomingSha, { ok: true, landedSha: fetchedMainTip })
      : proveOnMain(cwd, incomingSha);
    if (already.proved) {
      return {
        kind: 'done',
        result: await recordAlreadyLanded(
          cwd,
          branch,
          incomingSha,
          already.landedSha,
          setStatus,
          originWritableVerified
        ),
      };
    }

    if (prefetchedConflictMarkers?.get(branch) ?? hasConflictMarkersInRef(cwd, incomingRef)) {
      return failBranch(incomingSha, 'incoming branch contains conflict markers');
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
      resetTo(lastGoodSha);
      const reason = `merge failed: ${(mergeRes.stderr || mergeRes.stdout).trim()}`;
      return failBranch(incomingSha, reason);
    }

    let remainingUnmerged = unmerged;
    if (realConflicts.length > 0) {
      if (!realConflicts.every((p) => ADDITIVE_CONFLICT_FILES.has(p))) {
        git(cwd, ['merge', '--abort']);
        resetTo(lastGoodSha);
        const reason = `conflict in ${realConflicts.join(', ')}`;
        return failBranch(incomingSha, reason);
      }
      let rowFailure: string | null = null;
      const additiveStages = readAdditiveStages(cwd, realConflicts);
      for (const relPath of realConflicts) {
        const resolved = resolveAdditiveRowFile(cwd, relPath, additiveStages.get(relPath) ?? {});
        if (!resolved.ok) {
          rowFailure = `conflict in ${relPath}: ${resolved.reason}`;
          break;
        }
        console.log(`[merge-train] resolved additive entries in ${relPath}`);
      }
      if (rowFailure !== null) {
        git(cwd, ['merge', '--abort']);
        resetTo(lastGoodSha);
        return failBranch(incomingSha, rowFailure);
      }
      remainingUnmerged = readUnmerged();
    }

    if (remainingUnmerged.length > 0) {
      const leftoverReal = remainingUnmerged.filter((p) => !isRegeneratedPath(p, regeneratedPatterns));
      if (leftoverReal.length > 0) {
        git(cwd, ['merge', '--abort']);
        resetTo(lastGoodSha);
        return failBranch(incomingSha, `conflict in ${leftoverReal.join(', ')}`);
      }
      for (const relPath of remainingUnmerged) {
        if (git(cwd, ['cat-file', '-e', `HEAD:${relPath}`]).status === 0) {
          gitOrThrow(cwd, ['checkout', '--ours', '--', relPath]);
          gitOrThrow(cwd, ['add', '--', relPath]);
        } else {
          // File was deleted on `main` (`ours`) while modified on the incoming branch: keep it
          // deleted so `post-git-merge.sh` regenerates only active derived outputs.
          gitOrThrow(cwd, ['rm', '-f', '--', relPath]);
        }
      }
    }

    const markerFiles = hasConflictMarkersInTree(cwd);
    if (markerFiles.length > 0) {
      git(cwd, ['merge', '--abort']);
      resetTo(lastGoodSha);
      return failBranch(incomingSha, `conflict markers remain in ${markerFiles.join(', ')}`);
    }

    const currentLockHash = fileHash(path.join(cwd, 'package-lock.json'));
    if (!options.skipNpmInstall && currentLockHash !== prevLockHash) {
      const ciRes = runCmd('npm', ['ci', '--no-audit', '--no-fund'], cwd);
      if (ciRes.status !== 0) {
        git(cwd, ['merge', '--abort']);
        resetTo(lastGoodSha);
        return failBranch(incomingSha, 'npm ci failed after lockfile update');
      }
      const prep = runCmd('npm', ['run', 'prepare'], cwd);
      if (prep.status !== 0) {
        throw new Error(`npm run prepare failed: ${prep.stderr || prep.stdout}`);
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
        return {
          kind: 'done',
          result: await recordAlreadyLanded(
            cwd,
            branch,
            incomingSha,
            emptyProof.landedSha,
            setStatus,
            originWritableVerified
          ),
        };
      }
      // Nothing merged and nothing proved: pushing moves `main` nowhere, and a landing claim
      // would be false. Keep the branch queued so the next run re-drains it, and end non-green.
      console.error(`[merge-train] NOT LANDED ${branch}: empty merge and ${emptyProof.why}`);
      return {
        kind: 'done',
        result: { branch, incomingSha, outcome: 'unverified', reason: `empty merge and ${emptyProof.why}` },
      };
    }

    // Commit merge M first so verify:landing-merge sees exact single-side blobs on M and its parents.
    const commitRes = git(cwd, ['commit', '--no-edit', '--no-verify']);
    if (commitRes.status !== 0) {
      git(cwd, ['merge', '--abort']);
      resetTo(lastGoodSha);
      return failBranch(incomingSha, `git commit failed: ${(commitRes.stderr || commitRes.stdout).trim()}`);
    }

    return {
      kind: 'accepted',
      item: { branch, incomingSha },
      candidateSha: gitOrThrow(cwd, ['rev-parse', 'HEAD']),
    };
  };

  /**
   * Run post-merge render rebuilds, fast gates, and (unless strictly non-bundled docs-only)
   * build checks ONCE on the combined candidate `HEAD`, then fast-forward push `origin main`,
   * prove ancestry, post `success` status, and delete `queue-*` for every accepted branch.
   * Returns `needsFallback: true` when a multi-branch batch fails any check and needs one-by-one
   * fallback replay; a failed `verify:test-baseline` also carries the test files it named.
   */
  const finalizeAcceptedBatch = async (
    accepted: readonly AcceptedBranch[],
    recordResult: (result: DrainItemResult) => void
  ): Promise<BatchOutcome> => {
    if (accepted.length === 0) return { needsFallback: false };

    const failBatchOrFallback = async (reason: string, failedTestFiles?: string[]): Promise<BatchOutcome> => {
      resetTo('origin/main');
      if (accepted.length > 1) {
        console.warn(
          `[merge-train] Combined batch check failed across ${accepted.length} branches (${reason}); falling back to one-by-one landing.`
        );
        return {
          needsFallback: true,
          detail: reason,
          ...(failedTestFiles && failedTestFiles.length > 0 ? { testBaselineFiles: failedTestFiles } : {}),
        };
      }
      const sole = accepted[0];
      recordResult(
        await quarantineBranch(
          cwd,
          sole.branch,
          sole.incomingSha,
          reason,
          setStatus,
          originWritableVerified
        )
      );
      return { needsFallback: false };
    };

    if (fs.existsSync(path.join(cwd, '.gitmodules'))) {
      const subRes = git(cwd, ['submodule', 'update', '--init', '--recursive']);
      if (subRes.status !== 0) {
        return failBatchOrFallback(
          `git submodule update failed: ${(subRes.stderr || subRes.stdout).trim()}`
        );
      }
    }

    let ranPostMerge = false;
    if (fs.existsSync(path.join(cwd, 'scripts', 'post-git-merge.sh'))) {
      const postAuto = runCmd('sh', ['scripts/post-git-merge.sh'], cwd);
      if (postAuto.status !== 0) {
        return failBatchOrFallback(`post-git-merge.sh failed: ${(postAuto.stderr || postAuto.stdout).trim()}`);
      }
      ranPostMerge = true;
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
        return failBatchOrFallback(`auto-claim commit failed: ${(autoCommit.stderr || autoCommit.stdout).trim()}`);
      }
    }

    if (!options.skipRulesLoad && !ranPostMerge) {
      const rulesRes = runCmd('npm', ['run', 'rules:load'], cwd);
      if (rulesRes.status !== 0) {
        return failBatchOrFallback('npm run rules:load failed');
      }
    }

    const changedFiles = gitOrThrow(cwd, ['diff', '--name-only', 'origin/main..HEAD'])
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const docsOnly = changedFiles.length > 0 && changedFiles.every((file) => isNonBundlePath(file));
    const skipExtraction = !docsOnly && !needsExtractionCheck(changedFiles);
    if (skipExtraction) {
      console.log('[merge-train] Skipping verify:extraction (no engine/features/utils changes)');
    }

    const fastResult = runFastChecks(cwd, { docsOnly, skipExtraction });
    if (!fastResult.ok) {
      return failBatchOrFallback(fastResult.detail);
    }

    let buildResult: CheckResult;
    if (docsOnly) {
      console.log('[merge-train] Skipping build checks (docs-only diff)');
      buildResult = { ok: true, detail: 'docs-only diff' };
    } else {
      buildResult = runBuildChecks(cwd);
    }

    if (!buildResult.ok) {
      return failBatchOrFallback(buildResult.detail, buildResult.failedTestFiles);
    }

    // Strict fast-forward push (never --force).
    assertOriginWritable(cwd, originWritableVerified);
    const pushRes = git(cwd, ['push', '--no-verify', 'origin', 'main']);
    if (pushRes.status !== 0) {
      resetTo('origin/main');
      const reason = `push to main rejected: ${(pushRes.stderr || pushRes.stdout).trim()}`;
      for (const item of accepted) {
        recordResult(
          await quarantineBranch(cwd, item.branch, item.incomingSha, reason, setStatus, originWritableVerified)
        );
      }
      return { needsFallback: false };
    }
    // The dev Pages publish is the automatic deploy: a drain whose every landed change is docs-only
    // publishes nothing, the same path rule the CI heavy jobs use (`isNonBundlePath`). Any code,
    // workflow, script, config, package, Rust or Tauri path in the drain keeps the publish.
    if (!docsOnly) drainNeedsPublish = true;

    // Fetch `origin/main` once after the push and prove every item in this batch against that
    // single fetched tip. There is no HEAD fallback — if the fetch fails, every item stays queued
    // and is reported as `unverified`.
    const fetchedTip = fetchOriginMainTip(cwd);
    const provedItems: Array<{ item: AcceptedBranch; landedSha: string }> = [];
    const unprovedItems: Array<{ item: AcceptedBranch; why: string }> = [];
    for (const item of accepted) {
      const proof = proveOnFetchedMain(cwd, item.incomingSha, fetchedTip);
      if (proof.proved) {
        provedItems.push({ item, landedSha: proof.landedSha });
      } else {
        unprovedItems.push({ item, why: proof.why });
      }
    }

    await Promise.all([
      ...unprovedItems.map(async ({ item, why }) => {
        try {
          await setStatus({
            sha: item.incomingSha,
            state: 'error',
            context: 'merge-train',
            description: `not proved on main: ${why}`,
          });
        } catch (err) {
          console.warn(
            `[merge-train] WARN: could not set the status: ${err instanceof Error ? err.message : String(err)}`
          );
        }
        console.error(`[merge-train] NOT LANDED ${item.branch}: ${why}`);
        recordResult({ branch: item.branch, incomingSha: item.incomingSha, outcome: 'unverified', reason: why });
      }),
      ...provedItems.map(async ({ item, landedSha }) => {
        try {
          await setStatus({
            sha: item.incomingSha,
            state: 'success',
            context: 'merge-train',
            description: `Landed on main as ${landedSha.slice(0, 7)}`,
          });
        } catch (err) {
          console.warn(
            `[merge-train] WARN: could not set the landing status: ${err instanceof Error ? err.message : String(err)}`
          );
        }
      }),
    ]);

    if (provedItems.length > 0) {
      // `main` has moved: remember the tip. The publish itself is sent once, after the drain, so
      // one run cannot cancel the build its own next landing asks for.
      lastLandedSha = provedItems[provedItems.length - 1].landedSha;
      assertOriginWritable(cwd, originWritableVerified);
      const branchesToDelete = provedItems.map(({ item }) => item.branch);
      const batchDel =
        branchesToDelete.length > 1
          ? git(cwd, ['push', 'origin', '--delete', ...branchesToDelete])
          : { status: 1, stdout: '', stderr: '' };
      if (batchDel.status !== 0) {
        for (const branch of branchesToDelete) {
          try {
            gitOrThrow(cwd, ['push', 'origin', '--delete', branch]);
          } catch (err) {
            // A queue branch left behind is drained again next run and then lands as a no-op.
            console.warn(
              `[merge-train] WARN: could not delete ${branch}: ${err instanceof Error ? err.message : String(err)}`
            );
          }
        }
      }
      for (const { item, landedSha } of provedItems) {
        console.log(
          `[merge-train] LANDED ${item.branch} (${item.incomingSha.slice(0, 7)}) -> main (${landedSha.slice(0, 7)})`
        );
        recordResult({
          branch: item.branch,
          incomingSha: item.incomingSha,
          outcome: 'landed',
          landedSha,
        });
      }
    }

    return { needsFallback: false };
  };

  /**
   * One dev Pages publish per drain, on the tip `main` ends at. It runs in a `finally` so a branch
   * that aborts the drainage after `main` moved cannot skip the publish, and a failure is annotated
   * on the run and marked on the commit instead of scrolling past as a warning.
   */
  const publishDevPages = async (): Promise<void> => {
    if (lastLandedSha === null) return;
    const sha = lastLandedSha;
    if (!drainNeedsPublish) {
      console.log('[merge-train] Skipping dev Pages publish (docs-only diff)');
      appendSummaryLine(`| Dev Pages publish | skipped (docs-only) | \`${sha.slice(0, 7)}\` | \`deploy-pages.yml\` not dispatched |`);
      return;
    }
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

  const defaultMaxMs = Number(process.env.MERGE_TRAIN_MAX_MS ?? 22 * 60_000);
  const maxDurationMs = options.maxDurationMs ?? (Number.isFinite(defaultMaxMs) ? defaultMaxMs : 22 * 60_000);
  const deadlineMs = maxDurationMs > 0 ? Date.now() + maxDurationMs : 0;
  const budgetExceeded = (): boolean => deadlineMs > 0 && Date.now() >= deadlineMs;

  try {
    // Hold the whole drain when the current main tip's completed CI run is red, so we never merge on top of a red main.
    const resolveMainCiReader = (): ((...args: any[]) => Promise<unknown>) | null => {
      const opts = options as unknown as Record<string, unknown>;
      const explicit =
        opts.getMainCiRun ??
        opts.getMainCiConclusion ??
        opts.getMainCiState ??
        opts.checkMainCi ??
        opts.mainCiConclusion ??
        opts.mainCi;
      if (typeof explicit === 'function') return explicit as (...args: any[]) => Promise<unknown>;
      const key = Object.keys(opts).find((k) => /ci|main/i.test(k) && typeof opts[k] === 'function');
      return key ? (opts[key] as (...args: any[]) => Promise<unknown>) : null;
    };
    const normalizeMainCi = (raw: unknown): { conclusion: string | null; id: number | null } => {
      if (raw === null || raw === undefined) return { conclusion: null, id: null };
      if (typeof raw === 'string') return { conclusion: raw, id: null };
      if (typeof raw === 'number') return { conclusion: null, id: raw };
      const r = raw as Record<string, unknown>;
      const conclusion =
        (typeof r.conclusion === 'string' ? r.conclusion : null) ??
        (typeof r.state === 'string' ? r.state : null) ??
        (typeof r.status === 'string' ? r.status : null);
      const id =
        typeof r.id === 'number'
          ? r.id
          : typeof r.runId === 'number'
          ? r.runId
          : typeof r.run_id === 'number'
          ? r.run_id
          : null;
      return { conclusion, id };
    };
    const reader = resolveMainCiReader();
    let mainCi: { conclusion: string | null; id: number | null };
    let mainTipSha = '';
    try {
      gitOrThrow(cwd, ['fetch', 'origin', 'main']);
      mainTipSha = gitOrThrow(cwd, ['rev-parse', 'origin/main']);
      mainCi = normalizeMainCi(await (reader ? reader(mainTipSha) : defaultGetMainCiRun(mainTipSha)));
    } catch (err) {
      console.error(`[merge-train] cannot read main CI run: ${err instanceof Error ? err.message : String(err)}`);
      throw err;
    }
    const redConclusions = new Set(['failure', 'cancelled', 'timed_out', 'canceled']);
    if (mainCi.id !== null && mainCi.conclusion !== null && redConclusions.has(mainCi.conclusion)) {
      redMainRunId = mainCi.id;
      const entries = listQueueEntries(cwd);
      const runRedMainCheck = options.runRedMainCheck ?? defaultRunRedMainCheck;
      const redResults: DrainItemResult[] = [];
      let landedFix: string | null = null;
      const RED_MAIN_MAX_BRANCHES = 3;
      let redBranchesTested = 0;
      // Put branches already tested without clearing the red after untested ones, so the cap of 3
      // per pass rotates through the queue instead of testing the same first 3 on every pass.
      const getStatusDescription = options.getMergeTrainStatusDescription ?? defaultGetMergeTrainStatusDescription;
      const priorStatuses = new Map<string, string>();
      await Promise.all(
        entries.map(async (entry) => {
          let description = '';
          try {
            description = await getStatusDescription(entry.sha);
          } catch {
            // Unknown prior status keeps FIFO order; rotation is an optimization, not a gate.
          }
          priorStatuses.set(entry.branch, description);
        })
      );
      const orderedEntries = [...entries].sort((a, b) => {
        const aTested = priorStatuses.get(a.branch)?.includes('does not fix the red:') ? 1 : 0;
        const bTested = priorStatuses.get(b.branch)?.includes('does not fix the red:') ? 1 : 0;
        return aTested - bTested;
      });
      for (const entry of orderedEntries) {
        if (landedFix !== null) {
          redResults.push(
            await holdBranch(entry.branch, entry.sha, `already fixed by ${landedFix}; wait for main CI to go green`)
          );
          continue;
        }
        if (redBranchesTested >= RED_MAIN_MAX_BRANCHES) {
          redResults.push(
            await holdBranch(
              entry.branch,
              entry.sha,
              `red-main check cap of ${RED_MAIN_MAX_BRANCHES} branches reached this pass; try again on the next pass`
            )
          );
          continue;
        }
        if (budgetExceeded()) {
          redResults.push(
            await holdBranch(entry.branch, entry.sha, 'time budget reached while checking whether it fixes the red')
          );
          continue;
        }
        redBranchesTested += 1;
        gitOrThrow(cwd, ['fetch', 'origin', 'main']);
        gitOrThrow(cwd, ['checkout', '-B', 'main', 'origin/main']);
        resetTo('origin/main');
        const baseSha = gitOrThrow(cwd, ['rev-parse', 'HEAD']);
        const attempt = await tryMergeBranch(entry.branch, baseSha, true);
        if (attempt.kind === 'gone') continue;
        if (attempt.kind === 'done') {
          redResults.push(attempt.result);
          continue;
        }
        // Only the tree the landing would produce can prove it clears main's red tests.
        const baseline = runRedMainCheck(cwd);
        if (!baseline.ok) {
          resetTo('origin/main');
          redResults.push(
            await holdBranch(entry.branch, entry.sha, `does not fix the red: ${baseline.detail}`)
          );
          continue;
        }
        const redPassResults = new Map<string, DrainItemResult>();
        await finalizeAcceptedBatch([attempt.item], (result) => {
          redPassResults.set(result.branch, result);
        });
        const result = redPassResults.get(entry.branch);
        if (result) redResults.push(result);
        if (result?.outcome === 'landed' || result?.outcome === 'already-landed') {
          landedFix = entry.branch;
        }
      }
      const landedCount = redResults.filter(
        (item) => item.outcome === 'landed' || item.outcome === 'already-landed'
      ).length;
      const quarantinedCount = redResults.filter((item) => item.outcome === 'quarantined').length;
      console.log(
        `[merge-train] HELD: main CI is red, run ${mainCi.id}${landedFix !== null ? `; landed fix ${landedFix}` : ''}`
      );
      return {
        processed: redResults,
        landed: landedCount,
        quarantined: quarantinedCount,
        lost: [],
        held: true,
        mainCiRunId: mainCi.id,
      };
    }

    if (!options.skipNpmInstall) {
      const prep = runCmd('npm', ['run', 'prepare'], cwd);
      if (prep.status !== 0) {
        throw new Error(`npm run prepare failed: ${prep.stderr || prep.stdout}`);
      }
    }

    // Re-query while warm so items enqueued mid-run drain in the same VM without another cold start.
    for (let pass = 0; pass < 5; pass++) {
      if (budgetExceeded()) {
        console.warn('[merge-train] Soft time budget reached; deferring remaining queue branches to the next run.');
        break;
      }
      const entries = listQueueEntries(cwd).filter((e) => !seenBranches.has(e.branch));
      if (entries.length === 0) break;

      // Deduplicate branches pointing at the exact same commit SHA so we never merge/check duplicates.
      // The shortest name is the primary: `failed-` is one byte longer than `queue-`, so a
      // 244-character queue branch cannot be quarantined (its `failed-*` ref would exceed GitHub's
      // 255-byte limit). Picking the short twin keeps the quarantine name usable.
      const entriesBySha = new Map<string, QueueEntry[]>();
      for (const entry of entries) {
        const list = entriesBySha.get(entry.sha) ?? [];
        list.push(entry);
        entriesBySha.set(entry.sha, list);
      }
      const primaryBranches: string[] = [];
      const duplicatesByPrimary = new Map<string, QueueEntry[]>();
      for (const list of entriesBySha.values()) {
        const primary = [...list].sort(
          (a, b) => a.branch.length - b.branch.length || a.branch.localeCompare(b.branch)
        )[0];
        primaryBranches.push(primary.branch);
        for (const entry of list) {
          if (entry.branch === primary.branch) continue;
          const dups = duplicatesByPrimary.get(primary.branch) ?? [];
          dups.push(entry);
          duplicatesByPrimary.set(primary.branch, dups);
          seenBranches.add(entry.branch);
        }
      }

      const passResults = new Map<string, DrainItemResult>();
      const recordPassResult = (result: DrainItemResult): void => {
        passResults.set(result.branch, result);
      };

      const drainSubBatch = async (
        items: readonly AcceptedBranch[],
        prefetchedBranches?: ReadonlySet<string>
      ): Promise<void> => {
        if (items.length === 0) return;
        if (budgetExceeded()) {
          console.warn(
            `[merge-train] Soft time budget reached; deferring ${items.length} branch(es) to the next run.`
          );
          return;
        }
        gitOrThrow(cwd, ['fetch', 'origin', 'main']);
        gitOrThrow(cwd, ['checkout', '-B', 'main', 'origin/main']);
        resetTo('origin/main');
        const subOriginMain = gitOrThrow(cwd, ['rev-parse', 'HEAD']);
        let subGoodMain = subOriginMain;
        const subAccepted: AcceptedBranch[] = [];

        const prefetchedShas = prefetchedBranches
          ? readPrefetchedBranchShas(cwd, items.map((item) => item.branch).filter((branch) => prefetchedBranches.has(branch)))
          : null;
        const prefetchedConflictMarkers = prefetchedBranches
          ? readPrefetchedConflictMarkers(
              cwd,
              items.map((item) => item.branch).filter((branch) => prefetchedBranches.has(branch))
            )
          : null;
        for (const item of items) {
          const attempt = await tryMergeBranch(
            item.branch,
            subGoodMain,
            false,
            subOriginMain,
            prefetchedBranches,
            prefetchedShas,
            prefetchedConflictMarkers
          );
          if (attempt.kind === 'done') {
            recordPassResult(attempt.result);
          } else if (attempt.kind === 'accepted') {
            subAccepted.push(attempt.item);
            subGoodMain = attempt.candidateSha;
          }
        }
        if (subAccepted.length === 0) return;

        const subNeedsFallback = (await finalizeAcceptedBatch(subAccepted, recordPassResult)).needsFallback;
        if (subNeedsFallback && subAccepted.length > 1) {
          const mid = Math.ceil(subAccepted.length / 2);
          console.warn(
            `[merge-train] Bisecting ${subAccepted.length} branches into [${mid}, ${subAccepted.length - mid}].`
          );
          await drainSubBatch(subAccepted.slice(0, mid), prefetchedBranches);
          await drainSubBatch(subAccepted.slice(mid), prefetchedBranches);
        }
      };

      /**
       * A combined batch failed `verify:test-baseline` and named the failing test files. Merge each
       * accepted branch alone onto main and run only those files: a branch that fails them is the
       * offender, so quarantine it and land the clean branches together with one full suite run
       * instead of one full suite per bisect chunk (about five minutes each). Returns false when
       * the evidence is not clear, and the caller keeps the existing bisect fallback.
       */
      const isolateTestBaselineOffenders = async (
        accepted: readonly AcceptedBranch[],
        baseSha: string,
        files: readonly string[],
        reason: string,
        prefetchedBranches?: ReadonlySet<string>
      ): Promise<boolean> => {
        if (budgetExceeded()) return false;
        const focused = (): { ok: boolean; detail: string } => runTestBaselineFiles(cwd, files);
        resetTo(baseSha);
        if (!focused().ok) {
          console.warn(
            '[merge-train] The named test files already fail on main; keeping the full fallback.'
          );
          resetTo(baseSha);
          return false;
        }
        const offenders: AcceptedBranch[] = [];
        for (const item of accepted) {
          if (budgetExceeded()) {
            resetTo(baseSha);
            return false;
          }
          resetTo(baseSha);
          const mergeRes = git(cwd, ['merge', '--no-ff', '--no-commit', `origin/${item.branch}`]);
          if (mergeRes.status !== 0) {
            git(cwd, ['merge', '--abort']);
            resetTo(baseSha);
            console.warn(
              `[merge-train] Could not merge ${item.branch} alone to isolate the failing test files; keeping the full fallback.`
            );
            return false;
          }
          if (!focused().ok) offenders.push(item);
        }
        resetTo(baseSha);
        if (offenders.length === 0 || offenders.length === accepted.length) {
          console.warn(
            `[merge-train] ${
              offenders.length === 0 ? 'No single branch reproduces' : 'Every branch reproduces'
            } the failing test files alone; keeping the full fallback.`
          );
          return false;
        }
        const remaining = accepted.filter((item) => !offenders.includes(item));
        console.log(
          `[merge-train] Isolated ${offenders.length} branch(es) by the failing test files alone; quarantining them and draining ${remaining.length} clean branch(es) together.`
        );
        for (const item of offenders) {
          recordPassResult(
            await quarantineBranch(cwd, item.branch, item.incomingSha, reason, setStatus, originWritableVerified)
          );
        }
        await drainSubBatch(remaining, prefetchedBranches);
        return true;
      };

      const getPreflightState = options.getPreflightState ?? defaultGetPreflightState;
      const shaByBranch = new Map(entries.map((entry) => [entry.branch, entry.sha]));
      const preflightStates = new Map<string, 'success' | 'failure' | 'unknown'>();
      await Promise.all(
        primaryBranches.map(async (branch) => {
          const sha = shaByBranch.get(branch) ?? '';
          preflightStates.set(branch, sha ? await getPreflightState(sha) : 'unknown');
        })
      );
      const cleanPrimary = primaryBranches.filter((b) => preflightStates.get(b) !== 'failure');
      const failedPrimary = primaryBranches.filter((b) => preflightStates.get(b) === 'failure');
      if (failedPrimary.length > 0 && cleanPrimary.length > 0) {
        console.log(
          `[merge-train] Deferring ${failedPrimary.length} preflight-failing branch(es) behind ${cleanPrimary.length} clean branch(es) so they cannot poison the clean batch.`
        );
      }

      const drainBranchGroup = async (
        group: readonly string[],
        prefetchedBranches?: ReadonlySet<string>
      ): Promise<void> => {
        if (group.length === 0 || budgetExceeded()) return;
        gitOrThrow(cwd, ['fetch', 'origin', 'main']);
        gitOrThrow(cwd, ['checkout', '-B', 'main', 'origin/main']);
        resetTo('origin/main');
        const groupOriginMain = gitOrThrow(cwd, ['rev-parse', 'HEAD']);
        let groupGoodMain = groupOriginMain;
        const accepted: AcceptedBranch[] = [];

        const prefetchedGroup = prefetchedBranches
          ? group.filter((branch) => prefetchedBranches.has(branch))
          : [];
        const prefetchedShas = readPrefetchedBranchShas(cwd, prefetchedGroup);
        const prefetchedConflictMarkers = readPrefetchedConflictMarkers(cwd, prefetchedGroup);
        for (const branch of group) {
          seenBranches.add(branch);
          const attempt = await tryMergeBranch(
            branch,
            groupGoodMain,
            false,
            groupOriginMain,
            prefetchedBranches,
            prefetchedShas,
            prefetchedConflictMarkers
          );
          if (attempt.kind === 'done') {
            recordPassResult(attempt.result);
          } else if (attempt.kind === 'accepted') {
            accepted.push(attempt.item);
            groupGoodMain = attempt.candidateSha;
          }
        }
        if (accepted.length === 0) return;

        // With parallel queue-preflight + incremental verify:merge-integrity + path-filtered
        // verify:extraction, a clean batch check takes ~25-45s. Try up to 16 clean branches
        // together first; on failure (or >16), drain in chunks of 6 with bisect fallback.
        const TRY_COMBINED_MAX_BRANCHES = 16;
        const CHUNK_SIZE = 6;
        let batchOutcome: BatchOutcome = { needsFallback: accepted.length > TRY_COMBINED_MAX_BRANCHES };
        if (!batchOutcome.needsFallback) {
          batchOutcome = await finalizeAcceptedBatch(accepted, recordPassResult);
        }
        let needsFallback = batchOutcome.needsFallback;
        if (
          needsFallback &&
          accepted.length > 1 &&
          (batchOutcome.testBaselineFiles?.length ?? 0) > 0 &&
          (await isolateTestBaselineOffenders(
            accepted,
            groupOriginMain,
            batchOutcome.testBaselineFiles ?? [],
            batchOutcome.detail ?? 'verify:test-baseline failed',
            prefetchedBranches
          ))
        ) {
          return;
        }
        if (needsFallback && accepted.length > CHUNK_SIZE) {
          console.warn(
            `[merge-train] Draining ${accepted.length} accepted branches in chunks of ${CHUNK_SIZE} with bisect fallback.`
          );
          for (let index = 0; index < accepted.length; index += CHUNK_SIZE) {
            await drainSubBatch(accepted.slice(index, index + CHUNK_SIZE), prefetchedBranches);
          }
        } else if (needsFallback && accepted.length > 1) {
          const mid = Math.ceil(accepted.length / 2);
          console.warn(
            `[merge-train] Bisecting ${accepted.length} branches into [${mid}, ${accepted.length - mid}].`
          );
          await drainSubBatch(accepted.slice(0, mid), prefetchedBranches);
          await drainSubBatch(accepted.slice(mid), prefetchedBranches);
        }
      };

      let docsOnlyClean: string[] = [];
      let codeClean: string[] = [...cleanPrimary];
      const prefetchedClean = new Set<string>();
      if (cleanPrimary.length > 1) {
        const fetched = git(cwd, ['fetch', '--no-tags', 'origin', 'main', ...cleanPrimary]);
        if (fetched.status === 0) {
          for (const branch of cleanPrimary) prefetchedClean.add(branch);
          const nextDocs: string[] = [];
          const nextCode: string[] = [];
          for (const branch of cleanPrimary) {
            const diffRes = git(cwd, ['diff', '--name-only', `origin/main...origin/${branch}`]);
            const files =
              diffRes.status === 0
                ? diffRes.stdout
                    .split('\n')
                    .map((line) => line.trim())
                    .filter(Boolean)
                : [];
            if (files.length > 0 && files.every((file) => isNonBundlePath(file))) {
              nextDocs.push(branch);
            } else {
              nextCode.push(branch);
            }
          }
          docsOnlyClean = nextDocs;
          codeClean = nextCode;
          if (docsOnlyClean.length > 0 && codeClean.length > 0) {
            console.log(
              `[merge-train] Splitting ${cleanPrimary.length} clean branch(es) into ${docsOnlyClean.length} docs-only (fast lane) and ${codeClean.length} code/other.`
            );
          }
        }
      }

      await drainBranchGroup(docsOnlyClean, prefetchedClean);
      await drainBranchGroup(codeClean, prefetchedClean);
      await drainBranchGroup(failedPrimary);

      // Mirror each resolved primary's outcome onto any duplicate-SHA queue branches and delete them.
      for (const [primary, dups] of duplicatesByPrimary.entries()) {
        const primaryRes = passResults.get(primary);
        if (!primaryRes || primaryRes.outcome === 'unverified') continue;
        for (const dup of dups) {
          try {
            assertOriginWritable(cwd, originWritableVerified);
            gitOrThrow(cwd, ['push', 'origin', '--delete', dup.branch]);
          } catch (err) {
            console.warn(
              `[merge-train] WARN: could not delete duplicate ${dup.branch}: ${
                err instanceof Error ? err.message : String(err)
              }`
            );
          }
          if (primaryRes.outcome === 'landed' || primaryRes.outcome === 'already-landed') {
            recordPassResult({
              branch: dup.branch,
              incomingSha: dup.sha,
              outcome: 'already-landed',
              landedSha: primaryRes.landedSha,
              reason: `duplicate SHA of ${primary}`,
            });
          } else {
            recordPassResult({
              branch: dup.branch,
              incomingSha: dup.sha,
              outcome: 'quarantined',
              failedBranch: primaryRes.failedBranch,
              reason: primaryRes.reason,
            });
          }
        }
      }

      // Preserve exact FIFO branch order in `summary.processed`.
      for (const entry of entries) {
        const res = passResults.get(entry.branch);
        if (res) processed.push(res);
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

interface RunVerdict {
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
  const held = summary.processed.filter((item) => item.outcome === 'held');
  if (held.length > 0) {
    lines.push(
      `[merge-train] NOT GREEN: held ${held.length} branch(es) while main CI is red: ${held
        .map((item) => item.branch)
        .join(', ')}`
    );
  }
  const red = summary.quarantined > 0 || summary.lost.length > 0 || held.length > 0;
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
