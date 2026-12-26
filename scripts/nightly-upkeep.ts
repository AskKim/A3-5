#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The work `.github/workflows/nightly-upkeep.yml` does each night on the newest
 * `main`. It runs `npm run knowledge:write` and opens or updates a pull request when generate files
 * change; checks one rotating small slice of `docs/agent/rules/` and `docs/agent/state/` using the
 * repo's existing `check:doc-claims` and `verify:agent-doc-links` scripts; lists images no tracked
 * text names and deletes them only after they were listed unreferenced on two runs at least one day
 * apart, always on a branch and in a pull request; runs the two light doc gates on the result; and
 * files ONE GitHub issue for the night only when there is something to say. It never pushes to
 * `main` and never fails the workflow for a finding, so `main` never goes red.
 *
 * Run it by hand with `npx tsx scripts/nightly-upkeep.ts --dry-run` to see the report without
 * changing a branch, the state file or `main`; `--dry-run` still runs the scans and checks.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Orchestrator for the Nightly Upkeep workflow. No new doc-freshness or screenshot tool is invented:
 * the doc checks call the existing `check:doc-claims` and `verify:agent-doc-links` scripts, the
 * knowledge refresh calls `npm run knowledge:write`, and the gates call the existing npm scripts.
 *
 * Branches written (never `main`):
 *   - `nightly-upkeep/refresh` — the one open upkeep PR (knowledge refresh and/or screenshot drops),
 *     force-updated from fresh `main` each night there is something to PR.
 *   - `backup/nightly-upkeep-state` — `nightly-upkeep-state.json`, holding the first date each
 *     unreferenced image was seen. `backup/*` is ignored by CI and guardrails, and keeping the
 *     candidate list off `main` keeps the workflow from ever pushing to `main`.
 *
 * Screenshot rule: an image is referenced when its file name appears in the text of any other
 * tracked file (the recount method recorded in `docs/app/admin/screenshot-cleanup-2026-12-16.md`).
 * Protected paths are never touched: `export/`, `import/`, `upload/`, `old/`, `.gitkeep` and the
 * fastlane phone screenshots `verify:android` requires. A deletion needs the image to be listed
 * unreferenced on this run and to have a first-listed date at least one whole UTC day earlier.
 *
 * Exit code is always 0 after a normal or failed run: failures are findings in the issue, not a red
 * scheduled run on `main`. Only a crash before the top-level catch can fail the step.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = process.cwd();
const DRY_RUN = process.argv.includes('--dry-run');
const REPO = process.env.REPO ?? process.env.GITHUB_REPOSITORY ?? 'AskKim/A3-5';
const TODAY = process.env.NIGHTLY_UPKEEP_DATE ?? new Date().toISOString().slice(0, 10);
const PR_BRANCH: string = 'nightly-upkeep/refresh';
const STATE_BRANCH: string = 'backup/nightly-upkeep-state';
const STATE_FILE = 'nightly-upkeep-state.json';
const ISSUE_LABEL = 'nightly-upkeep';
const DOC_SLICES = 28;
const IMAGE_EXT = /\.(?:png|jpe?g|webp|gif)$/i;
const PROTECTED_PREFIXES = [
  'export/',
  'import/',
  'upload/',
  'old/',
  'fastlane/metadata/android/en-US/images/phoneScreenshots/',
];

const reportLines: string[] = [];

interface RunResult {
  status: number;
  out: string;
}

/** Run a command and return its exit status and combined output instead of throwing on exit 1. */
function runAt(cwd: string, cmd: string, args: string[]): RunResult {
  try {
    const out = execFileSync(cmd, args, {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
      maxBuffer: 64 * 1024 * 1024,
    });
    return { status: 0, out };
  } catch (error) {
    // A non-zero exit is a result the caller reads, not an exception to rethrow.
    const failure = error as { status?: number; stdout?: string; stderr?: string; message?: string };
    const out = `${failure.stdout ?? ''}${failure.stderr ?? ''}`.trim() || failure.message || String(error);
    return { status: failure.status ?? 1, out };
  }
}

