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
 * input is plain. The wire is one file per author now, so every file is checked, and the newest entry
 * is found across all of them. The test lives outside `src/engine`, `src/features` and `src/utils` so
 * the extraction rehearsal, which copies those trees without `docs/`, never runs it.
 */
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const WIRE_PATH = fileURLToPath(new URL('../../../docs/agent/team/wire', import.meta.url));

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
function entries(text: string): { heading: string; body: string }[] {
  const found: { heading: string; body: string }[] = [];
  const lines = text.split('\n');
  for (let index = 0; index < lines.length; index += 1) {
    if (!lines[index].startsWith('### ')) continue;
    const rest = lines.slice(index + 1);
    const next = rest.findIndex((line) => line.startsWith('### '));
    found.push({
      heading: lines[index].slice(4).trim(),
      body: (next === -1 ? rest : rest.slice(0, next)).join('\n'),
    });
  }
  return found;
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

  it('newest entry on the wire carries its time, author, what was done and its reference', () => {
    const all = readWire().flatMap((file) => entries(file.text));
    expect(all.length).toBeGreaterThan(0);
    const newest = all
      .filter((entry) => /^\d{4}-\d{2}-\d{2} \d{2}:\d{2} (?:CST|CDT) — /.test(entry.heading))
      .sort((left, right) => right.heading.localeCompare(left.heading))[0];
    expect(newest).toBeDefined();
    if (newest === undefined) return;
    expect(newest.heading).toMatch(
      /^\d{4}-\d{2}-\d{2} \d{2}:\d{2} (?:CST|CDT) — (?:bea|bo|terry|jamie|frank|casey|Buffy A|Buffy B)$/
    );
    expect(field(newest.body, 'Did')).not.toBe('');
    // A reference may be a commit, a chat, a queue branch or a command; what it may not be is
    // blank or a placeholder, which is the shape `verify:wire` cannot tell apart from a real one.
    const ref = field(newest.body, 'Ref');
    expect(ref).not.toBe('');
    expect(ref).not.toMatch(/\b(?:TBD|TODO|<[^>]+>)\b/);
    expect(field(newest.body, 'Do not repeat')).not.toBe('');
  });
});
