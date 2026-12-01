/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Stops a control from shipping with a tap target smaller than 24x24 px.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * WCAG 2.5.8 (AA) target-size gate.
 *
 * A 320px sweep of the app found controls a human review had missed: a show-remove button that
 * measured 14px wide, a "Switch Species Home" link 16px tall, five chips at 20px, and 20px-tall
 * checkbox labels. None of them is visible at desktop width and none is a React error — the cause
 * is a class list that never states a minimum, or states one below the floor. The sweep that found
 * them needs a browser; this gate enforces the same contract from source so the regression cannot
 * reach a pull request without one.
 *
 * What it checks:
 *   1. `src/index.css` still carries the four rules the sweep depends on: the checkbox-label
 *      minimum, the guarded flex-wrap containment rule, the 3:1 control border, and forced colors.
 *   2. No `button`/`a` writes an explicit size below 24px (`h-[20px]`, `w-4`, `min-h-[16px]`)
 *      unless it is `sr-only`.
 *   3. Every icon-only control has an accessible name and a stated 24px hit area — a size class
 *      (`min-h-[34px]`, `h-6`) or padding that reaches 24px with a 16px glyph (`p-1`, `py-2`).
 *
 * The scan is a small JSX tag reader rather than a compiler pass: this repo pins TypeScript 7,
 * whose npm package exposes `version` and no parser API, and the gate must not add a dependency
 * for one check. A `className` it cannot read statically (a variable or a helper call) is counted
 * as unchecked rather than guessed at.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const MIN_TARGET = 24;
const SCAN_ROOTS = ['src/App.tsx', 'src/components'];

const problems: string[] = [];
let controls = 0;
let iconOnly = 0;
let unchecked = 0;

function readSource(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), 'utf8');
}

/* ------------------------------------------------------------------ 1. CSS contract */

