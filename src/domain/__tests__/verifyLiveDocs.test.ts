import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

/**
 * `verify:live-docs` guards the short live list of A3-5 docs pages. It fails closed on a docs page
 * that has no reader and no line in `docs/agent/LIVE_DOCS.txt`, and passes once that page is listed
 * or deleted. The gate reads `process.cwd()`, so a scratch tree proves all three states.
 */
const REPO = process.cwd();
const TSX_BIN = path.join(REPO, 'node_modules', '.bin', 'tsx');
const LIST = 'docs/agent/LIVE_DOCS.txt';
const FAKE_PAGE = 'docs/agent/state/fake-page-2026-12-19.md';
const scratchDirs: string[] = [];

const scratchTree = (files: Record<string, string>): string => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'live-docs-'));
  scratchDirs.push(dir);
  for (const [relative, body] of Object.entries(files)) {
    const file = path.join(dir, relative);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, body);
  }
  return dir;
};

const runGate = (cwd: string): { code: number; output: string } => {
  try {
    const output = execFileSync(TSX_BIN, [path.join(REPO, 'scripts', 'verify-live-docs.ts')], {
      cwd,
      encoding: 'utf8',
      stdio: 'pipe',
    });
    return { code: 0, output };
  } catch (error) {
    const failure = error as { status?: number; stdout?: string; stderr?: string };
    return { code: failure.status ?? 1, output: `${failure.stdout ?? ''}${failure.stderr ?? ''}` };
  }
};

const HEADER = [
  '# A3-5 docs pages that must stay',
  '# One line each: docs/<path> — <why it stays>.',
  '',
].join('\n');

afterEach(() => {
  for (const dir of scratchDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

describe('verify:live-docs', () => {
  it('fails a made-up page with no reader and no live-list line, naming the page and why', () => {
    const dir = scratchTree({
      [LIST]: HEADER,
      [FAKE_PAGE]: '# Made up\n',
    });
    const result = runGate(dir);
    expect(result.code).toBe(1);
    expect(result.output).toContain(FAKE_PAGE);
    expect(result.output).toContain('has no reader');
    expect(result.output).toContain(`not named in ${LIST}`);
  });

  it('passes the same page once it is listed', () => {
    const dir = scratchTree({
      [LIST]: `${HEADER}${FAKE_PAGE} — live reader: kept for the test\n`,
      [FAKE_PAGE]: '# Made up\n',
    });
    const result = runGate(dir);
    expect(result.code).toBe(0);
    expect(result.output).toContain('PASS');
  });

  it('passes once the same page is deleted', () => {
    const dir = scratchTree({ [LIST]: HEADER });
    const result = runGate(dir);
    expect(result.code).toBe(0);
    expect(result.output).toContain('PASS');
  });

  it('reports a reader when an unlisted page has one and still asks for its list line', () => {
    const dir = scratchTree({
      'AGENTS.md': 'Read `docs/agent/rules/fake-rule.md` first.\n',
      [LIST]: HEADER,
      'docs/agent/rules/fake-rule.md': '# Rule\n',
    });
    const result = runGate(dir);
    expect(result.code).toBe(1);
    expect(result.output).toContain('docs/agent/rules/fake-rule.md');
    expect(result.output).toContain('has a reader');
    expect(result.output).toContain('AGENTS.md');
  });
});
