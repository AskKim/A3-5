// @vitest-environment node
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves `npm run land` refuses a land without fresh startup and landing rules
 * receipts even when `CI` is set, and passes after both `npm run rules:load` and
 * `npm run rules:load -- --landing` in the same checkout. A startup load works without LANDING.md.
 * PART 2 — FOR AI / DEVELOPERS: Builds a throwaway git repo with the rule files and the land
 * scripts, writes the session receipts under a temp `PF_RULES_RECEIPT_DIR`, and runs `--dry-run`
 * with `CI=1` before and after each load. No remote push happens.
 */
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const TSX = path.join(ROOT, 'node_modules', '.bin', process.platform === 'win32' ? 'tsx.cmd' : 'tsx');

const STARTUP_RULE_FILES = [
  'prompts/master_system_prompt.md',
  'docs/user-terms/USER_TERMS.md',
  'docs/user-terms/HOUSEKEEPING.md',
  'docs/agent/rules/GUARDRAILS.md',
  'docs/agent/rules/AGENT_READING_MAP.md',
];

const LANDING_RULE_FILES = ['docs/user-terms/LANDING.md'];

const SCRIPT_FILES = [
  'scripts/agent-rules.ts',
  'scripts/land.ts',
  'scripts/verify-landing-tree.ts',
  'scripts/lib/pushGuard.ts',
];

const GIT_HERMETIC_ENV: Record<string, string> = {
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_CONFIG_GLOBAL: process.platform === 'win32' ? 'NUL' : '/dev/null',
};
const savedGitEnv: Record<string, string | undefined> = {};
const savedPath = process.env.PATH;
const tempDirs: string[] = [];
const fixtureTemplates = new Map<boolean, string>();

beforeAll(() => {
  for (const [key, value] of Object.entries(GIT_HERMETIC_ENV)) {
    savedGitEnv[key] = process.env[key];
    process.env[key] = value;
  }
  // `scripts/land.ts` spawns `npx tsx` for its child checks; npx adds a fresh npm startup to every
  // call. Point npx at the same local tsx binary through a PATH shim so the child checks still run
  // as real processes without paying that startup each time.
  const shimDir = fs.mkdtempSync(path.join(os.tmpdir(), 'land-rules-bin-'));
  tempDirs.push(shimDir);
  const shimPath = path.join(shimDir, process.platform === 'win32' ? 'npx.cmd' : 'npx');
  const shim = process.platform === 'win32'
    ? `@echo off\r\nshift\r\n"${TSX}" %1 %2 %3 %4 %5 %6 %7 %8 %9\r\n`
    : `#!/bin/sh\nif [ "$1" = "tsx" ]; then\n  shift\n  exec "${TSX}" "$@"\nfi\necho "unexpected npx call: $*" >&2\nexit 127\n`;
  fs.writeFileSync(shimPath, shim, 'utf8');
  fs.chmodSync(shimPath, 0o755);
  process.env.PATH = `${shimDir}${path.delimiter}${savedPath ?? ''}`;
  // Build both fixture shapes once here so the three tests can run at the same time without
  // racing to create a template or paying the git setup inside a test.
  fixtureTemplate(true);
  fixtureTemplate(false);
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

function git(dir: string, args: string[]): string {
  const run = spawnSync('git', args, { cwd: dir, encoding: 'utf8' });
  if ((run.status ?? 1) !== 0) {
    throw new Error(`git ${args.join(' ')} failed: ${(run.stderr ?? '').trim()}`);
  }
  return (run.stdout ?? '').trim();
}

function buildCheckoutInto(base: string, includeLanding: boolean): { repo: string; receiptDir: string } {
  const repo = path.join(base, 'repo');
  const receiptDir = path.join(base, 'receipts');
  fs.mkdirSync(receiptDir, { recursive: true });

  const ruleFiles = includeLanding
    ? [...STARTUP_RULE_FILES, ...LANDING_RULE_FILES]
    : STARTUP_RULE_FILES;
  for (const rel of [...ruleFiles, ...SCRIPT_FILES]) {
    const dest = path.join(repo, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(path.join(ROOT, rel), dest);
  }
  // The land script calls `npx tsx` for its child checks; link the real node_modules so it resolves.
  fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(repo, 'node_modules'), 'junction');

  const bare = path.join(base, 'origin.git');
  const template = path.join(base, 'empty-template');
  fs.mkdirSync(template);
  git(base, ['init', '--bare', '-q', '-b', 'main', `--template=${template}`, bare]);
  git(repo, ['init', '-q', '-b', 'main', `--template=${template}`, '.']);
  git(repo, ['config', 'user.email', 'probe@example.com']);
  git(repo, ['config', 'user.name', 'Probe']);
  git(repo, ['config', 'commit.gpgsign', 'false']);
  git(repo, ['add', '-A']);
  git(repo, ['commit', '-qm', 'fixture']);
  git(repo, ['remote', 'add', 'origin', bare]);
  git(repo, ['push', '-q', 'origin', 'main']);
  return { repo, receiptDir };
}

// Build the seed checkout once per landing shape; each test copies it so the git setup is paid
// once per file instead of once per test.
function fixtureTemplate(includeLanding: boolean): string {
  const cached = fixtureTemplates.get(includeLanding);
  if (cached && fs.existsSync(cached)) return cached;
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'land-rules-template-'));
  tempDirs.push(base);
  buildCheckoutInto(base, includeLanding);
  fixtureTemplates.set(includeLanding, base);
  return base;
}

