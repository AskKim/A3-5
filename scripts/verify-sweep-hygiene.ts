/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Five small hygiene checks that each cost a sweep a real result once. First, no
 * script in `scripts/` may write a fixed `/tmp` path: a foreign `/tmp/verify.log` already made one
 * sweep report another process's result. Second, `.nvmrc` and `package.json#engines.node` must name
 * the same Node major, because CI installs from one and the local gate says the other. Third,
 * `.nvmrc` must stay a bare major (e.g. `22`) so `actions/setup-node` resolves the newest `22.x` LTS
 * and platforms holding slightly different minors stay compatible. Fourth, `engines.node` must be a
 * major-only floor (e.g. `>=22`), never a minor or patch pin, because a pin turns a nearby `22.x`
 * into an `EBADENGINE` failure on a sandbox or a developer machine. Fifth, `.npmrc` must not turn
 * `engine-strict=true` on, which makes that same drift an install failure instead of a warning. The
 * Node actually running this gate is compared with `.nvmrc` by major only and warns when they differ,
 * so a green local run on another major is never mistaken for the runtime CI installs.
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
 * The Node rules are the same failure in different places. `.nvmrc` is what `ci.yml` passes to
 * `actions/setup-node` (`node-version-file`), while `engines.node` is what the package claims, so a
 * bump that edits one and not the other claims support for a runtime CI never tests. A minor or
 * patch pin in either file, or `engine-strict=true` in `.npmrc`, converts a harmless nearby release
 * into a hard install failure without adding CI safety: CI already resolves the newest supported
 * `22.x` from the bare major.
 *
 * The running-major warning closes the last version of that gap. It stays a warning rather than a
 * failure because an agent sandbox or an AI Studio boot can be a major behind, and failing there
 * would block a local sweep on a runtime the tree does not control. It compares majors only — a
 * `22.12.0` sandbox and a `22.23.5` runner are both Node 22.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(import.meta.dirname, '..');
const SCRIPT_FILE = /\.(ts|mjs|cjs|sh)$/;
const FIXED_TMP = /(['"`])\/tmp\/([A-Za-z0-9._-]+)/;

const BARE_MAJOR = /^\d+$/;
const MAJOR_FLOOR = /^>=\s*\d+$/;
const ENGINE_STRICT = /^\s*engine-strict\s*=\s*true\b/im;

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(fullPath, out);
    else if (SCRIPT_FILE.test(entry.name)) out.push(fullPath);
  }
  return out;
}

/** Scans `scripts/` for fixed `/tmp/<name>` scratch paths; returns the problems and the file count. */
export function checkFixedTmpPaths(root: string): { problems: string[]; scanned: number } {
  const problems: string[] = [];
  const scriptsDir = path.join(root, 'scripts');
  const scriptFiles = walk(scriptsDir).sort();

  for (const file of scriptFiles) {
    const relPath = path.relative(root, file).split(path.sep).join('/');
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

  return { problems, scanned: scriptFiles.length };
}

/**
 * Pure Node runtime parity check over one root, so tests can drive it against temp directories.
 * Returns `problems` (failures) and `warnings` (a running major that differs from `.nvmrc`).
 */
export function checkNodeRuntimeParity(
  root: string,
  runningNode = process.versions.node
): { problems: string[]; warnings: string[]; nvmrc: string | null } {
  const problems: string[] = [];
  const warnings: string[] = [];
  let nvmrc: string | null = null;

  const nvmrcPath = path.join(root, '.nvmrc');
  if (!fs.existsSync(nvmrcPath)) {
    problems.push('.nvmrc is missing — ci.yml reads it through `node-version-file`');
  } else {
    const trimmedNvmrc = fs.readFileSync(nvmrcPath, 'utf8').trim();
    nvmrc = trimmedNvmrc;
    if (!BARE_MAJOR.test(trimmedNvmrc)) {
      problems.push(
        `.nvmrc is "${trimmedNvmrc}" — it must stay a bare major integer (e.g. "22") so actions/setup-node resolves the newest 22.x LTS and platforms running slightly different 22.x minors stay compatible`
      );
    }
    const nvmrcMajor = trimmedNvmrc.replace(/^v/, '').split('.')[0];
    const runningMajor = runningNode.replace(/^v/, '').split('.')[0];
    if (runningMajor !== nvmrcMajor) {
      warnings.push(
        `this run is on Node ${runningNode} but .nvmrc names ${trimmedNvmrc} — CI installs ${nvmrcMajor}.x, so a green local run is not the runtime that ships`
      );
    }
  }

  const pkgPath = path.join(root, 'package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as { engines?: { node?: string } };
  const range = pkg.engines?.node;
  if (!range) {
    problems.push('package.json has no `engines.node` range to compare with .nvmrc');
  } else {
    if (!MAJOR_FLOOR.test(range.trim())) {
      problems.push(
        `package.json engines.node is "${range}" — it must be a major-only floor (e.g. ">=22"), never a minor or patch pin, which turns a nearby Node 22 release into an EBADENGINE failure on other platforms`
      );
    }
    if (nvmrc !== null) {
      const rangeMajor = /\d+/.exec(range)?.[0];
      const nvmrcMajor = nvmrc.replace(/^v/, '').split('.')[0];
      if (rangeMajor !== nvmrcMajor) {
        problems.push(
          `package.json engines.node is "${range}" but .nvmrc is "${nvmrc}" — CI installs from .nvmrc and the package claims a different runtime`
        );
      }
    }
  }

  const npmrcPath = path.join(root, '.npmrc');
  if (fs.existsSync(npmrcPath)) {
    if (ENGINE_STRICT.test(fs.readFileSync(npmrcPath, 'utf8'))) {
      problems.push(
        '.npmrc turns on engine-strict=true — that makes a nearby Node 22 minor a hard install failure on agent sandboxes and developer machines, while CI already resolves 22.x from .nvmrc'
      );
    }
  }

  return { problems, warnings, nvmrc };
}

function main(): void {
  const tmp = checkFixedTmpPaths(ROOT);
  const parity = checkNodeRuntimeParity(ROOT);
  const problems = [...tmp.problems, ...parity.problems];

  for (const warning of parity.warnings) {
    console.warn(`[verify:sweep-hygiene] WARN — ${warning}`);
  }

  if (problems.length > 0) {
    console.error(`[verify:sweep-hygiene] FAIL — ${problems.length} problem(s):`);
    for (const problem of problems) console.error(`  - ${problem}`);
    process.exit(1);
  }

  console.log(
    `[verify:sweep-hygiene] PASS — no fixed /tmp paths in ${tmp.scanned} script(s); .nvmrc and engines.node agree on Node ${parity.nvmrc}.`
  );
}

if (
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main();
}
