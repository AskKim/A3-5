/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A merge must never end looking clean with a pre-merge ledger still in the
 * tree, so the missing-`node_modules` path and a dying render step both fail loudly now.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The merge-time renderer used to warn `node_modules missing` and exit 0, which is how a chat
 * resumed onto a dirty render; the render steps were also swallowed by `|| true`. These
 * drive the real `scripts/post-git-merge.sh` against a throwaway repository, because the failure
 * paths only exist in that shell script: no `node_modules` must exit 1 with a `STALE RENDERS` block,
 * a failing step must do the same, and `--stage` must still stage a fresh render (and refuse one it
 * could not produce, since `pre-commit` aborts on a non-zero exit).
 */

import { spawnSync } from 'node:child_process';
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';

const HOOK = join(process.cwd(), 'scripts/post-git-merge.sh');
const RENDERED = [
  'MODULES.md',
  'EXTRACTION_INVENTORY.md',
  'KNOWLEDGE_BASE.md',
  'docs/HUMAN_ACK.md',
  // The generated agent primers, the reading map's byte table and the survey page's measured sizes
  // are staged beside the ledgers.
  'GEMINI.md',
  'FREEBUFF.md',
  'CLAUDE.md',
  '.github/copilot-instructions.md',
  '.cursor/rules/project.mdc',
  '.windsurfrules',
  '.clinerules',
  '.roorules',
  '.roo/rules/project.md',
  'docs/agent/AGENT_READING_MAP.md',
  'docs/agent/PLATFORM_RULES_FINDINGS.md',
];

/** Write every rendered file, creating the directory a nested one needs. */
function writeRenders(dir: string, body: string): void {
  for (const file of RENDERED) {
    mkdirSync(dirname(join(dir, file)), { recursive: true });
    writeFileSync(join(dir, file), body);
  }
}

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

/** A stand-in command first on PATH, so a render step never needs the real toolchain. */
function stubBin(dir: string, name: string, body: string): string {
  const bin = join(dir, 'bin');
  mkdirSync(bin, { recursive: true });
  const file = join(bin, name);
  writeFileSync(file, `#!/bin/sh\n${body}\n`);
  chmodSync(file, 0o755);
  return bin;
}

/** A stub `npx` first on PATH, so a render step never needs the real toolchain. */
function stubNpx(dir: string, body: string): string {
  return `${stubBin(dir, 'npx', body)}:${process.env.PATH ?? ''}`;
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
    const result = run(dir, [], stubNpx(dir, 'exit 1'));
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('STALE RENDERS');
    expect(result.stderr).toContain("the step 'module list' failed");
  });

  it('stages the fresh renders with --stage so the commit cannot carry the old ones', () => {
    const dir = fixture();
    mkdirSync(join(dir, 'node_modules'));
    writeRenders(dir, '# fresh render\n');
    const bin = stubBin(dir, 'npm', 'exit 0');
    const node = stubBin(dir, 'node', 'exit 0');
    const result = run(dir, ['--stage'], `${bin}:${node}:${stubNpx(dir, 'exit 0')}`);
    expect(result.status, result.stderr).toBe(0);
    const staged = spawnSync('git', ['diff', '--cached', '--name-only'], {
      cwd: dir,
      encoding: 'utf8',
    });
    expect(staged.stdout).toContain('MODULES.md');
  });

  it('rebuilds the knowledge base, so a merge cannot land it stale', () => {
    const dir = fixture();
    mkdirSync(join(dir, 'node_modules'));
    writeRenders(dir, '# stale render\n');
    const log = join(dir, 'renders.log');
    const npm = stubBin(
      dir,
      'npm',
      [
        `echo "$@" >> ${log}`,
        'case "$*" in',
        "  *knowledge:write*) echo '# fresh knowledge base' > KNOWLEDGE_BASE.md ;;",
        'esac',
        'exit 0',
      ].join('\n')
    );
    const node = stubBin(
      dir,
      'node',
      [`echo "$@" >> ${log}`, 'mkdir -p docs', "echo '# fresh owner checks' > docs/HUMAN_ACK.md", 'exit 0'].join('\n')
    );
    const result = run(dir, ['--stage'], `${npm}:${node}:${stubNpx(dir, 'exit 0')}`);
    expect(result.status, result.stderr).toBe(0);
    // The hook must ask for the knowledge render: `verify:knowledge-base` is the gate a merge kept
    // turning red because this script rebuilt the other rendered files and not this one.
    const logText = existsSync(log) ? readFileSync(log, 'utf8') : '';
    expect(logText, 'the merge renderer never asked for a knowledge-base render').toContain(
      'knowledge:write'
    );
    expect(logText, 'the merge renderer never asked for an owner-check render').toContain('human-ack.mjs');
    expect(logText, 'the merge renderer never rebuilt the agent primers').toContain('regen:agent-config');
    expect(existsSync(join(dir, 'KNOWLEDGE_BASE.md'))).toBe(true);
    const staged = spawnSync('git', ['diff', '--cached', '--name-only'], { cwd: dir, encoding: 'utf8' });
    expect(staged.stdout).toContain('KNOWLEDGE_BASE.md');
    expect(staged.stdout).toContain('CLAUDE.md');
    expect(staged.stdout).toContain('.roo/rules/project.md');
    expect(staged.stdout).toContain('docs/agent/AGENT_READING_MAP.md');
  });

  it('refuses the commit when --stage cannot render (pre-commit teeth)', () => {
    const result = run(fixture(), ['--stage']);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('STALE RENDERS');
  });
});
