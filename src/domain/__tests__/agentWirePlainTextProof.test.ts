/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The proof that the shared wire is plain text. This test opens the file the way
 * a tool with no app reads it, then checks that the newest entry carries its time, its author, what
 * was measured or done, and the commit or chat it refers to.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `docs/agent/team/WIRE.md` has to work for a tool that has no engine, no bundler and no browser, so
 * the reader here is `node:fs` on the raw bytes and the parse is local to this file. It deliberately
 * shares no parser with `scripts/verify-wire.ts`: one parser cannot prove that its own input is plain.
 * The test lives outside `src/engine`, `src/features` and `src/utils` so the extraction rehearsal,
 * which copies those trees without `docs/`, never runs it.
 */
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const WIRE_PATH = fileURLToPath(new URL('../../../docs/agent/team/WIRE.md', import.meta.url));

/** Read the wire with a plain reader: bytes in, text out, nothing imported from the app. */
function readWire(): { bytes: Buffer; text: string } {
  const bytes = fs.readFileSync(WIRE_PATH);
  return { bytes, text: bytes.toString('utf8') };
}

/** The newest entry is the first `### ` heading in the file; its body runs to the next heading. */
function newestEntry(text: string): { heading: string; body: string } | null {
  const lines = text.split('\n');
  const start = lines.findIndex((line) => line.startsWith('### '));
  if (start === -1) return null;
  const rest = lines.slice(start + 1);
  const next = rest.findIndex((line) => line.startsWith('### '));
  return {
    heading: lines[start].slice(4).trim(),
    body: (next === -1 ? rest : rest.slice(0, next)).join('\n'),
  };
}

/** One `- Name:` line's value, read without a Markdown parser. */
function field(body: string, name: string): string {
  const match = new RegExp(`^- ${name}:[ \\t]*(.*)$`, 'm').exec(body);
  return (match?.[1] ?? '').trim();
}

describe('agent wire plain-text proof', () => {
  it('opens the shared wire with a plain reader: UTF-8, no NUL byte, no app', () => {
    const { bytes, text } = readWire();
    expect(Buffer.from(text, 'utf8').equals(bytes)).toBe(true);
    expect(bytes.includes(0)).toBe(false);
    expect(text.trimStart().startsWith('#')).toBe(true);
  });

  it('newest entry carries its time, author, what was done and its reference', () => {
    const entry = newestEntry(readWire().text);
    expect(entry).not.toBeNull();
    if (entry === null) return;
    expect(entry.heading).toMatch(
      /^\d{4}-\d{2}-\d{2} \d{2}:\d{2} (?:CST|CDT) — Buffy (?:A|B)$/
    );
    expect(field(entry.body, 'Did')).not.toBe('');
    // A reference may be a commit, a chat, a queue branch or a command; what it may not be is
    // blank or a placeholder, which is the shape `verify:wire` cannot tell apart from a real one.
    const ref = field(entry.body, 'Ref');
    expect(ref).not.toBe('');
    expect(ref).not.toMatch(/\b(?:TBD|TODO|<[^>]+>)\b/);
    expect(field(entry.body, 'Do not repeat')).not.toBe('');
  });
});
