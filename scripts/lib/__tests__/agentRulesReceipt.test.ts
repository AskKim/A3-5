// @vitest-environment node
/**
 * Proves `scripts/agent-rules.ts --check` fails closed on a missing receipt, passes on a
 * valid receipt, and fails on a stale receipt. Mirrors the landRulesReceipt fixture style.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const TSX = path.join(ROOT, 'node_modules', '.bin', process.platform === 'win32' ? 'tsx.cmd' : 'tsx');

const RULE_FILES = [
  'prompts/master_system_prompt.md',
  'docs/user-terms/USER_TERMS.md',
  'docs/user-terms/HOUSEKEEPING.md',
  'docs/agent/rules/GUARDRAILS.md',
  'docs/agent/rules/AGENT_READING_MAP.md',
];

const SCRIPT_FILES = ['scripts/agent-rules.ts'];

const GIT_HERMETIC_ENV: Record<string, string> = {
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_CONFIG_GLOBAL: process.platform === 'win32' ? 'NUL' : '/dev/null',
};
const savedGitEnv: Record<string, string | undefined> = {};
const savedPath = process.env.PATH;
const tempDirs: string[] = [];

beforeAll(() => {
  for (const [key, value] of Object.entries(GIT_HERMETIC_ENV)) {
    savedGitEnv[key] = process.env[key];
    process.env[key] = value;
  }
  const shimDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-rules-bin-'));
  tempDirs.push(shimDir);
  const shimPath = path.join(shimDir, process.platform === 'win32' ? 'npx.cmd' : 'npx');
  const shim = process.platform === 'win32'
    ? `@echo off\r\nshift\r\n"${TSX}" %1 %2 %3 %4 %5 %6 %7 %8 %9\r\n`
    : `#!/bin/sh\nif [ "$1" = "tsx" ]; then\n  shift\n  exec "${TSX}" "$@"\nfi\necho "unexpected npx call: $*" >&2\nexit 127\n`;
  fs.writeFileSync(shimPath, shim, 'utf8');
  fs.chmodSync(shimPath, 0o755);
  process.env.PATH = `${shimDir}${path.delimiter}${savedPath ?? ''}`;
});

afterAll(() => {
  if (savedPath === undefined) delete process.env.PATH;
  else process.env.PATH = savedPath;
  for (const [key, value] of Object.entries(savedGitEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  for (const dir of tempDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

function buildCheckout(): { repo: string; receiptDir: string } {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-rules-receipt-'));
  tempDirs.push(base);
  const repo = path.join(base, 'repo');
  const receiptDir = path.join(base, 'receipts');
  fs.mkdirSync(repo, { recursive: true });
  fs.mkdirSync(receiptDir, { recursive: true });
  for (const rel of [...RULE_FILES, ...SCRIPT_FILES]) {
    const dest = path.join(repo, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(path.join(ROOT, rel), dest);
  }
  fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(repo, 'node_modules'), 'junction');
  return { repo, receiptDir };
}

function runTsx(repo: string, receiptDir: string, args: string[]): { status: number | null; stdout: string; stderr: string } {
  const run = spawnSync(TSX, ['scripts/agent-rules.ts', ...args], {
    cwd: repo,
    encoding: 'utf8',
    env: { ...process.env, CI: '1', VITEST: 'true', PF_RULES_RECEIPT_DIR: receiptDir },
  });
  return { status: run.status, stdout: run.stdout ?? '', stderr: run.stderr ?? '' };
}

describe('agent-rules check (receipt gate)', () => {
  it('fails with no receipt', () => {
    const { repo, receiptDir } = buildCheckout();
    const r = runTsx(repo, receiptDir, ['--check', '--require']);
    expect(r.status).toBe(1);
    expect(`${r.stdout}\n${r.stderr}`).toContain('no session receipt');
  });

  it('passes with a valid receipt', () => {
    const { repo, receiptDir } = buildCheckout();
    expect(runTsx(repo, receiptDir, ['--load']).status).toBe(0);
    const r = runTsx(repo, receiptDir, ['--check', '--require']);
    expect(r.status).toBe(0);
  });

  it('fails with a stale receipt', () => {
    const { repo, receiptDir } = buildCheckout();
    expect(runTsx(repo, receiptDir, ['--load']).status).toBe(0);
    fs.appendFileSync(path.join(repo, 'docs/agent/rules/GUARDRAILS.md'), '\nchanged after load\n');
    const r = runTsx(repo, receiptDir, ['--check', '--require']);
    expect(r.status).toBe(1);
    expect(`${r.stdout}\n${r.stderr}`).toContain('changed after this session loaded the rules');
  });
});