const run = (cmd: string, args: string[]): RunResult => runAt(ROOT, cmd, args);
const git = (args: string[]): RunResult => run('git', args);
const npmRun = (name: string, extra: string[] = []): RunResult =>
  run('npm', ['run', '--silent', name, ...(extra.length > 0 ? ['--', ...extra] : [])]);

function note(line: string): void {
  reportLines.push(line);
  console.log(line);
}

function dayNumber(isoDate: string): number {
  const year = Number(isoDate.slice(0, 4));
  const month = Number(isoDate.slice(5, 7));
  const day = Number(isoDate.slice(8, 10));
  return Math.floor(Date.UTC(year, month - 1, day) / 86_400_000);
}

/* ------------------------------------------------------------------ doc slice */

interface DocSlice {
  index: number;
  files: string[];
}

interface SliceReport extends DocSlice {
  findings: string[];
  errors: string[];
}

/** One small rotating slice of the rules and state pages; 28 slices cover the folder over a cycle. */
function pickDocSlice(): DocSlice {
  const files: string[] = [];
  for (const dir of ['docs/agent/rules', 'docs/agent/state']) {
    const absolute = path.join(ROOT, dir);
    if (!fs.existsSync(absolute)) continue;
    for (const entry of fs.readdirSync(absolute, { withFileTypes: true })) {
      if (entry.isFile() && entry.name.endsWith('.md')) files.push(`${dir}/${entry.name}`);
    }
  }
  files.sort();
  const index = ((dayNumber(TODAY) % DOC_SLICES) + DOC_SLICES) % DOC_SLICES;
  return { index, files: files.filter((_, position) => position % DOC_SLICES === index) };
}

/** Check the slice with the existing doc-claims report and dead-link gate on fresh main. */
function checkDocSlice(slice: DocSlice): SliceReport {
  const inSlice = new Set(slice.files);
  const findings: string[] = [];
  const errors: string[] = [];

  const claims = npmRun('check:doc-claims');
  const claimLines = claims.out
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.startsWith('[check:doc-claims]'));
  if (claimLines.length === 0) {
    errors.push(`check:doc-claims printed no verdict: ${claims.out.slice(-300) || `exit ${claims.status}`}`);
  } else {
    for (const line of claimLines) {
      const match = /^\[check:doc-claims\]\s+([A-Za-z0-9_./-]+):\d+\s+—\s*(.*)$/.exec(line);
      if (match !== null && inSlice.has(match[1])) findings.push(`${match[1]}: ${match[2]}`);
    }
  }

  const links = npmRun('verify:agent-doc-links');
  const linkLines = links.out
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const verdict = linkLines.find((line) => line.startsWith('[verify:agent-doc-links]'));
  if (verdict === undefined) {
    errors.push(`verify:agent-doc-links printed no verdict: ${links.out.slice(-300) || `exit ${links.status}`}`);
  } else if (verdict.includes('FAIL')) {
    for (const line of linkLines) {
      const match = /^-\s+([A-Za-z0-9_./-]+):\d+\s+->\s+(.*)$/.exec(line);
      if (match !== null && inSlice.has(match[1])) findings.push(`${match[1]}: dead link ${match[2]}`);
    }
  }

  return { ...slice, findings, errors };
}

/* ------------------------------------------------------------------ knowledge */

interface KnowledgeResult {
  files: string[];
  reason: string;
  diffStat: string;
  error: string;
}

function statusPaths(): Set<string> {
  const result = git(['status', '--porcelain', '--untracked-files=all']);
  const paths = new Set<string>();
  for (const line of result.out.split('\n').filter(Boolean)) {
    const raw = line.slice(3).trim();
    if (raw === '') continue;
    const renamed = raw.includes(' -> ') ? raw.slice(raw.indexOf(' -> ') + 4) : raw;
    paths.add(renamed.replace(/^"|"$/g, ''));
  }
  return paths;
}

