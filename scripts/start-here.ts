/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: `npm run start:here` is the first command a new teammate runs. It prints where
 * this checkout is, what the queue holds, what only the owner can answer, whether the gates pass, the
 * coverage floors and the install ceilings — and it reads every line from a file in this repo, so the
 * report cannot drift from the tree it describes. It changes nothing.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The reader half. Each source is opened with `required()`, so a missing file stops the command with
 * its path instead of printing a zero. The parsing lives in `scripts/lib/start-here.ts` and is tested
 * by `src/app/__tests__/startHere.test.ts`; the claim arithmetic is the same `src/domain/planClaims.ts`
 * module `plan-claim.ts` uses.
 *
 * Sources: `docs/agent/rules/AGENT_READING_MAP.md`, git refs, `docs/plans/*.yaml` and
 * `docs/plans/claims/*.json`, `src/domain/humanAttentionRegister.ts`, `scripts/gates.json`,
 * `vitest.config.ts`, `scripts/chunk-budget.json`, and `dist/sw.js` to say whether a build exists.
 * `--no-gates` skips the gate run and prints that it did; nothing else takes a flag.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { HUMAN_REGISTER_OPEN_ITEMS } from '../src/domain/humanAttentionRegister';
import { NO_PLANS_NOTE, findPlansRoot, plansClaimsDir } from './lib/plans-root';
import {
  parseCoverageFloors,
  parseGates,
  parseInstall,
  parseReadingOrder,
  planFacts,
  renderStartHere,
  sumOwnerRows,
  sumPlans,
  type GateState,
} from './lib/start-here';

const ROOT = path.resolve(import.meta.dirname, '..');
const plansRoot = findPlansRoot(ROOT);
const CLAIMS_DIR = plansClaimsDir(ROOT);
const PLAN_FILE = /^(?:workorder|handoff|plan)(?:-[^/]*)?\.yaml$/;

function fail(message: string): never {
  process.stderr.write(`[start:here] FAIL — ${message}\n`);
  process.exit(2);
}

function read(relPath: string): string {
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) fail(`${relPath} is missing — this command reads it instead of guessing`);
  return fs.readFileSync(full, 'utf8');
}

function git(args: string[], fallback?: string): string {
  try {
    return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim();
  } catch {
    // Silent on purpose: a missing ref is either the fallback the caller asked for (an absent
    // `origin/main` is printed as such) or a broken checkout, which `fail` names and exits on.
    if (fallback !== undefined) return fallback;
    return fail(`git ${args.join(' ')} failed — this command needs a git checkout`);
  }
}

function measureGates(count: number): GateState {
  if (process.argv.includes('--no-gates')) {
    return { count, outcome: 'not run', detail: '--no-gates; run `npm run verify:gates` yourself' };
  }
  const run = spawnSync('npm', ['run', '-s', 'verify:gates'], { cwd: ROOT, encoding: 'utf8' });
  const output = `${run.stdout ?? ''}${run.stderr ?? ''}`;
  if (run.status === 0) return { count, outcome: 'PASS', detail: 'every gate in this half is green' };
  const failing = /\[verify:gates\] FAIL (\S+)/.exec(output)?.[1];
  return { count, outcome: 'FAIL', detail: failing ? `${failing} failed` : `exit ${run.status}` };
}

function main(): void {
  const now = Date.now();
  const reading = parseReadingOrder(read('docs/agent/rules/AGENT_READING_MAP.md'));
  const gates = parseGates(JSON.parse(read('scripts/gates.json')) as unknown);
  const install = {
    ...parseInstall(JSON.parse(read('scripts/chunk-budget.json')) as unknown),
    build: fs.existsSync(path.join(ROOT, 'dist/sw.js')) ? ('present' as const) : ('missing' as const),
  };

  const planFiles = plansRoot
    ? fs.readdirSync(plansRoot.root).filter((file) => PLAN_FILE.test(file))
    : [];
  if (!plansRoot) process.stderr.write(`[start:here] SKIP plans — ${NO_PLANS_NOTE}.\n`);
  const plans = planFiles.map((file) =>
    planFacts(fs.readFileSync(path.join(plansRoot!.root, file), 'utf8'))
  );
  const claims = fs.existsSync(CLAIMS_DIR)
    ? fs
        .readdirSync(CLAIMS_DIR)
        .filter((file) => file.endsWith('.json'))
        .map((file) => ({
          plan: file.replace(/\.json$/, ''),
          raw: JSON.parse(fs.readFileSync(path.join(CLAIMS_DIR, file), 'utf8')) as unknown,
        }))
    : [];

  const report = fs.existsSync(path.join(ROOT, 'coverage/vitest-report.json'))
    ? 'coverage/vitest-report.json present'
    : null;

  process.stdout.write(
    `${renderStartHere({
      reading,
      repo: {
        branch: git(['rev-parse', '--abbrev-ref', 'HEAD']),
        head: git(['rev-parse', '--short', 'HEAD']),
        mainTip: git(['rev-parse', '--short', 'origin/main'], 'no origin/main ref — run git fetch'),
        dirty: git(['status', '--porcelain']).split('\n').filter(Boolean).length,
      },
      plans: sumPlans(plans, claims, now),
      plansLabel: plansRoot?.relative ?? 'skipped — no plans folder',
      owner: sumOwnerRows([...HUMAN_REGISTER_OPEN_ITEMS]),
      gates: measureGates(gates.length),
      coverage: { areas: parseCoverageFloors(read('vitest.config.ts')), lastRun: report },
      install,
    })}\n`
  );
}

main();
