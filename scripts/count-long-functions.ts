/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Counts and lists functions in `src/` whose body exceeds 250 lines, so
 * large functions can be extracted in order instead of guessed at.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Reproducible brace-matched span counter (`scripts/count-long-functions.ts`) over tracked
 * non-test `.ts`/`.tsx` files under `src/`. Masks string literals, template literals, regexes,
 * and comments before matching `{ ... }` spans. Usage: `npx tsx scripts/count-long-functions.ts [--threshold=250]`.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { maskSource } from './verify-silent-catches';

export interface LongFunctionSpan {
  file: string;
  name: string;
  startLine: number;
  endLine: number;
  lines: number;
}

const DEFAULT_THRESHOLD = 250;

function matchBrace(masked: string, openIdx: number): number {
  let depth = 0;
  for (let i = openIdx; i < masked.length; i++) {
    if (masked[i] === '{') depth++;
    else if (masked[i] === '}') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return masked.length - 1;
}

function lineNumberAt(source: string, idx: number): number {
  let line = 1;
  for (let i = 0; i < idx && i < source.length; i++) {
    if (source[i] === '\n') line++;
  }
  return line;
}

export function findLongFunctionsInSource(
  file: string,
  source: string,
  threshold = DEFAULT_THRESHOLD
): LongFunctionSpan[] {
  const { masked } = maskSource(source);
  const results: LongFunctionSpan[] = [];
  const fnRe =
    /(?:^|\n)[ \t]*(?:export\s+(?:default\s+)?)?(?:async\s+)?function\s+([A-Za-z0-9_$]+)\s*(?:<[^>\n]*>)?\s*\([^)]*\)[^{;\n]*\{/g;
  const arrowRe =
    /(?:^|\n)[ \t]*(?:export\s+)?(?:const|let)\s+([A-Za-z0-9_$]+)\s*(?::[^=\n]+)?=\s*(?:async\s+)?(?:\([^)]*\)|[A-Za-z0-9_$]+)\s*(?::[^=>\n]+)?=>\s*\{/g;

  for (const re of [fnRe, arrowRe]) {
    re.lastIndex = 0;
    let m: RegExpExecArray | null = re.exec(masked);
    while (m) {
      const openIdx = m.index + m[0].length - 1;
      const closeIdx = matchBrace(masked, openIdx);
      const startLine = lineNumberAt(source, openIdx);
      const endLine = lineNumberAt(source, closeIdx);
      const lines = endLine - startLine + 1;
      if (lines > threshold) {
        results.push({ file, name: m[1], startLine, endLine, lines });
      }
      re.lastIndex = openIdx + 1;
      m = re.exec(masked);
    }
  }
  return results;
}

function main(): void {
  const arg = process.argv.find((a) => a.startsWith('--threshold='));
  const threshold = arg ? Number(arg.split('=')[1]) || DEFAULT_THRESHOLD : DEFAULT_THRESHOLD;
  const root = process.cwd();
  const files = execFileSync('git', ['ls-files', '-z', '--', 'src/'], { cwd: root })
    .toString('utf8')
    .split('\0')
    .filter(
      (f) =>
        f &&
        (f.endsWith('.ts') || f.endsWith('.tsx')) &&
        !f.endsWith('.d.ts') &&
        !f.includes('/__tests__/') &&
        !/\.(?:test|spec)\.tsx?$/.test(f)
    );

  const all: LongFunctionSpan[] = [];
  for (const file of files) {
    const abs = path.join(root, file);
    if (!fs.existsSync(abs)) continue;
    all.push(...findLongFunctionsInSource(file, fs.readFileSync(abs, 'utf8'), threshold));
  }
  all.sort((a, b) => b.lines - a.lines);

  const tsOnly = all.filter((s) => s.file.endsWith('.ts'));
  const tsxOnly = all.filter((s) => s.file.endsWith('.tsx'));
  console.log(
    `[audit:long-functions] ${all.length} function body/bodies > ${threshold} lines (${tsOnly.length} in .ts, ${tsxOnly.length} in .tsx) across ${files.length} file(s)`
  );
  for (const span of all.slice(0, 25)) {
    console.log(`  ${span.lines} lines  ${span.file}:${span.startLine} (${span.name})`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
