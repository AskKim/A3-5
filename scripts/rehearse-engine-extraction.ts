/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Rehearses splitting the generic engine out of this app, to prove it would
 * compile on its own and that its own tests still pass when the rest of the app is not there. The
 * tests are the half that `tsc` never sees, so a framework test that quietly reached back into a
 * screen or a storage singleton would only fail after the package was actually split out.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Engine Extraction Rehearsal (`npm run verify:extraction`).
 *
 * Copies `EXTRACTION_TREES` (`src/engine`, `src/features`, `src/utils`), `tsconfig.json`,
 * `tsconfig.engine.json` and `vitest.setup.jsdom.ts` into an isolated temporary directory (without
 * `src/domain`, `src/app`, `src/storage`, `src/hooks`, or `src/components`), then runs two steps
 * against that copy: `tsc -p tsconfig.engine.json --noEmit`, and the framework's own Vitest suite
 * through a generated `vitest.rehearsal.config.ts` that splits `node` and `jsdom` files by the same
 * `@vitest-environment jsdom` pragma the repo config reads. It is the in-repo half of the plan's
 * "validate the standalone engine test suite" row: the other half runs inside the real `engine`
 * repository once that repository exists.
 *
 * What leaves is defined once, in `scripts/lib/extraction-packages.ts`, beside the packages the
 * readiness panel charts; `tsconfig.engine.json` must mirror those trees, which is checked below.
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { EXTRACTION_TREES } from './lib/extraction-packages';
import { ENGINE_DIR, FEATURES_DIR, UTILS_DIR } from './lib/framework-paths';
import { buildNodeCliCommand } from './lib/processCommand';

const ROOT = path.resolve(import.meta.dirname, '..');
const FILES_TO_COPY = ['tsconfig.json', 'tsconfig.engine.json', 'vitest.setup.jsdom.ts'];
const REHEARSAL_VITEST_CONFIG = 'vitest.rehearsal.config.ts';

/**
 * The runner config written into the isolated copy: the repo's aliases, its `node`/`jsdom` split by
 * the per-file pragma, and no coverage floors (the copy is three trees, not the app).
 */
const REHEARSAL_VITEST_SOURCE = `import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vitest/config';

const ROOT = import.meta.dirname;
const JSDOM = /@vitest-environment\\s+jsdom/;

function tests(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) tests(full, out);
    else if (/\.test\.tsx?$/.test(entry.name)) out.push(path.relative(ROOT, full).split(path.sep).join('/'));
  }
  return out;
}

const trees = ${JSON.stringify(EXTRACTION_TREES)};
const all = trees.flatMap((tree) => tests(path.join(ROOT, tree)));
const jsdom = all.filter((file) => JSDOM.test(fs.readFileSync(path.join(ROOT, file), 'utf8'))).sort();
const node = all.filter((file) => !jsdom.includes(file)).sort();

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(ROOT, './src'),
      '@engine': path.resolve(ROOT, '${ENGINE_DIR}'),
      '@features': path.resolve(ROOT, '${FEATURES_DIR}'),
      '@utils': path.resolve(ROOT, '${UTILS_DIR}'),
    },
  },
  test: {
    testTimeout: 15000,
    projects: [
      { extends: true, test: { name: 'node', environment: 'node', include: node } },
      {
        extends: true,
        test: {
          name: 'jsdom',
          environment: 'jsdom',
          include: jsdom,
          setupFiles: [path.resolve(ROOT, './vitest.setup.jsdom.ts')],
        },
      },
    ],
  },
});
`;

/**
 * The include list is the third copy of "what leaves": a tree added to `EXTRACTION_TREES` that the
 * tsconfig never picks up would be copied and then not compiled, so fail here instead.
 */
const ENGINE_TSCONFIG = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'tsconfig.engine.json'), 'utf8')
) as { include: string[] };

for (const tree of EXTRACTION_TREES) {
  if (ENGINE_TSCONFIG.include.some((entry) => entry.startsWith(tree))) continue;
  console.error(
    `[verify:extraction] FAIL — tsconfig.engine.json does not include ${tree}, so the rehearsal would copy it and never compile it.`
  );
  process.exit(1);
}
const FORBIDDEN_LAYER_RE = /^src\/(domain|app|storage|hooks|components)\//;

