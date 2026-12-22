#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Keeps the code the app loads at startup inside the oldest JavaScript the app
 * promises to run. It checks every chunk the first screen fetches with `es-check`, and leaves out
 * only the one lazy storage driver that the browser probe gates and the service worker never
 * precaches. Run it after `npm run build`; without a build it says SKIP instead of failing the fast
 * gate half.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * ES syntax floor gate (`scripts/verify-syntax-floor.ts`, `npm run verify:syntax-floor`).
 *
 * The browser syntax floor is the ECMAScript year token in `scripts/buildTargets.ts`
 * (`BUILD_SYNTAX_TARGETS`, currently `es2018`), the same list `vite.config.ts` passes to
 * `build.target`. `verify:browser-floor` proves that list matches the recorded floor; this gate
 * proves the built bundle really respects it, because a dependency or a hand-written regex can slip
 * modern syntax past the transpiler.
 *
 * Eager chunks are the entry chunk and every chunk reachable from it through static imports, the
 * boot closure `scripts/hidden-boot-closure.ts` already computes for `verify:hidden-boot`. A dynamic
 * `import()` adds no edge, so the lazily loaded OPFS SAH-pool driver is not part of it. The one
 * accepted ad-hoc allowance is recorded in `scripts/verify-browser-floor.ts`
 * (`SYNTAX_FLOOR_ALLOWANCE`): its chunk name (and the driver source, when the build map is present)
 * is excluded by name from the `es-check` file list, and that exclusion is the only one.
 *
 * Missing `dist/assets` prints `SKIP` and exits 0 so `verify:gates` before a build stays usable;
 * CI runs this step after the keeper build, where the check is real. `--build` runs
 * `npm run build` first for a standalone run. The gate never edits source and never raises
 * `build.target`.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BUILD_SYNTAX_TARGETS } from './buildTargets.ts';
import { baseChunkName, readBootClosure, type BootAsset } from './hidden-boot-closure.ts';
import { buildNodeCliCommand, buildNpmCommand } from './lib/processCommand.ts';
import { bootMapPath, type BootMap } from './vite-plugin-boot-map.ts';
import { SYNTAX_FLOOR_ALLOWANCE } from './verify-browser-floor.ts';

const ROOT = path.resolve(import.meta.dirname, '..');
const ASSETS = path.join(ROOT, 'dist', 'assets');
import { ENGINE_DIR } from './lib/framework-paths.ts';
const DRIVER_SOURCE = `${ENGINE_DIR}/storage/sqliteOpfsVfsAdapter.ts`;

function fail(message: string, details: readonly string[] = []): never {
  console.error(`[verify:syntax-floor] FAIL — ${message}`);
  for (const line of details) console.error(`  ${line}`);
  process.exit(1);
}

function runGate(): void {
  const esTarget = BUILD_SYNTAX_TARGETS.find((token) => /^es\d+$/.test(token));
  if (!esTarget) {
    fail(
      `BUILD_SYNTAX_TARGETS is [${BUILD_SYNTAX_TARGETS.join(', ')}] and carries no ECMAScript year token (like es2018) to check against.`
    );
  }

  if (process.argv.includes('--build')) {
    const npmBuild = buildNpmCommand(['run', 'build']);
    const built = spawnSync(npmBuild.command, npmBuild.args, {
      cwd: ROOT,
      stdio: 'inherit',
      shell: npmBuild.shell,
      env: process.env,
    });
    if (built.error) fail(`could not start \`npm run build\`: ${built.error.message}`);
    if (built.status !== 0) fail('`npm run build` failed, so the syntax floor could not be checked.');
  }

  if (!fs.existsSync(ASSETS)) {
    console.log(
      '[verify:syntax-floor] SKIP — no dist/assets yet. Run `npm run build` first (or pass --build); the ES2018 sweep reads the built eager chunks.'
    );
    return;
  }

  const files = fs
    .readdirSync(ASSETS)
    .filter((file) => file.endsWith('.js'))
    .sort();
  if (files.length === 0) fail('`dist/assets` holds no JavaScript, so there is no eager chunk to check.');

  const assets: BootAsset[] = files.map((file) => {
    const fullPath = path.join(ASSETS, file);
    return {
      name: file,
      source: fs.readFileSync(fullPath, 'utf8'),
      bytes: fs.statSync(fullPath).size,
    };
  });
  const map: BootMap | null = fs.existsSync(bootMapPath(ROOT))
    ? (JSON.parse(fs.readFileSync(bootMapPath(ROOT), 'utf8')) as BootMap)
    : null;
  const closure = readBootClosure(assets, map?.chunks ?? {});
  if (closure.entry === null) {
    fail('no entry chunk named index-*.js in dist/assets, so the eager chunk list cannot be read.');
  }

  const excluded: string[] = [];
  const eager = closure.chunks.filter((chunk) => {
    const isDriver =
      chunk.name === SYNTAX_FLOOR_ALLOWANCE.chunk ||
      baseChunkName(chunk.fileName) === SYNTAX_FLOOR_ALLOWANCE.chunk ||
      chunk.modules.includes(DRIVER_SOURCE);
    if (isDriver) {
      excluded.push(chunk.fileName);
      return false;
    }
    return true;
  });
  if (eager.length === 0) {
    fail(
      `every eager chunk of the entry ${closure.entry} was excluded; the syntax floor cannot be checked.`
    );
  }

  // `--checkFeatures` makes es-check parse with its latest parser and judge features against the
  // target; without it the parser rejects the `import()` syntax the module-splitting build keeps on
  // purpose for every browser on the floor. Two feature classes are then ignored and nothing else:
  // `--ignorePolyfillable core-js` leaves out built-in API additions (like Array.prototype.flatMap),
  // which are not syntax and that `build.target` never transpiles, and `--ignore DynamicImport`
  // leaves out dynamic `import()`, which the floor's browsers support and the existing build keeps.
  // Newer syntax (optional chaining, class fields, and so on) still fails.
  const cli = buildNodeCliCommand(ROOT, 'es-check', 'es-check', [
    esTarget,
    '--module',
    '--noColor',
    '--checkFeatures',
    '--ignorePolyfillable',
    'core-js',
    '--ignore',
    'DynamicImport',
    ...eager.map((chunk) => path.relative(ROOT, path.join(ASSETS, chunk.fileName))),
  ]);
  const result = spawnSync(cli.command, cli.args, {
    cwd: ROOT,
    encoding: 'utf8',
    shell: cli.shell,
    env: process.env,
  });
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`.trim();
  if (result.error) fail(`could not run es-check: ${result.error.message}`);
  if (result.status !== 0) {
    fail(
      `es-check ${esTarget} rejected ${eager.length} eager chunk(s) of the build (driver chunk allowance: ${SYNTAX_FLOOR_ALLOWANCE.chunk}).`,
      output.split(/\r?\n/).filter((line) => line.trim() !== '')
    );
  }

  console.log(
    `[verify:syntax-floor] PASS — es-check ${esTarget} accepts ${eager.length} eager chunk(s) from entry ${closure.entry}; driver chunk ${SYNTAX_FLOOR_ALLOWANCE.chunk} ${
      excluded.length > 0 ? `excluded (${excluded.join(', ')})` : 'not present in this build'
    }.`
  );
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runGate();
}
