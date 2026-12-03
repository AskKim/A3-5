/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A merge must never end looking clean with a pre-merge ledger still in the
 * tree, so the missing-`node_modules` path and a dying render step both fail loudly now.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The merge-time renderer used to warn `node_modules missing` and exit 0, which is how a chat
 * resumed onto a dirty `IMPROVEMENTS.md`; the render steps were also swallowed by `|| true`. These
 * drive the real `scripts/post-git-merge.sh` against a throwaway repository, because the failure
 * paths only exist in that shell script: no `node_modules` must exit 1 with a `STALE RENDERS` block,
 * a failing step must do the same, and `--stage` must still stage a fresh render (and refuse one it
 * could not produce, since `pre-commit` aborts on a non-zero exit).
 */

import { spawnSync } from 'node:child_process';
import { chmodSync, cpSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';

const HOOK = join(process.cwd(), 'scripts/post-git-merge.sh');
// Every path the hook stages, not only the ledger renders: it now rebuilds the knowledge base and
// the owner-check doc too, and a fixture missing one of them made the staging step itself fail.
const RENDERED = [
  'IMPROVEMENTS.md',
  'PROMPT_CHANGES.md',
  'MODULES.md',
  'EXTRACTION_INVENTORY.md',
  'KNOWLEDGE_BASE.md',
  join('docs', 'HUMAN_ACK.md'),
];

/** A throwaway repository holding the real hook and nothing else. */
function fixture(): string {
  const dir = mkdtempSync(join(tmpdir(), 'post-merge-'));
  cpSync(HOOK, join(dir, 'post-git-merge.sh'));
  const init = spawnSync('git', ['init', '-q'], { cwd: dir, encoding: 'utf8' });
  expect(init.status, init.stderr).toBe(0);
  return dir;
}

function run(dir: string, args: string[] = [], path?: string) {
  return spawnSync('sh', ['post-git-merge.sh', ...args], {
    cwd: dir,
    encoding: 'utf8',
    env: path === undefined ? process.env : { ...process.env, PATH: path },
  });
}

/**
 * Stubs every binary a render step can start (`npx` and a bare `node`) first on PATH, so the
 * fixture never needs the real toolchain. The owner-check render is a `node` step, and stubbing
 * only `npx` made this suite red on a tree whose hook was otherwise correct.
 */
function stubBins(dir: string, body: string): string {
  const bin = join(dir, 'bin');
  mkdirSync(bin, { recursive: true });
  for (const name of ['npx', 'node']) {
    const file = join(bin, name);
    writeFileSync(file, `#!/bin/sh\n${body}\n`);
    chmodSync(file, 0o755);
  }
  return `${bin}:${process.env.PATH ?? ''}`;
}

describe('post-merge renderer', () => {
  it('fails loudly when node_modules is missing instead of warning and exiting 0', () => {
    const result = run(fixture());
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('STALE RENDERS');
    expect(result.stderr).toContain('node_modules is missing');
    expect(result.stderr).toContain('npm ci');
  });

  it('fails loudly when a render step dies instead of swallowing it', () => {
    const dir = fixture();
    mkdirSync(join(dir, 'node_modules'));
    const result = run(dir, [], stubBins(dir, 'exit 1'));
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('STALE RENDERS');
    expect(result.stderr).toContain("the step 'registry entries' failed");
  });

  it('stages the fresh renders with --stage so the commit cannot carry the old ones', () => {
    const dir = fixture();
    mkdirSync(join(dir, 'node_modules'));
    for (const file of RENDERED) {
      mkdirSync(dirname(join(dir, file)), { recursive: true });
      writeFileSync(join(dir, file), '# fresh render\n');
    }
    const result = run(dir, ['--stage'], stubBins(dir, 'exit 0'));
    expect(result.status, result.stderr).toBe(0);
    const staged = spawnSync('git', ['diff', '--cached', '--name-only'], {
      cwd: dir,
      encoding: 'utf8',
    });
    expect(staged.stdout).toContain('IMPROVEMENTS.md');
  });

  it('refuses the commit when --stage cannot render (pre-commit teeth)', () => {
    const result = run(fixture(), ['--stage']);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('STALE RENDERS');
  });
});
