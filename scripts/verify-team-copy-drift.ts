#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Admin room Teamwork viewer shows three `AskKim/buffy` team files from
 * copies under `src/app/adminDocs/team/`. This check compares each copy with its source and fails
 * when they drift, naming the file, the first differing line, both lines and the command that fixes
 * it.
 *
 * Source side: this repo carries no local copy of `AskKim/buffy` `agent/team/`, so the source files
 * are fetched raw from `AskKim/buffy` at the pinned ref recorded in `BUFFY_TEAM_SOURCE` below.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Team-copy drift gate (`scripts/verify-team-copy-drift.ts`, `npm run verify:team-copy-drift`).
 *
 * For each pair in `BUFFY_TEAM_SOURCE.files`, compare the local copy under
 * `src/app/adminDocs/team/` with the raw source from `https://raw.githubusercontent.com/<repo>/<ref>/<source>`
 * after normalising line endings only (CRLF to LF). Compare the whole byte content; no trimming,
 * encoding conversion or whitespace folding. On a match print one line per file and exit 0. On a
 * mismatch print the local file name, the source path, the first differing line number and both
 * lines, then exit 1. A missing local file, a failed fetch or an unreadable response also exits 1.
 */
import fs from 'node:fs';
import path from 'node:path';

/** The one place the source repo, source paths and pinned ref live. */
const BUFFY_TEAM_SOURCE = {
  repo: 'AskKim/buffy',
  ref: '5867f2a0a2065da6d6b7ed36ef886c19b41d7449',
  files: [
    {
      local: 'src/app/adminDocs/team/STATE_OF_PLAY.md',
      source: 'agent/team/STATE_OF_PLAY.md',
    },
    {
      local: 'src/app/adminDocs/team/OWNERSHIP.md',
      source: 'agent/team/OWNERSHIP.md',
    },
    {
      local: 'src/app/adminDocs/team/LANDED.md',
      source: 'agent/team/LANDED.md',
    },
  ],
} as const;

const ROOT = process.cwd();
const PREFIX = '[verify:team-copy-drift]';

/** Replace CRLF with LF at the byte level; every other byte stays exactly as it was. */
export function normalizeLineEndings(bytes: Uint8Array): Uint8Array {
  const out = Buffer.allocUnsafe(bytes.length);
  let write = 0;
  for (let read = 0; read < bytes.length; read += 1) {
    if (bytes[read] === 0x0d && bytes[read + 1] === 0x0a) continue;
    out[write] = bytes[read];
    write += 1;
  }
  return out.subarray(0, write);
}

interface FilePair {
  local: string;
  source: string;
}

interface SourceResult {
  pair: FilePair;
  sourceBytes: Uint8Array | null;
  error: string | null;
}

async function fetchSource(pair: FilePair): Promise<SourceResult> {
  const url = `https://raw.githubusercontent.com/${BUFFY_TEAM_SOURCE.repo}/${BUFFY_TEAM_SOURCE.ref}/${pair.source}`;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(20_000) });
    if (!response.ok) {
      return { pair, sourceBytes: null, error: `HTTP ${response.status} ${response.statusText} from ${url}` };
    }
    return { pair, sourceBytes: new Uint8Array(await response.arrayBuffer()), error: null };
  } catch (error) {
    // The caller prints this returned error and exits 1, so the catch is not silent.
    return { pair, sourceBytes: null, error: `could not fetch ${url}: ${String(error)}` };
  }
}

/** The first differing 1-based line and both lines, or null when the normalised bytes match. */
export function firstDifferingLine(
  localBytes: Uint8Array,
  sourceBytes: Uint8Array
): { lineNumber: number; localLine: string; sourceLine: string } | null {
  if (Buffer.from(localBytes).equals(Buffer.from(sourceBytes))) return null;
  const localLines = new TextDecoder('utf-8').decode(localBytes).split('\n');
  const sourceLines = new TextDecoder('utf-8').decode(sourceBytes).split('\n');
  const max = Math.max(localLines.length, sourceLines.length);
  for (let index = 0; index < max; index += 1) {
    const localLine = localLines[index];
    const sourceLine = sourceLines[index];
    if (localLine !== sourceLine) {
      return {
        lineNumber: index + 1,
        localLine: localLine ?? '(no line)',
        sourceLine: sourceLine ?? '(no line)',
      };
    }
  }
  return {
    lineNumber: 1,
    localLine: localLines[0] ?? '(no line)',
    sourceLine: sourceLines[0] ?? '(no line)',
  };
}

async function main(): Promise<void> {
  const sourceResults = await Promise.all(BUFFY_TEAM_SOURCE.files.map((pair) => fetchSource(pair)));
  const problems: string[] = [];
  const matches: string[] = [];

  for (const { pair, sourceBytes, error } of sourceResults) {
    if (error !== null || sourceBytes === null) {
      problems.push(`${pair.local}: ${error ?? 'empty source response'}`);
      continue;
    }
    const localPath = path.resolve(ROOT, pair.local);
    if (!fs.existsSync(localPath)) {
      problems.push(
        `${pair.local}: local copy is missing\n` +
          `  fix: copy ${BUFFY_TEAM_SOURCE.repo} ${pair.source} at ${BUFFY_TEAM_SOURCE.ref} into ${pair.local}, then run npm run verify:team-copy-drift`
      );
      continue;
    }
    const localBytes = normalizeLineEndings(fs.readFileSync(localPath));
    const normalizedSource = normalizeLineEndings(sourceBytes);
    const difference = firstDifferingLine(localBytes, normalizedSource);
    if (difference !== null) {
      problems.push(
        `${pair.local} differs from ${BUFFY_TEAM_SOURCE.repo} ${pair.source} at ref ${BUFFY_TEAM_SOURCE.ref}\n` +
          `  first differing line: ${difference.lineNumber}\n` +
          `  copy:   ${difference.localLine}\n` +
          `  source: ${difference.sourceLine}\n` +
          `  fix: copy ${BUFFY_TEAM_SOURCE.repo} ${pair.source} at ${BUFFY_TEAM_SOURCE.ref} into ${pair.local}, then run npm run verify:team-copy-drift`
      );
      continue;
    }
    matches.push(
      `${PREFIX} MATCH — ${pair.local} matches ${BUFFY_TEAM_SOURCE.repo} ${pair.source} at ref ${BUFFY_TEAM_SOURCE.ref}`
    );
  }

  if (problems.length > 0) {
    console.error(`${PREFIX} FAIL — ${problems.length} problem(s):`);
    for (const problem of problems) console.error(`- ${problem}`);
    process.exit(1);
  }

  for (const match of matches) console.log(match);
}

main().catch((error) => {
  console.error(`${PREFIX} FAIL — ${String(error)}`);
  process.exit(1);
});
