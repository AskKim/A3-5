/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: `npm run handoff:sync` runs this for you whenever `origin/main` is ahead, so
 * the normal route is to read its report and merge. Run `npm run pre-merge:check` on its own to check
 * main without syncing, or `npm run pre-merge:check -- --merged` to check the tree a merge would
 * actually land (your commit and main together) — that is the tree an inherited red lives in, and the
 * one `.githooks/pre-push` checks before a push. It checks out the fetched main commit in a throwaway worktree and runs every
 * gate against it, so a gate that is already red because another chat landed it red is named
 * *before* the merge instead of showing up afterwards as if your merge broke it. A gate that dies on a
 * dependency the fetched commit declares is reported as a stale local install (exit 2), not as a red
 * main — your `node_modules` being behind a lockfile is not main's problem. The tree you are working
 * in is never touched.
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
 *   - every gate runs in the same order `npm run verify:gates` uses, read from `scripts/gates.json`
 *     (falling back to the `package.json` chain) so the list cannot drift; the coverage floor is not
 *     run (it belongs to
 *     `verify:coverage`, and this check is meant to stay inside one tool call);
 *   - `node_modules` is symlinked from the working tree, so a gate cannot silently pass by finding a
 *     dependency the fetched commit no longer declares — a changed lockfile still runs against the
 *     installed tree, which `--full` disambiguation is left to `npm ci` on a real checkout. The
 *     symlink is untracked (a `.gitignore` `node_modules/` entry does not match a symlink), which
 *     `verify:agent-config` reads as uncommitted work, so the gates run with a per-process
 *     `core.excludesFile` naming it — no shared git config and no repo file is touched;
 *   - the first failing line of each red gate is quoted, because "verify:plans failed" alone does not
 *     tell a reader whether the merge would fix it;
 *   - `--merged` also refuses **your own** commits when their renders are stale: the render pass below
 *     rebuilds them for the gates, so a render it had to change is a render the commit does not
 *     carry — the gates then pass on a tree nobody pushes. Two sibling landings on 2026-12-03 left
 *     `main` red on `verify:knowledge-base` exactly that way, so the stale paths are named and the
 *     check exits 1 with the commands that fix them. Only the tree at `HEAD` is judged this way: the
 *     fetched tip moves every few minutes here, and a render it needs is refreshed by the merge
 *     commit the pusher writes, so blaming the pusher for it would make every push a red herring;
 *   - `--require-tip <sha>` is the serialized-landing check: the gates run against the merge of `HEAD`
 *     with that tip, and when the push is about to leave the fetched tip is read again. A tip that
 *     moved means another chat landed while this tree was being verified, so the push is refused (1)
 *     with both shas named instead of landing a green run that describes a commit main no longer has.
 *     `.githooks/pre-push` passes the tip it fetched, which makes gate-run-plus-push one window.
 *   - a gate whose failure is `Cannot find module '<name>'` for a package the fetched `package.json`
 *     declares and this clone's `node_modules` does not hold is reported as `STALE`, not `FAIL`: the
 *     fetched commit is not red, the install is behind, and the run closes with exit 2 (unevaluated)
 *     naming `npm ci` instead of sending the reader to repair a tree that is fine.
 *
 * `--merged` changes what is tested, not how: the worktree is created at `HEAD` and the fetched commit
 * is merged into it there (hooks off, so nothing is regenerated), then the same gate chain runs on the
 * result. A merge conflict is a red answer (exit 1) naming the conflicted paths, because that tree
 * cannot land and the gates have nothing to test. When `HEAD` already contains the fetched commit the
 * mode degrades to a check of `HEAD`, which is exactly what a pre-push hook wants.
 *
 * Exit codes: 0 `origin/main` is green, 1 `origin/main` is already red (the merge will carry it) or
 * `--merged` produced a conflict, 2 the check could not be evaluated (fetch failed, no `node_modules`,
 * worktree refused) — a skip is not a pass, and the caller must not read 2 as green. `handoff:sync` runs this with `--no-fetch`
 * when a merge is pending and exits 2 itself when this exits 2.
 */
