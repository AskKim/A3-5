/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The tests behind the one-file-per-author ask line. They prove two authors
 * asking at the same moment keep both questions and one index that lists both, that a hand-edited
 * index fails the check and the one command fixes it, that an answer lands in the answerer's own file
 * and closes the question, and that the helper refuses to write in another author's file.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Each case builds a throwaway ask line in a temp folder with the real template, appends through the
 * real `appendAskEntry` (the function `npm run ask:append` calls), and reads the files back as text.
 * No case touches `docs/agent/team/ask/`, so a broken case cannot damage the real ask line, and the
 * fixture goes through the same generator the helper runs — a fixture with its own writer would prove
 * nothing.
 */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  appendAskEntry,
  ASK_AUTHORS,
  ASK_DIR,
  ASK_INDEX_PATH,
  askFileTemplate,
  checkAskIndex,
} from '../../../scripts/lib/teamAsk';

const roots: string[] = [];

/** An ask line of seven empty author files and a generated index, in a folder of its own. */
function makeAsk(): string {
  const root = mkdtempSync(join(tmpdir(), 'team-ask-'));
  roots.push(root);
  mkdirSync(join(root, ASK_DIR), { recursive: true });
  for (const author of ASK_AUTHORS) {
    writeFileSync(join(root, ASK_DIR, `${author}.md`), askFileTemplate(author), 'utf8');
  }
  appendAskEntry({
    root,
    author: 'frank',
    question: 'does this folder hold one file per author?',
    at: new Date('2026-12-13T15:45:00-06:00'),
  });
  return root;
}

function read(root: string, relative: string): string {
  return readFileSync(join(root, relative), 'utf8');
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('the ask line keeps one file per author', () => {
  it('signs seven short names, casey and dana included', () => {
    expect(ASK_AUTHORS).toEqual(['bea', 'bo', 'terry', 'jamie', 'frank', 'casey', 'dana', 'nora']);
  });

  it('keeps two authors’ questions intact and regenerates one index that holds both', () => {
    const root = makeAsk();
    appendAskEntry({
      root,
      author: 'bea',
      question: 'who owns the ceiling re-record?',
      at: new Date('2026-12-13T16:00:00-06:00'),
    });
    appendAskEntry({
      root,
      author: 'bo',
      question: 'does the index list an open count?',
      at: new Date('2026-12-13T16:01:00-06:00'),
    });

    const bea = read(root, `${ASK_DIR}/bea.md`);
    const bo = read(root, `${ASK_DIR}/bo.md`);
    const index = read(root, ASK_INDEX_PATH);

    expect(bea).toContain('who owns the ceiling re-record?');
    expect(bea).not.toContain('does the index list an open count?');
    expect(bo).toContain('does the index list an open count?');
    expect(bo).not.toContain('who owns the ceiling re-record?');
    expect(index).toContain('2026-12-13 16:00 CST');
    expect(index).toContain('2026-12-13 16:01 CST');
    expect(index).toContain('who owns the ceiling re-record?');
    expect(index).toContain('does the index list an open count?');
    expect(checkAskIndex(root).problems).toEqual([]);
  });

  it('fails on a hand-edited index and passes again after the helper runs', () => {
    const root = makeAsk();
    const indexPath = join(root, ASK_INDEX_PATH);
    writeFileSync(
      indexPath,
      read(root, ASK_INDEX_PATH).replace('does this folder hold one file per author?', 'a gist nobody wrote'),
      'utf8'
    );

    const stale = checkAskIndex(root);
    expect(stale.problems).toHaveLength(1);
    expect(stale.problems[0]).toContain('docs/agent/team/ask/INDEX.md');
    expect(stale.problems[0]).toContain('npm run ask:index');

    appendAskEntry({ root, author: 'terry', question: 'a new question after the hand edit' });

    expect(checkAskIndex(root).problems).toEqual([]);
    const rebuilt = read(root, ASK_INDEX_PATH);
    expect(rebuilt).toContain('a new question after the hand edit');
    expect(rebuilt).not.toContain('a gist nobody wrote');
  });

  it('puts an answer in the answerer’s own file and closes the question', () => {
    const root = makeAsk();
    const index = read(root, ASK_INDEX_PATH);
    expect(index).toContain('| [frank](./frank.md) | ');
    expect(index).toMatch(/\| \[frank\]\(\.\/frank\.md\) \| [^|]+ \| 1 \|/);

    appendAskEntry({
      root,
      author: 'bea',
      answer: 'one file each, and the index counts the open ones',
      answered: 'npm run verify:ask on the folder',
      answers: 'frank.md 2026-12-13 15:45 CST',
    });

    const bea = read(root, `${ASK_DIR}/bea.md`);
    expect(bea).toContain('- Answers: frank.md 2026-12-13 15:45 CST');
    expect(bea).toContain('- Answered: npm run verify:ask on the folder');
    expect(read(root, `${ASK_DIR}/frank.md`)).not.toContain('one file each, and the index counts');
    expect(read(root, ASK_INDEX_PATH)).toMatch(/\| \[frank\]\(\.\/frank\.md\) \| [^|]+ \| 0 \|/);
    expect(checkAskIndex(root).problems).toEqual([]);
  });

  it('refuses to write into another author’s file', () => {
    const root = makeAsk();
    const before = read(root, `${ASK_DIR}/bo.md`);

    expect(() =>
      appendAskEntry({
        root,
        author: 'bea',
        question: 'a question aimed at the wrong file',
        file: `${ASK_DIR}/bo.md`,
      })
    ).toThrow(/bea writes only to docs\/agent\/team\/ask\/bea\.md/);
    expect(read(root, `${ASK_DIR}/bo.md`)).toBe(before);

    expect(() => appendAskEntry({ root, author: 'nobody', question: 'x' })).toThrow(/not on the ask roster/);
    expect(() => appendAskEntry({ root, author: 'Buffy A', question: 'x' })).toThrow(/signs as bea/);
  });
});
