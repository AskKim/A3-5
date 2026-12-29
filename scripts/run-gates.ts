#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: `npm run verify:gates` runs every static gate from one list, in parallel.
 * A list written as a single `&&` chain can only run one gate at a time, so thirty-four gates that
 * each read the repo and exit cost a serial minute where four workers cost a fraction of it. This
 * runner reads the same list from `scripts/gates.json`, starts the three gates the rest is read
 * against first (the typecheck, the engine typecheck and the landing-merge check), then
 * runs everything else through four workers. Results are printed in list order, so a failure reads
 * where the gate sits in the chain instead of where its process happened to finish.
 *
 * It does not run the coverage floor, and it says so: `verify:coverage` is the other half of
 * `npm run verify`, and a green gates half is never a full verification.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Parallel `verify:gates` runner. `package.json#scripts["verify:gates"]` is `tsx scripts/run-gates.ts`
 * and `scripts/gates.json` is the one list every other reader expands:
 *   - `scripts/pre-merge-check.ts`, `scripts/verify-sweep-parity.ts` and `scripts/knowledge-base.ts`
 *     read `scripts/gates.json` when it exists and keep their older chain parsing as a fallback, so a
 *     fixture without the file behaves exactly as it did;
 *   - adding a gate is one entry in `scripts/gates.json`, not an edit to a shell chain only one
 *     process can walk.
 *
 * Execution order is not report order: wave 1 (`lint`, `verify:engine`, `verify:landing-merge`)
 * runs concurrently first, and wave 2 is a bounded four-worker pool over the remaining entries. Exit
 * 0 only when every gate exited 0; a failing gate prints `[verify:gates] FAIL <entry>` with its own
 * output and the run exits 1, so a red half can never be read as green.
 */

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { availableParallelism } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildNodeCliCommand, buildNpmCommand } from './lib/processCommand';

interface GateResult {
  entry: string;
  status: number;
  output: string;
}

/** Failing-gate output keeps at most this many lines from the head and tail of its log. */
const FAIL_OUTPUT_HEAD_LINES = 40;
const FAIL_OUTPUT_TAIL_LINES = 20;

const ROOT = process.cwd();
const LIST_PATH = path.join(ROOT, 'scripts', 'gates.json');
/** Gates the rest are read against: types, the engine-in-isolation types, and the merge history. */
const WAVE_ONE = new Set(['lint', 'verify:engine', 'verify:landing-merge']);
/** Gates that run full Vite production builds; skipped only when `--skip-build` defers them to the caller. */
const BUILD_GATES = new Set(['verify:audit-budget', 'verify:syntax-floor']);
/** Code/type/extraction gates skipped only when `--docs-only` is passed for strictly non-bundled doc diffs. */
const CODE_ONLY_GATES = new Set(['lint', 'verify:engine', 'verify:extraction']);
const WORKERS = Math.min(8, Math.max(4, Number(process.env.GATES_WORKERS) || availableParallelism()));
const COVERAGE_NOTICE =
  '\n[verify:gates] PASS — every gate in this half is green.\n' +
  '[verify:gates] Coverage floor NOT run by this command: this half alone is not a full verification; ' +
  'the verify script runs it next, or run verify:coverage on its own.\n';

/** Split one list entry into the npm script and the arguments it passes through. */
function parseEntry(entry: string): { command: string; extra: string[] } {
  const [command, ...rest] = entry.trim().split(/\s+/);
  return { command, extra: rest.filter((token) => token !== '--') };
}

/** The gate list, or `null` after printing why it cannot be read: an empty list is not a green run. */
function readGates(): string[] | null {
  if (!fs.existsSync(LIST_PATH)) {
    process.stdout.write(
      '[verify:gates] FAIL — scripts/gates.json is missing, so this run would verify nothing.\n'
    );
    return null;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(LIST_PATH, 'utf8'));
  } catch (error) {
    // A malformed list must stop the run rather than silently verifying an unknown subset.
    process.stdout.write(`[verify:gates] FAIL — scripts/gates.json is not valid JSON: ${String(error)}\n`);
    return null;
  }
  if (!Array.isArray(parsed) || parsed.length === 0) {
    process.stdout.write('[verify:gates] FAIL — scripts/gates.json holds no gate entries.\n');
    return null;
  }
  const entries: string[] = [];
  for (const entry of parsed) {
    if (typeof entry !== 'string' || entry.trim() === '') {
      process.stdout.write('[verify:gates] FAIL — scripts/gates.json holds a non-string or empty entry.\n');
      return null;
    }
    entries.push(entry.trim());
  }
  return entries;
}

interface GateCommand {
  command: string;
  args: string[];
  shell: boolean;
}

/**
 * The command and invocation options for one gate. Windows cannot start the `npm` shim without a
 * shell: `npm` is `npm.cmd`, and Node refuses a direct `.cmd` spawn. POSIX keeps no shell so every
 * argument stays its own argv token.
 */
export function buildGateCommand(
  entry: string,
  platform: NodeJS.Platform = process.platform
): GateCommand {
  const { command, extra } = parseEntry(entry);
  const args = ['run', '--silent', command, ...(extra.length > 0 ? ['--', ...extra] : [])];
  return buildNpmCommand(args, platform);
}

