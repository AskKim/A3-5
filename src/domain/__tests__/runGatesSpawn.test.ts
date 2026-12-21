/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * CI-WINDOWS-NPM-SPAWN-1: `scripts/run-gates.ts` must start every gate on Windows and Linux.
 * On Windows `npm` is `npm.cmd`, so a shell-less spawn fails with `spawn npm ENOENT`. These tests
 * pin the resolved command and invocation options for both platforms and confirm the script has
 * no other spawn/exec call that could bypass the helper.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildDirectGateCommand, buildGateCommand } from '../../../scripts/run-gates.ts';

const SCRIPT_PATH = path.join(process.cwd(), 'scripts', 'run-gates.ts');

describe('CI-WINDOWS-NPM-SPAWN-1 gate spawn', () => {
  it('uses npm.cmd through a shell on win32', () => {
    expect(buildGateCommand('lint', 'win32')).toEqual({
      command: 'npm.cmd',
      args: ['run', '--silent', 'lint'],
      shell: true,
    });
  });

  it('uses npm without a shell on linux and other POSIX platforms', () => {
    for (const platform of ['linux', 'darwin'] as const) {
      expect(buildGateCommand('lint', platform)).toEqual({
        command: 'npm',
        args: ['run', '--silent', 'lint'],
        shell: false,
      });
    }
  });

  it('keeps every gate name and passthrough argument unchanged on both platforms', () => {
    for (const platform of ['win32', 'linux'] as const) {
      const command = buildGateCommand('audit:docs -- --check', platform);
      expect(command.args).toEqual(['run', '--silent', 'audit:docs', '--', '--check']);
    }
    expect(buildGateCommand('verify:import-field-label', 'win32').args).toEqual([
      'run',
      '--silent',
      'verify:import-field-label',
    ]);
  });

  it('has no other child_process spawn or exec call in scripts/run-gates.ts', () => {
    const source = fs.readFileSync(SCRIPT_PATH, 'utf8');
    const spawnCalls = source.match(/\bspawn\s*\(/g) ?? [];
    expect(spawnCalls).toHaveLength(1);
    expect(source).not.toMatch(/\b(?:exec|execFile|execSync|spawnSync|fork)\s*\(/);
    expect(source).toMatch(/spawn\(command, args, \{[\s\S]*?shell,/);
  });

  it('dispatches simple tsx gates directly via node without npm, and falls back to npm for non-tsx or chained scripts', () => {
    const scripts = {
      'verify:naming': 'tsx scripts/verify-naming.ts',
      lint: 'tsc --noEmit',
      'chained:gate': 'tsx scripts/a.ts && tsx scripts/b.ts',
    };
    const direct = buildDirectGateCommand('verify:naming -- --strict', scripts, process.cwd(), 'linux');
    expect(direct.command).toBe(process.execPath);
    expect(direct.shell).toBe(false);
    expect(direct.args.slice(1)).toEqual(['scripts/verify-naming.ts', '--strict']);

    expect(buildDirectGateCommand('lint', scripts, process.cwd(), 'linux')).toEqual({
      command: 'npm',
      args: ['run', '--silent', 'lint'],
      shell: false,
    });
    expect(buildDirectGateCommand('chained:gate', scripts, process.cwd(), 'linux')).toEqual({
      command: 'npm',
      args: ['run', '--silent', 'chained:gate'],
      shell: false,
    });
  });
});