import { spawn, spawnSync } from 'node:child_process';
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
// The tip a caller's gates ran against. When it no longer matches the fetched tip, another chat
// landed while the gates ran, so this tree is not the tree the push would land.
const REQUIRE_TIP = ((): string | undefined => {
  const at = args.indexOf('--require-tip');
  return at >= 0 && args[at + 1] ? String(args[at + 1]) : undefined;
})();
const KEEP = args.includes('--keep');
const MERGED = args.includes('--merged');
const PARALLEL = args.includes('--parallel');

function git(argv: string[]): { status: number; output: string } {
  const result = spawnSync('git', argv, { cwd: ROOT, encoding: 'utf8' });
  return { status: result.status ?? 1, output: `${result.stdout ?? ''}${result.stderr ?? ''}` };
}

/** The tip this run started from: what `--merged` verified, and what a landing must still be on. */
const START_TIP = ((): string | undefined => {
  const resolved = git(['rev-parse', '--verify', '--quiet', 'FETCH_HEAD^{commit}']);
  return resolved.status === 0 ? resolved.output.trim() || undefined : undefined;
})();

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
const candidates = refs
  .map((ref) => {
    const resolved = git(['rev-parse', '--verify', '--quiet', `${ref}^{commit}`]);
    return resolved.status === 0 && resolved.output.trim()
      ? { ref, sha: resolved.output.trim() }
      : null;
  })
  .filter((entry): entry is { ref: string; sha: string } => entry !== null);

/**
 * A clone with no `remote.origin.fetch` refspec — this one, and every bare `git fetch` checkout —
 * writes the fetched commit to `FETCH_HEAD` and leaves the `origin/main` tracking ref where it was.
 * Reading `origin/main` first then tests a commit main may have left hundreds of commits behind, and
 * a green run on that tree is the worst answer this check can give: it approves a merge nobody ran.
 * Pick the newer of the refs that resolve, and say so when they disagree.
 */
function newer(left: { ref: string; sha: string }, right: { ref: string; sha: string }) {
  if (left.sha === right.sha) return left;
  return git(['merge-base', '--is-ancestor', left.sha, right.sha]).status === 0 ? right : left;
}

let chosen = candidates[0];
for (const candidate of candidates.slice(1)) {
  if (chosen) chosen = newer(chosen, candidate);
}
if (!chosen) {
  fail(2, `${REF} does not resolve after the fetch. Pass --ref <commit> to check one by hand.`);
}
const sha = chosen.sha;
const refLabel = chosen.ref;
if (candidates.length > 1 && new Set(candidates.map((entry) => entry.sha)).size > 1) {
  process.stdout.write(
    `[pre-merge] NOTE — ${candidates.map((entry) => `${entry.ref} ${entry.sha.slice(0, 7)}`).join(' vs ')}; ` +
      `testing ${refLabel}. A stale tracking ref means \`git fetch\` did not update it.\n`
  );
}
const head = git(['rev-parse', 'HEAD']).output.trim();
const behind = Number(git(['rev-list', '--count', `HEAD..${sha}`]).output.trim() || '0');
const ahead = Number(git(['rev-list', '--count', `${sha}..HEAD`]).output.trim() || '0');
/**
 * `--merged` tests the tree a merge produces. With no local commit there is no merge to build and the
 * fetched commit's own tree is that tree, so it is checked directly instead of staging a no-op merge.
 */
const RUN_MERGE = MERGED && ahead > 0;
const worktreeBase = RUN_MERGE ? head : sha;
const subject = git(['log', '-1', '--format=%s', sha]).output.trim();

const modulesPath = path.join(ROOT, 'node_modules');
if (!fs.existsSync(modulesPath)) {
  fail(2, "node_modules is missing — run 'npm ci' first, or the gates cannot run against the fetched tree.");
}

