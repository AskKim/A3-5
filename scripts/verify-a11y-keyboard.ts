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
 * The same rule covers every other scroller in `src/`: a tag whose `className` carries
 * `overflow-auto` / `overflow-x-auto` / `overflow-y-auto` / `overflow-scroll` must either take focus
 * itself (or own it through a composite role) or hold something that does. A box of plain text rows
 * with neither is a dead end for a keyboard on the browsers this app supports, which do not focus
 * scroll containers on their own.
 *
 * A box that does opt itself into the Tab order with `tabIndex` also has to say what it is: without
 * `aria-label` or `aria-labelledby` the focus stop announces an unnamed region, which is worse than
 * no stop at all. Only `tabIndex` triggers that half — a composite role keeps its own rule.
 *
 * A scroll box whose own markup ends before its closing tag (self-closing, or a fragment it cannot
 * follow) is skipped rather than failed, so the gate never invents a problem it cannot read.
 *
 * The scan is a small JSX tag reader, like `verify-a11y-targets.ts`: this repo pins TypeScript 7,
 * whose package exposes no parser API, and the gate must not add a dependency for one check. An
 * occurrence that does not sit inside a JSX opening tag is not a container binding and is skipped.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = process.cwd();
const SCAN_ROOT = path.join(ROOT, 'src');
const SCROLLER_REF = 'scrollContainerRef';
const COMPOSITE_ROLES = new Set(['listbox', 'grid', 'menu', 'tree', 'tablist', 'radiogroup']);
const OVERFLOW_CLASS = /overflow-(?:x-|y-)?(?:auto|scroll)\b/g;
const FOCUSABLE_MARKERS = [
  '<button',
  '<input',
  '<select',
  '<textarea',
  '<a ',
  '<a\n',
  'role="button"',
  'role="tab"',
  'role="option"',
  'role="row"',
  'role="link"',
  'role="checkbox"',
  'role="radio"',
  'role="slider"',
  'role="spinbutton"',
  'role="menuitem"',
  'role="gridcell"',
  'role="treeitem"',
  'tabIndex=',
  'tabindex=',
  'contentEditable',
];

interface SourceFile {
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

/** Index of the `>` that closes the element opened at `start`, or `null` when it cannot be read. */
function elementEnd(text: string, start: number, openEnd: number): number | null {
  const name = /^<([A-Za-z][\w.-]*)/.exec(text.slice(start, openEnd + 1))?.[1];
  if (name === undefined) return null;
  if (/\/\s*>$/.test(text.slice(start, openEnd + 1))) return openEnd;

  const pattern = new RegExp(`<(/?)${name}(?=[\\s/>])`, 'g');
  pattern.lastIndex = openEnd + 1;
  let depth = 1;
  let match = pattern.exec(text);
  while (match !== null) {
    const close = tagEnd(text, match.index);
    if (close === -1) return null;
    const raw = text.slice(match.index, close + 1);
    const selfClosing = /\/\s*>$/.test(raw);
    if (match[1] === '/') depth -= 1;
    else if (!selfClosing) depth += 1;
    if (depth === 0) return close;
    pattern.lastIndex = close + 1;
    match = pattern.exec(text);
  }
  return null;
}

/**
 * Scroll boxes outside `useVirtualWindow`. A box with no focus target of its own and no focusable
 * child cannot be scrolled with a keyboard on the browsers this app supports.
 */
export function overflowContainerProblems(sources: SourceFile[]): string[] {
  if (sources.length === 0) return ['no source files to scan; an empty scan hides every overflow container'];
  const problems: string[] = [];
  const reported = new Set<string>();

  for (const { file, text } of sources) {
    OVERFLOW_CLASS.lastIndex = 0;
    let match = OVERFLOW_CLASS.exec(text);
    while (match !== null) {
      const start = tagStart(text, match.index);
      const end = start === -1 ? -1 : tagEnd(text, start);
      if (start === -1 || end === -1 || end < match.index) {
        match = OVERFLOW_CLASS.exec(text);
        continue;
      }
      const tag = text.slice(start, end + 1);
      if (!tag.includes('className')) {
        match = OVERFLOW_CLASS.exec(text);
        continue;
      }
      const line = text.slice(0, start).split('\n').length;
      const key = `${file}:${line}`;
      // `tabIndex={undefined}` is the explicit "stay out of the Tab order" form, not a focus stop.
      const reachable =
        /\btabIndex=|\btabindex=/.test(tag) && !/\btabIndex=\{(?:undefined|null)\}/.test(tag);
      // A component can forward the camelCase prop (`ariaLabel`, `ariaLabelledBy`) to the attribute.
      const named = /\baria-label(?:ledby)?=|\bariaLabel(?:ledBy)?=/.test(tag);
      const role = /role="([a-z]+)"/.exec(tag)?.[1];
      const ownsFocus = role !== undefined && COMPOSITE_ROLES.has(role);
      const emptyBox = /\/\s*>$/.test(tag);
      if (reachable && !named && !reported.has(key)) {
        reported.add(key);
        problems.push(
          `${file}:${line}: focusable scroll container has no accessible name — add aria-label or aria-labelledby`
        );
        match = OVERFLOW_CLASS.exec(text);
        continue;
      }
      if (!reachable && !ownsFocus && !emptyBox && !reported.has(key)) {
        const close = elementEnd(text, start, end);
        const body = close === null ? null : text.slice(end, close);
        // A component child or `{children}` can render anything, so the gate cannot judge it.
        const unreadable = body !== null && (/<[A-Z][\w.]*/.test(body) || /\{children\}/.test(body));
        const hasFocusableChild =
          body !== null && FOCUSABLE_MARKERS.some((marker) => body.includes(marker));
        if (!unreadable && !hasFocusableChild) {
          reported.add(key);
          problems.push(
            `${file}:${line}: scroll container has no focusable content — add tabIndex={0} and an aria-label, or make a control inside focusable`
          );
        }
      }
      match = OVERFLOW_CLASS.exec(text);
    }
  }

  return problems;
}

export function keyboardScrollerProblems(sources: SourceFile[]): string[] {
  if (sources.length === 0) return ['no source files to scan; an empty scan hides every keyboard scroller'];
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
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (invokedDirectly) {
  if (!fs.existsSync(SCAN_ROOT)) {
    console.error(`[verify:a11y-keyboard] FAIL — scan root is missing: ${SCAN_ROOT}`);
    process.exit(1);
  }
  const sources = collectFiles(SCAN_ROOT).map((file) => ({
    file: path.relative(ROOT, file),
    text: fs.readFileSync(file, 'utf8'),
  }));
  if (sources.length === 0) {
    console.error(`[verify:a11y-keyboard] FAIL — no source files found under ${SCAN_ROOT}; an empty scan hides every scroller.`);
    process.exit(1);
  }
  const problems = [...keyboardScrollerProblems(sources), ...overflowContainerProblems(sources)];
  if (problems.length > 0) {
    console.error('verify:a11y-keyboard failed:');
    for (const problem of problems) console.error(`  ${problem}`);
    process.exit(1);
  }
  console.log(
    `verify:a11y-keyboard: ${sources.length} source files, every windowed scroller named and keyboard reachable, every other scroll box either named and focusable or holding something focusable.`
  );
}
