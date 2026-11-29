/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Retired-brand spelling gate (`scripts/verify-naming.ts`).
 *
 * IMP-257 moved the last storage keys, format tags, vault tag, OCR boilerplate and sync literals
 * off the pre-rename two-token brand. Nothing stopped a later edit from typing the old spelling
 * back in: an old database name, tag or host reintroduced the compatibility branch the rename had
 * just removed, and a copy-from hop would send new writes to a name the app no longer reads.
 *
 * This gate walks every tracked file (`git ls-files`, so an untracked draft cannot slip past CI by
 * staying local), skips binaries and `docs/archive/`, and fails on any remaining occurrence except:
 *
 * - a `forbiddenSubstrings` declaration — the registry invariant has to hold the literal names to
 *   forbid them, and `verify:improvements` proves those declarations are still evaluated; and
 * - an occurrence enclosed in backticks **in history prose only**: a Markdown file, or a narrative
 *   string literal inside the improvements registry. A backtick span in code is a template string,
 *   and a template string is exactly how the old name would come back at runtime, so it never
 *   qualifies. The generated ledger inherits the Markdown rule.
 *
 * The pattern is written as a character-class join on purpose: spelling the name out here would
 * make the gate fail on its own source.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const RETIRED_BRAND = /community[\s._-]*pedigree/gi;
const ARCHIVE_DIR = 'docs/archive/';
const FORBIDDEN_DECLARATION = /forbiddenSubstrings\s*:/;

interface NamingHit {
  file: string;
  line: number;
  text: string;
}

const root = process.cwd();
const files = execFileSync('git', ['ls-files', '-z'], {
  cwd: root,
  maxBuffer: 64 * 1024 * 1024,
})
  .toString('utf8')
  .split('\0')
  .filter(Boolean);

const MARKDOWN_FILE = /\.md$/;
const REGISTRY_DIR = 'src/domain/improvements/';

/**
 * True when the backtick span at [index] sits inside a quoted string literal, i.e. prose in a data
 * file. A backtick met outside any quote is a code template literal, so it never qualifies.
 */
const insideProseString = (line: string, index: number): boolean => {
  let quote: '"' | "'" | null = null;
  for (let i = 0; i < index; i += 1) {
    const ch = line[i];
    if (quote === null) {
      if (ch === '`') return false;
      if (ch === '"' || ch === "'") quote = ch;
      continue;
    }
    if (ch === '\\') i += 1;
    else if (ch === quote) quote = null;
  }
  return quote !== null;
};

/** History citations are allowed in Markdown and in registry narrative strings, never in code. */
const isHistoryCitation = (file: string, line: string, index: number): boolean => {
  const backticksBefore = (line.slice(0, index).match(/`/g) ?? []).length;
  if (backticksBefore % 2 === 0 || !line.slice(index).includes('`')) return false;
  if (MARKDOWN_FILE.test(file)) return true;
  return file.startsWith(REGISTRY_DIR) && insideProseString(line, index);
};

const isBinary = (buffer: Buffer): boolean => {
  const limit = Math.min(buffer.length, 8192);
  for (let i = 0; i < limit; i += 1) {
    if (buffer[i] === 0) return true;
  }
  return false;
};

const hits: NamingHit[] = [];
let scannedFiles = 0;
let citationLines = 0;
let declarationLines = 0;

for (const file of files) {
  if (file.startsWith(ARCHIVE_DIR)) continue;

  let buffer: Buffer;
  try {
    buffer = fs.readFileSync(path.join(root, file));
  } catch {
    continue;
  }
  if (isBinary(buffer)) continue;
  scannedFiles += 1;

  const lines = buffer.toString('utf8').split(/\r?\n/);
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    if (!RETIRED_BRAND.test(line)) continue;
    RETIRED_BRAND.lastIndex = 0;

    if (FORBIDDEN_DECLARATION.test(line)) {
      declarationLines += 1;
      continue;
    }

    let cited = true;
    let match: RegExpExecArray | null;
    while ((match = RETIRED_BRAND.exec(line)) !== null) {
      if (isHistoryCitation(file, line, match.index)) continue;
      cited = false;
      break;
    }
    RETIRED_BRAND.lastIndex = 0;

    if (cited) {
      citationLines += 1;
      continue;
    }
    hits.push({ file, line: index + 1, text: line.trim().slice(0, 160) });
  }
}

RETIRED_BRAND.lastIndex = 0;

if (hits.length === 0) {
  console.log(
    `[verify:naming] PASS — no retired pre-rename brand spelling in ${scannedFiles} tracked files ` +
      `(${declarationLines} forbiddenSubstrings declaration(s) and ${citationLines} backticked history citation(s) allowed).`
  );
  process.exit(0);
}

console.error(
  `[verify:naming] FAIL — ${hits.length} retired pre-rename brand spelling occurrence(s) in tracked files:`
);
for (const hit of hits) {
  console.error(`\n  ${hit.file}:${hit.line}`);
  console.error(`    ${hit.text}`);
}
console.error(
  '\nUse the canonical `pedigree` token for identifiers, database names, tags, hosts and fixtures. ' +
    'A deliberate historical mention goes in backticks inside Markdown or registry narrative ' +
    'strings; the only other allowance is a forbiddenSubstrings declaration.\n' +
    `\`docs/archive/\` is exempt (${ARCHIVE_DIR}).`
);
process.exit(1);