/**
 * Package names the fetched commit declares. Read from that commit's own `package.json`, because the
 * question this answers is exactly the difference between "main declares this dependency" and "this
 * clone has it": a missing module is only excusable as a stale install when the fetched tree asked
 * for it.
 */
function declaredPackages(file: string): Set<string> {
  const names = new Set<string>();
  const raw = JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, unknown>;
  for (const field of ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies']) {
    const block = raw[field];
    if (typeof block !== 'object' || block === null) continue;
    for (const name of Object.keys(block as Record<string, unknown>)) names.add(name);
  }
  return names;
}

/** The package a module specifier names, or `null` for a relative path, a `node:` builtin or a URL. */
function packageNameOf(specifier: string): string | null {
  if (!specifier || specifier.startsWith('.') || specifier.startsWith('/')) return null;
  if (specifier.includes(':')) return null;
  const parts = specifier.split('/');
  if (specifier.startsWith('@')) return parts.length >= 2 ? `${parts[0]}/${parts[1]}` : null;
  return parts[0] || null;
}

interface MissingModule {
  specifier: string;
  packageName: string;
}

/**
 * Every `Cannot find module|package '<specifier>'` in a gate's output, deduplicated by specifier.
 * The wording varies by resolution mode — TS2307 (`Cannot find module 'x' or its corresponding type
 * declarations`) and TS2882 (`Cannot find module or type declarations for side-effect import of
 * 'x'`) are the same fact — so only the prefix and the quoted specifier are matched.
 */
function missingModules(output: string): MissingModule[] {
  const seen = new Map<string, MissingModule>();
  for (const match of output.matchAll(/Cannot find (?:module|package)[^'"\n]*['"]([^'"]+)['"]/g)) {
    const specifier = match[1];
    const name = packageNameOf(specifier);
    if (name && !seen.has(specifier)) seen.set(specifier, { specifier, packageName: name });
  }
  return [...seen.values()];
}

function isInstalled(name: string): boolean {
  return fs.existsSync(path.join(modulesPath, ...name.split('/')));
}

const packageScripts = (
  JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')) as {
    scripts: Record<string, string>;
  }
).scripts;
/**
 * The gate list lives in `scripts/gates.json` now that `verify:gates` is the parallel runner; the old
 * `&&` chain parsing stays as a fallback for a checkout (or fixture) without the list. Each entry is
 * one gate, and flags such as `audit:docs -- --check` ride along.
 */
function gateList(): string[] {
  const listPath = path.join(ROOT, 'scripts', 'gates.json');
  if (fs.existsSync(listPath)) {
    const parsed = JSON.parse(fs.readFileSync(listPath, 'utf8')) as unknown;
    if (Array.isArray(parsed)) {
      const entries = parsed
        .filter((entry): entry is string => typeof entry === 'string')
        .map((entry) => entry.trim())
        .filter((entry) => entry !== '');
      if (entries.length > 0) return entries;
    }
  }
  const gateChain = packageScripts['verify:gates'];
  if (!gateChain) {
    fail(2, 'package.json has no verify:gates chain to read the gate list from.');
  }
  return gateChain
    .split('&&')
    .map((segment) => segment.trim())
    .filter((segment) => segment.startsWith('npm run '))
    .map((segment) => segment.slice('npm run '.length).trim())
    .filter((command) => !command.startsWith('verify:gates'));
}

const gates = gateList();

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

/** The derived documents `scripts/post-git-merge.sh` rebuilds in a real worktree. */
const RENDERED_PATHS = new Set([
  'MODULES.md',
  'EXTRACTION_INVENTORY.md',
  'KNOWLEDGE_BASE.md',
  'GEMINI.md',
  'FREEBUFF.md',
  'CLAUDE.md',
  '.github/copilot-instructions.md',
  '.cursor/rules/project.mdc',
  '.windsurfrules',
  '.clinerules',
  '.roorules',
  '.roo/rules/project.md',
  'docs/agent/AGENT_READING_MAP.md',
]);

