/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: These tests prove the architecture file walker answers correctly when a
 * directory has no modules, when a module has no index file, and when the directory is missing
 * (a loud failure, never an empty list).
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row M7 X5 of `workorder-coverage-repo-sweep-3`. Drives `scripts/lib/architecture-scan.ts`
 * (`walkNonTestTsFiles`) with the real module and throwaway fixture trees under the system temp
 * directory; the module under test is never mocked.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { walkNonTestTsFiles } from '../architecture-scan';

const roots: string[] = [];

function fixtureDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'architecture-scan-'));
  roots.push(dir);
  return dir;
}

function rel(dir: string): string {
  return path.relative(process.cwd(), dir).split(path.sep).join('/');
}

function write(dir: string, file: string, body = 'export {};\n'): void {
  const full = path.join(dir, file);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, body);
}

afterEach(() => {
  for (const dir of roots.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

describe('architecture-scan walk', () => {
  it('returns an empty list for a path with no modules', () => {
    const dir = fixtureDir();
    write(dir, 'README.md', '# none\n');
    write(dir, '__tests__/ignored.test.ts');
    write(dir, 'node_modules/pkg/index.ts');
    write(dir, 'dist/bundle.ts');
    expect(walkNonTestTsFiles(rel(dir))).toEqual([]);
  });

  it('finds a module that has no index file and skips test files and non-TS files', () => {
    const dir = fixtureDir();
    write(dir, 'widget.ts');
    write(dir, 'nested/helper.tsx');
    write(dir, 'nested/helper.test.tsx');
    write(dir, 'notes.md');
    expect(walkNonTestTsFiles(rel(dir))).toEqual([
      `${rel(dir)}/nested/helper.tsx`,
      `${rel(dir)}/widget.ts`,
    ]);
  });

  it('throws loudly for a path that does not exist', () => {
    const dir = fixtureDir();
    expect(() => walkNonTestTsFiles(`${rel(dir)}/missing`)).toThrow(
      /architecture-scan\] scan root does not exist/
    );
  });
});
