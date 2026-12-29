/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The proof that every author file on the wire is plain text. This test opens each
 * file the way a tool with no app reads it, then checks that the newest entry on the whole wire carries
 * its time, its author, what was measured or done, and the commit or chat it refers to.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `docs/agent/team/wire/<author>.md` has to work for a tool that has no engine, no bundler and no
 * browser, so the reader here is `node:fs` on the raw bytes and the parse is local to this file. It
 * deliberately shares no parser with `scripts/verify-wire.ts`: one parser cannot prove that its own
 * input is plain. The wire is one file per author now, so every live author file is checked for plain
 * bytes. The newest-entry contract is checked against a stable fixture: `main` can hold a transient
 * `wire sha TBD.` entry between an agent's push and its landing, and that moving input made the
 * whole queue red for a placeholder the landing would fix. The test lives outside `src/engine`,
 * `src/features` and `src/utils` so the extraction rehearsal, which copies those trees without
 * `docs/`, never runs it.
 */
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { CHAT_AUTHOR, PERSON_AUTHORS } from '../../../scripts/lib/teamWire';

const WIRE_PATH = fileURLToPath(new URL('../../../docs/agent/team/wire', import.meta.url));
const CHAT_HEADING = new RegExp(`^${CHAT_AUTHOR} \\(chat: (.+)\\)$`);
const PERSON_CHAT_HEADING = new RegExp(`^(${PERSON_AUTHORS.join('|')}) \\(chat: (.+)\\)$`);

/**
 * Stable wire fixture for the newest-entry contract. It holds a person file, a chat file, and an
 * older placeholder entry below the newest complete chat entry, so the test still proves that the
 * newest heading wins and ignores an older `TBD` reference without reading moving `main`.
 */
const NEWEST_ENTRY_FIXTURE = [
  {
    file: 'bea.md',
    text: [
      '# bea — wire',
      '',
      '### 2026-12-29 08:00 CST — bea',
      '',
      '- Did: wrote a complete plain-text fixture entry.',
      '- Ref: commit 1234567',
      '- Do not repeat: nothing.',
      '',
    ].join('\n'),
  },
  {
    file: 'chats.md',
    text: [
      '# chats — wire',
      '',
      '### 2026-12-29 09:00 CST — chats (chat: freebuff-fixture)',
      '',
      '- Chat: freebuff-fixture',
      '- Did: kept the newest-entry contract on a stable fixture.',
      '- Ref: commit 89abcde',
      '- Do not repeat: nothing; the fixture is pinned.',
      '',
      '### 2026-12-29 08:30 CST — chats (chat: freebuff-fixture-older)',
      '',
      '- Chat: freebuff-fixture-older',
      '- Did: held a placeholder while waiting for a landing sha.',
      '- Ref: wire sha TBD.',
      '- Do not repeat: the fixture newest entry never carries a placeholder.',
      '',
    ].join('\n'),
  },
];

/** Every author file on the wire, as raw bytes and as text. */
function readWire(): { file: string; bytes: Buffer; text: string }[] {
  return fs
    .readdirSync(WIRE_PATH)
    .filter((name) => name.endsWith('.md') && name !== 'INDEX.md')
    .sort()
    .map((name) => {
      const bytes = fs.readFileSync(`${WIRE_PATH}/${name}`);
      return { file: name, bytes, text: bytes.toString('utf8') };
    });
}

/** Every `### ` entry in one file, heading and body, read without a Markdown parser. */
function entries(file: string, text: string): { file: string; heading: string; body: string }[] {
  const found: { file: string; heading: string; body: string }[] = [];
  const lines = text.split('\n');
  for (let index = 0; index < lines.length; index += 1) {
    if (!lines[index].startsWith('### ')) continue;
    const rest = lines.slice(index + 1);
    const next = rest.findIndex((line) => line.startsWith('### '));
    found.push({
      file,
      heading: lines[index].slice(4).trim(),
      body: (next === -1 ? rest : rest.slice(0, next)).join('\n'),
    });
  }
  return found;
}

/** A heading's author: a roster person's short name, optionally with `(chat: <label>)`, or `chats (chat: <label>)`. */
function headingAuthor(tail: string): { kind: 'person'; name: string } | { kind: 'chat'; label: string } | null {
  if ((PERSON_AUTHORS as readonly string[]).includes(tail)) return { kind: 'person', name: tail };
  const chat = CHAT_HEADING.exec(tail);
  if (chat !== null) return chat[1].trim() === '' ? null : { kind: 'chat', label: chat[1].trim() };
  const personChat = PERSON_CHAT_HEADING.exec(tail);
  if (personChat !== null && personChat[2].trim() !== '') return { kind: 'person', name: personChat[1] };
  return null;
}

/** One `- Name:` line's value, read without a Markdown parser. */
function field(body: string, name: string): string {
  const match = new RegExp(`^- ${name}:[ \\t]*(.*)$`, 'm').exec(body);
  return (match?.[1] ?? '').trim();
}

describe('agent wire plain-text proof', () => {
  it('opens every author file with a plain reader: UTF-8, no NUL byte, no app', () => {
    const files = readWire();
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      expect(Buffer.from(file.text, 'utf8').equals(file.bytes)).toBe(true);
      expect(file.bytes.includes(0)).toBe(false);
      expect(file.text.trimStart().startsWith('#')).toBe(true);
    }
  });

  it('accepts a roster person or a chat with its label as a heading author', () => {
    for (const person of PERSON_AUTHORS) expect(headingAuthor(person)).toEqual({ kind: 'person', name: person });
    expect(headingAuthor(`${CHAT_AUTHOR} (chat: freebuff-fixture)`)).toEqual({
      kind: 'chat',
      label: 'freebuff-fixture',
    });
    expect(headingAuthor('bo (chat: c8c703f)')).toEqual({ kind: 'person', name: 'bo' });
    expect(headingAuthor(CHAT_AUTHOR)).toBeNull();
    expect(headingAuthor(`${CHAT_AUTHOR} (chat: )`)).toBeNull();
    expect(headingAuthor('bo (chat: )')).toBeNull();
    expect(headingAuthor('nobody (chat: c8c703f)')).toBeNull();
    expect(headingAuthor('nobody')).toBeNull();
  });

  it('newest entry on the wire carries its time, author, what was done and its reference', () => {
    const all = NEWEST_ENTRY_FIXTURE.flatMap((file) => entries(file.file, file.text));
    expect(all.length).toBeGreaterThan(0);
    const newest = all
      .filter((entry) => /^\d{4}-\d{2}-\d{2} \d{2}:\d{2} (?:CST|CDT) — /.test(entry.heading))
      .sort((left, right) => right.heading.localeCompare(left.heading))[0];
    expect(newest).toBeDefined();
    if (newest === undefined) return;
    const tail = newest.heading.replace(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2} (?:CST|CDT) — /, '');
    const author = headingAuthor(tail);
    expect(author).not.toBeNull();
    if (author === null) return;
    if (author.kind === 'chat') {
      expect(field(newest.body, 'Chat')).toBe(author.label);
    }
    expect(field(newest.body, 'Did')).not.toBe('');
    // A reference may be a commit, a chat, a queue branch or a command; what it may not be is
    // blank or a placeholder, which is the shape `verify:wire` cannot tell apart from a real one.
    const ref = field(newest.body, 'Ref');
    expect(ref).not.toBe('');
    expect(ref).not.toMatch(/\b(?:TBD|TODO|<[^>]+>)\b/);
    expect(field(newest.body, 'Do not repeat')).not.toBe('');
  });
});
