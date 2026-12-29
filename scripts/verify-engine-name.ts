#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Blocks the word "core" from our file names, so the reusable part keeps the
 * name it earned: the engine, and its features.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `core` file-name gate (`scripts/verify-engine-name.ts`).
 *
 * Five of our own paths still said `core` after the layer rename — a workflow, the rule digest,
 * three preflight pages, two test suites and an importer — because the word kept arriving with files
 * cut from an old habit, and no gate read file names at all. "core" names a different, lean build in
 * this project, so a file of ours that carries it sends the next reader to the wrong thing.
 *
 * The rule lives in `src/domain/engineNamePolicy.ts`, where its exemptions are unit-tested. This
 * script only walks tracked files (`git ls-files`, so an untracked draft cannot slip past CI by
 * staying local) and reports every hit as a path. It reads names, never contents: a comment may say
 * "core" when it is quoting a name that is gone.
 *
 * The third-party OCR file `public/ocr/tesseract-core-simd-lstm.wasm.js` is exempt and named in the
 * rule, so a reviewer sees why one `core` path survives.
 */
import { execFileSync } from 'node:child_process';
import { findCoreNameHits } from '../src/domain/engineNamePolicy';
import { CHILD_PROCESS_MAX_BUFFER_BYTES } from './lib/processCommand';

const root = process.cwd();
const files = execFileSync('git', ['ls-files', '-z'], {
  cwd: root,
  maxBuffer: CHILD_PROCESS_MAX_BUFFER_BYTES,
})
  .toString('utf8')
  .split('\0')
  .filter(Boolean);

const hits = findCoreNameHits(files);

if (hits.length === 0) {
  console.log(
    `[verify:engine-name] PASS — no path of ours carries "core" in its name across ${files.length} tracked files.`
  );
  process.exit(0);
}

console.error(
  `[verify:engine-name] FAIL — ${hits.length} path(s) of ours carry "core" in the file name:`
);
for (const hit of hits) {
  console.error(`\n  ${hit}`);
}
console.error(
  '\nName the file for what it is: the engine, a feature, or the thing the file actually does. ' +
    '`src/engine/`, `src/features/`, `docs/archive/` and the third-party OCR file are the only exemptions.\n'
);
process.exit(1);
