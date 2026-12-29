// @vitest-environment node
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves `npm run land` refuses a land without a fresh rules receipt even when
 * `CI` is set, and passes after `npm run rules:load` in the same checkout.
 * PART 2 — FOR AI / DEVELOPERS: Builds a throwaway git repo with the rule files and the land
 * scripts, writes the session receipt under a temp `PF_RULES_RECEIPT_DIR`, and runs `--dry-run`
 * with `CI=1` before and after `agent-rules.ts --load`. No remote push happens.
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
  'docs/user-terms/LANDING.md',
  'docs/agent/rules/REPORTING_RULES.md',
  'docs/agent/rules/GUARDRAILS.md',
];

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
const tempDirs: string[] = [];

beforeAll(() => {
  for (const [key, value] of Object.entries(GIT_HERMETIC_ENV)) {
    savedGitEnv[key] = process.env[key];
    process.env[key] = value;
  }
});
afterAll(() => {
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

function buildCheckout(): { repo: string; receiptDir: string } {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'land-rules-receipt-'));
  tempDirs.push(base);
  const repo = path.join(base, 'repo');
  const receiptDir = path.join(base, 'receipts');
  fs.mkdirSync(receiptDir, { recursive: true });

  for (const rel of [...RULE_FILES, ...SCRIPT_FILES]) {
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

function runTsx(
  repo: string,
  receiptDir: string,
  script: string,
  args: string[]
): { status: number | null; stdout: string; stderr: string } {
  const run = spawnSync(TSX, [script, ...args], {
    cwd: repo,
    encoding: 'utf8',
    env: {
      ...process.env,
      CI: '1',
      VITEST: 'true',
      PF_RULES_RECEIPT_DIR: receiptDir,
    },
  });
  return { status: run.status, stdout: run.stdout ?? '', stderr: run.stderr ?? '' };
}

describe('npm run land rules receipt gate', () => {
  it('refuses a land without a receipt even when CI is set, and passes after rules:load', () => {
    const { repo, receiptDir } = buildCheckout();
    const landArgs = ['--dry-run', '--repo', 'AskKim/A3-5'];

    const before = runTsx(repo, receiptDir, 'scripts/land.ts', landArgs);
    expect(before.status).toBe(1);
    expect(`${before.stdout}\n${before.stderr}`).toContain('npm run rules:load');

    const load = runTsx(repo, receiptDir, 'scripts/agent-rules.ts', ['--load']);
    expect(load.status).toBe(0);

    const after = runTsx(repo, receiptDir, 'scripts/land.ts', landArgs);
    expect(after.status).toBe(0);
    expect(after.stdout).toContain('dry run');
  });
});
