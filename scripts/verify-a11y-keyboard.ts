/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A long list that draws only the rows on screen can be impossible to leave
 * with a keyboard. Tab reaches the last drawn row and stops, because the rows past it do not exist
 * yet, and nobody is told the box scrolls at all. This gate keeps every such scroll box a place the
 * keyboard can land and scroll, and a place a screen reader can name.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `npm run verify:a11y-keyboard` (`scripts/verify-a11y-keyboard.ts`).
 *
 * Four surfaces draw a window of rows (`useVirtualWindow`): the herd list, the reports table, the
 * parent picker and the breeding ledger. The window is right for memory and wrong for a keyboard
 * user — rows outside it are absent from the DOM, so Tab stops at the edge of the drawn set. Each
 * container therefore must be:
 *
 *   1. named — `aria-label` or `aria-labelledby`; and
 *   2. reachable — `tabIndex={0}` on a scroll region, or a composite role that owns its own focus
 *      (`listbox`, `grid`, `menu`, `tree`, `tablist`, `radiogroup`).
 *
 * `role="region"` with `tabIndex={0}` is the plain-scroller fix: the container takes focus and the
 * arrow / PageDown keys scroll it, which mounts the next rows as it goes.
 *
 * The scan is a small JSX tag reader, like `verify-a11y-targets.ts`: this repo pins TypeScript 7,
 * whose package exposes no parser API, and the gate must not add a dependency for one check. An
 * occurrence that does not sit inside a JSX opening tag is not a container binding and is skipped.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SCAN_ROOT = path.join(ROOT, 'src');
const SCROLLER_REF = 'scrollContainerRef';
const COMPOSITE_ROLES = new Set(['listbox', 'grid', 'menu', 'tree', 'tablist', 'radiogroup']);

export interface SourceFile {
  file: string;
  text: string;
}

/** Start of the JSX opening tag that contains `from`, or -1 when the text is not inside one. */
function tagStart(text: string, from: number): number {
  for (let i = from; i >= 0; i -= 1) {
    const ch = text[i];
    if (ch === '>') {
      // `=>` is an arrow function, not the end of a tag: a `ref` callback wraps the binding.
      if (text[i - 1] === '=') continue;
      return -1;
    }
    if (ch === '<' && /[A-Za-z]/.test(text[i + 1] ?? '')) return i;
  }
  return -1;
}

/** Index of the `>` that closes the tag opened at `start`, skipping `{...}` attribute values. */
function tagEnd(text: string, start: number): number {
  let depth = 0;
  for (let i = start; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '{') depth += 1;
    else if (ch === '}') depth = Math.max(0, depth - 1);
    else if (ch === '>' && depth === 0) return i;
  }
  return -1;
}

export function keyboardScrollerProblems(sources: SourceFile[]): string[] {
  const problems: string[] = [];

  for (const { file, text } of sources) {
    let index = text.indexOf(SCROLLER_REF);
    while (index !== -1) {
      const start = tagStart(text, index);
      const end = start === -1 ? -1 : tagEnd(text, start);
      if (start !== -1 && end !== -1 && end > index) {
        const tag = text.slice(start, end + 1);
        const line = text.slice(0, start).split('\n').length;
        const named = /\baria-label(?:ledby)?=/.test(tag);
        const reachable = /\btabIndex=|\btabindex=/.test(tag);
        const role = /role="([a-z]+)"/.exec(tag)?.[1];
        if (!named) {
          problems.push(
            `${file}:${line}: windowed scroller has no accessible name — add aria-label or aria-labelledby`
          );
        }
        if (!reachable && !(role !== undefined && COMPOSITE_ROLES.has(role))) {
          problems.push(
            `${file}:${line}: windowed scroller is not keyboard reachable — add tabIndex={0}, or a composite role that owns focus`
          );
        }
      }
      index = text.indexOf(SCROLLER_REF, index + 1);
    }
  }

  return problems;
}

function collectFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__') continue;
      out.push(...collectFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

const invokedDirectly =
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);

if (invokedDirectly) {
  const sources = collectFiles(SCAN_ROOT).map((file) => ({
    file: path.relative(ROOT, file),
    text: fs.readFileSync(file, 'utf8'),
  }));
  const problems = keyboardScrollerProblems(sources);
  if (problems.length > 0) {
    console.error('verify:a11y-keyboard failed:');
    for (const problem of problems) console.error(`  ${problem}`);
    process.exit(1);
  }
  console.log(
    `verify:a11y-keyboard: ${sources.length} source files, every windowed scroller named and keyboard reachable.`
  );
}