/** Run knowledge:write and report every generated file it changed (today just KNOWLEDGE_BASE.md). */
function refreshKnowledge(): KnowledgeResult {
  const before = npmRun('verify:knowledge-base');
  const beforeLines = before.out.split('\n').filter(Boolean);
  const reason =
    beforeLines.find((line) => line.includes('[knowledge-base] FAIL')) ??
    beforeLines[beforeLines.length - 1] ??
    'knowledge-base check printed nothing';
  const beforePaths = statusPaths();
  const write = npmRun('knowledge:write');
  if (write.status !== 0) {
    return { files: [], reason, diffStat: '', error: `knowledge:write failed: ${write.out.slice(-500)}` };
  }
  const afterPaths = statusPaths();
  const files = [...afterPaths].filter((file) => !beforePaths.has(file));
  for (const file of git(['diff', '--name-only']).out.split('\n').filter(Boolean)) {
    if (!beforePaths.has(file) && !files.includes(file)) files.push(file);
  }
  files.sort();
  const diffStat = files.length > 0 ? git(['diff', '--stat']).out : '';
  return { files, reason, diffStat, error: '' };
}

/* ------------------------------------------------------------------ screenshots */

interface ScreenshotPlan {
  trackedImages: number;
  protectedImages: number;
  unreferenced: string[];
  candidates: Record<string, string>;
  eligible: string[];
  priorExisted: boolean;
  priorCandidates: Record<string, string>;
}

interface PriorState {
  existed: boolean;
  candidates: Record<string, string>;
}

function isProtectedImage(file: string): boolean {
  if (file === '.gitkeep' || file.endsWith('/.gitkeep')) return true;
  return PROTECTED_PREFIXES.some((prefix) => file.startsWith(prefix));
}

/** All readable text in tracked files, with binary files skipped by their first NUL byte. */
function textCorpus(tracked: string[]): string {
  const parts: string[] = [];
  for (const file of tracked) {
    if (IMAGE_EXT.test(file)) continue;
    let buffer: Buffer;
    try {
      buffer = fs.readFileSync(path.join(ROOT, file));
    } catch (error) {
      // A tracked path missing from this checkout cannot carry a reference; say so and continue.
      console.log(`[nightly-upkeep] skipped unreadable tracked file ${file}: ${String(error)}`);
      continue;
    }
    if (buffer.subarray(0, 8000).includes(0)) continue;
    parts.push(buffer.toString('utf8'));
  }
  return parts.join('\n');
}

function readPriorState(): PriorState {
  const remote = git(['ls-remote', '--heads', 'origin', STATE_BRANCH]);
  if (remote.status !== 0 || remote.out.trim() === '') return { existed: false, candidates: {} };
  const fetched = git([
    'fetch',
    '--depth=1',
    'origin',
    `${STATE_BRANCH}:refs/remotes/origin/${STATE_BRANCH}`,
  ]);
  if (fetched.status !== 0) {
    console.log(`[nightly-upkeep] could not fetch ${STATE_BRANCH}: ${fetched.out}`);
    return { existed: false, candidates: {} };
  }
  const shown = git(['show', `refs/remotes/origin/${STATE_BRANCH}:${STATE_FILE}`]);
  if (shown.status !== 0) return { existed: true, candidates: {} };
  try {
    const parsed = JSON.parse(shown.out) as { candidates?: Record<string, unknown> };
    const candidates: Record<string, string> = {};
    for (const [file, seen] of Object.entries(parsed.candidates ?? {})) {
      if (typeof seen === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(seen)) candidates[file] = seen;
    }
    return { existed: true, candidates };
  } catch (error) {
    // An unreadable state file restarts the grace clock instead of deleting on a guess.
    console.log(`[nightly-upkeep] state file unreadable, restarting grace: ${String(error)}`);
    return { existed: true, candidates: {} };
  }
}

