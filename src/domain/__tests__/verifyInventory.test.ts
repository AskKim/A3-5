/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tests the inventory gate against the real document and scratch copies. The
 * current document passes; old Status counts or a wrong engine pin fail and name the numbers.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Drives `scripts/verify-inventory.ts` through `--doc <path>` on scratch copies of
 * `EXTRACTION_INVENTORY.md`, leaving the repository's own file untouched. The stale copy carries the
 * old Status sentence (106 framework, 693 content, 799 total) and the old pin `d211728`, so the gate
 * must fail on all four; `--write` restores the scratch copy to the live sentence.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const SCRIPT = path.join(ROOT, 'scripts', 'verify-inventory.ts');
const TSX_BIN = path.join(ROOT, 'node_modules', '.bin', 'tsx');
const REAL_DOC = path.join(ROOT, 'EXTRACTION_INVENTORY.md');
const scratchDirs: string[] = [];

afterEach(() => {
  for (const dir of scratchDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

const scratchDoc = (text: string): string => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'inventory-gate-'));
  scratchDirs.push(dir);
  const file = path.join(dir, 'EXTRACTION_INVENTORY.md');
  fs.writeFileSync(file, text, 'utf8');
  return file;
};

const runInventory = (args: string[]): { code: number; output: string } => {
  try {
    const output = execFileSync(TSX_BIN, [SCRIPT, ...args], { encoding: 'utf8', stdio: 'pipe' });
    return { code: 0, output };
  } catch (error) {
    const failure = error as { status?: number; stdout?: string; stderr?: string };
    return { code: failure.status ?? 1, output: `${failure.stdout ?? ''}${failure.stderr ?? ''}` };
  }
};

interface LiveNumbers {
  framework: number;
  content: number;
  total: number;
  pin: string;
}

const liveNumbers = (real: string): LiveNumbers => {
  const status = real.split('\n').find((line) => line.startsWith('**Status:**')) ?? '';
  return {
    framework: Number(/(\d+) framework\/non-content modules/.exec(status)?.[1]),
    content: Number(/(\d+) content-specific ones/.exec(status)?.[1]),
    total: Number(/\((\d+) total\)/.exec(status)?.[1]),
    pin: /at `([0-9a-f]{7,40})`/.exec(status)?.[1] ?? '',
  };
};

const stalePin = (livePin: string): string => (livePin === 'd211728' ? '0123456' : 'd211728');

const staleCopy = (real: string): string => {
  const live = liveNumbers(real);
  return real
    .replace(/(\d+) framework\/non-content modules/, () => `${live.framework - 3} framework/non-content modules`)
    .replace(/(\d+) content-specific ones/, () => `${live.content - 4} content-specific ones`)
    .replace(/\((\d+) total\)/, () => `(${live.total - 7} total)`)
    .replace(`at \`${live.pin}\``, `at \`${stalePin(live.pin)}\``);
};

describe('verify:inventory Status sentence', () => {
  it('passes the real document with counts and pin matching the live tree', () => {
    const result = runInventory(['--doc', REAL_DOC]);
    expect(result.code).toBe(0);
    expect(result.output).toContain('[verify:inventory] PASS');
    expect(result.output).toContain('Status sentence matches');
  });

  it('fails a stale Status sentence with the old counts and pin', () => {
    const real = fs.readFileSync(REAL_DOC, 'utf8');
    const live = liveNumbers(real);
    const stale = staleCopy(real);
    expect(stale).not.toBe(real);
    const file = scratchDoc(stale);
    const result = runInventory(['--doc', file]);
    expect(result.code).not.toBe(0);
    expect(result.output).toContain(`Status framework says ${live.framework - 3} but the catalog says ${live.framework}`);
    expect(result.output).toContain(`Status content says ${live.content - 4} but the catalog says ${live.content}`);
    expect(result.output).toContain(`Status total says ${live.total - 7} but the catalog says ${live.total}`);
    expect(result.output).toContain(
      `Status engine pin is ${stalePin(live.pin)} but the packages/engine submodule is at ${live.pin}`
    );
  });

  it('--write restores the Status sentence in a scratch copy', () => {
    const real = fs.readFileSync(REAL_DOC, 'utf8');
    const file = scratchDoc(staleCopy(real));
    const result = runInventory(['--write', '--doc', file]);
    expect(result.code).toBe(0);
    expect(fs.readFileSync(file, 'utf8')).toBe(real);
  });

  it('fails a wrong pin alone without reporting a count problem', () => {
    const real = fs.readFileSync(REAL_DOC, 'utf8');
    const livePin = liveNumbers(real).pin;
    const wrongPin = livePin === 'deadbee' ? 'abcdef0' : 'deadbee';
    const file = scratchDoc(real.replace(`at \`${livePin}\``, `at \`${wrongPin}\``));
    const result = runInventory(['--doc', file]);
    expect(result.code).not.toBe(0);
    expect(result.output).toContain('Status engine pin is');
    expect(result.output).not.toContain('Status framework says');
  });
});
