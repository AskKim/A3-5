/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the keeper CSS source filter excludes only files the keeper bundle
 * leaves out, keeps the dev preview and audit builds untouched, and writes valid `@source not`
 * lines. The real repo is used for the reachability walk so a shipped file can never be dropped.
 * PART 2 — FOR AI / DEVELOPERS: Drives `scripts/keeper-css-sources.ts` and the transform half of
 * `scripts/vite-plugin-keeper-css-sources.ts`. The resolver mirrors the aliases the app uses and
 * points only at files inside this repo, matching what Vite resolves for keeper builds.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  collectKeeperCssExclusions,
  keeperCssSourceNotLines,
  listStyleSourceFiles,
  moduleSpecifiers,
} from '../../keeper-css-sources';
import { keeperCssSourcesPlugin } from '../../vite-plugin-keeper-css-sources';

// Both real-repo walks parse the same source files. Cache each successful parseAst result by
// language and source text so the second walk reuses the first walk's AST for every file.
vi.mock('vite', async (importOriginal) => {
  const actual = (await importOriginal()) as typeof import('vite');
  const cache = new Map<string, ReturnType<typeof actual.parseAst>>();
  return {
    ...actual,
    parseAst(...args: Parameters<typeof actual.parseAst>) {
      const [code, options] = args;
      const key = `${options?.lang ?? ''}\0${code}`;
      const hit = cache.get(key);
      if (hit !== undefined) return hit;
      const ast = actual.parseAst(...args);
      cache.set(key, ast);
      return ast;
    },
  };
});

const root = process.cwd();
const EXTENSIONS = ['.tsx', '.ts', '.jsx', '.js', '.mjs', '.cjs'];
const ALIASES: readonly [RegExp, string][] = [
  [/^@engine\/react\/?/, path.join(root, 'node_modules/@askkim/offline-pwa-engine/src/utils')],
  [/^@engine\/(.*)$/, path.join(root, 'node_modules/@askkim/offline-pwa-engine/src/engine/$1')],
  [/^@features\/(.*)$/, path.join(root, 'node_modules/@askkim/offline-pwa-engine/src/features/$1')],
  [/^@utils\/(.*)$/, path.join(root, 'src/utils/$1')],
  [/^@app$/, path.join(root, 'src/app/index.ts')],
  [/^@app\/(.*)$/, path.join(root, 'src/app/$1')],
  [/^@domain\/(.*)$/, path.join(root, 'src/domain/$1')],
  [/^@\/(.*)$/, path.join(root, '$1')],
];

const resolvedCache = new Map<string, string | null>();

/** Resolves an import the way the repo's aliases do; package imports return null. */
function resolveLocal(specifier: string, importer: string): string | null {
  const key = `${importer}\0${specifier}`;
  if (resolvedCache.has(key)) return resolvedCache.get(key) ?? null;
  const clean = specifier.split('?')[0].split('#')[0];
  let base: string | null = null;
  if (clean.startsWith('.')) {
    base = path.resolve(path.dirname(importer), clean);
  } else {
    for (const [pattern, target] of ALIASES) {
      const match = clean.match(pattern);
      if (match) {
        base = target.replace('$1', match[1] ?? '');
        break;
      }
    }
  }
  if (base === null) {
    resolvedCache.set(key, null);
    return null;
  }
  const candidates = [
    base,
    ...EXTENSIONS.map((extension) => `${base}${extension}`),
    ...EXTENSIONS.map((extension) => path.join(base, `index${extension}`)),
  ];
  for (const candidate of candidates) {
    try {
      if (fs.statSync(candidate).isFile()) {
        resolvedCache.set(key, candidate);
        return candidate;
      }
    } catch {
      // Try the next candidate.
    }
  }
  resolvedCache.set(key, null);
  return null;
}

const temporaryFiles: string[] = [];
afterEach(() => {
  for (const file of temporaryFiles.splice(0)) fs.rmSync(file, { recursive: true, force: true });
});

function temporaryDirectory(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'keeper-css-sources-'));
  temporaryFiles.push(dir);
  return dir;
}

