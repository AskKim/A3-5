/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: These tests prove the two shared architecture helpers on the cases a gate
 * run never shows: a skip-table line that is not a skip row, a skip table with no rows, and a
 * module graph with no cycle.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Drives `scripts/lib/skip-table.ts` and `scripts/lib/module-cycles.ts` with both modules real.
 * The only edges are the text passed to the skip-table helpers and a throwaway directory tree in
 * the OS temp folder for the cycle walker.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  parseSkipTableRow,
  rewriteSkipTableRow,
  skipTableFigureProblems,
  skipTableRows,
} from '../skip-table';
import { findModuleCycles } from '../module-cycles';

describe('skip-table', () => {
  it('returns null for prose, a header row and a sizes-table row that is not a skip row', () => {
    expect(parseSkipTableRow('Some prose about the reading map.')).toBeNull();
    expect(parseSkipTableRow('| File | Bytes | How to read it |')).toBeNull();
    expect(parseSkipTableRow('| `FREEBUFF.md` | Freebuff delta only | 7,279 |')).toBeNull();
    expect(parseSkipTableRow('')).toBeNull();
  });

  it('parses a skip row and keeps its spacing, figure and prose', () => {
    const row = parseSkipTableRow(
      '| `KNOWLEDGE_BASE.md` | 125,127 | `rg` it for one answer |'
    );
    expect(row).toEqual({
      path: 'KNOWLEDGE_BASE.md',
      bytes: 125127,
      prefix: '| `KNOWLEDGE_BASE.md` | ',
      suffix: ' |',
      rest: ' `rg` it for one answer |',
    });
  });

  it('refuses a digit run too large to be a finite byte figure', () => {
    expect(parseSkipTableRow(`| \`HUGE.md\` | ${'9'.repeat(400)} | note |`)).toBeNull();
  });

  it('rewrites a skip row and leaves any other line unchanged', () => {
    expect(
      rewriteSkipTableRow('| `KNOWLEDGE_BASE.md` | 125,127 | `rg` it for one answer |', 2048)
    ).toBe('| `KNOWLEDGE_BASE.md` | 2,048 | `rg` it for one answer |');
    expect(rewriteSkipTableRow('| `FREEBUFF.md` | Freebuff delta only | 7,279 |', 2048)).toBe(
      '| `FREEBUFF.md` | Freebuff delta only | 7,279 |'
    );
  });

  it('returns only the skip rows in order and an empty list when the pattern matches nothing', () => {
    const text = [
      '# Reading map',
      '',
      '| `A.md` | 1,000 | first |',
      '| `B.md` | prose | not a skip row |',
      '| `C.md` | 2,500 | second |',
    ].join('\n');
    expect(skipTableRows(text).map((row) => [row.path, row.bytes])).toEqual([
      ['A.md', 1000],
      ['C.md', 2500],
    ]);
    expect(skipTableRows('No table rows here.\n| `FREEBUFF.md` | Freebuff delta only | 7,279 |')).toEqual(
      []
    );
  });

  it('reports no problems for matching rows and an empty table', () => {
    const text = '| `A.md` | 1,000 | first |\n| `B.md` | 2,500 | second |';
    expect(skipTableFigureProblems(text, (rel) => (rel === 'A.md' ? 1000 : 2500))).toEqual([]);
    expect(skipTableFigureProblems('No skip rows here.', () => undefined)).toEqual([]);
  });

  it('reports a mismatched figure and a path the measurement cannot resolve', () => {
    const text = '| `A.md` | 1,000 | first |\n| `GONE.md` | 500 | missing |';
    expect(skipTableFigureProblems(text, (rel) => (rel === 'A.md' ? 2048 : undefined))).toEqual([
      'the skip row for `A.md` states 1,000 B but the file measures 2,048 B; run `npm run regen:agent-config`',
      'the skip row for `GONE.md` names a file that is not in the tree',
    ]);
  });
});

describe('module-cycles', () => {
  const roots: string[] = [];

  function makeTree(files: Record<string, string>): string {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'module-cycles-'));
    roots.push(root);
    for (const [rel, content] of Object.entries(files)) {
      const abs = path.join(root, rel);
      fs.mkdirSync(path.dirname(abs), { recursive: true });
      fs.writeFileSync(abs, content, 'utf8');
    }
    return root;
  }

  afterEach(() => {
    for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
  });

  it('returns an empty list for an acyclic graph and walks every skip and resolution arm', () => {
    const root = makeTree({
      'src/domain/a.ts': [
        "import b from './b';",
        "import deep from './nested/deep';",
        "import c from './c';",
        "import data from './data.json';",
        "import missing from './missing';",
        "import react from 'react';",
        "import engine from '@engine';",
        "import helper from '@engine/helper';",
        "import features from '@features';",
        "import thing from '@features/thing';",
        "import app from '@app';",
        "import appThing from '@app/thing';",
      ].join('\n'),
      'src/domain/b.ts': "import d from './d';",
      'src/domain/c.ts': "export type { D } from './d';",
      'src/domain/d.ts': 'export type D = string;',
      'src/domain/data.json': '{}',
      'src/domain/nested/deep.ts': 'export const deep = 1;',
      'src/domain/ignored.test.ts': "import a from './a';",
      'src/domain/notes.md': '# notes',
      'src/domain/__tests__/inside.test.ts': "import a from '../a';",
      'src/domain/node_modules/pkg.ts': "import a from '../a';",
      'src/domain/dist/bundle.ts': "import a from '../a';",
      'packages/engine/src/engine/index.ts': "import helper from './helper';",
      'packages/engine/src/engine/helper.tsx': 'export const helper = 1;',
      'packages/engine/src/features/index.tsx': 'export const features = 1;',
      'packages/engine/src/features/thing.ts': 'export const thing = 1;',
      'src/app/index.ts': 'export const app = 1;',
      'src/app/thing.ts': 'export const appThing = 1;',
    });

    expect(
      findModuleCycles(root, [
        'src/domain',
        'packages/engine/src/engine',
        'packages/engine/src/features',
        'src/app',
      ])
    ).toEqual([]);
    expect(findModuleCycles(root, ['src/does-not-exist'])).toEqual([]);
  });

  it('finds cycles through relative, alias and index imports and sorts the lines', () => {
    const root = makeTree({
      'src/domain/one.ts': "import two from './two';",
      'src/domain/two.ts': "import one from './one';",
      'src/domain/three.ts': "import four from './four';",
      'src/domain/four.ts': "import three from './three';",
      'src/domain/self.ts': "import self from './self';",
      'src/domain/entry.ts': "import engine from '@engine';",
      'packages/engine/src/engine/index.ts': "import entry from '../../../../src/domain/entry';",
    });

    expect(findModuleCycles(root, ['src/domain', 'packages/engine/src/engine'])).toEqual([
      'src/domain/entry.ts -> packages/engine/src/engine/index.ts -> src/domain/entry.ts',
      'src/domain/four.ts -> src/domain/three.ts -> src/domain/four.ts',
      'src/domain/one.ts -> src/domain/two.ts -> src/domain/one.ts',
      'src/domain/self.ts -> src/domain/self.ts',
    ]);
  });
});
