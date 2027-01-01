#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Lists hardcoded rabbit-only words and defaults left in app UI and app code.
 * This check only warns: it always exits 0 and never blocks a landing (IDEA-247).
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Warn-only rabbit-ism check (`npm run audit:rabbit-isms`, `scripts/check-rabbit-isms.ts`).
 *
 * Walks tracked non-test files under `src/components`, `src/app` and `src/hooks` and reports hits
 * from `scripts/lib/rabbit-isms.ts` as `file:line [rule] text`. A clean tree prints PASS and any
 * hit prints WARN, but the process always exits 0. This is deliberately not in `scripts/gates.json`.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { CHILD_PROCESS_MAX_BUFFER_BYTES } from './lib/processCommand';
import { findRabbitIsms, type RabbitIsmHit } from './lib/rabbit-isms';

const ROOT = process.cwd();
const PREFIX = '[audit:rabbit-isms]';
const SCANNED_PREFIXES = ['src/components/', 'src/app/', 'src/hooks/'];

const files = execFileSync('git', ['ls-files', '-z'], {
  cwd: ROOT,
  maxBuffer: CHILD_PROCESS_MAX_BUFFER_BYTES,
})
  .toString('utf8')
  .split('\0')
  .filter(Boolean)
  .filter(
    (file) =>
      SCANNED_PREFIXES.some((prefix) => file.startsWith(prefix)) &&
      /\.(ts|tsx)$/.test(file) &&
      !file.includes('__tests__/') &&
      !/\.test\.tsx?$/.test(file)
  );

const hits: RabbitIsmHit[] = [];
for (const file of files) {
  let text: string;
  try {
    text = fs.readFileSync(path.join(ROOT, file), 'utf8');
  } catch {
    // A tracked file that cannot be read is skipped; this warn-only scan must not fail.
    continue;
  }
  hits.push(...findRabbitIsms(file, text));
}

if (hits.length === 0) {
  console.log(`${PREFIX} PASS — no hardcoded rabbit-isms in ${files.length} scanned files.`);
} else {
  console.log(
    `${PREFIX} WARN — ${hits.length} hardcoded rabbit-ism(s) in ${files.length} scanned files (warn-only, exit 0):`
  );
  for (const hit of hits) {
    console.log(`  ${hit.file}:${hit.line} [${hit.rule}] ${hit.text}`);
  }
  console.log(
    `  Fix them when a generic label or default is clear; add \`rabbit-ism: allow\` only for a real rabbit label.`
  );
}
process.exit(0);
