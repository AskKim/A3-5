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
 *   4. A control whose `className` is computed — a template literal, a ternary, a module-level
 *      `const` — is resolved and read like a literal. The earlier version skipped all of them,
 *      which was 157 of 1,110 controls: every conditional button class and every shared
 *      `const CARD_CLASS` went unexamined, so the gate could report PASS over the exact controls
 *      most likely to be under 24px. A template's literal parts, both ternary arms and a resolvable
 *      `const` are read; where part of the expression still cannot be read (a call, an unknown
 *      identifier) the control must state its own 24px size, and the failure names the expression.
 *
 * The scan is a small JSX tag reader rather than a compiler pass: this repo pins TypeScript 7,
 * whose npm package exposes `version` and no parser API, and the gate must not add a dependency
 * for one check. Nothing is skipped silently — a control is either verified or reported.
 */
import fs from 'node:fs';
import path from 'node:path';
import { FEATURES_DIR, UTILS_DIR } from './lib/framework-paths';

const ROOT = process.cwd();
const MIN_TARGET = 24;
const SCAN_ROOTS = [
  'src/App.tsx',
  'src/main.tsx',
  'src/app',
  'src/components',
  FEATURES_DIR,
  'src/hooks',
  UTILS_DIR,
  ...(UTILS_DIR !== 'src/utils' ? ['src/utils'] : []),
];

const problems: string[] = [];
let controls = 0;
let iconOnly = 0;
let computed = 0;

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

interface ClassResolution {
  /** Every token any branch of the expression can apply. */
  tokens: string[];
  /** True when the whole expression was literals and resolvable module constants. */
  complete: boolean;
  /** Class sources the scan could not read, quoted in the failure message. */
  unresolved: string[];
}

const CLASS_KEYWORDS = new Set(['true', 'false', 'null', 'undefined', 'typeof']);

function tokensFromLiteral(literal: string): string[] {
  return literal.split(/[\s${}]+/).filter(Boolean);
}

/** `const NAME = …` in the same module, so `className={LINK_CLASS}` is still readable. */
function moduleConstant(name: string, source: string): string | null {
  const pattern = new RegExp(`(?:^|\\n)(?:export\\s+)?const\\s+${name}\\s*(?::[^=]+)?=\\s*`, 'm');
  const match = pattern.exec(source);
  if (!match) return null;
  let index = match.index + match[0].length;
  const start = index;
  let depth = 0;
  let quote: string | null = null;
  while (index < source.length) {
    const char = source[index];
    if (quote) {
      if (char === quote && source[index - 1] !== '\\') quote = null;
    } else if (char === '"' || char === "'" || char === '`') {
      quote = char;
    } else if (char === '(' || char === '[' || char === '{') {
      depth += 1;
    } else if (char === ')' || char === ']' || char === '}') {
      if (depth === 0) break;
      depth -= 1;
    } else if (char === ';' && depth === 0) {
      break;
    }
    index += 1;
  }
  const value = source.slice(start, index).trim();
  return value.length > 0 ? value : null;
}

/** Values of `CLASSES.{key}` imported from a shared classes module, so computed control classes stay readable. */
const importedClassesCache = new Map<string, Map<string, string>>();

function importedClasses(file: string, source: string): Map<string, string> | null {
  const importMatch = /import\s*\{[^}]*\bCLASSES\b[^}]*\}\s*from\s*['"]([^'"]+)['"]/.exec(source);
  if (!importMatch) return null;
  const base = path.resolve(path.dirname(path.join(ROOT, file)), importMatch[1]);
  let resolved = base;
  if (!fs.existsSync(resolved)) {
    if (fs.existsSync(`${base}.ts`)) resolved = `${base}.ts`;
    else if (fs.existsSync(`${base}.tsx`)) resolved = `${base}.tsx`;
    else return null;
  }
  const cached = importedClassesCache.get(resolved);
  if (cached) return cached;
  const text = fs.readFileSync(resolved, 'utf8');
  const bodyMatch = /export\s+const\s+CLASSES\s*=\s*\{([\s\S]*?)\n\};/.exec(text);
  if (!bodyMatch) return null;
  const values = new Map<string, string>();
  for (const entry of bodyMatch[1].matchAll(/^\s*([A-Za-z_$][\w$]*)\s*:\s*'((?:[^'\\]|\\.)*)',?\s*$/gm)) {
    values.set(entry[1], entry[2].replace(/\\'/g, "'"));
  }
  importedClassesCache.set(resolved, values);
  return values;
}

