/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tests the rule that decides when coverage measures only the changed source
 * files, when it measures the whole repo, and when it measures nothing.
 * PART 2 — FOR AI / DEVELOPERS: Unit tests for `resolveCoverageScope` in
 * `scripts/coverage-scope.ts`: changed-source selection, test and declaration exclusion, shared
 * layers and measurement inputs staying whole-repo, the file limit, dedupe and path normalisation.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  isCoveredSourceFile,
  MAX_SCOPED_FILES,
  resolveCoverageScope,
  scopeFromGit,
} from '../../../scripts/coverage-scope';

describe('resolveCoverageScope', () => {
  it('measures only the changed src source files', () => {
    const scope = resolveCoverageScope([
      'src/components/HerdScreen.tsx',
      'src/domain/herd.ts',
      'docs/README.md',
      'scripts/helper.ts',
    ]);
    expect(scope.mode).toBe('scoped');
    expect(scope.include).toEqual(['src/components/HerdScreen.tsx', 'src/domain/herd.ts']);
  });

  it('does not collect coverage when no src source file changed', () => {
    const scope = resolveCoverageScope([
      'src/domain/__tests__/herd.test.ts',
      'docs/agent/state/example.md',
      'scripts/report-helper.ts',
    ]);
    expect(scope).toMatchObject({ mode: 'none', include: [] });
  });

  it('does not collect coverage for an empty diff', () => {
    expect(resolveCoverageScope([]).mode).toBe('none');
  });

  it('keeps whole-repo coverage for a shared engine or feature change', () => {
    expect(resolveCoverageScope(['src/engine/storage/sqlite.ts']).mode).toBe('full');
    expect(resolveCoverageScope(['src/features/csv-importer/csvImporter.ts']).mode).toBe('full');
  });

  it('keeps whole-repo coverage for a measurement input change', () => {
    expect(resolveCoverageScope(['vitest.config.ts']).mode).toBe('full');
    expect(resolveCoverageScope(['package.json']).mode).toBe('full');
    expect(resolveCoverageScope(['.github/workflows/ci.yml']).mode).toBe('full');
  });

  it('falls back to whole-repo coverage above the scoped file limit', () => {
    const files = Array.from({ length: MAX_SCOPED_FILES + 1 }, (_, i) => `src/domain/file${i}.ts`);
    expect(resolveCoverageScope(files).mode).toBe('full');
  });

  it('normalises paths and removes duplicates before choosing the scope', () => {
    const scope = resolveCoverageScope([
      './src\\domain\\herd.ts',
      'src/domain/herd.ts',
    ]);
    expect(scope.mode).toBe('scoped');
    expect(scope.include).toEqual(['src/domain/herd.ts']);
  });

  it('honours an explicit forceFull request', () => {
    expect(resolveCoverageScope(['src/domain/herd.ts'], { forceFull: true }).mode).toBe('full');
  });
});

function runGit(cwd: string, args: string[]): string {
  return execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
}

function initRepo(dir: string): void {
  runGit(dir, ['init', '-q']);
  runGit(dir, ['config', 'user.email', 'test@example.com']);
  runGit(dir, ['config', 'user.name', 'Test']);
}

function commitFile(dir: string, file: string, content: string, message: string): string {
  fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  fs.writeFileSync(path.join(dir, file), content);
  runGit(dir, ['add', file]);
  runGit(dir, ['commit', '-qm', message]);
  return runGit(dir, ['rev-parse', 'HEAD']);
}

describe('scopeFromGit', () => {
  it('scopes to changed src files in a normal clone', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'coverage-scope-'));
    try {
      initRepo(dir);
      const base = commitFile(dir, 'src/domain/herd.ts', 'export const a = 1;\n', 'base');
      commitFile(dir, 'src/domain/herd.ts', 'export const a = 2;\n', 'change');
      const scope = scopeFromGit(dir, base);
      expect(scope.mode).toBe('scoped');
      expect(scope.include).toEqual(['src/domain/herd.ts']);
      expect(scope.fallback).toBeUndefined();
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('falls back honestly when the base commit is missing', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'coverage-scope-'));
    try {
      initRepo(dir);
      commitFile(dir, 'src/domain/herd.ts', 'export const a = 1;\n', 'base');
      const scope = scopeFromGit(dir, 'ffffffffffffffffffffffffffffffffffffffff');
      expect(scope.mode).toBe('full');
      expect(scope.fallback).toBe(true);
      expect(scope.reason).toContain('not available');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('falls back honestly when a shallow clone has no merge base, and scopes after deepening', () => {
    const source = fs.mkdtempSync(path.join(os.tmpdir(), 'coverage-scope-src-'));
    const clone = fs.mkdtempSync(path.join(os.tmpdir(), 'coverage-scope-shallow-'));
    try {
      initRepo(source);
      const base = commitFile(source, 'src/domain/herd.ts', 'export const a = 1;\n', 'base');
      const head = commitFile(source, 'src/domain/herd.ts', 'export const a = 2;\n', 'change');
      fs.rmSync(clone, { recursive: true, force: true });
      execFileSync('git', ['clone', '-q', '--depth=1', `file://${source}`, clone]);
      runGit(clone, ['fetch', '-q', '--no-tags', '--depth=1', 'origin', base]);
      const fallback = scopeFromGit(clone, base);
      expect(fallback.mode).toBe('full');
      expect(fallback.fallback).toBe(true);
      expect(fallback.reason).toContain('no merge base');

      runGit(clone, ['fetch', '-q', '--no-tags', '--depth=50', 'origin', head, base]);
      const scoped = scopeFromGit(clone, base);
      expect(scoped.mode).toBe('scoped');
      expect(scoped.include).toEqual(['src/domain/herd.ts']);
    } finally {
      fs.rmSync(source, { recursive: true, force: true });
      fs.rmSync(clone, { recursive: true, force: true });
    }
  });
});

describe('isCoveredSourceFile', () => {
  it('excludes tests and declaration files and includes real source files', () => {
    expect(isCoveredSourceFile('src/domain/herd.ts')).toBe(true);
    expect(isCoveredSourceFile('src/components/HerdScreen.tsx')).toBe(true);
    expect(isCoveredSourceFile('src/domain/__tests__/herd.test.ts')).toBe(false);
    expect(isCoveredSourceFile('src/domain/herd.test.ts')).toBe(false);
    expect(isCoveredSourceFile('src/domain/types.d.ts')).toBe(false);
    expect(isCoveredSourceFile('scripts/coverage-scope.ts')).toBe(false);
    expect(isCoveredSourceFile('docs/README.md')).toBe(false);
  });
});