function planScreenshots(): ScreenshotPlan {
  const listed = git(['ls-files', '-z']);
  if (listed.status !== 0) throw new Error(`git ls-files failed: ${listed.out}`);
  const tracked = listed.out.split('\0').filter(Boolean);
  const allImages = tracked.filter((file) => IMAGE_EXT.test(file));
  const images = allImages.filter((file) => !isProtectedImage(file));
  const corpus = textCorpus(tracked);

  const baseToPaths = new Map<string, string[]>();
  for (const image of images) {
    const base = path.posix.basename(image);
    const paths = baseToPaths.get(base) ?? [];
    paths.push(image);
    baseToPaths.set(base, paths);
  }
  const bases = [...baseToPaths.keys()].sort((left, right) => right.length - left.length);
  const referenced = new Set<string>();
  if (bases.length > 0) {
    const escaped = bases.map((base) => base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const pattern = new RegExp(escaped.join('|'), 'g');
    for (const match of corpus.matchAll(pattern)) referenced.add(match[0]);
  }
  const unreferenced: string[] = [];
  for (const base of bases) {
    if (!referenced.has(base)) unreferenced.push(...(baseToPaths.get(base) ?? []));
  }
  unreferenced.sort();

  const prior = readPriorState();
  const today = dayNumber(TODAY);
  const candidates: Record<string, string> = {};
  const eligible: string[] = [];
  for (const image of unreferenced) {
    const priorDate = prior.candidates[image];
    const seen =
      priorDate !== undefined && dayNumber(priorDate) <= today ? priorDate : TODAY;
    candidates[image] = seen;
    if (today - dayNumber(seen) >= 1) eligible.push(image);
  }

  return {
    trackedImages: allImages.length,
    protectedImages: allImages.length - images.length,
    unreferenced,
    candidates,
    eligible,
    priorExisted: prior.existed,
    priorCandidates: prior.candidates,
  };
}

interface StateUpdateResult {
  changed: boolean;
  ok: boolean;
  detail: string;
}

/** Write the candidate state to the house branch in a throwaway worktree, never on main. */
function updateStateBranch(baseSha: string, plan: ScreenshotPlan): StateUpdateResult {
  const sortedCandidates: Record<string, string> = {};
  for (const key of Object.keys(plan.candidates).sort()) sortedCandidates[key] = plan.candidates[key];
  const priorSorted: Record<string, string> = {};
  for (const key of Object.keys(plan.priorCandidates).sort()) {
    priorSorted[key] = plan.priorCandidates[key];
  }
  const changed = JSON.stringify(sortedCandidates) !== JSON.stringify(priorSorted);
  if (!changed && (plan.priorExisted || Object.keys(sortedCandidates).length === 0)) {
    return { changed: false, ok: true, detail: 'state unchanged' };
  }
  const count = Object.keys(sortedCandidates).length;
  if (DRY_RUN) return { changed: true, ok: true, detail: `dry run: would update ${STATE_BRANCH} (${count})` };
  if (STATE_BRANCH === 'main' || PR_BRANCH === 'main') {
    return { changed: true, ok: false, detail: 'refusing to write main' };
  }
  const worktree = fs.mkdtempSync(path.join(os.tmpdir(), 'nightly-upkeep-state-'));
  try {
    const added = runAt(ROOT, 'git', ['worktree', 'add', '--force', '-B', STATE_BRANCH, worktree, baseSha]);
    if (added.status !== 0) return { changed: true, ok: false, detail: `git worktree add failed: ${added.out}` };
    fs.writeFileSync(
      path.join(worktree, STATE_FILE),
      `${JSON.stringify({ updated: TODAY, candidates: sortedCandidates }, null, 2)}\n`,
      'utf8'
    );
    const staged = runAt(worktree, 'git', ['add', STATE_FILE]);
    if (staged.status !== 0) return { changed: true, ok: false, detail: `git add failed: ${staged.out}` };
    const committed = runAt(worktree, 'git', ['commit', '-m', `chore(nightly-upkeep): state for ${TODAY}`]);
    if (committed.status !== 0) return { changed: true, ok: false, detail: `git commit failed: ${committed.out}` };
    const pushed = runAt(worktree, 'git', ['push', '--force', 'origin', `HEAD:refs/heads/${STATE_BRANCH}`]);
    if (pushed.status !== 0) return { changed: true, ok: false, detail: `git push failed: ${pushed.out}` };
    return { changed: true, ok: true, detail: `updated ${STATE_BRANCH} (${count} candidate(s))` };
  } finally {
    runAt(ROOT, 'git', ['worktree', 'remove', '--force', worktree]);
    fs.rmSync(worktree, { recursive: true, force: true });
  }
}

/* ------------------------------------------------------------------ pull request */

interface GateResult {
  name: string;
  status: number;
  output: string;
}

interface PullRequestResult {
  ok: boolean;
  url: string;
  number: string;
  title: string;
  detail: string;
}

function buildPrBody(
  baseSha: string,
  knowledge: KnowledgeResult,
  dropped: string[],
  gates: GateResult[]
): string {
  const lines: string[] = [`Needs a look: nightly upkeep for ${TODAY} on main \`${baseSha}\`.`, ''];
  if (knowledge.files.length > 0) {
    lines.push(
      '## Knowledge refresh',
      '',
      `\`npm run knowledge:write\` changed: ${knowledge.files.map((file) => `\`${file}\``).join(', ')}.`,
      '',
      `Why: ${knowledge.reason}`,
      '',
      '```text',
      knowledge.diffStat.trim() || '(no diff stat)',
      '```',
      ''
    );
  }
  if (dropped.length > 0) {
    lines.push(
      `## Screenshots to drop (${dropped.length})`,
      '',
      `Each file below was listed unreferenced on a run at least one day apart. Restore any file with \`git checkout ${baseSha} -- <path>\`. The one-time cleanup landed at \`c2f32db0c\`; its backup branch \`backup/screenshots-before-cleanup-2026-12-16\` covers only that earlier cleanup.`,
      '',
      ...dropped.map((file) => `- \`${file}\``),
      ''
    );
  }
  lines.push(
    '## Light doc gates on this result',
    '',
    ...gates.map((gate) => `- \`${gate.name}\`: ${gate.status === 0 ? 'PASS' : 'FAIL'}`),
    '',
    'Nothing under `export/`, `import/`, `upload/` or `old/` was touched, no `.gitkeep` was removed, and the fastlane phone screenshots stay. This branch is never merged to `main` by the job itself.'
  );
  return `${lines.join('\n')}\n`;
}

