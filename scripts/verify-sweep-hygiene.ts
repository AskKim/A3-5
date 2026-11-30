/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Two small hygiene checks that cost a sweep a real result once. First, no
 * script in `scripts/` may write a fixed `/tmp` path: a foreign `/tmp/verify.log` already made one
 * sweep report another process's result. Second, `.nvmrc` and `package.json#engines.node` must name
 * the same Node major, because CI installs from one and the local gate says the other.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Sweep hygiene gate.
 *
 * The `/tmp` rule is about a shared machine, not about CI: GitHub runners are isolated per job, so
 * the workflows' fixed `/tmp/pages.json` paths are fine and are deliberately out of scope. On an
 * agent host the same fixed name is a collision — one `npm run verify > /tmp/verify.log` can read
 * a log another chat wrote, and the sweep reports a pass that was never its own. A scratch path in
 * `scripts/` must be created with `mkdtemp`/`mktemp`, never named.
 *
 * The Node parity rule is the same failure in a different place: `.nvmrc` is what `ci.yml` passes to
 * `actions/setup-node` (`node-version-file`), while `engines.node` is what the package claims, so a
 * bump that edits one and not the other claims support for a runtime CI never tests.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const SCRIPTS_DIR = path.join(ROOT, 'scripts');
const SCRIPT_FILE = /\.(ts|mjs|cjs|sh)$/;
const FIXED_TMP = /(['"`])\/tmp\/([A-Za-z0-9._-]+)/;

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(fullPath, out);
    else if (SCRIPT_FILE.test(entry.name)) out.push(fullPath);
  }
  return out;
}

const problems: string[] = [];
const scriptFiles = walk(SCRIPTS_DIR).sort();

for (const file of scriptFiles) {
  const relPath = path.relative(ROOT, file).split(path.sep).join('/');
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  for (let index = 0; index < lines.length; index += 1) {
    const trimmed = lines[index].trim();
    if (trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('/*')) continue;
    const match = FIXED_TMP.exec(lines[index]);
    if (!match) continue;
    problems.push(
      `${relPath}:${index + 1} writes the fixed path /tmp/${match[2]} — use mkdtemp/mktemp so two runs (or two chats) never share a scratch file`
    );
  }
}

const nvmrcPath = path.join(ROOT, '.nvmrc');
if (!fs.existsSync(nvmrcPath)) {
  problems.push('.nvmrc is missing — ci.yml reads it through `node-version-file`');
} else {
  const nvmrc = fs.readFileSync(nvmrcPath, 'utf8').trim().replace(/^v/, '');
  const nvmrcMajor = nvmrc.split('.')[0];
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')) as {
    engines?: { node?: string };
  };
  const range = pkg.engines?.node;
  if (!range) {
    problems.push('package.json has no `engines.node` range to compare with .nvmrc');
  } else {
    const rangeMajor = /\d+/.exec(range)?.[0];
    if (rangeMajor !== nvmrcMajor) {
      problems.push(
        `package.json engines.node is "${range}" but .nvmrc is "${nvmrc}" — CI installs from .nvmrc and the package claims a different runtime`
      );
    }
  }
}

if (problems.length > 0) {
  console.error(`[verify:sweep-hygiene] FAIL — ${problems.length} problem(s):`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

console.log(
  `[verify:sweep-hygiene] PASS — no fixed /tmp paths in ${scriptFiles.length} script(s); .nvmrc and engines.node agree on Node ${fs.readFileSync(nvmrcPath, 'utf8').trim()}.`
);
