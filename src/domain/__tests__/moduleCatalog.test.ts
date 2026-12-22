/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ENGINE_DIR, FEATURES_DIR, UTILS_DIR, frameworkRoot } from '../../../scripts/lib/framework-paths';
import {
  buildModuleCatalog,
  classifyModulePath,
  formatModuleCatalogMarkdown,
  verifyNoContentNamesInReusableModules,
} from '../moduleCatalog';

function collectNonTestSrcPaths(dir: string, rootDir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__') continue;
      collectNonTestSrcPaths(fullPath, rootDir, out);
    } else if (/\.(ts|tsx|css)$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name)) {
      out.push(path.relative(rootDir, fullPath).split(path.sep).join('/'));
    }
  }
  return out;
}

describe('moduleCatalog — framework vs content-specific split', () => {
  it('classifies useWorkspaceStore.ts as content-specific and engine/features/utils as engine-non-content', () => {
    const storeEntry = classifyModulePath('src/hooks/useWorkspaceStore.ts');
    expect(storeEntry.bucket).toBe('content-specific');
    expect(storeEntry.subCategory).toBe('state-hook');
    expect(storeEntry.extractable).toBe(false);

    const bridgeEntry = classifyModulePath('src/native/pedigreeBridge.ts');
    expect(bridgeEntry.bucket).toBe('content-specific');
    expect(bridgeEntry.subCategory).toBe('native-wrapper');

    const engineEntry = classifyModulePath('src/engine/primitives/crypto.ts');
    expect(engineEntry.bucket).toBe('engine-non-content');
    expect(engineEntry.subCategory).toBe('engine-foundation');
    expect(engineEntry.extractable).toBe(true);

    const featureEntry = classifyModulePath('src/features/ics-calendar/icsBuilder.ts');
    expect(featureEntry.bucket).toBe('engine-non-content');
    expect(featureEntry.subCategory).toBe('non-content-feature');

    const utilEntry = classifyModulePath('src/utils/lazyRoute.tsx');
    expect(utilEntry.bucket).toBe('engine-non-content');
    expect(utilEntry.subCategory).toBe('reusable-utility');
  });

  it('splits live workspace src/ files with zero content-specific names in framework modules', () => {
    const rootDir = process.cwd();
    const frameworkBase = frameworkRoot();
    const normalize = (relPath: string): string =>
      frameworkBase && relPath.startsWith(frameworkBase)
        ? relPath.slice(frameworkBase.length)
        : relPath;
    const dirs = [
      path.join(rootDir, 'src'),
      ...[ENGINE_DIR, FEATURES_DIR, UTILS_DIR].map((dir) => path.join(rootDir, dir)),
    ];
    const paths = Array.from(
      new Set(
        dirs
          .flatMap((dir) => (fs.existsSync(dir) ? collectNonTestSrcPaths(dir, rootDir) : []))
          .map(normalize)
      )
    );
    const catalog = buildModuleCatalog(paths, {}, '2026-11-27T00:00:00.000Z');

    expect(catalog.totalModules).toBe(paths.length);
    expect(catalog.nonContentCount).toBeGreaterThan(40);
    expect(catalog.contentSpecificCount).toBeGreaterThan(50);
    expect(catalog.nonContentCount + catalog.contentSpecificCount).toBe(catalog.totalModules);
    expect(verifyNoContentNamesInReusableModules(catalog)).toEqual([]);

    const md = formatModuleCatalogMarkdown(catalog);
    expect(md).toContain('## 1. Reusable Framework / Non-Content-Specific Modules');
    expect(md).toContain('## 2. Content-Specific Modules');
    expect(md).toContain('`src/hooks/useWorkspaceStore.ts`');
    expect(md).toContain('`src/engine/primitives/crypto.ts`');
  });

  it('flags synthetic content-specific framework filenames cleanly', () => {
    const badCatalog = buildModuleCatalog([
      'src/engine/primitives/workspaceCache.ts',
      'src/features/rabbit-export/exporter.ts',
    ]);
    const violations = verifyNoContentNamesInReusableModules(badCatalog);
    expect(violations).toHaveLength(2);
    expect(violations[0]).toContain('workspaceCache.ts');
    expect(violations[1]).toContain('rabbit');
  });
});