export function buildDirectGateCommand(
  entry: string,
  packageScripts: Readonly<Record<string, string>>,
  root: string = ROOT,
  platform: NodeJS.Platform = process.platform
): GateCommand {
  const { command, extra } = parseEntry(entry);
  const scriptBody = packageScripts[command];
  if (
    typeof scriptBody === 'string' &&
    scriptBody.startsWith('tsx ') &&
    !/[|&;<>()$`\\"]/.test(scriptBody)
  ) {
    const scriptArgs = scriptBody.slice(4).trim().split(/\s+/).filter(Boolean);
    try {
      return buildNodeCliCommand(root, 'tsx', 'tsx', [...scriptArgs, ...extra]);
    } catch {
      // Fall back to npm when tsx's package bin cannot be resolved (e.g. synthetic fixtures).
    }
  }
  return buildGateCommand(entry, platform);
}

function readPackageScripts(root: string): Record<string, string> {
  try {
    const raw = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')) as {
      scripts?: Record<string, string>;
    };
    return raw.scripts ?? {};
  } catch {
    return {};
  }
}

/** Run one gate directly via node+tsx when possible, else through npm, collecting stdout and stderr. */
function runGate(entry: string, packageScripts: Readonly<Record<string, string>>): Promise<GateResult> {
  const { command, args, shell } = buildDirectGateCommand(entry, packageScripts);
  return new Promise((resolve) => {
    const child = spawn(command, args, {
      cwd: ROOT,
      env: process.env,
      shell,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let output = '';
    child.stdout.on('data', (chunk: Buffer) => {
      output += chunk.toString('utf8');
    });
    child.stderr.on('data', (chunk: Buffer) => {
      output += chunk.toString('utf8');
    });
    child.on('error', (error) => {
      resolve({ entry, status: 1, output: `${output}\nError: ${error.message}` });
    });
    child.on('close', (code) => {
      resolve({ entry, status: code ?? 1, output });
    });
  });
}

async function main(): Promise<void> {
  const allGates = readGates();
  if (allGates === null) {
    process.exitCode = 1;
    return;
  }

  const skipBuild = process.argv.includes('--skip-build');
  const docsOnly = process.argv.includes('--docs-only');
  const skipExtraction = process.argv.includes('--skip-extraction');
  const skipped = [
    ...(skipBuild ? allGates.filter((entry) => BUILD_GATES.has(parseEntry(entry).command)) : []),
    ...(docsOnly ? allGates.filter((entry) => CODE_ONLY_GATES.has(parseEntry(entry).command)) : []),
    ...(skipExtraction && !docsOnly
      ? allGates.filter((entry) => parseEntry(entry).command === 'verify:extraction')
      : []),
  ];
  const skippedSet = new Set(skipped);
  const gates = skippedSet.size > 0 ? allGates.filter((entry) => !skippedSet.has(entry)) : allGates;

  const packageScripts = readPackageScripts(ROOT);
  const results = new Map<string, GateResult>();
  const first = gates.filter((entry) => WAVE_ONE.has(parseEntry(entry).command));
  const rest = gates.filter((entry) => !first.includes(entry));
  const orderedQueue = [...first, ...rest];

  let cursor = 0;
  const workerCount = Math.min(WORKERS, Math.max(1, orderedQueue.length));
  await Promise.all(
    Array.from({ length: workerCount }, async () => {
      while (cursor < orderedQueue.length) {
        const entry = orderedQueue[cursor];
        cursor += 1;
        results.set(entry, await runGate(entry, packageScripts));
      }
    })
  );

  const failed: GateResult[] = [];
  for (const entry of gates) {
    const result = results.get(entry);
    if (result === undefined) {
      failed.push({ entry, status: 1, output: 'the gate never reported a result' });
      continue;
    }
    if (result.status !== 0) failed.push(result);
  }

  if (failed.length === 0) {
    if (skipped.length > 0) {
      process.stdout.write(
        `[verify:gates] Skipping build gate(s) (--skip-build): ${skipped.join(', ')} (deferred to caller).\n`
      );
    }
    process.stdout.write(COVERAGE_NOTICE);
    return;
  }

  for (const result of failed) {
    process.stdout.write(`[verify:gates] FAIL ${result.entry}\n`);
    const output = result.output.trimEnd();
    if (output !== '') {
      const lines = output.split('\n');
      const maxLines = FAIL_OUTPUT_HEAD_LINES + FAIL_OUTPUT_TAIL_LINES;
      if (lines.length <= maxLines) {
        process.stdout.write(`${output}\n`);
      } else {
        const omitted = lines.length - maxLines;
        process.stdout.write(`${lines.slice(0, FAIL_OUTPUT_HEAD_LINES).join('\n')}\n`);
        process.stdout.write(
          `[verify:gates] ... ${omitted} line(s) omitted; run \`npm run ${result.entry}\` alone for the full log ...\n`
        );
        process.stdout.write(`${lines.slice(-FAIL_OUTPUT_TAIL_LINES).join('\n')}\n`);
      }
    }
  }
  process.stdout.write(
    `[verify:gates] FAIL — ${failed.length} of ${gates.length} gate(s) are red: ` +
      `${failed.map((result) => parseEntry(result.entry).command).join(', ')}. ` +
      'The coverage floor was not run, because this half never reached it.\n'
  );
  process.exitCode = 1;
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  void main();
}