/** Rebuild every derived document in `cwd`, so the gates judge a tree a commit could carry. */
function rebuildRenders(cwd: string, env: NodeJS.ProcessEnv): void {
  const renders: { label: string; command: string; args: string[] }[] = [
    { label: 'module list', command: 'npx', args: ['tsx', 'scripts/list-modules.ts', '--write'] },
    { label: 'inventory counts', command: 'npx', args: ['tsx', 'scripts/verify-inventory.ts', '--write'] },
    { label: 'knowledge base', command: 'npm', args: ['run', 'knowledge:write'] },
    { label: 'agent config', command: 'npm', args: ['run', '--silent', 'regen:agent-config'] },
    { label: 'rules receipt', command: 'npm', args: ['run', '--silent', 'rules:load'] },
  ];
  for (const render of renders) {
    const result = spawnSync(render.command, render.args, { cwd, encoding: 'utf8', env });
    if ((result.status ?? 1) !== 0) {
      const detail =
        `${result.stdout ?? ''}${result.stderr ?? ''}`
          .split('\n')
          .map((line) => line.trim())
          .find((line) => /FAIL|error|Error:/.test(line)) ?? 'no output';
      cleanup();
      fail(1, `the tree at ${cwd} cannot rebuild its ${render.label}: ${detail}`);
    }
  }
}

/** Rendered files the merge pass had to change: the tree a commit would carry does not hold them. */
function staleRenders(cwd: string): string[] {
  const status = spawnSync('git', ['status', '--porcelain'], { cwd, encoding: 'utf8' });
  return (status.stdout ?? '')
    .split('\n')
    .map((line) => (line.length > 3 ? line.slice(3).trim() : ''))
    .filter((file) => RENDERED_PATHS.has(file));
}

