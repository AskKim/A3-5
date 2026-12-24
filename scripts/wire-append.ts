#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The one command an author runs to write on the wire. It adds your entry to your
 * own file and rebuilds the index in the same step, so you never edit a file and never collide with
 * another author.
 *
 * `npm run wire:append -- --author bea "what I did" "what I claim" "what waits on whom"`
 *
 * An agent chat writes only to `chats.md` and signs its own label:
 *
 * `npm run wire:append -- --author chats --chat "chat id or title" "what I did" "what I claim" "what waits on whom"`
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Append helper (`scripts/wire-append.ts`).
 *
 * Three positional strings after `--author`, in the wire's own order: the gist (`Did:`), what was
 * claimed (`Ref:`), and what waits on whom (`Do not repeat:`). Each field is written whole, flattened
 * to one line and never shortened with an ellipsis, so a long record loses no words. The heading is
 * stamped in `America/Chicago` and signed with the short author name.
 *
 * It refuses, with exit 1 and nothing written:
 *   1. an author that is not on the roster (`bea`, `bo`, `terry`, `jamie`, `frank`, `casey`, `chats`),
 *      naming the short name when a legacy `Buffy A` / `Buffy B` was used;
 *   2. a `--file` naming another author's file — that is the by-construction guarantee, not a habit;
 *   3. an empty part, because an entry with no gist or no claim is noise on a shared page;
 *   4. a `--chat` label that is a person's name, so a chat cannot sign itself as a person;
 *   5. `--author chats` with no `--chat` label, because a chat entry must say which chat wrote it;
 *   6. an author file with no entry marker, where a placement would be a guess.
 *
 * The index is rebuilt through `writeIndex`, so a hand-edited `INDEX.md` is fixed by the same command.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { appendWireEntry, WIRE_AUTHORS, WireRefusal } from './lib/teamWire';

const USAGE = `[wire:append] usage: npm run wire:append -- --author <${WIRE_AUTHORS.join('|')}> [--chat "<label>"] "what I did" "what I claim" "what waits on whom"`;

interface Request {
  author: string;
  file?: string;
  chat?: string;
  parts: string[];
}

/** `--author`, `--file` and `--chat` are flags; everything else is one of the three parts. */
export function parseArgs(argv: string[]): Request {
  const request: Request = { author: '', parts: [] };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--author') {
      request.author = argv[index + 1] ?? '';
      index += 1;
      continue;
    }
    if (arg === '--file') {
      request.file = argv[index + 1] ?? '';
      index += 1;
      continue;
    }
    if (arg === '--chat') {
      request.chat = argv[index + 1] ?? '';
      index += 1;
      continue;
    }
    request.parts.push(arg);
  }
  return request;
}

function main(): void {
  const request = parseArgs(process.argv.slice(2));
  if (request.author === '' || request.parts.length !== 3) {
    console.error(USAGE);
    process.exit(1);
  }
  try {
    const result = appendWireEntry({
      author: request.author,
      did: request.parts[0],
      ref: request.parts[1],
      waits: request.parts[2],
      file: request.file,
      chat: request.chat,
    });
    const signed = request.chat === undefined ? '' : ` (chat: ${request.chat.trim()})`;
    console.log(
      `[wire:append] PASS — one entry by ${request.author.trim().toLowerCase()}${signed} in ${result.file}; ` +
        `the file now holds ${result.count} entries and docs/agent/team/wire/INDEX.md was rebuilt.`
    );
  } catch (error) {
    if (error instanceof WireRefusal) {
      console.error(`[wire:append] REFUSED — ${error.message}`);
      console.error(USAGE);
      process.exit(1);
    }
    throw error;
  }
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  main();
}
