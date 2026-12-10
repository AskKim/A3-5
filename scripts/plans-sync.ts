/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: run `npm run plans:sync` when you start a plan and again after each
 * top-level block of it. It tells you the two things that cost this project the most wasted work:
 * whether `origin/main` has moved past your branch (someone else already changed the code you are
 * about to touch), and whether you are carrying commits that never landed (another chat will solve
 * the same thing from scratch because it cannot see them). `origin/main` is gate-green because only
 * the Merge Train advances it and it runs `verify:gates` on every merged tree, so the expensive
 * `pre-merge:check` report is opt-in: pass `--check-main` when you want it on the commit you are
 * about to merge.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Read-only sync report (`scripts/plans-sync.ts`). No file is written, nothing is pushed.
 *
 *   - `behind` (`HEAD..origin/main`) is a FAILURE: merge `origin/main` before the next block, or the
 *     block is written against a tree main no longer has. The comparison uses the commit this run's
 *     own `fetch` just wrote to `FETCH_HEAD`, because a clone with no tracking ref (or a stale one)
 *     otherwise reports "0 new" while the push is rejected.
 *   - `ahead` (`origin/main..HEAD`) is a FAILURE at the start of a plan and at every block boundary, the
 *     same check in both places: unlanded commits are invisible to every other chat, so `AGENTS.md`
 *     §8 makes landing them the first step rather than the last. `--allow-unlanded` is the one
 *     exception, for a mid-block look, and it says so in the output.
 *   - a live plan claim whose `baseSha` is no longer an ancestor of `origin/main` is reported as a
 *     stale claim — that plan was measured against a tree main has moved past.
 *   - with `--check-main` and a merge pending, `pre-merge:check` runs on the fetched commit, with
 *     `--no-fetch` because this run already fetched. Its exit 2 is this script's exit 2: a gate run
 *     that could not be evaluated never prints as green. Without the flag the Merge Train's own
 *     merged-tree run is what covers that commit, and this check costs one fetch.
 *
 * `npm run plans:claim -- claim` runs the same `behind` check and refuses a claim on a stale tree.
 * Exit codes: 0 green, 1 sync needed, 2 origin unreachable or the pre-merge gate run could not be
 * evaluated (a skip is not a pass).
 */
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { parsePlanClaim } from '../src/domain/planClaims';

const PLANS_DIR = path.join(process.cwd(), 'docs/plans');
const CLAIMS_DIR = path.join(PLANS_DIR, 'claims');
const BASE_REF = 'origin/main';

const args = process.argv.slice(2);
/** `--strict` is accepted as a no-op: strict is the default now, and old scripts pass the flag. */
const ALLOW_UNLANDED = args.includes('--allow-unlanded');
/** Opt-in: run the full `pre-merge:check` gate chain on the commit this sync would merge. */
const CHECK_MAIN = args.includes('--check-main');

function git(argv: string[]): string {
  return execFileSync('git', argv, { encoding: 'utf8' }).trim();
}

function tryGit(argv: string[]): string | undefined {
  try {
    return git(argv);
  } catch {
    // Capability probe: missing ref or non-git environment returns undefined.
    return undefined;
  }
}

function count(range: string): number {
  const raw = tryGit(['rev-list', '--count', range]);
  return raw === undefined ? 0 : Number.parseInt(raw, 10);
}

/**
 * Runs `pre-merge:check` against the commit this sync would merge. `--no-fetch` reuses the fetch
 * above, and `--ref origin/main` keeps the checker's `FETCH_HEAD` fallback for a clone with no
 * tracking ref. Output is captured: a green run becomes one line, a red one its failing gates.
 */
function preMergeReport(mainSha: string): { status: number; output: string } {
  const result = spawnSync('npm', ['run', 'pre-merge:check', '--', '--no-fetch', '--ref', mainSha], {
    cwd: process.cwd(),
    encoding: 'utf8',
  });
  return { status: result.status ?? 1, output: `${result.stdout ?? ''}${result.stderr ?? ''}` };
}

const branch = tryGit(['rev-parse', '--abbrev-ref', 'HEAD']) ?? 'detached';
const fetched = tryGit(['fetch', '--quiet', 'origin', 'main']) !== undefined;
if (!fetched) {
  console.error(
    `[plans:sync] FAIL — cannot reach ${BASE_REF}; a skipped sync check is not a green one. Re-run with network access before the next block.`
  );
  process.exit(2);
}

// `git fetch origin main` writes the fetched commit to `FETCH_HEAD` whether or not this clone keeps
// a tracking ref, and it is the same fetch the pre-merge check reuses. Reading `origin/main` here
// instead let a stale ref report "0 new" on the very tree a push just rejected.
const mainSha = tryGit(['rev-parse', '--verify', '--quiet', 'FETCH_HEAD^{commit}']);
if (mainSha === undefined || mainSha.length === 0) {
  console.error(
    `[plans:sync] FAIL — cannot resolve the fetched ${BASE_REF} commit; a skipped sync check is not a green one.`
  );
  process.exit(2);
}

const head = git(['rev-parse', '--short', 'HEAD']);
const base = mainSha.slice(0, 7);
const behind = count(`HEAD..${mainSha}`);
const ahead = count(`${mainSha}..HEAD`);
const dirty = (tryGit(['status', '--porcelain']) ?? '')
  .split('\n')
  .filter((line) => line.trim().length > 0).length;

