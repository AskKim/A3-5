/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared pieces of the engine-extraction rehearsal: a canonical temp root and
 * the generated Vitest config that runs the extracted tests in that copy. The setup file is named
 * relative to the rehearsal root because Windows temp paths can contain 8.3 short names
 * (`RUNNER~1`), which Vite rewrites to an unresolvable `/@fs/C:/...` module id.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `createRehearsalTempRoot()` resolves the `mkdtemp` path with `realpathSync`, so aliases and
 * config paths use the long canonical directory on Windows. `buildRehearsalVitestSource()` emits
 * `setupFiles: ['./vitest.setup.jsdom.ts']` instead of an absolute path: Vitest resolves that
 * relative to the rehearsal root, so no absolute Windows short path is embedded in the config.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const REHEARSAL_VITEST_CONFIG = 'vitest.rehearsal.config.ts';
export const REHEARSAL_JSDOM_SETUP_FILE = './vitest.setup.jsdom.ts';

/** Resolve the raw temp directory to its canonical path (long path on Windows). */
export function canonicalizeRehearsalRoot(
  rawRoot: string,
  realpath: (value: string) => string = fs.realpathSync
): string {
  return realpath(rawRoot);
}

export function createRehearsalTempRoot(prefix = 'engine-extraction-rehearsal-'): string {
  return canonicalizeRehearsalRoot(fs.mkdtempSync(path.join(os.tmpdir(), prefix)));
}

export interface RehearsalVitestPaths {
  readonly trees: readonly string[];
  readonly engineDir: string;
  readonly featuresDir: string;
  readonly utilsDir: string;
}

/** The runner config written into the isolated copy. */
export function buildRehearsalVitestSource(paths: RehearsalVitestPaths): string {
  const { trees, engineDir, featuresDir, utilsDir } = paths;
  return `import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vitest/config';

const ROOT = import.meta.dirname;
const JSDOM = /@vitest-environment\\s+jsdom/;

function tests(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) tests(full, out);
    else if (/\\.test\\.tsx?$/.test(entry.name)) out.push(path.relative(ROOT, full).split(path.sep).join('/'));
  }
  return out;
}

const trees = ${JSON.stringify(trees)};
const all = trees.flatMap((tree) => tests(path.join(ROOT, tree)));
const jsdom = all.filter((file) => JSDOM.test(fs.readFileSync(path.join(ROOT, file), 'utf8'))).sort();
const node = all.filter((file) => !jsdom.includes(file)).sort();

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(ROOT, './src'),
      '@engine': path.resolve(ROOT, '${engineDir}'),
      '@features': path.resolve(ROOT, '${featuresDir}'),
      '@utils': path.resolve(ROOT, '${utilsDir}'),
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
          setupFiles: ['${REHEARSAL_JSDOM_SETUP_FILE}'],
        },
      },
    ],
  },
});
`;
}