function buildCheckout(includeLanding = true): { repo: string; receiptDir: string } {
  const templateBase = fixtureTemplate(includeLanding);
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'land-rules-receipt-'));
  tempDirs.push(base);
  fs.cpSync(templateBase, base, { recursive: true });
  const repo = path.join(base, 'repo');
  const receiptDir = path.join(base, 'receipts');
  const configPath = path.join(repo, '.git', 'config');
  fs.writeFileSync(
    configPath,
    fs.readFileSync(configPath, 'utf8').split(templateBase).join(base),
    'utf8'
  );
  return { repo, receiptDir };
}

function runTsx(
  repo: string,
  receiptDir: string,
  script: string,
  args: string[]
): Promise<{ status: number | null; stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(TSX, [script, ...args], {
      cwd: repo,
      env: {
        ...process.env,
        CI: '1',
        VITEST: 'true',
        PF_RULES_RECEIPT_DIR: receiptDir,
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk: string) => { stdout += chunk; });
    child.stderr.setEncoding('utf8');
    child.stderr.on('data', (chunk: string) => { stderr += chunk; });
    child.on('error', reject);
    child.on('close', (status) => resolve({ status, stdout, stderr }));
  });
}

describe('npm run land rules receipt gate', () => {
  it.concurrent('refuses a land without receipts even when CI is set, and passes only after startup and landing loads', async () => {
    const { repo, receiptDir } = buildCheckout();
    const landArgs = ['--dry-run', '--repo', 'AskKim/A3-5'];

    const before = await runTsx(repo, receiptDir, 'scripts/land.ts', landArgs);
    expect(before.status).toBe(1);
    expect(`${before.stdout}\n${before.stderr}`).toContain('npm run rules:load');

    const startup = await runTsx(repo, receiptDir, 'scripts/agent-rules.ts', ['--load']);
    expect(startup.status).toBe(0);

    const afterStartup = await runTsx(repo, receiptDir, 'scripts/land.ts', landArgs);
    expect(afterStartup.status).toBe(1);
    expect(`${afterStartup.stdout}\n${afterStartup.stderr}`).toContain('rules:load -- --landing');

    const landing = await runTsx(repo, receiptDir, 'scripts/agent-rules.ts', ['--load', '--landing']);
    expect(landing.status).toBe(0);

    const afterBoth = await runTsx(repo, receiptDir, 'scripts/land.ts', landArgs);
    expect(afterBoth.status).toBe(0);
    expect(afterBoth.stdout).toContain('dry run');
  }, 120_000);

  it.concurrent('refuses a stale landing receipt while the startup receipt stays valid', async () => {
    const { repo, receiptDir } = buildCheckout();
    const landArgs = ['--dry-run', '--repo', 'AskKim/A3-5'];
    expect((await runTsx(repo, receiptDir, 'scripts/agent-rules.ts', ['--load'])).status).toBe(0);
    expect((await runTsx(repo, receiptDir, 'scripts/agent-rules.ts', ['--load', '--landing'])).status).toBe(0);
    expect((await runTsx(repo, receiptDir, 'scripts/land.ts', landArgs)).status).toBe(0);

    fs.appendFileSync(path.join(repo, 'docs/user-terms/LANDING.md'), '\nchanged after load\n');
    git(repo, ['add', 'docs/user-terms/LANDING.md']);
    git(repo, ['commit', '-qm', 'change landing rule']);
    const stale = await runTsx(repo, receiptDir, 'scripts/land.ts', landArgs);
    expect(stale.status).toBe(1);
    expect(`${stale.stdout}\n${stale.stderr}`).toContain('docs/user-terms/LANDING.md — changed after this session loaded the rules');
    expect((await runTsx(repo, receiptDir, 'scripts/agent-rules.ts', ['--check', '--require'])).status).toBe(0);
  }, 120_000);

  it.concurrent('lets a chat load startup rules without LANDING.md in the tree', async () => {
    const { repo, receiptDir } = buildCheckout(false);
    const startup = await runTsx(repo, receiptDir, 'scripts/agent-rules.ts', ['--load']);
    expect(startup.status).toBe(0);
    expect((await runTsx(repo, receiptDir, 'scripts/agent-rules.ts', ['--check', '--require'])).status).toBe(0);

    const landing = await runTsx(repo, receiptDir, 'scripts/agent-rules.ts', ['--load', '--landing']);
    expect(landing.status).toBe(1);
    expect(`${landing.stdout}\n${landing.stderr}`).toContain('docs/user-terms/LANDING.md is missing');

    const land = await runTsx(repo, receiptDir, 'scripts/land.ts', ['--dry-run', '--repo', 'AskKim/A3-5']);
    expect(land.status).toBe(1);
    expect(`${land.stdout}\n${land.stderr}`).toContain('no landing receipt');
  }, 120_000);
});
