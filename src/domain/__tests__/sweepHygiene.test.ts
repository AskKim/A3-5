/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: These tests hold the Node runtime guardrails still. They prove a bare major
 * in `.nvmrc` and a major-only floor in `engines.node` pass on any `22.x` minor, while a minor pin,
 * a mismatched major or `engine-strict=true` in `.npmrc` fails — and that a runner on another major
 * warns instead of failing.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Each case builds an isolated root with `mkdtempSync` so the real repository is never read or
 * touched; `afterEach` removes them. `checkNodeRuntimeParity` is pure, so the running Node is passed
 * in explicitly and no test depends on the major this machine happens to provide.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { checkNodeRuntimeParity } from '../../../scripts/verify-sweep-hygiene';

const roots: string[] = [];

interface RootFiles {
  nvmrc?: string;
  engines?: string | null;
  npmrc?: string;
}

function makeRoot(files: RootFiles = {}): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sweep-hygiene-'));
  roots.push(root);
  if (files.nvmrc !== undefined) fs.writeFileSync(path.join(root, '.nvmrc'), files.nvmrc);
  const engines = files.engines === undefined ? '>=22' : files.engines;
  const pkg = engines === null ? {} : { engines: { node: engines } };
  fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify(pkg));
  if (files.npmrc !== undefined) fs.writeFileSync(path.join(root, '.npmrc'), files.npmrc);
  return root;
}

afterEach(() => {
  for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
});

describe('checkNodeRuntimeParity', () => {
  it.each(['22.12.0', '22.19.0', '22.23.5'])(
    'passes cleanly on a Node %s minor with a bare major and a major-only floor',
    (runningNode) => {
      const root = makeRoot({ nvmrc: '22\n', engines: '>=22', npmrc: 'legacy-peer-deps=true\n' });
      const result = checkNodeRuntimeParity(root, runningNode);
      expect(result.problems).toEqual([]);
      expect(result.warnings).toEqual([]);
      expect(result.nvmrc).toBe('22');
    }
  );

  it('warns without failing when the running major differs from .nvmrc', () => {
    const root = makeRoot({ nvmrc: '22\n', engines: '>=22' });
    const result = checkNodeRuntimeParity(root, '24.22.1');
    expect(result.problems).toEqual([]);
    expect(result.warnings).toHaveLength(1);
    expect(result.warnings[0]).toContain('24.22.1');
    expect(result.warnings[0]).toContain('22');
  });

  it('fails when .nvmrc pins a minor or patch or includes a leading v', () => {
    const dotted = checkNodeRuntimeParity(makeRoot({ nvmrc: '22.23.5\n', engines: '>=22' }), '22.23.5');
    expect(dotted.problems.join('\n')).toContain('bare major integer');

    const prefixed = checkNodeRuntimeParity(makeRoot({ nvmrc: 'v22\n', engines: '>=22' }), '22.23.5');
    expect(prefixed.problems.join('\n')).toContain('bare major integer');
  });

  it('normalizes a leading v on runningNode when comparing majors', () => {
    const root = makeRoot({ nvmrc: '22\n', engines: '>=22' });
    const result = checkNodeRuntimeParity(root, 'v22.23.5');
    expect(result.problems).toEqual([]);
    expect(result.warnings).toEqual([]);
  });

  it('fails when engines.node pins a minor or patch', () => {
    const root = makeRoot({ nvmrc: '22\n', engines: '>=22.22.2' });
    const result = checkNodeRuntimeParity(root, '22.22.2');
    expect(result.problems.join('\n')).toContain('major-only floor');
  });

  it('fails when engines.node names a different major', () => {
    const root = makeRoot({ nvmrc: '22\n', engines: '>=24' });
    const result = checkNodeRuntimeParity(root, '24.22.1');
    expect(result.problems.join('\n')).toContain('different runtime');
  });

  it('fails when .npmrc enables engine-strict, and ignores it when commented out', () => {
    const strict = checkNodeRuntimeParity(
      makeRoot({ nvmrc: '22\n', engines: '>=22', npmrc: 'legacy-peer-deps=true\nengine-strict=true\n' }),
      '22.23.5'
    );
    expect(strict.problems.join('\n')).toContain('engine-strict=true');

    const commented = checkNodeRuntimeParity(
      makeRoot({ nvmrc: '22\n', engines: '>=22', npmrc: '# engine-strict=true\n' }),
      '22.23.5'
    );
    expect(commented.problems).toEqual([]);
  });

  it('fails when .nvmrc or engines.node is missing', () => {
    expect(checkNodeRuntimeParity(makeRoot({ engines: '>=22' }), '22.23.5').problems.join('\n')).toContain(
      '.nvmrc is missing'
    );
    expect(
      checkNodeRuntimeParity(makeRoot({ nvmrc: '22\n', engines: null }), '22.23.5').problems.join('\n')
    ).toContain('no `engines.node` range');
  });
});