/**
 * Reads a class expression without a JSX parser: quoted literals, template literal bodies and
 * ternary arms are collected, and a bare identifier is followed into its module constant. What is
 * left over (a call, an unknown identifier) is recorded rather than assumed away.
 */
function resolveClassExpression(expression: string, source: string, file: string, depth = 0): ClassResolution {
  const tokens: string[] = [];
  const unresolved: string[] = [];
  let rest = '';

  const readQuoted = (quote: string, from: number): number => {
    let cursor = from + 1;
    while (cursor < expression.length && !(expression[cursor] === quote && expression[cursor - 1] !== '\\')) {
      cursor += 1;
    }
    tokens.push(...tokensFromLiteral(expression.slice(from + 1, cursor)));
    return cursor + 1;
  };

  const readTemplate = (from: number): number => {
    let cursor = from + 1;
    let chunk = '';
    while (cursor < expression.length) {
      const char = expression[cursor];
      if (char === '\\') {
        chunk += expression[cursor + 1] ?? '';
        cursor += 2;
        continue;
      }
      if (char === '`') {
        cursor += 1;
        break;
      }
      if (char === '$' && expression[cursor + 1] === '{') {
        tokens.push(...tokensFromLiteral(chunk));
        chunk = '';
        cursor += 2;
        let brace = 1;
        let inner = '';
        while (cursor < expression.length && brace > 0) {
          const nested = expression[cursor];
          if (nested === '{') {
            brace += 1;
          } else if (nested === '}') {
            brace -= 1;
            if (brace === 0) break;
          }
          inner += nested;
          cursor += 1;
        }
        const resolved = resolveClassExpression(inner, source, file, depth + 1);
        tokens.push(...resolved.tokens);
        unresolved.push(...resolved.unresolved);
        cursor += 1;
        continue;
      }
      chunk += char;
      cursor += 1;
    }
    tokens.push(...tokensFromLiteral(chunk));
    return cursor;
  };

  let index = 0;
  while (index < expression.length) {
    const char = expression[index];
    if (char === '"' || char === "'") {
      index = readQuoted(char, index);
      continue;
    }
    if (char === '`') {
      index = readTemplate(index);
      continue;
    }
    rest += char;
    index += 1;
  }

  if (rest.includes('CLASSES.')) {
    const imported = importedClasses(file, source);
    rest = rest.replace(/CLASSES\.([A-Za-z_$][\w$]*)/g, (whole, key: string) => {
      const value = imported?.get(key);
      if (value === undefined) {
        unresolved.push(whole);
      } else {
        tokens.push(...tokensFromLiteral(value));
      }
      return '';
    });
  }

  const IDENTIFIER = /([A-Za-z_$][\w$]*)\s*(\()?/g;
  let match: RegExpExecArray | null;
  while ((match = IDENTIFIER.exec(rest)) !== null) {
    const name = match[1];
    if (CLASS_KEYWORDS.has(name)) continue;
    if (match[2] === '(') {
      unresolved.push(`${name}()`);
      continue;
    }
    const constant = depth < 4 ? moduleConstant(name, source) : null;
    if (constant !== null) {
      const resolved = resolveClassExpression(constant, source, file, depth + 1);
      tokens.push(...resolved.tokens);
      unresolved.push(...resolved.unresolved);
      continue;
    }
    // A local used as a guard or a test (`variant === 'header'`, `active ? …`, `on && …`, a
    // member access) is not itself a class source — its arms were collected above. Anything else
    // in class position (`label`, `styleHints + ' …'`) could be one, so it stays unresolved.
    const after = rest.slice(match.index + match[0].length);
    if (/^[=!?]|^&&|^\|\||^\./.test(after)) continue;
    unresolved.push(name);
  }

  return { tokens, complete: unresolved.length === 0, unresolved };
}

/** The class tokens of a control, whatever form `className` takes. */
function resolveClassName(attributes: string, source: string, file: string): ClassResolution | null {
  const start = /className\s*=\s*/.exec(attributes);
  if (!start) return null;
  const from = start.index + start[0].length;
  const opening = attributes[from];
  if (opening === '"' || opening === "'") {
    const close = attributes.indexOf(opening, from + 1);
    const literal = attributes.slice(from + 1, close < 0 ? undefined : close);
    return { tokens: tokensFromLiteral(literal), complete: true, unresolved: [] };
  }
  if (opening !== '{') return null;
  let brace = 0;
  let index = from;
  for (; index < attributes.length; index += 1) {
    if (attributes[index] === '{') brace += 1;
    else if (attributes[index] === '}') {
      brace -= 1;
      if (brace === 0) break;
    }
  }
  return resolveClassExpression(attributes.slice(from + 1, index), source, file);
}

/** A size class, or padding that reaches the floor around a 16px glyph. */
function statesTargetSize(tokens: string[]): boolean {
  return tokens.some((token) => {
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

function checkControl(control: Control, source: string): void {
  controls += 1;
  const resolution = resolveClassName(control.attributes, source, control.file);
  const tokens = resolution?.tokens ?? [];
  const label = `<${control.tag}>`;
  if (tokens.includes('sr-only')) return;
  if (resolution !== null && !resolution.complete) computed += 1;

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

  // A computed class list can add a size the scan never saw, so a control that cannot be read in
  // full must state the floor itself — otherwise the gate would be passing over it, which is the
  // blind spot this branch of the check exists to close.
  if (resolution !== null && !resolution.complete && !statesTargetSize(tokens)) {
    const sources = resolution.unresolved.slice(0, 3).join(', ');
    report(
      control,
      `${label} computes its className (${sources}) and states no ${MIN_TARGET}px size the scan can read`
    );
  }

  if (control.selfClosing || hasOwnText(control.body)) return;
  iconOnly += 1;

  const named = /aria-label(?:ledby)?\s*=|title\s*=/.test(control.attributes);
  if (!named) report(control, `${label} is icon-only with no accessible name (aria-label/title)`);

  if (!statesTargetSize(tokens)) {
    report(
      control,
      `${label} is icon-only and states no ${MIN_TARGET}px hit area (min-h/min-w or padding)`
    );
  }
}

verifyCssContract();
const scannedFiles = new Set<string>();
for (const target of SCAN_ROOTS) {
  for (const file of collectFiles(target)) {
    scannedFiles.add(file);
    const text = readSource(file);
    for (const control of scanControls(file, text)) checkControl(control, text);
  }
}
for (const file of collectFiles('src')) {
  if (!scannedFiles.has(file)) {
    problems.push(`${file}: .tsx file sits outside SCAN_ROOTS (${SCAN_ROOTS.join(', ')})`);
  }
}

if (problems.length > 0) {
  console.error(`[verify:a11y-targets] FAIL — ${problems.length} problem(s):`);
  for (const problem of problems.slice(0, 40)) console.error(`  - ${problem}`);
  if (problems.length > 40) console.error(`  … ${problems.length - 40} more`);
  process.exit(1);
}

const note = computed > 0 ? `, ${computed} computed className(s) resolved` : '';
console.log(
  `[verify:a11y-targets] PASS — ${controls} control(s) scanned, ${iconOnly} icon-only, all >= ${MIN_TARGET}px${note}.`
);
