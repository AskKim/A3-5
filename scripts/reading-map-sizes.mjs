#!/usr/bin/env node
/**
 * PART 1 — FOR HUMANS: Measures every row in AGENT_READING_MAP.md that names a file with a byte size and reports mismatches.
 * PART 2 — FOR AI / DEVELOPERS: Measures every row in AGENT_READING_MAP.md that names a file with a byte size and reports mismatches.
 */
// Reads docs/agent/rules/AGENT_READING_MAP.md, measures every row that names a file
// with a byte size, and reports rows where the typed size differs from the real one.
// Usage: node scripts/reading-map-sizes.mjs [--check]

import { readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, '..');
const mapPath = join(repoRoot, 'docs', 'agent', 'rules', 'AGENT_READING_MAP.md');

const check = process.argv.includes('--check');

const text = readFileSync(mapPath, 'utf8');
const lines = text.split(/\r?\n/);

const rowRe = /^\|\s*`([^`]+)`\s*\|\s*([\d,]+)\s*\|/;

const rows = [];
for (const line of lines) {
  const m = line.match(rowRe);
  if (!m) continue;
  const filePath = m[1].trim();
  const typed = parseInt(m[2].replace(/,/g, ''), 10);
  rows.push({ filePath, typed });
}

let mismatches = 0;
const mismatchLines = [];
for (const row of rows) {
  const abs = join(repoRoot, row.filePath);
  let real = null;
  try {
    real = statSync(abs).size;
  } catch {
    real = null;
  }
  if (real === null || real !== row.typed) {
    mismatches++;
    const realStr = real === null ? 'missing' : real.toLocaleString('en-US');
    const diff = real === null ? 'n/a' : (real - row.typed).toLocaleString('en-US');
    mismatchLines.push({ file: row.filePath, typed: row.typed.toLocaleString('en-US'), real: realStr, diff });
  }
}

const fmt = (s) => s.padEnd(44);
console.log(`Rows checked: ${rows.length}`);
console.log(`Mismatches: ${mismatches}`);
if (mismatchLines.length > 0) {
  console.log('');
  console.log('File'.padEnd(44) + 'Typed'.padStart(12) + 'Real'.padStart(12) + 'Diff'.padStart(12));
  for (const m of mismatchLines) {
    console.log(m.file.padEnd(44) + m.typed.padStart(12) + m.real.padStart(12) + m.diff.padStart(12));
  }
}

if (check && mismatches > 0) process.exit(1);
process.exit(0);
PY