const problems: string[] = [];
const warnings: string[] = [];

if (behind > 0) {
  const sample = git(['log', '--oneline', `HEAD..${mainSha}`])
    .split('\n')
    .slice(0, 3)
    .join('; ');
  problems.push(
    `${BASE_REF} is ${behind} commit(s) past this branch (${sample}) — merge it in before the next block, or the block is written against a tree main no longer has`
  );
}
if (ahead > 0) {
  const sample = git(['log', '--oneline', `${mainSha}..HEAD`])
    .split('\n')
    .slice(0, 5)
    .join('; ');
  const message = `${ahead} unlanded commit(s) on ${branch} (${sample}) — other chats cannot see them and will solve the same work again`;
  if (ALLOW_UNLANDED) {
    warnings.push(`${message}; mid-block look (--allow-unlanded), land them before this block closes`);
  } else {
    problems.push(`${message}; land them now (AGENTS.md §8)`);
  }
}

interface ClaimLine {
  plan: string;
  label: string;
  baseBehind: number;
}
const claims: ClaimLine[] = [];
if (fs.existsSync(CLAIMS_DIR)) {
  for (const file of fs.readdirSync(CLAIMS_DIR).filter((name) => name.endsWith('.json')).sort()) {
    const plan = file.replace(/\.json$/, '');
    let raw: unknown;
    try {
      raw = JSON.parse(fs.readFileSync(path.join(CLAIMS_DIR, file), 'utf8'));
    } catch {
      // Reported via warnings array for malformed claim JSON.
      warnings.push(`claims/${file} is not valid JSON — fix or delete it (verify:plans fails on it)`);
      continue;
    }
    const claim = parsePlanClaim(raw, plan);
    if (typeof claim === 'string') {
      warnings.push(`claims/${file}: ${claim}`);
      continue;
    }
    const baseSha = claim.baseSha;
    if (!baseSha) continue;
    const known = tryGit(['cat-file', '-e', `${baseSha}^{commit}`]) !== undefined;
    if (!known) {
      claims.push({ plan, label: claim.label, baseBehind: 0 });
      continue;
    }
    const baseBehind = count(`${baseSha}..${mainSha}`);
    claims.push({ plan, label: claim.label, baseBehind });
    if (baseBehind > 0) {
      warnings.push(
        `claim ${plan} (${claim.label}) was taken on ${baseSha.slice(0, 7)}, ${baseBehind} commit(s) behind ${BASE_REF} — its measurements no longer describe main`
      );
    }
  }
}

// The Merge Train already ran the gates on every tree that reached `main`, so the full gate chain
// here is opt-in: `--check-main` asks for it, and with nothing to merge there is no fetched tree to
// question and nothing is spawned.
let preMergeNote = '';
if (behind > 0 && CHECK_MAIN) {
  const preMerge = preMergeReport(mainSha);
  const rawLines = preMerge.output.split('\n').map((line) => line.replace(/\r$/, ''));
  const lines = rawLines.map((line) => line.trim());
  if (preMerge.status !== 0 && preMerge.status !== 1) {
    console.error(
      `[plans:sync] FAIL — pre-merge:check could not evaluate ${BASE_REF} (exit ${preMerge.status}), and an unevaluated gate run is not a green one:`
    );
    for (const line of lines.filter((line) => line.startsWith('[pre-merge]'))) {
      console.error(`  ${line.slice('[pre-merge]'.length).trim()}`);
    }
    console.error(
      '  - Fix the reason above (fetch, node_modules, worktree) and re-run before merging; merging blind is what this step exists to prevent.'
    );
    process.exit(2);
  }
  if (preMerge.status === 1) {
    const details = rawLines
      .map((line) => /^\[pre-merge\] {3}(.+?): (.+)$/.exec(line))
      .filter((match): match is RegExpExecArray => match !== null)
      .map((match) => `${match[1]}: ${match[2]}`);
    for (const detail of details) {
      warnings.push(`pre-merge: ${BASE_REF} already fails ${detail}`);
    }
    warnings.push(
      `pre-merge: ${BASE_REF} is red before the merge — those gates are inherited, not caused by this branch, and their repair belongs in the merge commit itself`
    );
    preMergeNote = `; pre-merge: ${BASE_REF} already red, repair carried by the merge`;
  } else {
    const green = /green on all (\d+) gate\(s\)/.exec(preMerge.output);
    const total = green ? green[1] : 'every';
    preMergeNote = `; pre-merge: ${BASE_REF} green on all ${total} gate(s)`;
    console.log(
      `[plans:sync] pre-merge: ${BASE_REF} green on all ${total} gate(s) — anything red after the merge is this branch's.`
    );
  }
}

for (const warning of warnings) console.log(`[plans:sync] WARN — ${warning}`);
if (problems.length > 0) {
  console.error(`[plans:sync] FAIL — ${problems.length} sync problem(s):`);
  for (const problem of problems) console.error(`  - ${problem}`);
  console.error(
    '  - Fix: `git fetch origin main && git merge origin/main`, run the gates, land the green tree, then re-run this check.'
  );
  process.exit(1);
}

const claimed = claims.length;
const stale = claims.filter((claim) => claim.baseBehind > 0).length;
console.log(
  `[plans:sync] PASS — ${branch} at ${head} (${base} has ${ahead} unlanded, ${behind} new, ${dirty} uncommitted file(s)); ${claimed} live claim(s), ${stale} stale${preMergeNote}.`
);
