/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the one-formatter gate fails a probe file with a hard-coded locale,
 * passes a file that uses `localeFormatter`, allows plain number grouping, and fails closed when
 * the source walk finds no files.
 * PART 2 — FOR AI / DEVELOPERS: Drives `scripts/verify-locale-formatter.ts` over throwaway trees
 * under the system temp folder; the module under test is never mocked.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { evaluateLocaleFormatterTree } from '../../../scripts/verify-locale-formatter';

const roots: string[] = [];

function fixtureRoot(files: Record<string, string>): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'locale-formatter-gate-'));
  roots.push(root);
  for (const [relative, text] of Object.entries(files)) {
    const absolute = path.join(root, relative);
    fs.mkdirSync(path.dirname(absolute), { recursive: true });
    fs.writeFileSync(absolute, text);
  }
  return root;
}

afterEach(() => {
  for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
});

describe('verify:locale-formatter', () => {
  it('fails a probe file with a hard-coded locale', () => {
    const root = fixtureRoot({
      'src/probe.ts':
        "export const stamp = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });\n",
    });
    const result = evaluateLocaleFormatterTree(root);
    expect(result.exitCode).toBe(1);
    expect(result.findings).toEqual([
      { path: 'src/probe.ts', line: 1, kind: 'toLocaleDateString' },
    ]);
    expect(result.messages.join('\n')).toContain('src/probe.ts:1');
  });

  it('fails a hard-coded locale on toLocaleString with a Date receiver', () => {
    const root = fixtureRoot({
      'src/probe.ts': "export const stamp = new Date().toLocaleString('en-US');\n",
    });
    const result = evaluateLocaleFormatterTree(root);
    expect(result.exitCode).toBe(1);
    expect(result.findings[0]).toMatchObject({
      path: 'src/probe.ts',
      line: 1,
      kind: 'toLocaleString on a Date',
    });
  });

  it('passes a file that uses localeFormatter', () => {
    const root = fixtureRoot({
      'src/clean.ts':
        "import { formatLocalDateTime } from './domain/localeFormatter';\nexport const stamp = formatLocalDateTime(new Date());\n",
      'src/domain/localeFormatter.ts': "export const formatLocalDateTime = (_value: Date): string => '';\n",
    });
    const result = evaluateLocaleFormatterTree(root);
    expect(result.findings).toEqual([]);
    expect(result.exitCode).toBe(0);
    expect(result.scanned).toBe(1);
  });

  it('allows number grouping with toLocaleString and Intl.NumberFormat', () => {
    const root = fixtureRoot({
      'src/numbers.ts':
        "export const countLabel = (count: number): string => count.toLocaleString('en-US');\nexport const numberFormat = new Intl.NumberFormat('en-US');\n",
    });
    const result = evaluateLocaleFormatterTree(root);
    expect(result.findings).toEqual([]);
    expect(result.exitCode).toBe(0);
  });

  it('fails closed with exit 1 when the source walk finds no files', () => {
    const root = fixtureRoot({ 'README.md': '# no source files\n' });
    const result = evaluateLocaleFormatterTree(root);
    expect(result.scanned).toBe(0);
    expect(result.exitCode).toBe(1);
    expect(result.messages.join('\n')).toMatch(/no app source files/i);
  });

  it('skips a file named by an exact allowlist entry', () => {
    const root = fixtureRoot({
      'src/allowed.ts': "export const stamp = new Date().toLocaleString('en-US');\n",
      'scripts/locale-formatter-allowlist.json': JSON.stringify([
        { path: 'src/allowed.ts', reason: 'probe fixture for an exact allowlist entry' },
      ]),
    });
    const result = evaluateLocaleFormatterTree(root);
    expect(result.exitCode).toBe(0);
    expect(result.allowlisted).toBe(1);
    expect(result.scanned).toBe(0);
  });
});
