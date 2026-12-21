/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Makes sure the tests you run locally and the tests CI runs are the same list.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Sweep/CI parity gate.
 *
 * `package.json`'s `verify` chain and `.github/workflows/ci.yml` are two hand-maintained lists of the
 * same gates. Nothing compared them, so they drifted in opposite directions: the chain ran the suite
 * twice (`npm test` beside `verify:coverage`) while CI ran it once, and two gates added to the chain
 * (`verify:versions`, `verify:facades`) never reached CI at all — green locally, unenforced on every
 * pull request.
 *
 * `checkSweepParity(root)` is the whole gate as a pure function of a directory: it returns the
 * problems it found and the pass summary, and never writes, exits or reads `process.cwd()`. The CLI
 * block at the bottom is the only caller that prints and sets an exit code, so the suite checks the
 * real gate against a throwaway fixture in this process instead of starting a child Node for each
 * case.
 *
 * The gate parses both lists as command lists rather than pinning strings, so a renamed step keeps
 * working and a comment cannot satisfy a check. A chain step that is itself only `npm run` calls is
 * a wrapper (`verify` is `verify:gates` beside `verify:coverage` so each half fits a shell timeout)
 * and is expanded to the gates it stands for, so the comparison stays against real gates:
 *   1. a repeated gate inside the `verify` chain;
 *   2. a bare suite run (`npm test`) anywhere — the coverage gate already runs every test file once;
 *   3. a chain gate CI never runs;
 *   4. a gate CI runs that the chain does not, unless it is declared build-only below;
 *   5. a build-only declaration that no longer matches anything in CI;
 *   6. a bare `npm test` command in the full-sweep table, where it would run the suite a second time
 *      beside the aggregate step;
 *   7. a gate CI runs that the full-sweep table never names — the aggregate row covers the `verify`
 *      chain, but a build-only gate has no aggregate, so it needs its own step;
 *   8. a gate the full-sweep table promises that CI never runs;
 *   9. a shipping workflow that hand-picks gates instead of running the aggregate — `release.yml`
 *      and `build-android-apk.yml` must run `npm run verify:gates`, and must not run a chain gate on
 *      its own beside it. `release.yml` shipped with five hand-picked gates and `build-android-apk.yml`
 *      with eight, so each silently stopped covering every gate added after that day (`build` and the
 *      two dist-reading gates stay exempt: they have to run on the packaged build).
 *
 * Leg 10 validates workflow shape, not gate lists: a step with no `run:` or `uses:` makes the whole
 * file invalid to GitHub, so the run shows zero jobs and no gate in it executes. A merge that left a
 * duplicated `- name:` header did exactly that to `ci.yml` on 2026-12-03 while every local gate stayed
 * green, because nothing parsed the steps.
 *
 * Legs 6–8 read the table row by row and count only a backticked `npm run` in the **command cell**. An
 * earlier version scanned the whole section for the command text, so prose satisfied it: a sentence
 * warning against `npm test`, or a step label naming a gate, read as a step that runs it. A mention is
 * not a step, so only the command column is evidence.
 *
 * Build-only gates are legitimate: they read `dist/`, which only exists after the build step, so they
 * cannot live inside `verify` (AGENTS.md §5.3). Anything else must be in both lists.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Gates CI may run without them being in `verify`, each because it needs the built output. */
const BUILD_ONLY: Readonly<Record<string, string>> = {
  build: 'produces dist/, which the gates below read',
  'verify:chunks': 'reads the built bundle graph from dist/',
  'verify:hidden-boot': 'reads the boot closure of the built bundle in dist/',
  'verify:hidden-omission': 'reads the built module graph from dist/',
  'verify:reflow-browser': 'drives a browser against the built app in dist/',
  'verify:site-identity': 'runs against a subpath build, never the root tree',
  'verify:indexability': 'reads the emitted pages, sitemap and worker from dist/',
  'verify:bundle-budget': 'builds both tree directions itself, which only a build step can do',
};

/**
 * The full-sweep table in `docs/agent/rules/FULL_SWEEP_RUNBOOK.md` is the third list: earlier it named eight of the chain's gates as
 * if that were all of them and never named `verify:hidden-omission`, so a sweep skipped a gate CI runs.
 * Comparing it here is what stops the table going stale the next time a gate is added.
 */