function upsertPullRequest(
  baseSha: string,
  title: string,
  body: string,
  touched: string[],
  commitMessage: string
): PullRequestResult {
  if (DRY_RUN) return { ok: true, url: '', number: '', title, detail: 'dry run: PR not opened' };
  if (PR_BRANCH === 'main') {
    return { ok: false, url: '', number: '', title, detail: 'refusing to push main' };
  }
  const checkout = git(['checkout', '-B', PR_BRANCH, baseSha]);
  if (checkout.status !== 0) {
    return { ok: false, url: '', number: '', title, detail: `git checkout failed: ${checkout.out}` };
  }
  if (touched.length > 0) {
    const staged = git(['add', '-A', '--', ...touched]);
    if (staged.status !== 0) {
      return { ok: false, url: '', number: '', title, detail: `git add failed: ${staged.out}` };
    }
  }
  const quiet = git(['diff', '--cached', '--quiet']);
  if (quiet.status === 0) {
    return { ok: false, url: '', number: '', title, detail: 'nothing staged to commit' };
  }
  const committed = git(['commit', '-m', commitMessage]);
  if (committed.status !== 0) {
    return { ok: false, url: '', number: '', title, detail: `git commit failed: ${committed.out}` };
  }
  const pushed = git(['push', '--force', 'origin', `HEAD:refs/heads/${PR_BRANCH}`]);
  if (pushed.status !== 0) {
    return { ok: false, url: '', number: '', title, detail: `git push failed: ${pushed.out}` };
  }
  const listed = run('gh', [
    'pr',
    'list',
    '--repo',
    REPO,
    '--head',
    PR_BRANCH,
    '--state',
    'open',
    '--json',
    'number',
    '--jq',
    '.[0].number // empty',
  ]);
  const existing = listed.status === 0 ? listed.out.trim() : '';
  const bodyFile = path.join(os.tmpdir(), `nightly-upkeep-pr-${process.pid}.md`);
  fs.writeFileSync(bodyFile, body, 'utf8');
  try {
    const result =
      existing !== ''
        ? run('gh', ['pr', 'edit', existing, '--repo', REPO, '--title', title, '--body-file', bodyFile])
        : run('gh', [
            'pr',
            'create',
            '--repo',
            REPO,
            '--base',
            'main',
            '--head',
            PR_BRANCH,
            '--title',
            title,
            '--body-file',
            bodyFile,
          ]);
    if (result.status !== 0) {
      return { ok: false, url: '', number: existing, title, detail: result.out.slice(-800) };
    }
    const url = (result.out.split('\n').find((line) => line.trim().startsWith('https://')) ?? '').trim();
    const number = existing !== '' ? existing : (/\/pull\/(\d+)/.exec(url)?.[1] ?? '');
    return { ok: true, url, number, title, detail: existing !== '' ? `updated PR #${number}` : `opened PR #${number}` };
  } finally {
    fs.rmSync(bodyFile, { force: true });
  }
}

