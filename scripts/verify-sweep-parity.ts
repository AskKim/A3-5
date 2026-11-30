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
 * The gate parses both lists as command lists rather than pinning strings, so a renamed step keeps
 * working and a comment cannot satisfy a check:
 *   1. a repeated gate inside the `verify` chain;
 *   2. a bare suite run (`npm test`) anywhere — the coverage gate already runs every test file once;
 *   3. a chain gate CI never runs;
 *   4. a gate CI runs that the chain does not, unless it is declared build-only below;
 *   5. a build-only declaration that no longer matches anything in CI.
 *
 * Build-only gates are legitimate: they read `dist/`, which only exists after the build step, so they
 * cannot live inside `verify` (AGENTS.md §5.3). Anything else must be in both lists.
 */
import fs from 'node:fs';
import path from 'node:path';

const CI_WORKFLOW = path.join(process.cwd(), '.github/workflows/ci.yml');

/** Gates CI may run without them being in `verify`, each because it needs the built output. */
const BUILD_ONLY: Readonly<Record<string, string>> = {
  build: 'produces dist/, which the gates below read',
  'verify:chunks': 'reads the built bundle graph from dist/',
  'verify:hidden-omission': 'reads dist/ — the emitted hidden-omitted.json, chunk names and precache',
  'verify:site-identity': 'runs against a subpath build, never the root tree',
};

const problems: string[] = [];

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

const pkg = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'package.json'), 'utf8')) as {
  scripts: Record<string, string>;
};
const chainScript = pkg.scripts.verify;
if (!chainScript) problems.push('package.json has no `verify` script to compare against');

const chain: string[] = chainScript ? chainScript.split('&&').flatMap((step) => npmRuns(step)) : [];
const chainSet = new Set(chain);
const chainDuplicates = chain.filter((gate, index) => chain.indexOf(gate) !== index);

const ciText = fs.readFileSync(CI_WORKFLOW, 'utf8');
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
  if (!ciSet.has(gate)) problems.push(`"${gate}" is in the \`verify\` chain but CI never runs it`);
}
for (const gate of ciSet) {
  if (chainSet.has(gate) || BUILD_ONLY[gate]) continue;
  problems.push(`CI runs "${gate}" but the \`verify\` chain does not, and it is not declared build-only`);
}
for (const gate of Object.keys(BUILD_ONLY)) {
  if (!ciSet.has(gate)) {
    problems.push(`"${gate}" is declared build-only but CI no longer runs it — drop the declaration`);
  }
}

if (problems.length > 0) {
  console.error(`[verify:sweep-parity] FAIL — ${problems.length} parity problem(s):`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

console.log(
  `[verify:sweep-parity] PASS — ${chainSet.size} chain gate(s) all run in CI, ${ciSet.size} CI command(s) accounted for, ${Object.keys(BUILD_ONLY).length} build-only.`
);
