/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The tests behind the one-file-per-author wire. They prove two authors adding
 * notes at the same moment keep both notes and one index that lists both, that a hand-edited index
 * fails the check and the one command fixes it, and that the helper refuses to write in another
 * author's file.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Each case builds a throwaway wire in a temp folder with the real template, appends through the real
 * `appendWireEntry` (the function `npm run wire:append` calls), and reads the files back as bytes. No
 * case touches `docs/agent/team/wire/`, so a broken case cannot damage the real wire, and the fixture
 * goes through the same generator the helper runs — a fixture with its own writer would prove nothing.
 */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  appendWireEntry,
  authorFileTemplate,
  checkWireIndex,
  WIRE_AUTHORS,
  WIRE_DIR,
  WIRE_INDEX_PATH,
} from '../../../scripts/lib/teamWire';

const roots: string[] = [];

/** A wire of seven empty author files and a generated index, in a folder of its own. */
function makeWire(): string {
  const root = mkdtempSync(join(tmpdir(), 'team-wire-'));
  roots.push(root);
  mkdirSync(join(root, WIRE_DIR), { recursive: true });
  for (const author of WIRE_AUTHORS) {
    writeFileSync(join(root, WIRE_DIR, `${author}.md`), authorFileTemplate(author), 'utf8');
  }
  appendWireEntry({ root, author: 'frank', did: 'opened the folder', ref: 'chat fixture', waits: 'nobody' });
  return root;
}

function read(root: string, relative: string): string {
  return readFileSync(join(root, relative), 'utf8');
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('the wire keeps one file per author', () => {
  it('signs seven short names, casey and dana included, plus the shared chats file', () => {
    expect(WIRE_AUTHORS).toEqual(['bea', 'bo', 'terry', 'jamie', 'frank', 'casey', 'dana', 'nora', 'chats']);
  });

  it('keeps two authors’ entries intact and regenerates one index that holds both', () => {
    const root = makeWire();
    appendWireEntry({
      root,
      author: 'bea',
      did: 'measured the wire index gate at 5 files',
      ref: 'commit aaaa1111',
      waits: 'bo waits on the howto page',
      at: new Date('2026-12-13T15:00:00-06:00'),
    });
    appendWireEntry({
      root,
      author: 'bo',
      did: 'added the append helper after the refusal',
      ref: 'chat freebuff/fixture',
      waits: 'nobody',
      at: new Date('2026-12-13T15:01:00-06:00'),
    });

    const bea = read(root, `${WIRE_DIR}/bea.md`);
    const bo = read(root, `${WIRE_DIR}/bo.md`);
    const index = read(root, WIRE_INDEX_PATH);

    expect(bea).toContain('measured the wire index gate at 5 files');
    expect(bea).not.toContain('added the append helper after the refusal');
    expect(bo).toContain('added the append helper after the refusal');
    expect(bo).not.toContain('measured the wire index gate at 5 files');
    expect(index).toContain('measured the wire index gate at 5 files');
    expect(index).toContain('added the append helper after the refusal');
    expect(index).toContain('2026-12-13 15:00 CST');
    expect(index).toContain('2026-12-13 15:01 CST');
    expect(checkWireIndex(root).problems).toEqual([]);
  });

  it('keeps a 649-character Ref line whole, past the old 500-character cut, with no ellipsis', () => {
    const root = makeWire();
    const ref = `commit ${'0123456789abcdef'.repeat(41).slice(0, 642)}`;
    expect(ref.length).toBe(649);

    appendWireEntry({ root, author: 'bea', did: 'recorded a long claim', ref, waits: 'nobody' });

    const bea = read(root, `${WIRE_DIR}/bea.md`);
    expect(bea).toContain(`- Ref: ${ref}\n`);
    expect(bea).not.toMatch(/^- Ref: .*…$/m);
    expect(checkWireIndex(root).problems).toEqual([]);
  });

  it('keeps long gist and waits lines whole past their old cuts, with no ellipsis', () => {
    const root = makeWire();
    const did = `measured ${'one two three '.repeat(180).trim()}`;
    const waits = `waits on ${'nobody here '.repeat(110).trim()}`;
    expect(did.length).toBeGreaterThan(2000);
    expect(waits.length).toBeGreaterThan(1000);

    appendWireEntry({ root, author: 'bea', did, ref: 'commit aaaa1111', waits });

    const bea = read(root, `${WIRE_DIR}/bea.md`);
    expect(bea).toContain(`- Did: ${did}\n`);
    expect(bea).toContain(`- Do not repeat: ${waits}\n`);
    expect(bea).not.toMatch(/^- (?:Did|Do not repeat): .*…$/m);
  });

  it('fails on a hand-edited index and passes again after the helper runs', () => {
    const root = makeWire();
    const indexPath = join(root, WIRE_INDEX_PATH);
    writeFileSync(indexPath, read(root, WIRE_INDEX_PATH).replace('opened the folder', 'a gist nobody wrote'), 'utf8');

    const stale = checkWireIndex(root);
    expect(stale.problems).toHaveLength(1);
    expect(stale.problems[0]).toContain('docs/agent/team/wire/INDEX.md');
    expect(stale.problems[0]).toContain('npm run wire:index');

    appendWireEntry({ root, author: 'terry', did: 'a new entry after the hand edit', ref: 'commit bbbb2222', waits: 'nobody' });

    expect(checkWireIndex(root).problems).toEqual([]);
    const rebuilt = read(root, WIRE_INDEX_PATH);
    expect(rebuilt).toContain('a new entry after the hand edit');
    expect(rebuilt).not.toContain('a gist nobody wrote');
  });

  it('refuses to write into another author’s file', () => {
    const root = makeWire();
    const before = read(root, `${WIRE_DIR}/bo.md`);

    expect(() =>
      appendWireEntry({
        root,
        author: 'bea',
        did: 'a note aimed at the wrong file',
        ref: 'commit cccc3333',
        waits: 'nobody',
        file: `${WIRE_DIR}/bo.md`,
      })
    ).toThrow(/bea writes only to docs\/agent\/team\/wire\/bea\.md/);
    expect(read(root, `${WIRE_DIR}/bo.md`)).toBe(before);

    // A name off the roster is refused too, and a legacy name is told what it signs as now.
    expect(() =>
      appendWireEntry({ root, author: 'nobody', did: 'x', ref: 'y', waits: 'z' })
    ).toThrow(/not on the wire roster/);
    expect(() =>
      appendWireEntry({ root, author: 'Buffy A', did: 'x', ref: 'y', waits: 'z' })
    ).toThrow(/signs as bea/);
  });

  it('signs a chat label, and refuses a missing one or a person’s name', () => {
    const root = makeWire();
    appendWireEntry({
      root,
      author: 'chats',
      chat: 'freebuff/e05d8ada',
      did: 'added the chat door to the wire',
      ref: 'chat fixture',
      waits: 'nobody',
      at: new Date('2026-12-13T16:00:00-06:00'),
    });
    const chats = read(root, `${WIRE_DIR}/chats.md`);
    expect(chats).toContain('— chats (chat: freebuff/e05d8ada)');
    expect(chats).toContain('- Chat: freebuff/e05d8ada');

    expect(() => appendWireEntry({ root, author: 'chats', did: 'x', ref: 'y', waits: 'z' })).toThrow(
      /--author chats needs --chat/
    );
    expect(() =>
      appendWireEntry({ root, author: 'chats', chat: 'Frank', did: 'x', ref: 'y', waits: 'z' })
    ).toThrow(/is a person's name/);
    expect(read(root, `${WIRE_DIR}/chats.md`)).toBe(chats);
  });
});