const SWEEP_DOC = 'docs/agent/rules/FULL_SWEEP_RUNBOOK.md';

/** Gates the sweep runs that CI deliberately does not, each because another workflow owns it. */
const SWEEP_ONLY: Readonly<Record<string, string>> = {
  'preflight:lint': 'gated by preflight.yml, not ci.yml',
};

/**
 * Chain gates CI deliberately does not run, each because another path owns them. `verify:agent-index`
 * protects docs-only landings (a new state or findings page with no `docs/agent/README.md` row), and
 * `ci.yml` skips its verify job on a docs-only diff; every landing runs it through the Merge Train's
 * `verify:gates` instead, which is the path that must fail on a missing row.
 */
const MERGE_TRAIN_ONLY: Readonly<Record<string, string>> = {
  'verify:agent-index':
    'gated by the Merge Train verify:gates on every landing; ci.yml skips docs-only diffs, where this gate matters',
  'verify:workflows-catalog':
    'gated by the Merge Train verify:gates on every landing; ci.yml runs the drift test in verify:coverage only when the diff is not docs-only',
};

/**
 * The shipping workflows are the fourth and fifth lists, and they are the ones that put something in
 * someone's hands. `release.yml` ran five gates and `build-android-apk.yml` eight — so every gate
 * added afterwards passed locally and in CI while the thing that ships never ran it. One aggregate
 * step cannot drift; a subset can. Build-only gates are exempt because they must run on the build
 * being packaged.
 *
 * `deploy-pages.yml` is deliberately not checked: it is the live Pages publisher, Bun-only because
 * switching it to npm broke Pages builds, and off limits without an owner request (AGENTS.md §11).
 */
const SHIPPING_WORKFLOWS: Readonly<Record<string, string>> = {
  'release.yml': 'the release bundle',
  'build-android-apk.yml': 'the APK build',
};

interface PackageJson {
  scripts: Record<string, string>;
}

export interface SweepParityReport {
  /** One line per parity problem; empty means the gate passes. */
  problems: string[];
  /** The PASS line the CLI prints, already formatted for the root it checked. */
  summary: string;
}

/** Every `npm run <script>` in a shell command, ignoring flags and arguments after it. */
function npmRuns(command: string): string[] {
  return [...command.matchAll(/npm run ([\w:.-]+)/g)].map((match) => match[1]);
}

/** Command bodies of every `run:` step, including the `run: |` block form. */
function workflowCommands(text: string): string[] {
  const lines = text.split(/\r?\n/);
  const commands: string[] = [];
  for (let index = 0; index < lines.length; index += 1) {
    const opened = /^(\s*)run:[ \t]*(.*)$/.exec(lines[index]);
    if (!opened) continue;
    const indent = opened[1].length;
    const inline = opened[2].trim();
    if (inline && inline !== '|' && inline !== '>') {
      commands.push(inline);
      continue;
    }
    const block: string[] = [];
    for (let inner = index + 1; inner < lines.length; inner += 1) {
      const line = lines[inner];
      if (line.trim() === '') continue;
      if (line.length - line.trimStart().length <= indent) break;
      block.push(line.trim());
    }
    commands.push(...block);
  }
  return commands;
}

/**
 * The gate list `verify:gates` runs. `package.json` points that script at `scripts/run-gates.ts`, so the
 * chain has no `npm run` calls left to expand; the ordered list is the replacement, and a workspace
 * without the file (every fixture) falls back to the old chain parsing untouched.
 */
function gateListFromJson(root: string): string[] {
  const listPath = path.join(root, 'scripts', 'gates.json');
  if (!fs.existsSync(listPath)) return [];
  const parsed = JSON.parse(fs.readFileSync(listPath, 'utf8')) as unknown;
  if (!Array.isArray(parsed)) return [];
  return parsed
    .filter((entry): entry is string => typeof entry === 'string')
    .map((entry) => entry.trim().split(/\s+/)[0])
    .filter((entry) => entry !== '');
}