describe('keeper CSS source exclusions', () => {
  it('skips Admin and hidden-screen files in the keeper walk but keeps shipped screens', async () => {
    const result = await collectKeeperCssExclusions({
      root,
      devPreview: false,
      audit: false,
      resolveImport: (specifier, importer) => resolveLocal(specifier, importer),
    });
    const excluded = new Set(result.excluded);
    const reachable = new Set(result.reachable);

    expect(excluded.has(path.join(root, 'src/components/AdminScreen.tsx'))).toBe(true);
    expect(excluded.has(path.join(root, 'src/components/ReportsScreen.tsx'))).toBe(true);
    expect(excluded.has(path.join(root, 'src/components/AdminWorkflowsScreen.tsx'))).toBe(true);

    expect(reachable.has(path.join(root, 'src/components/home/HomeSpeciesCard.tsx'))).toBe(true);
    expect(reachable.has(path.join(root, 'src/components/HerdScreen.tsx'))).toBe(true);
    expect(reachable.has(path.join(root, 'src/components/diagnostics/HerdTidyWizardModal.tsx'))).toBe(true);
    expect(excluded.has(path.join(root, 'src/components/HerdScreen.tsx'))).toBe(false);
    expect(result.excluded.some((file) => reachable.has(file))).toBe(false);
  });

  it('returns no exclusions for the dev preview and audit builds', async () => {
    const failIfCalled = () => {
      throw new Error('resolver must not run for builds that keep their screens');
    };
    await expect(
      collectKeeperCssExclusions({
        root,
        devPreview: true,
        audit: false,
        resolveImport: failIfCalled,
      })
    ).resolves.toEqual({ excluded: [], reachable: [] });
    await expect(
      collectKeeperCssExclusions({
        root,
        devPreview: false,
        audit: true,
        resolveImport: failIfCalled,
      })
    ).resolves.toEqual({ excluded: [], reachable: [] });
  });

  it('writes one posix-relative @source not line per excluded file', () => {
    const lines = keeperCssSourceNotLines(
      [
        path.join(root, 'src/components/AdminScreen.tsx'),
        path.join(root, 'src/app/ports/feedTagOcr.ts'),
      ],
      root
    );
    expect(lines).toEqual([
      '@source not "./components/AdminScreen.tsx";',
      '@source not "./app/ports/feedTagOcr.ts";',
    ]);
  });

  it('lists only Tailwind-scanned source files under src', () => {
    const dir = temporaryDirectory();
    const write = (relative: string, text = '') => {
      const file = path.join(dir, relative);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, text);
    };
    write('src/components/Screen.tsx');
    write('src/app/logic.ts');
    write('src/types.d.ts');
    write('src/styles.css');
    write('src/__tests__/screen.test.ts');

    expect(listStyleSourceFiles(dir)).toEqual([
      path.join(dir, 'src/app/logic.ts'),
      path.join(dir, 'src/components/Screen.tsx'),
    ]);
  });

  it('collects static, exported, dynamic, require and URL specifiers', () => {
    const dir = temporaryDirectory();
    const file = path.join(dir, 'sample.ts');
    fs.writeFileSync(
      file,
      [
        "import a from './a';",
        "import type { B } from './b';",
        "export { c } from './c';",
        "export * from './d';",
        "const e = import('./e');",
        "const f = require('./f');",
        "const g = new URL('./worker.ts', import.meta.url);",
      ].join('\n')
    );

    expect(moduleSpecifiers(file)).toEqual([
      './a',
      './b',
      './c',
      './d',
      './e',
      './f',
      './worker.ts',
    ]);
  });

  it('throws a named parse error instead of silently skipping a broken file', () => {
    const dir = temporaryDirectory();
    const file = path.join(dir, 'broken.ts');
    fs.writeFileSync(file, 'export const = ;');

    expect(() => moduleSpecifiers(file)).toThrow(/keeper-css-sources: cannot parse/);
  });
});

describe('keeper CSS sources plugin', () => {
  it('injects the @source not lines into src/index.css for keeper only', async () => {
    const plugin = keeperCssSourcesPlugin({ devPreview: false });
    expect(plugin.apply).toBe('build');
    expect(plugin.name).toBe('pedigree:keeper-css-sources');
    (plugin.configResolved as (config: { root: string }) => void)({ root });
    const context = {
      resolve: async (specifier: string, importer: string) => {
        const id = resolveLocal(specifier, importer);
        return id === null ? null : { id };
      },
    };
    await (plugin.buildStart as unknown as (this: typeof context) => Promise<void>).call(context);

    const cssFile = path.join(root, 'src/index.css');
    const transformed = (plugin.transform as (code: string, id: string) => unknown).call(
      {},
      '.base { color: red; }',
      cssFile
    ) as { code: string } | null;
    expect(transformed?.code).toContain('@source not "./components/AdminScreen.tsx";');
    expect(transformed?.code).toContain('@source not "./components/ReportsScreen.tsx";');
    expect(transformed?.code).not.toContain('HomeSpeciesCard');
    expect(
      (plugin.transform as (code: string, id: string) => unknown).call(
        {},
        '.other {}',
        path.join(root, 'src/other.css')
      )
    ).toBeNull();
  });

  it('leaves the stylesheet alone in the dev preview build', async () => {
    const plugin = keeperCssSourcesPlugin({ devPreview: true });
    (plugin.configResolved as (config: { root: string }) => void)({ root });
    const context = {
      resolve: async () => {
        throw new Error('resolver must not run for the dev preview');
      },
    };
    await (plugin.buildStart as unknown as (this: typeof context) => Promise<void>).call(context);

    expect(
      (plugin.transform as (code: string, id: string) => unknown).call(
        {},
        '.base {}',
        path.join(root, 'src/index.css')
      )
    ).toBeNull();
  });
});
