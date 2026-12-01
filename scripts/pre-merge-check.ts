/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: `npm run handoff:sync` runs this for you whenever `origin/main` is ahead, so
 * the normal route is to read its report and merge. Run `npm run pre-merge:check` on its own to check
 * main without syncing. It checks out the fetched main commit in a throwaway worktree and runs every
 * gate against it, so a gate that is already red because another chat landed it red is named
 * *before* the merge instead of showing up afterwards as if your merge broke it. The tree you are
 * working in is never touched.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Read-only pre-merge gate report (`scripts/pre-merge-check.ts`). No file in the working tree is
 * written, nothing is committed or pushed; the only trace is a temporary git worktree under the OS
 * temp directory, removed on the way out (or kept by `--keep` for inspection).
 *
 * `main` moves every few minutes in this project, and a chat can land a gate-red commit (a claim
 * token that names another claim's token, an entry saved under the previous id, a prompt count that
 * no longer matches its tree). Discovering that after the merge makes it look like the merge caused
 * it, and the repair then rides along in a commit whose message is about something else. This check
 * separates the two: `origin/main`'s own gate state, measured on `origin/main`'s own tree.
 *
 *   - every gate runs in the same order `npm run verify:gates` uses, read from `package.json` so the
 *     list cannot drift from the real chain; the coverage floor is not run (it belongs to
 *     `verify:coverage`, and this check is meant to stay inside one tool call);
 *   - `node_modules` is symlinked from the working tree, so a gate cannot silently pass by finding a
 *     dependency the fetched commit no longer declares — a changed lockfile still runs against the
 *     installed tree, which `--full` disambiguation is left to `npm ci` on a real checkout. The
 *     symlink is untracked (a `.gitignore` `node_modules/` entry does not match a symlink), which
 *     `verify:agent-config` reads as uncommitted work, so the gates run with a per-process
 *     `core.excludesFile` naming it — no shared git config and no repo file is touched;
 *   - the first failing line of each red gate is quoted, because "verify:plans failed" alone does not
 *     tell a reader whether the merge would fix it.
 *
 * Exit codes: 0 `origin/main` is green, 1 `origin/main` is already red (the merge will carry it),
 * 2 the check could not be evaluated (fetch failed, no `node_modules`, worktree refused) — a skip is
 * not a pass, and the caller must not read 2 as green. `handoff:sync` runs this with `--no-fetch`
 * when a merge is pending and exits 2 itself when this exits 2.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = process.cwd();
const args = process.argv.slice(2);
const REF = ((): string => {
  const at = args.indexOf('--ref');
  return at >= 0 && args[at + 1] ? String(args[at + 1]) : 'origin/main';
})();
const NO_FETCH = args.includes('--no-fetch');
const KEEP = args.includes('--keep');

function git(argv: string[]): { status: number; output: string } {
  const result = spawnSync('git', argv, { cwd: ROOT, encoding: 'utf8' });
  return { status: result.status ?? 1, output: `${result.stdout ?? ''}${result.stderr ?? ''}` };
}

function fail(code: number, message: string): never {
  process.stdout.write(`[pre-merge] FAIL — ${message}\n`);
  process.exit(code);
}

if (!NO_FETCH) {
  const fetched = git(['fetch', '--quiet', 'origin', 'main']);
  if (fetched.status !== 0) {
    fail(2, `could not fetch origin/main, so the check would be guessing.\n${fetched.output.trim()}`);
  }
}

// A clone made from a bare fetch has no `origin/main` tracking ref, only `FETCH_HEAD`, so the
// default falls through to it rather than refusing to run in exactly the checkout that needs it.
const refs = REF === 'origin/main' ? [REF, 'FETCH_HEAD'] : [REF];
let sha = '';
let refLabel = REF;
for (const candidate of refs) {
  const resolved = git(['rev-parse', '--verify', '--quiet', `${candidate}^{commit}`]);
  if (resolved.status === 0 && resolved.output.trim()) {
    sha = resolved.output.trim();
    refLabel = candidate;
    break;
  }
}
if (!sha) {
  fail(2, `${REF} does not resolve after the fetch. Pass --ref <commit> to check one by hand.`);
}
const head = git(['rev-parse', 'HEAD']).output.trim();
const behind = Number(git(['rev-list', '--count', `HEAD..${sha}`]).output.trim() || '0');
const ahead = Number(git(['rev-list', '--count', `${sha}..HEAD`]).output.trim() || '0');
const subject = git(['log', '-1', '--format=%s', sha]).output.trim();

