import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

/**
 * Two gates claimed more than they checked: the facade door only matched `from '…'` specifiers, so a
 * dynamic import walked past it, and the contract gate accepted any historical changelog entry, so a
 * snapshot edit plus the two declared lines landed with no reason. Both scripts take their tree from
 * `process.cwd()`, so a scratch tree is enough to prove they fail closed.
 */
const REPO = process.cwd();
const scratchDirs: string[] = [];

const scratchRepo = (): string => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-probe-'));
  scratchDirs.push(dir);
  return dir;
};

/**
 * The gate's own runner, not `npx`: `npx tsx` fails on the supported Node 26 with
 * `Class extends value undefined` before the script runs, which turned three of these tests red on the
 * one runtime that ships. The local binary is the same tsx the npm scripts use.
 */
const TSX = path.join(REPO, 'node_modules', '.bin', process.platform === 'win32' ? 'tsx.cmd' : 'tsx');

const runGate = (script: string, cwd: string): { code: number; output: string } => {
  try {
    const output = execFileSync(TSX, [path.join(REPO, 'scripts', script)], {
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

describe('gate scripts fail closed', () => {
  it('verify:facades fails a component that reaches the store by dynamic import', () => {
    const dir = scratchRepo();
    fs.mkdirSync(path.join(dir, 'src/components'), { recursive: true });
    fs.writeFileSync(
      path.join(dir, 'src/components/__probe.tsx'),
      "export const load = () => import('@/hooks/useWorkspaceStore');\n"
    );
    const result = runGate('verify-facades.ts', dir);
    expect(result.code).not.toBe(0);
    expect(result.output).toContain('imports the workspace store directly');
  });

  it('verify:facades still fails a static import and passes a clean tree', () => {
    const dir = scratchRepo();
    fs.mkdirSync(path.join(dir, 'src/components'), { recursive: true });
    fs.writeFileSync(
      path.join(dir, 'src/components/__static.tsx'),
      "import { useWorkspaceStore } from '@/hooks/useWorkspaceStore';\n"
    );
    expect(runGate('verify-facades.ts', dir).code).not.toBe(0);
    fs.rmSync(path.join(dir, 'src/components/__static.tsx'));
    fs.writeFileSync(path.join(dir, 'src/components/__clean.tsx'), 'export const x = 1;\n');
    expect(runGate('verify-facades.ts', dir).code).toBe(0);
  });

  it('verify:contract fails a snapshot change with no fingerprint in the changelog', () => {
    const dir = scratchRepo();
    const snapshotPath = path.join(dir, 'src/hooks/__tests__/storeContract.keys.json');
    fs.mkdirSync(path.dirname(snapshotPath), { recursive: true });
    fs.mkdirSync(path.join(dir, 'docs/contracts'), { recursive: true });
    const bytes = Buffer.from(JSON.stringify(['addAnimal', 'removeAnimal'], null, 2));
    fs.writeFileSync(snapshotPath, bytes);
    const hash = createHash('sha256').update(bytes).digest('hex');
    const doc = (changelogTail: string) =>
      `# Contract\n\n## Rules\n\n## Current\n\n- Keys: 2\n- SHA-256: ${hash}\n\n## Changelog\n\n- 2026-11-27 · 2 keys · Initial freeze (IMP-101).\n${changelogTail}`;
    const docPath = path.join(dir, 'docs/contracts/store-contract.md');

    fs.writeFileSync(docPath, doc(''));
    const stale = runGate('verify-contract-changelog.ts', dir);
    expect(stale.code).not.toBe(0);
    expect(stale.output).toContain('carries the current snapshot fingerprint');

    fs.writeFileSync(
      docPath,
      doc(`- 2026-12-02 · 2 keys · Added a key · sha256:${hash.slice(0, 12)}\n`)
    );
    expect(runGate('verify-contract-changelog.ts', dir).code).toBe(0);
  });
});