/* ------------------------------------------------------------------ issue + report */

function joinNeeds(parts: string[]): string {
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0];
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
}

function writeSummary(): void {
  const file = process.env.GITHUB_STEP_SUMMARY;
  if (!file) return;
  try {
    fs.appendFileSync(file, `${reportLines.join('\n')}\n`, 'utf8');
  } catch (error) {
    // The summary is a convenience; failing to append it must not hide the run's findings.
    console.log(`[nightly-upkeep] could not write step summary: ${String(error)}`);
  }
}

function main(): void {
  const base = git(['rev-parse', 'HEAD']);
  if (base.status !== 0) throw new Error(`cannot read HEAD: ${base.out}`);
  const baseSha = base.out.trim();
  note(`[nightly-upkeep] ${TODAY} on fresh main \`${baseSha.slice(0, 9)}\`${DRY_RUN ? ' (dry run)' : ''}`);

  // 1. Rotating doc freshness slice, checked on fresh main with the existing scripts.
  const slice = checkDocSlice(pickDocSlice());
  note(
    `[nightly-upkeep] doc slice ${slice.index + 1}/${DOC_SLICES}: ${slice.files.length} page(s): ${
      slice.files.map((file) => `\`${file}\``).join(', ') || '(none)'
    }`
  );
  note(`[nightly-upkeep] doc slice findings: ${slice.findings.length}, slice tool errors: ${slice.errors.length}`);
  for (const finding of slice.findings) note(`[nightly-upkeep] stale doc: ${finding}`);

  // 2. Unreferenced screenshots and the 1-day grace state.
  const plan = planScreenshots();
  note(
    `[nightly-upkeep] images: ${plan.trackedImages} tracked, ${plan.protectedImages} protected, ` +
      `${plan.unreferenced.length} unreferenced, ${plan.eligible.length} past grace and ready to drop`
  );
  const stateUpdate = updateStateBranch(baseSha, plan);
  note(`[nightly-upkeep] state: ${stateUpdate.detail}`);
  if (!stateUpdate.ok) {
    note(`[nightly-upkeep] state update failed: ${stateUpdate.detail}`);
  }

  const dropped: string[] = [];
  const deletionErrors: string[] = [];
  for (const image of plan.eligible) {
    if (DRY_RUN) {
      dropped.push(image);
      continue;
    }
    if (isProtectedImage(image)) continue;
    const removed = git(['rm', '--quiet', '--', image]);
    if (removed.status === 0) dropped.push(image);
    else deletionErrors.push(`could not delete ${image}: ${removed.out}`);
  }

  // 3. Knowledge base refresh.
  const knowledge = refreshKnowledge();
  if (knowledge.error !== '') note(`[nightly-upkeep] ${knowledge.error}`);
  note(
    `[nightly-upkeep] knowledge refresh: ${knowledge.files.length} file(s) changed${
      knowledge.files.length > 0 ? `: ${knowledge.files.map((file) => `\`${file}\``).join(', ')}` : ''
    }`
  );

  // 4. Light doc gates on the result (after the refresh and deletions, not on fresh main).
  const gates: GateResult[] = [
    { name: 'verify:agent-doc-links', ...npmRun('verify:agent-doc-links') },
    { name: 'audit:docs -- --check', ...npmRun('audit:docs', ['--check']) },
  ].map((gate) => ({ name: gate.name, status: gate.status, output: gate.out }));
  for (const gate of gates) note(`[nightly-upkeep] gate ${gate.name}: ${gate.status === 0 ? 'PASS' : 'FAIL'}`);

  const checkFailures: string[] = [...slice.errors, ...deletionErrors];
  if (knowledge.error !== '') checkFailures.push(knowledge.error);
  if (!stateUpdate.ok) checkFailures.push(`state branch update failed: ${stateUpdate.detail}`);
  for (const gate of gates) {
    if (gate.status !== 0) checkFailures.push(`${gate.name} failed: ${gate.output.slice(-1200)}`);
  }

  // 5. One house PR for the refresh and/or the screenshot drops.
  let pr: PullRequestResult | null = null;
  const touched = [...knowledge.files];
  if (knowledge.files.length > 0 || dropped.length > 0) {
    const parts: string[] = [];
    if (knowledge.files.length > 0) parts.push('refresh KNOWLEDGE_BASE.md');
    if (dropped.length > 0) parts.push(`drop ${dropped.length} unreferenced screenshot(s)`);
    const title = `Nightly upkeep ${TODAY}: ${parts.join(', ')}`;
    const body = buildPrBody(baseSha, knowledge, dropped, gates);
    const commitParts: string[] = [];
    if (knowledge.files.length > 0) commitParts.push('refresh docs');
    if (dropped.length > 0) commitParts.push(`drop ${dropped.length} unreferenced screenshot(s)`);
    pr = upsertPullRequest(baseSha, title, body, touched, `chore(nightly-upkeep): ${TODAY} ${commitParts.join(', ')}`);
    if (pr.ok) {
      note(`[nightly-upkeep] pull request ${pr.url || '(dry run)'} — ${pr.detail}`);
    } else {
      note(`[nightly-upkeep] pull request failed: ${pr.detail}`);
      checkFailures.push(`pull request failed: ${pr.detail}`);
    }
  }

  // 6. One report issue for the night, only when there is something to say.
  const staleFindings = [...slice.findings];
  const findingsCount =
    (pr !== null && pr.ok ? 1 : 0) + staleFindings.length + (dropped.length > 0 ? 1 : 0) + checkFailures.length;
  const waiting = plan.unreferenced.filter((image) => !dropped.includes(image));

  if (findingsCount === 0) {
    note('[nightly-upkeep] quiet night: nothing to report, no issue filed.');
    return;
  }

  const needs: string[] = [];
  if (pr !== null && pr.ok) needs.push(`pull request ${pr.number ? `#${pr.number}` : '(dry run)'}`);
  if (staleFindings.length > 0) needs.push(`${staleFindings.length} stale doc finding(s)`);
  if (dropped.length > 0) needs.push(`${dropped.length} unreferenced screenshot(s) ready to drop`);
  if (checkFailures.length > 0) needs.push(`${checkFailures.length} failed check(s)`);
  const firstLine = `Needs a look: ${joinNeeds(needs)}.`;
  const issueTitle = `Nightly upkeep ${TODAY}: ${findingsCount} finding${findingsCount === 1 ? '' : 's'}`;

  const bodyLines: string[] = [firstLine, '', '## Findings', ''];
  if (pr !== null && pr.ok) {
    const prRef = pr.number ? `[#${pr.number}](${pr.url || `https://github.com/${REPO}/pull/${pr.number}`})` : '(dry run)';
    bodyLines.push(`- **Pull request ${prRef}** (branch \`${PR_BRANCH}\`): ${pr.title} — ${pr.detail}.`);
  }
  if (staleFindings.length > 0) {
    bodyLines.push(`- **Stale docs in slice ${slice.index + 1}/${DOC_SLICES}**:`);
    for (const finding of staleFindings) bodyLines.push(`  - ${finding}`);
  }
  if (dropped.length > 0) {
    const short = dropped.slice(0, 20).map((file) => `\`${file}\``).join(', ');
    const more = dropped.length > 20 ? `, and ${dropped.length - 20} more in the PR` : '';
    bodyLines.push(
      `- **Screenshots ready to drop (${dropped.length})**: unreferenced on two runs at least one day apart; ${
        pr !== null && pr.ok && pr.number ? `in PR #${pr.number}` : 'planned only'
      }. Paths: ${short}${more}.`
    );
  }
  if (checkFailures.length > 0) {
    bodyLines.push('- **Failed check(s)**:');
    for (const failure of checkFailures) bodyLines.push(`  - ${failure.split('\n').join(' ').slice(0, 800)}`);
  }
  if (waiting.length > 0) {
    bodyLines.push(
      '',
      `Grace started or still waiting (not deleted tonight): ${waiting.length} unreferenced image(s), listed in \`${STATE_BRANCH}:${STATE_FILE}\`.`
    );
  }
  bodyLines.push(
    '',
    '## What the job checked',
    '',
    `- Fresh \`main\` \`${baseSha}\`.`,
    `- Doc freshness slice ${slice.index + 1}/${DOC_SLICES}: ${slice.files.length} page(s) checked with \`check:doc-claims\` and \`verify:agent-doc-links\`: ${
      slice.files.map((file) => `\`${file}\``).join(', ') || '(none)'
    }.`,
    `- Knowledge refresh: \`npm run knowledge:write\` changed ${knowledge.files.length} file(s).`,
    `- Screenshots: ${plan.trackedImages} tracked images, ${plan.protectedImages} protected, ${plan.unreferenced.length} unreferenced, ${dropped.length} past the 1-day grace.`,
    `- Light doc gates on the result: ${gates.map((gate) => `\`${gate.name}\` ${gate.status === 0 ? 'PASS' : 'FAIL'}`).join('; ')}.`,
    '',
    'The nightly job never pushes to `main` and never fails the workflow for a finding.'
  );
  const issueBody = `${bodyLines.join('\n')}\n`;

  if (DRY_RUN) {
    note(`[nightly-upkeep] dry run issue: ${issueTitle}`);
    note(`[nightly-upkeep] dry run issue first line: ${firstLine}`);
    return;
  }

  const label = run('gh', [
    'label',
    'create',
    ISSUE_LABEL,
    '--repo',
    REPO,
    '--color',
    '0e8a16',
    '--description',
    'Nightly repository upkeep report',
    '--force',
  ]);
  const labelOk = label.status === 0;
  if (!labelOk) note(`[nightly-upkeep] could not ensure label ${ISSUE_LABEL}: ${label.out.slice(-300)}`);
  const bodyFile = path.join(os.tmpdir(), `nightly-upkeep-issue-${process.pid}.md`);
  fs.writeFileSync(bodyFile, issueBody, 'utf8');
  try {
    const args = ['issue', 'create', '--repo', REPO, '--title', issueTitle, '--body-file', bodyFile];
    if (labelOk) args.push('--label', ISSUE_LABEL);
    const created = run('gh', args);
    if (created.status === 0) {
      const url = created.out.split('\n').filter(Boolean).pop() ?? created.out;
      note(`[nightly-upkeep] issue filed: ${issueTitle} — ${url}`);
    } else {
      note(`::warning::nightly upkeep could not file its issue: ${created.out.slice(-500)}`);
    }
  } finally {
    fs.rmSync(bodyFile, { force: true });
  }
}

try {
  main();
} catch (error) {
  // A crash must be reported rather than turned into a red scheduled run on main.
  const message = error instanceof Error ? error.stack ?? error.message : String(error);
  note(`[nightly-upkeep] crashed: ${message}`);
  if (!DRY_RUN) {
    const label = run('gh', ['label', 'create', ISSUE_LABEL, '--repo', REPO, '--color', '0e8a16', '--description', 'Nightly repository upkeep report', '--force']);
    const args = [
      'issue',
      'create',
      '--repo',
      REPO,
      '--title',
      `Nightly upkeep ${TODAY}: 1 finding`,
      '--body',
      `Needs a look: the nightly upkeep job failed before it could finish.\n\n\`\`\`text\n${message.slice(0, 2000)}\n\`\`\`\n`,
    ];
    if (label.status === 0) args.push('--label', ISSUE_LABEL);
    const filed = run('gh', args);
    if (filed.status === 0) note(`[nightly-upkeep] crash issue filed: ${filed.out.split('\n').filter(Boolean).pop()}`);
    else note(`::warning::nightly upkeep could not file its crash issue: ${filed.out.slice(-400)}`);
  }
} finally {
  writeSummary();
}
