import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { AGENT_PRIMERS } from '../../../scripts/regen-agent-config';

/**
 * `verify:agent-doc-links` resolves a `#fragment` against the headings of the file it opens, under
 * GitHub's slug rules. The rule is easy to get subtly wrong — an em dash, a repeated heading, an
 * explicit `<a id>` — so a scratch tree is run through the real gate instead of a copy of its logic.
 * Each primer is stubbed empty: the gate's other job (a carrier link resolving at its own depth) must
 * not make these anchor cases pass by accident.
 */
const REPO = process.cwd();
const TSX_BIN = path.join(REPO, 'node_modules', '.bin', 'tsx');
const scratchDirs: string[] = [];

const scratchRepo = (docs: Record<string, string>): string => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-doc-links-'));
  scratchDirs.push(dir);
  for (const root of ['docs/agent', 'docs/knowledge', 'docs/decisions']) {
    fs.mkdirSync(path.join(dir, root), { recursive: true });
  }
  for (const primer of AGENT_PRIMERS) {
    const file = path.join(dir, primer.path);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, '');
  }
  for (const [relative, body] of Object.entries(docs)) {
    const file = path.join(dir, relative);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, body);
  }
  return dir;
};

const runGate = (cwd: string): { code: number; output: string } => {
  try {
    const output = execFileSync(TSX_BIN, [path.join(REPO, 'scripts', 'verify-agent-doc-links.ts')], {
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

afterEach(() => {
  for (const dir of scratchDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

describe('verify:agent-doc-links fragments', () => {
  it('accepts a slug with punctuation, a repeated heading suffix and an explicit anchor', () => {
    const dir = scratchRepo({
      'docs/agent/page.md': [
        '# Phase 2 — Repo & Git environment',
        '',
        '## Repeat',
        '',
        '## Repeat',
        '',
        '<a id="manual"></a>',
        '',
        '[slug](#phase-2--repo--git-environment) [second](#repeat-1) [anchored](#manual)',
        '',
        '## Repeat',
        '',
        '[first repeat](#repeat) [third repeat](#repeat-2)',
        '',
      ].join('\n'),
    });
    const result = runGate(dir);
    expect(result.output).toContain('PASS');
    expect(result.code).toBe(0);
  });

  it('fails a fragment no heading in the target produces, and says which heading is missing', () => {
    const dir = scratchRepo({
      'docs/agent/page.md': '[elsewhere](./target.md#phase-9--renamed-section)\n',
      'docs/agent/target.md': '# Phase 2 — Repo & Git environment\n',
    });
    const result = runGate(dir);
    expect(result.code).toBe(1);
    expect(result.output).toContain(
      'no heading `#phase-9--renamed-section` in docs/agent/target.md'
    );
  });

  it('checks the knowledge, decision and top-level docs pages too', () => {
    const dir = scratchRepo({
      'docs/knowledge/01-overview.md': '[the map](../knowledge/missing-chapter.md)\n',
      'docs/decisions/README.md': '[a page](./notes.md)\n',
      'docs/SKILL.md': '[a spec](./SKILL_SPEC.md)\n',
    });
    const result = runGate(dir);
    expect(result.code).toBe(1);
    expect(result.output).toContain('no such file (docs/knowledge/missing-chapter.md)');
    expect(result.output).toContain('no such file (docs/decisions/notes.md)');
    expect(result.output).toContain('no such file (docs/SKILL_SPEC.md)');
  });

  it('fails closed when a doc folder it reads is gone, instead of silently checking nothing', () => {
    const dir = scratchRepo({});
    fs.rmSync(path.join(dir, 'docs/knowledge'), { recursive: true, force: true });
    const result = runGate(dir);
    expect(result.code).toBe(1);
    expect(result.output).toContain('docs/knowledge');
    expect(result.output).toContain('unchecked');
  });

  it('resolves an anchor-only link against its own file, including inside a generated primer', () => {
    const dir = scratchRepo({
      'docs/agent/page.md': '# Kept\n\n## Dropped\n',
      'GEMINI.md': '[self](#retired-section)\n',
    });
    const result = runGate(dir);
    expect(result.code).toBe(1);
    expect(result.output).toContain('no heading `#retired-section` in GEMINI.md');
  });
});