/** A step whose body is nothing but `npm run` calls stands for those calls, so expand it. */
function expandWrapper(
  pkg: PackageJson,
  listed: string[],
  gate: string,
  depth = 0
): string[] {
  const body = depth < 3 ? pkg.scripts[gate] : undefined;
  if (body && body.includes('run-gates.ts') && listed.length > 0) return listed;
  const inner = body ? npmRuns(body) : [];
  return inner.length > 0
    ? inner.flatMap((next) => expandWrapper(pkg, listed, next, depth + 1))
    : [gate];
}

/**
 * One Phase 1 row, read as a table row rather than as text: `gates` are the `npm run` commands in the
 * row's command cell, and `bareSuite` is a command cell that calls the test script directly. Prose in
 * the step label, the notes beside a command, or a paragraph under the table is not evidence of a step.
 */
type SweepRow = { gates: string[]; bareSuite: boolean };

function sweepRows(section: string): SweepRow[] {
  const rows: SweepRow[] = [];
  for (const line of section.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('|')) continue;
    const cells = trimmed.split('|').map((cell) => cell.trim());
    while (cells[0] === '') cells.shift();
    while (cells[cells.length - 1] === '') cells.pop();
    // `| # | Step | Command |` and its `| --- | --- | --- |` separator carry no command of their own.
    if (cells.length < 3) continue;
    if (cells.every((cell) => /^:?-{3,}:?$/.test(cell))) continue;
    // Only backticked spans in the command column are commands; a bare mention in a note is not.
    const spans = [...cells[2].matchAll(/`([^`]+)`/g)].map((match) => match[1]);
    rows.push({
      gates: spans.flatMap((span) =>
        [...span.matchAll(/npm run ([\w:.-]+)/g)].map((match) => match[1])
      ),
      // Only the row's leading command is a run; a later span is the note beside it.
      bareSuite: spans.length > 0 && /^npm test\b/.test(spans[0]),
    });
  }
  return rows;
}

/**
 * Leg 10: every step carries an action.
 *
 * GitHub's own schema rejects a step that has neither `run:` nor `uses:`, and it rejects the entire
 * workflow file rather than the step — so the run reports failure with zero jobs and the logs never
 * name a gate. The step block ends at the next sibling item, which is what makes a duplicated `- name:`
 * header visible: it holds no key of its own even though a `run:` follows it.
 */
function stepsWithoutAction(text: string): { line: number; label: string }[] {
  const lines = text.split(/\r?\n/);
  const found: { line: number; label: string }[] = [];
  for (let index = 0; index < lines.length; index += 1) {
    const item = /^(\s*)- (name|run|uses|env|with|id|if|shell):[ \t]*(.*)$/.exec(lines[index]);
    if (!item) continue;
    const indent = item[1].length;
    const key = item[2];
    let end = lines.length;
    for (let next = index + 1; next < lines.length; next += 1) {
      const sibling = /^(\s*)- \S/.exec(lines[next]);
      if (sibling && sibling[1].length <= indent) {
        end = next;
        break;
      }
    }
    const hasAction =
      key === 'run' ||
      key === 'uses' ||
      lines.slice(index + 1, end).some((line) => {
        const nested = /^(\s*)(run|uses):/.exec(line);
        return nested !== null && nested[1].length > indent;
      });
    if (!hasAction) found.push({ line: index + 1, label: (item[3] || key).trim() });
  }
  return found;
}

/**
 * A push-triggered workflow that cancels its own in-progress run never finishes on a busy branch.
 *
 * `cancel-in-progress: true` is right for a pull request, where the superseded run is dead work. On a
 * branch that takes a push every minute or two it is a permanent canceller: each new push kills the
 * run before it, so the last steps never execute and the tip is never observed green —
 * `ci.yml` ended `cancelled` at steps 29–30 for every landing until this leg existed. The fix is a
 * ref guard, so a `push` trigger and a flat `true` in the same file is what this reports.
 */
function pushTriggeredCancel(text: string): number[] {
  const lines = text.split(/\r?\n/);
  const onIndex = lines.findIndex((line) => /^on:/.test(line));
  if (onIndex === -1) return [];
  let hasPush = /^on:\s*\S/.test(lines[onIndex]) && /\bpush\b/.test(lines[onIndex]);
  if (!hasPush) {
    for (let index = onIndex + 1; index < lines.length; index += 1) {
      const line = lines[index];
      if (line.trim() === '') continue;
      if (/^\S/.test(line)) break;
      if (/^\s+push:/.test(line)) {
        hasPush = true;
        break;
      }
    }
  }
  if (!hasPush) return [];
  const found: number[] = [];
  for (let index = 0; index < lines.length; index += 1) {
    if (/^\s*cancel-in-progress:\s*true\s*$/.test(lines[index])) found.push(index + 1);
  }
  return found;
}

/**
 * Runs every parity leg against `root` and returns what it found. Nothing is printed, nothing exits,
 * and the working directory is never read: the suite calls this once per throwaway fixture.
 */
export function checkSweepParity(root: string = process.cwd()): SweepParityReport {
  const problems: string[] = [];

  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')) as PackageJson;
  const chainScript = pkg.scripts.verify;
  if (!chainScript) problems.push('package.json has no `verify` script to compare against');
  const listedGates = gateListFromJson(root);

  const chain: string[] = chainScript
    ? chainScript
        .split('&&')
        .flatMap((step) => npmRuns(step))
        .flatMap((gate) => expandWrapper(pkg, listedGates, gate))
    : [];
  const chainSet = new Set(chain);
  const chainDuplicates = chain.filter((gate, index) => chain.indexOf(gate) !== index);

  const ciText = fs.readFileSync(path.join(root, '.github/workflows/ci.yml'), 'utf8');
  const ci: string[] = workflowCommands(ciText).flatMap((command) => npmRuns(command));
  const ciSet = new Set(ci);

  for (const gate of new Set(chainDuplicates)) {
    problems.push(`\`verify\` runs "${gate}" more than once — each gate runs once per sweep`);
  }
  if (chainSet.has('test') || ciSet.has('test')) {
    problems.push(
      'a bare `npm test` runs beside `verify:coverage` — the coverage gate already executes every test file'
    );
  }
  for (const gate of chainSet) {
    if (!ciSet.has(gate) && !MERGE_TRAIN_ONLY[gate]) {
      problems.push(`"${gate}" is in the \`verify\` chain but CI never runs it`);
    }
  }
  for (const gate of ciSet) {
    if (chainSet.has(gate) || BUILD_ONLY[gate]) continue;
    problems.push(
      `CI runs "${gate}" but the \`verify\` chain does not, and it is not declared build-only`
    );
  }
  // A declaration is only stale where the workspace has the gate at all: a fixture (or a repo from
  // before the gate existed) that never declares `verify:reflow-browser` has no declaration to drop,
  // and telling it to drop one failed every such fixture instead of catching the real drift.
  for (const gate of Object.keys(BUILD_ONLY)) {
    if (pkg.scripts[gate] && !ciSet.has(gate)) {
      problems.push(`"${gate}" is declared build-only but CI no longer runs it — drop the declaration`);
    }
  }

  const sweepDocPath = path.join(root, SWEEP_DOC);
  const sweepDoc = fs.existsSync(sweepDocPath) ? fs.readFileSync(sweepDocPath, 'utf8') : '';
  const phaseOne = /### Phase 1 [^\n]*\n([\s\S]*?)(?=\n### |\n## )/.exec(sweepDoc);
  let sweepGateCount = 0;

  if (!phaseOne) {
    problems.push(
      '`docs/agent/rules/FULL_SWEEP_RUNBOOK.md` has no "### Phase 1" section — that table is the gate list a sweep reads, so losing it hides every gate'
    );
  } else {
    const rows = sweepRows(phaseOne[1]);
    const sweepGates = new Set(rows.flatMap((row) => row.gates));
    sweepGateCount = sweepGates.size;

    if (rows.length === 0) {
      problems.push(
        '`AGENTS.md` Phase 1 has no table rows — the sweep reads that table, so an empty one hides every gate'
      );
    }
    if (rows.some((row) => row.bareSuite)) {
      problems.push(
        'the full-sweep table runs a bare `npm test` — `verify:coverage` already executes every test file, so the suite runs twice'
      );
    }
    for (const gate of ciSet) {
      if (sweepGates.has(gate)) continue;
      if (chainSet.has(gate) && sweepGates.has('verify')) continue;
      problems.push(
        chainSet.has(gate)
          ? `CI runs "${gate}" but the full-sweep table names neither it nor the \`verify\` aggregate that runs it`
          : `CI runs "${gate}" but the full-sweep table never names it — a build-only gate has no aggregate row, so it needs its own Phase 1 step`
      );
    }
    for (const gate of sweepGates) {
      if (gate === 'verify' || ciSet.has(gate) || SWEEP_ONLY[gate]) continue;
      problems.push(
        `the full-sweep table runs "${gate}" but CI never does — chain it into \`verify\` and CI, or drop the row`
      );
    }
  }

  for (const [file, purpose] of Object.entries(SHIPPING_WORKFLOWS)) {
    const workflowPath = path.join(root, '.github/workflows', file);
    if (!fs.existsSync(workflowPath)) {
      problems.push(
        `.github/workflows/${file} is missing — it ${purpose === 'the APK build' ? 'builds a package' : 'ships a release'}, so its gate list has to be checked`
      );
      continue;
    }
    // A shipping workflow may call a local reusable workflow (for example the shared platform
    // setup that runs `verify:gates`); follow those calls so the aggregate gate is still found.
    const texts: string[] = [];
    const seen = new Set<string>();
    const collect = (workflowFile: string): void => {
      if (seen.has(workflowFile)) return;
      seen.add(workflowFile);
      const fullPath = path.join(root, '.github/workflows', workflowFile);
      if (!fs.existsSync(fullPath)) return;
      const text = fs.readFileSync(fullPath, 'utf8');
      texts.push(text);
      for (const match of text.matchAll(/uses:\s*\.\/\.github\/workflows\/([\w.-]+\.ya?ml)/g)) {
        collect(match[1]);
      }
    };
    collect(file);
    const gates = texts.flatMap((text) => workflowCommands(text)).flatMap((command) =>
      npmRuns(command)
    );
    const gateSet = new Set(gates);
    if (!gateSet.has('verify:gates') && !gateSet.has('verify')) {
      problems.push(
        `\`${file}\` (${purpose}) never runs the aggregate gate — it must run \`npm run verify:gates\`, or it covers only the gates someone remembered to list`
      );
    }
    for (const gate of gateSet) {
      if (gate === 'verify' || gate === 'verify:gates') continue;
      if (BUILD_ONLY[gate] || !chainSet.has(gate)) continue;
      problems.push(
        `\`${file}\` (${purpose}) runs "${gate}" on its own beside the aggregate — drop it and let \`npm run verify:gates\` cover it, so the next gate added reaches it too`
      );
    }
  }

  const workflowDir = path.join(root, '.github/workflows');
  for (const file of fs
    .readdirSync(workflowDir)
    .filter((entry) => entry.endsWith('.yml') || entry.endsWith('.yaml'))) {
    const text = fs.readFileSync(path.join(workflowDir, file), 'utf8');
    for (const step of stepsWithoutAction(text)) {
      problems.push(
        `.github/workflows/${file}:${step.line} step "${step.label}" has no \`run:\` or \`uses:\` — GitHub rejects the whole workflow file, so every run shows zero jobs and no gate in it executes`
      );
    }
    for (const line of pushTriggeredCancel(text)) {
      problems.push(
        `.github/workflows/${file}:${line} cancels in-progress runs (\`cancel-in-progress: true\`) although it triggers on \`push\` — on a branch that lands every minute or two each push kills the run before it, so the tip is never verified; guard it with a ref check (github.ref != 'refs/heads/main')`
      );
    }
  }

  return {
    problems,
    summary: `[verify:sweep-parity] PASS — ${chainSet.size} chain gate(s) all run in CI and reachable from the full-sweep table, ${ciSet.size} CI command(s) accounted for, ${sweepGateCount} named in the sweep, ${Object.keys(BUILD_ONLY).length} build-only.`,
  };
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = checkSweepParity(process.cwd());
  if (report.problems.length > 0) {
    console.error(`[verify:sweep-parity] FAIL — ${report.problems.length} parity problem(s):`);
    for (const problem of report.problems) console.error(`  - ${problem}`);
    process.exit(1);
  }
  console.log(report.summary);
}