const modulesPath = path.join(ROOT, 'node_modules');
if (!fs.existsSync(modulesPath)) {
  fail(2, "node_modules is missing — run 'npm ci' first, or the gates cannot run against the fetched tree.");
}

const packageScripts = (
  JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')) as {
    scripts: Record<string, string>;
  }
).scripts;
const gateChain = packageScripts['verify:gates'];
if (!gateChain) {
  fail(2, 'package.json has no verify:gates chain to read the gate list from.');
}
// Each `&&` segment of the chain is one gate; flags such as `audit:docs -- --check` ride along.
const gates = gateChain
  .split('&&')
  .map((segment) => segment.trim())
  .filter((segment) => segment.startsWith('npm run '))
  .map((segment) => segment.slice('npm run '.length).trim())
  .filter((command) => !command.startsWith('verify:gates'));

const worktree = fs.mkdtempSync(path.join(os.tmpdir(), 'pre-merge-'));
let ignoreDir = '';
let removed = false;
function cleanup(): void {
  if (removed) return;
  removed = true;
  if (ignoreDir) fs.rmSync(ignoreDir, { recursive: true, force: true });
  if (KEEP) return;
  git(['worktree', 'remove', '--force', worktree]);
  git(['worktree', 'prune']);
}

try {
  const added = git(['worktree', 'add', '--detach', worktree, sha]);
  if (added.status !== 0) {
    fail(2, `could not create a worktree at ${sha}.\n${added.output.trim()}`);
  }
  fs.symlinkSync(modulesPath, path.join(worktree, 'node_modules'), 'dir');
  // The symlink is untracked and `verify:agent-config` reads an untracked file as work in progress,
  // which would report the fetched commit red for a reason the commit has nothing to do with. The
  // excludes file lives outside both the repo and the worktree, so nothing is left behind.
  ignoreDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pre-merge-ignore-'));
  const ignoreFile = path.join(ignoreDir, 'exclude');
  fs.writeFileSync(ignoreFile, 'node_modules\n');
  const gateEnv = {
    ...process.env,
    GIT_CONFIG_COUNT: '1',
    GIT_CONFIG_KEY_0: 'core.excludesFile',
    GIT_CONFIG_VALUE_0: ignoreFile,
  };

  process.stdout.write(
    `[pre-merge] checking ${refLabel} ${sha.slice(0, 7)} "${subject}" — ` +
      `${behind} commit(s) ahead of HEAD, ${ahead} local commit(s) to land\n`
  );

  const failed: { gate: string; detail: string }[] = [];
  for (const gate of gates) {
    const [command, ...rest] = gate.split(' ');
    const result = spawnSync('npm', ['run', command, ...(rest.length ? ['--', ...rest.filter((t) => t !== '--')] : [])], {
      cwd: worktree,
      encoding: 'utf8',
      env: gateEnv,
    });
    const output = `${result.stdout ?? ''}${result.stderr ?? ''}`;
    if ((result.status ?? 1) === 0) {
      process.stdout.write(`[pre-merge]   PASS ${gate}\n`);
      continue;
    }
    const detail =
      output
        .split('\n')
        .map((line) => line.trim())
        .find((line) => /FAIL|error TS|Error:|✕/.test(line)) ??
      output.split('\n').map((line) => line.trim()).filter(Boolean).pop() ??
      'no output';
    failed.push({ gate, detail });
    process.stdout.write(`[pre-merge]   FAIL ${gate}\n`);
  }

  if (failed.length === 0) {
    process.stdout.write(
      `[pre-merge] PASS — ${refLabel} is green on all ${gates.length} gate(s); anything red after the merge is this branch's.\n`
    );
    process.exitCode = 0;
  } else {
    for (const { gate, detail } of failed) {
      process.stdout.write(`[pre-merge]   ${gate}: ${detail}\n`);
    }
    process.stdout.write(
      `[pre-merge] FAIL — ${refLabel} already fails ${failed.length} of ${gates.length} gate(s): ` +
        `${failed.map((entry) => entry.gate).join(', ')}. The merge carries these in; they are not ` +
        'caused by this branch, and they still have to be repaired before anything lands.\n'
    );
    process.exitCode = 1;
  }
} finally {
  cleanup();
  if (KEEP) process.stdout.write(`[pre-merge] kept the worktree at ${worktree}\n`);
}