/**
 * Files in the extracted layers that name a layer that will not travel with them. `tsc` already
 * proves the sources compile alone, but it skips `__tests__`, so a framework test could still reach
 * back into a component or storage singleton and only fail after the package is split out.
 */
function collectForeignImports(dirRel: string, out: string[]): void {
  const dir = path.join(ROOT, dirRel);
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const relPath = `${dirRel}/${entry.name}`;
    if (entry.isDirectory()) {
      collectForeignImports(relPath, out);
      continue;
    }
    if (!/\.tsx?$/.test(entry.name)) continue;
    out.push(...foreignImportsInFile(relPath));
  }
}

function foreignImportsInFile(relPath: string): string[] {
  const text = fs
    .readFileSync(path.join(ROOT, relPath), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '');
  const specs: string[] = [];
  const staticRe = /(?:^|\n)\s*(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\bfrom\s+)?['"]([^'"]+)['"]/g;
  const dynamicRe = /(?:^|[^'"`])\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
  for (const re of [staticRe, dynamicRe]) {
    let match: RegExpExecArray | null;
    while ((match = re.exec(text)) !== null) specs.push(match[1]);
  }
  const foreign: string[] = [];
  for (const spec of specs) {
    if (!spec.startsWith('.')) continue;
    const target = path.posix.normalize(path.posix.join(path.posix.dirname(relPath), spec));
    if (FORBIDDEN_LAYER_RE.test(target)) foreign.push(`${relPath} -> ${target}`);
  }
  return foreign;
}

const foreignImports = EXTRACTION_TREES.flatMap((dirRel) => {
  const found: string[] = [];
  collectForeignImports(dirRel, found);
  return found;
});

if (foreignImports.length > 0) {
  console.error(
    `[verify:extraction] FAIL — ${foreignImports.length} import(s) from the extracted layers point at code that would not travel with them:`
  );
  for (const entry of foreignImports.sort()) console.error(`  + ${entry}`);
  process.exit(1);
}

function copyDirRecursive(srcDir: string, destDir: string): void {
  fs.mkdirSync(destDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'engine-extraction-rehearsal-'));

try {
  for (const relDir of EXTRACTION_TREES) {
    copyDirRecursive(path.join(ROOT, relDir), path.join(tempRoot, relDir));
  }
  for (const relFile of FILES_TO_COPY) {
    fs.copyFileSync(path.join(ROOT, relFile), path.join(tempRoot, relFile));
  }

  const nodeModulesSrc = path.join(ROOT, 'node_modules');
  const nodeModulesDest = path.join(tempRoot, 'node_modules');
  if (fs.existsSync(nodeModulesSrc)) {
    fs.symlinkSync(nodeModulesSrc, nodeModulesDest, 'dir');
  }

  const tsc = buildNodeCliCommand(ROOT, 'typescript', 'tsc', [
    '-p',
    'tsconfig.engine.json',
    '--noEmit',
  ]);
  execFileSync(tsc.command, tsc.args, {
    cwd: tempRoot,
    stdio: 'inherit',
  });

  // The suite half. Same aliases and same `@vitest-environment jsdom` split as `vitest.config.ts`,
  // minus the coverage floors: this copy holds three trees, so a floor measured over the whole app
  // would be meaningless here. The runner's exit code is the verdict.
  fs.writeFileSync(path.join(tempRoot, REHEARSAL_VITEST_CONFIG), REHEARSAL_VITEST_SOURCE);
  const vitest = buildNodeCliCommand(ROOT, 'vitest', 'vitest', [
    'run',
    '--config',
    REHEARSAL_VITEST_CONFIG,
    '--reporter=dot',
  ]);
  const vitestOutput = execFileSync(vitest.command, vitest.args, {
    cwd: tempRoot,
    encoding: 'utf8',
    env: { ...process.env, CI: '1' },
  });
  const plain = vitestOutput.replace(/\u001b\[[0-9;]*m/g, '');
  const fileCount = plain.match(/Test Files\s+(\d+) passed/)?.[1] ?? '?';
  const testCount = plain.match(/Tests\s+(\d+) passed/)?.[1] ?? '?';

  console.log(
    `[verify:extraction] PASS — isolated ${EXTRACTION_TREES.join(' + ')} compiled with zero domain/app/storage files, and its ${fileCount} test file(s) / ${testCount} test(s) passed with no Pedigree layer present.`
  );
} finally {
  fs.rmSync(tempRoot, { recursive: true, force: true });
}