try {
  const added = git(['worktree', 'add', '--detach', worktree, worktreeBase]);
  if (added.status !== 0) {
    fail(2, `could not create a worktree at ${worktreeBase}.\n${added.output.trim()}`);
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

  if (RUN_MERGE) {
    // Judge this chat's own tree first. A render that has to change here is a render the commit
    // being pushed does not carry, and the gates below would pass anyway because this pass rebuilt
    // it — that masking is how two landings on 2026-12-03 left `main` red on `verify:knowledge-base`.
    // Judging the *merged* tree instead would blame the pusher for the fetched tip, which moves
    // every few minutes here and is refreshed by the merge commit the pusher's own hook writes.
    rebuildRenders(worktree, gateEnv);
    const staleHead = staleRenders(worktree);
    if (staleHead.length > 0) {
      cleanup();
      fail(
        1,
        `the commits being landed carry stale renders: ${staleHead.join(', ')}.\n` +
          '    The render pass rebuilt them here, so the gates would pass on a tree no commit carries.\n' +
          '    Run `npx tsx scripts/list-modules.ts --write`, `npx tsx scripts/verify-inventory.ts --write`\n' +
          '    `npm run knowledge:write` and `npm run regen:agent-config`, then commit the result before pushing.'
      );
    }
    spawnSync('git', ['reset', '--hard', 'HEAD'], { cwd: worktree, encoding: 'utf8' });
    // Hooks are off for this merge: the throwaway worktree must not run the ledger regeneration, and
    // the real merge result (attributes, merge drivers and all) is what the gates should judge.
    const merge = spawnSync(
      'git',
      ['-c', 'core.hooksPath=/dev/null', 'merge', '--no-commit', '--no-ff', '--no-edit', sha],
      { cwd: worktree, encoding: 'utf8' }
    );
    if ((merge.status ?? 1) !== 0) {
      const conflicted = (spawnSync('git', ['diff', '--name-only', '--diff-filter=U'], {
        cwd: worktree,
        encoding: 'utf8',
      }).stdout ?? '')
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
      cleanup();
      fail(
        1,
        `HEAD does not merge cleanly with ${refLabel} ${sha.slice(0, 7)}: ` +
          `${conflicted.length > 0 ? conflicted.join(', ') : `${merge.stdout ?? ''}${merge.stderr ?? ''}`.trim() || 'unknown conflict'}. ` +
          'Resolve the merge first, then re-run.'
      );
    }
    // Every derived document here is `merge=ours` or a fresh render, so a tree straight out of `git
    // merge` describes the pre-merge world: the ledgers miss the other side's entries, the knowledge
    // base misses its new modules, and the gates fail on work the merge itself never touched. The
    // hooks that would rebuild them are off in this worktree on purpose, so rebuild the renders here
    // and judge the tree a real merge commit would contain. The rules receipt is the same kind of
    // state: `verify:agent-config` compares it against the tree, and a real merge refreshes it.
    rebuildRenders(worktree, gateEnv);
    process.stdout.write(
      '[pre-merge] rebuilt the derived ledgers, module list, knowledge base and rules receipt in the merged tree\n'
    );
  }

  const target = MERGED
    ? `HEAD merged with ${refLabel} ${sha.slice(0, 7)}`
    : `${refLabel} ${sha.slice(0, 7)}`;
  process.stdout.write(
    `[pre-merge] checking ${target} "${subject}" — ` +
      `${behind} commit(s) ahead of HEAD, ${ahead} local commit(s) to land\n`
  );

  const declared = declaredPackages(path.join(worktree, 'package.json'));
  const failed: { gate: string; detail: string }[] = [];
  const stale: { gate: string; packages: string[] }[] = [];

  const runGate = (gate: string): Promise<{ gate: string; status: number; output: string }> =>
    new Promise((resolve) => {
      const [command, ...rest] = gate.split(' ');
      const npmArgs = ['run', command, ...(rest.length ? ['--', ...rest.filter((t) => t !== '--')] : [])];
      const child = spawn('npm', npmArgs, { cwd: worktree, env: gateEnv, stdio: ['ignore', 'pipe', 'pipe'] });
      let output = '';
      child.stdout.on('data', (chunk: Buffer) => {
        output += chunk.toString('utf8');
      });
      child.stderr.on('data', (chunk: Buffer) => {
        output += chunk.toString('utf8');
      });
      child.on('error', (err) => {
        resolve({ gate, status: 1, output: `${output}\nError: ${err.message}` });
      });
      child.on('close', (code) => {
        resolve({ gate, status: code ?? 1, output });
      });
    });

  const results = new Array<{ gate: string; status: number; output: string }>(gates.length);
  if (!PARALLEL) {
    for (let i = 0; i < gates.length; i++) {
      results[i] = await runGate(gates[i]);
    }
  } else {
    // Keep `lint` and `verify:engine` deterministic before fanning out the independent read-only gates.
    const DETERMINISTIC = new Set(['lint', 'verify:engine']);
    const detIndices: number[] = [];
    const poolIndices: number[] = [];
    for (let i = 0; i < gates.length; i++) {
      if (DETERMINISTIC.has(gates[i])) detIndices.push(i);
      else poolIndices.push(i);
    }
    await Promise.all(
      detIndices.map(async (i) => {
        results[i] = await runGate(gates[i]);
      })
    );
    let cursor = 0;
    const workerCount = Math.min(4, Math.max(1, poolIndices.length));
    await Promise.all(
      Array.from({ length: workerCount }, async () => {
        while (cursor < poolIndices.length) {
          const idx = poolIndices[cursor++];
          results[idx] = await runGate(gates[idx]);
        }
      })
    );
  }

  for (const { gate, status, output } of results) {
    if (status === 0) {
      process.stdout.write(`[pre-merge]   PASS ${gate}\n`);
      continue;
    }
    // A dependency that landed on main but was never installed here fails every gate that touches it
    // with the same `Cannot find module`. Reading that as "main is red" is wrong on both counts: the
    // fetched commit is fine and the repair is a local `npm ci`. Only a failure that is entirely
    // explained by declared-but-uninstalled packages is downgraded — anything else stays a real FAIL.
    const missing = missingModules(output);
    const stalePackages = [
      ...new Set(
        missing
          .filter((entry) => declared.has(entry.packageName) && !isInstalled(entry.packageName))
          .map((entry) => entry.packageName)
      ),
    ];
    const unexplained = missing.filter((entry) => !stalePackages.includes(entry.packageName));
    const firstFailure =
      output
        .split('\n')
        .map((line) => line.trim())
        .find((line) => /FAIL|error TS|Error:|✕/.test(line)) ?? '';
    if (stalePackages.length > 0 && unexplained.length === 0 && /Cannot find (?:module|package)/.test(firstFailure)) {
      stale.push({ gate, packages: stalePackages });
      process.stdout.write(
        `[pre-merge]   STALE ${gate} — ${stalePackages.join(', ')} declared by ${refLabel}, not installed in this clone\n`
      );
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

  const staleOnly = [...new Set(stale.flatMap((entry) => entry.packages))];
  if (stale.length > 0) {
    for (const { gate, detail } of failed) {
      process.stdout.write(`[pre-merge]   ${gate}: ${detail}\n`);
    }
    process.stdout.write(
      `[pre-merge] FAIL — could not evaluate ${refLabel} against this clone: ${staleOnly.join(', ')} ` +
        `${staleOnly.length === 1 ? 'is' : 'are'} declared by ${refLabel} (${sha.slice(0, 7)}) but missing from this clone's ` +
        `node_modules, so ${stale.map((entry) => entry.gate).join(', ')} never ran its real check. That is a stale local ` +
        'install, not a red main: run `npm ci` (or `npm install`) and re-run before merging. ' +
        (failed.length > 0
          ? `${failed.length} other gate(s) failed for real and are listed above (${failed.map((entry) => entry.gate).join(', ')}). `
          : '') +
        'Exit 2 means unevaluated — it is never a green run.\n'
    );
    process.exitCode = 2;
  } else if (failed.length === 0) {
    process.stdout.write(
      `[pre-merge] PASS — ${target} is green on all ${gates.length} gate(s); anything red after the merge is this branch's.\n`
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
  // Re-fetch last, after the gates: a tip that moved while they ran means the tree they verified is
  // not the tree this push would land, which is why the hook passes `--require-tip`.
  // `--merged` is the pre-push path, so the window is its default: a caller that did not pin a tip
  // gets the one it fetched, and a push that skips the local hook still cannot land a stale merge.
  const pinnedTip = REQUIRE_TIP ?? (MERGED ? START_TIP : undefined);
  if (process.exitCode === 0 && pinnedTip !== undefined) {
    const refetched = git(['fetch', '--quiet', 'origin', 'main']);
    if (refetched.status !== 0) {
      process.stdout.write(
        '[pre-merge] WARN — origin/main could not be re-read after the gates, so the landing window was not checked (a skip is not a pass).\n'
      );
      process.exitCode = 2;
    } else {
      const tip = git(['rev-parse', '--verify', '--quiet', 'FETCH_HEAD^{commit}']).output.trim();
      if (tip !== pinnedTip) {
        process.stdout.write(
          `[pre-merge] FAIL — origin/main moved while these gates ran (${pinnedTip.slice(0, 7)} → ${tip.slice(0, 7)}): another chat landed, so this tree is not the tree the push would land. Merge the new tip, re-run, and push again.\n`
        );
        process.exitCode = 1;
      }
    }
  }
} finally {
  cleanup();
  if (KEEP) process.stdout.write(`[pre-merge] kept the worktree at ${worktree}\n`);
}