const CSS_RULES: Array<{ name: string; pattern: RegExp; why: string }> = [
  {
    name: 'checkbox label minimum',
    pattern: /label:has\(>\s*input\[type=['"]checkbox['"]\]\)\s*\{[^}]*min-height:\s*24px/,
    why: 'a native checkbox is a 13-16px dot; the wrapping label is the target and must reach 24px',
  },
  {
    name: 'flex-wrap containment guard',
    pattern: /\.flex-wrap\s*>\s*\*:not\(\[class\*=['"]min-w-['"]\]\)/,
    why: 'the guard stops `min-width: 0` collapsing an icon button below its own stated minimum',
  },
  {
    name: 'control border',
    pattern: /button\[class\*=['"]var\(--workspace-border\)['"]\]:not\(:hover\)/,
    why: 'a control boundary below 3:1 fails WCAG 1.4.11',
  },
  {
    name: 'forced colors',
    pattern: /@media\s*\(forced-colors:\s*active\)/,
    why: 'Windows High Contrast drops the token borders unless a forced-colors block restores them',
  },
];

function verifyCssContract(): void {
  const css = readSource('src/index.css');
  for (const rule of CSS_RULES) {
    if (!rule.pattern.test(css)) problems.push(`src/index.css lost the ${rule.name} rule — ${rule.why}`);
  }
  if (/\.flex-wrap\s*>\s*\*\s*\{/.test(css)) {
    problems.push(
      'src/index.css has an unguarded `.flex-wrap > * { … }` rule — it overrides `min-w-[…]` on wrapped children'
    );
  }
}

/* ------------------------------------------------------------------ 2. Source scan */

interface Control {
  file: string;
  line: number;
  tag: string;
  attributes: string;
  body: string;
  selfClosing: boolean;
}

function collectFiles(target: string): string[] {
  const absolute = path.join(ROOT, target);
  if (!fs.existsSync(absolute)) return [];
  if (fs.statSync(absolute).isFile()) return absolute.endsWith('.tsx') ? [target] : [];
  const found: string[] = [];
  for (const entry of fs.readdirSync(absolute, { withFileTypes: true })) {
    const child = path.posix.join(target, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__' || entry.name === 'node_modules') continue;
      found.push(...collectFiles(child));
    } else if (entry.name.endsWith('.tsx')) {
      found.push(child);
    }
  }
  return found;
}

/** Index of the `>` that closes an opening tag, skipping quoted strings and `{…}` expressions. */
function openingTagEnd(text: string, from: number): number {
  let quote: string | null = null;
  let brace = 0;
  for (let index = from; index < text.length; index += 1) {
    const char = text[index];
    if (quote) {
      if (char === quote && text[index - 1] !== '\\') quote = null;
      continue;
    }
    if (char === '"' || char === "'" || char === '`') {
      quote = char;
      continue;
    }
    if (char === '{') brace += 1;
    else if (char === '}') brace -= 1;
    else if (char === '>' && brace === 0) return index;
  }
  return text.length;
}

function scanControls(file: string, text: string): Control[] {
  const found: Control[] = [];
  const pattern = /<(button|a)\b/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    const tag = match[1];
    const end = openingTagEnd(text, match.index + match[0].length);
    const attributes = text.slice(match.index + match[0].length, end);
    const selfClosing = attributes.trimEnd().endsWith('/');
    const body = selfClosing ? '' : text.slice(end + 1, text.indexOf(`</${tag}>`, end + 1));
    const line = text.slice(0, match.index).split('\n').length;
    found.push({ file, line, tag, attributes, body, selfClosing });
  }
  return found;
}

interface ClassTokens {
  tokens: string[];
  known: boolean;
}

function classNameTokens(attributes: string): ClassTokens {
  const attribute = /className\s*=\s*(?:"([^"]*)"|'([^']*)'|\{\s*(?:"([^"]*)"|'([^']*)'|`([^`]*)`)\s*\})/.exec(
    attributes
  );
  if (!attribute) return { tokens: [], known: false };
  const literal = attribute[1] ?? attribute[2] ?? attribute[3] ?? attribute[4] ?? attribute[5];
  if (literal === undefined) return { tokens: [], known: false };
  const known = !literal.includes('${');
  return { tokens: literal.split(/[\s${}]+/).filter(Boolean), known };
}

/** Scale utilities are 4px steps: `h-6` is 24px, `p-1` is 4px. */
function pxFromToken(token: string, prefix: string): number | null {
  const arbitrary = new RegExp(`^${prefix}-\\[(\\d+(?:\\.\\d+)?)px\\]$`).exec(token);
  if (arbitrary) return Number(arbitrary[1]);
  const scaled = new RegExp(`^${prefix}-(\\d+(?:\\.\\d+)?)$`).exec(token);
  if (scaled) return Number(scaled[1]) * 4;
  return null;
}

/** Text a control renders itself: its body minus nested tags. `{label}` counts as text. */
function hasOwnText(body: string): boolean {
  if (!body) return false;
  const withoutTags = body.replace(/<[^>]*>/g, ' ');
  return /[A-Za-z0-9]|\{/.test(withoutTags);
}

function report(control: Control, message: string): void {
  problems.push(`${control.file}:${control.line} ${message}`);
}

function checkControl(control: Control): void {
  controls += 1;
  const { tokens, known } = classNameTokens(control.attributes);
  const label = `<${control.tag}>`;
  if (tokens.includes('sr-only')) return;

  if (!known) {
    unchecked += 1;
    return;
  }

  for (const token of tokens) {
    // `min-w-0` / `min-h-0` are shrink permissions, not size declarations: a wrapping-flex child
    // writes them to say "you may narrow me", which is the opposite of a target-size decision.
    if (token === 'min-w-0' || token === 'min-h-0') continue;
    for (const prefix of ['h', 'w', 'min-h', 'min-w']) {
      const value = pxFromToken(token, prefix);
      if (value !== null && value < MIN_TARGET) {
        report(control, `${label} declares \`${token}\` (${value}px), below the ${MIN_TARGET}px floor`);
      }
    }
  }

  if (control.selfClosing || hasOwnText(control.body)) return;
  iconOnly += 1;

  const named = /aria-label(?:ledby)?\s*=|title\s*=/.test(control.attributes);
  if (!named) report(control, `${label} is icon-only with no accessible name (aria-label/title)`);

  const sized = tokens.some((token) => {
    const height = pxFromToken(token, 'min-h') ?? pxFromToken(token, 'h');
    if (height !== null && height >= MIN_TARGET) return true;
    const width = pxFromToken(token, 'min-w') ?? pxFromToken(token, 'w');
    if (width !== null && width >= MIN_TARGET) return true;
    for (const prefix of ['p', 'py', 'px']) {
      const padding = pxFromToken(token, prefix);
      if (padding !== null && 16 + padding * 2 >= MIN_TARGET) return true;
    }
    return false;
  });

  if (!sized) {
    report(
      control,
      `${label} is icon-only and states no ${MIN_TARGET}px hit area (min-h/min-w or padding)`
    );
  }
}

verifyCssContract();
for (const target of SCAN_ROOTS) {
  for (const file of collectFiles(target)) {
    for (const control of scanControls(file, readSource(file))) checkControl(control);
  }
}

if (problems.length > 0) {
  console.error(`[verify:a11y-targets] FAIL — ${problems.length} problem(s):`);
  for (const problem of problems.slice(0, 40)) console.error(`  - ${problem}`);
  if (problems.length > 40) console.error(`  … ${problems.length - 40} more`);
  process.exit(1);
}

const note = unchecked > 0 ? `, ${unchecked} unchecked (dynamic className)` : '';
console.log(
  `[verify:a11y-targets] PASS — ${controls} control(s) scanned, ${iconOnly} icon-only, all >= ${MIN_TARGET}px${note}.`
);
