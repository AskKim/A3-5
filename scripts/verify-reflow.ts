/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Stops a form control from pushing its neighbour off screen at 400% zoom.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * WCAG 1.4.10 (AA) reflow gate.
 *
 * The 20-route reflow sweep at the geometry of 200% and 400% browser zoom found the bench weight
 * shortcut sitting at x=381 in a 305px layout — the shell clipped it and no scrollbar appeared, so
 * nothing on screen said a control was missing. The cause is one class: an `<input>` that is
 * `flex-1` keeps its intrinsic min-content width, because the default `min-width: auto` on a flex
 * item protects a replaced element's intrinsic size. `min-w-0` is what lets it shrink.
 *
 * The sweep itself needs a rendered layout, which this repo does not ship a browser for, so this
 * gate enforces the contract the sweep discovered, from source, in the `verify` chain:
 *   1. Every `input`/`select`/`textarea` whose resolved `className` carries `flex-1` must also state
 *      an explicit shrink policy — `min-w-0`, `min-w-fit`/`min-w-full`, or a `min-w-[<n>px]` floor
 *      of at most `MAX_DECLARED_FLOOR` px. Silence is the bug: it leaves the browser's intrinsic
 *      default in charge, and that default is what overflowed.
 *   2. The route list the sweep covers is pinned to the screens a `?route=` link can open — `home`
 *      plus `DEEP_LINKABLE_ROUTE_NAMES` — and held honest in both directions: a route that becomes
 *      link-openable and is missing from `SWEPT_ROUTES` fails until it is measured, and a
 *      `SWEPT_ROUTES` entry no link can open fails too, because the browser sweep cannot measure it.
 *      The app would serve the dashboard for that name, which is a measurement of the dashboard and
 *      not of the screen claimed. Every other route in `ROUTE_TITLES` is printed as not measured
 *      instead of being counted as swept.
 *   3. The recorded sweep geometry stays the one that was measured — 320x512 and 640x512 at
 *      devicePixelRatio 2, which is a 1280-wide window at 400% and 200% zoom.
 *
 * A `flex-1` div does not need this: its content wraps, so it can always shrink. The bug class is
 * specific to replaced elements, whose min-content width is their intrinsic width.
 *
 * The scan is the same kind of small JSX tag reader `verify:a11y-targets` uses rather than a
 * compiler pass: it reads only the attribute it needs and never assumes the file typechecks.
 */
import fs from 'node:fs';
import path from 'node:path';
import { FEATURES_DIR, UTILS_DIR } from './lib/framework-paths';

const ROOT = process.cwd();
const CONTROL_TAGS = new Set(['input', 'select', 'textarea']);
const SCAN_ROOTS = ['src/components', FEATURES_DIR, 'src/app', 'src/hooks', UTILS_DIR];
const ROUTE_SOURCE = path.join(ROOT, 'src/hooks/workspaceStore/workspaceRoutes.ts');
const DEEP_LINK_SOURCE = path.join(ROOT, 'src/domain/deepLinkRoutes.ts');

/** A `min-w-[<n>px]` floor above this cannot share a 305px row with a meaningful sibling. */
const MAX_DECLARED_FLOOR = 200;

/**
 * The screens the browser sweep measures, in `ROUTE_TITLES` order: `home` plus every deep-linkable
 * route. Add a route here — and to `DEEP_LINKABLE_ROUTE_NAMES` — only after the sweep has run against
 * it at both viewports; the routes this list leaves out are printed as not measured, never claimed.
 */
const SWEPT_ROUTES = [
  'home',
  'dashboard',
  'herd',
  'bench',
  'breeding',
  'growth',
  'tasks',
  'shows',
  'e-legs',
  'pedigree',
  'economics',
  'reports',
  'memo',
  'journal',
  'importExport',
  'settings',
] as const;

/** The geometry the sweep used: a 1280x1024 window at 400% and at 200% browser zoom. */
const SWEEP_VIEWPORTS = [
  { cssWidth: 320, cssHeight: 512, devicePixelRatio: 2, zoomPercent: 400 },
  { cssWidth: 640, cssHeight: 512, devicePixelRatio: 2, zoomPercent: 200 },
] as const;

const problems: string[] = [];

const collectTsx = (dir: string, out: string[] = []): string[] => {
  const absolute = path.join(ROOT, dir);
  if (!fs.existsSync(absolute)) return out;
  for (const entry of fs.readdirSync(absolute, { withFileTypes: true })) {
    const next = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__' || entry.name === 'node_modules') continue;
      collectTsx(next, out);
    } else if (entry.name.endsWith('.tsx')) {
      out.push(next);
    }
  }
  return out;
};

/** Reads `name={...}` / `name="..."` from a tag's attribute text, with brace/quote awareness. */
const readAttribute = (attributes: string, name: string): string | null => {
  const start = attributes.search(new RegExp(`(^|\\s)${name}=`));
  if (start < 0) return null;
  const valueStart = attributes.indexOf('=', start) + 1;
  const first = attributes[valueStart];
  if (first === '"' || first === "'") {
    const end = attributes.indexOf(first, valueStart + 1);
    return end < 0 ? null : attributes.slice(valueStart + 1, end);
  }
  if (first !== '{') return null;
  let depth = 0;
  for (let i = valueStart; i < attributes.length; i += 1) {
    const char = attributes[i];
    if (char === '{') depth += 1;
    else if (char === '}') {
      depth -= 1;
      if (depth === 0) return attributes.slice(valueStart + 1, i);
    }
  }
  return null;
};

/** Every string literal an expression contributes, so a template or ternary is read, not skipped. */
const stringLiterals = (expression: string): string[] => {
  const literals: string[] = [];
  let quote: string | null = null;
  let current = '';
  for (let i = 0; i < expression.length; i += 1) {
    const char = expression[i];
    if (quote) {
      if (char === '\\') {
        current += expression[i + 1] ?? '';
        i += 1;
      } else if (char === quote) {
        literals.push(current);
        quote = null;
        current = '';
      } else {
        current += char;
      }
      continue;
    }
    if (char === '"' || char === "'" || char === '`') {
      quote = char;
      current = '';
    }
  }
  return literals;
};

const classesOf = (attributeValue: string): string[] =>
  attributeValue.trim().startsWith('{') || /[`'"]/.test(attributeValue)
    ? stringLiterals(attributeValue)
    : [attributeValue];

const declaredFloor = (classNames: string): number | null => {
  const match = /\bmin-w-\[(\d+(?:\.\d+)?)px\]/.exec(classNames);
  return match ? Number(match[1]) : null;
};

const hasShrinkPolicy = (classNames: string): boolean => {
  if (/\bmin-w-0\b|\bmin-w-fit\b|\bmin-w-full\b/.test(classNames)) return true;
  const floor = declaredFloor(classNames);
  return floor !== null && floor <= MAX_DECLARED_FLOOR;
};

type Control = { file: string; line: number; tag: string; classes: string };

const scanControls = (file: string, text: string): Control[] => {
  const found: Control[] = [];
  const tagPattern = /<(input|select|textarea)\b/g;
  let match = tagPattern.exec(text);
  while (match !== null) {
    const tag = match[1];
    const attributesStart = match.index + match[0].length;
    let depth = 0;
    let quote: string | null = null;
    let end = attributesStart;
    for (; end < text.length; end += 1) {
      const char = text[end];
      if (quote) {
        if (char === quote) quote = null;
        continue;
      }
      if (char === '"' || char === "'" || char === '`') {
        quote = char;
        continue;
      }
      if (char === '{') depth += 1;
      else if (char === '}') depth -= 1;
      else if (char === '>' && depth === 0) break;
    }
    const attributes = text.slice(attributesStart, end);
    const classNameAttribute = readAttribute(attributes, 'className');
    if (classNameAttribute !== null && CONTROL_TAGS.has(tag)) {
      const classes = classesOf(classNameAttribute).join(' ');
      if (/\bflex-1\b/.test(classes)) {
        found.push({ file, line: text.slice(0, match.index).split('\n').length, tag, classes });
      }
    }
    tagPattern.lastIndex = end;
    match = tagPattern.exec(text);
  }
  return found;
};

let scanned = 0;
for (const root of SCAN_ROOTS) {
  for (const file of collectTsx(root)) {
    for (const control of scanControls(file, fs.readFileSync(path.join(ROOT, file), 'utf8'))) {
      scanned += 1;
      if (hasShrinkPolicy(control.classes)) continue;
      const floor = declaredFloor(control.classes);
      problems.push(
        `${control.file}:${control.line} <${control.tag} className="flex-1 …"> declares no shrink policy — ` +
          `a flex item's default min-width:auto keeps its intrinsic width, so it pushes the row's ` +
          `siblings past the 320px viewport. Add \`min-w-0\`${
            floor === null ? '' : ` (or lower the ${floor}px floor to <= ${MAX_DECLARED_FLOOR}px)`
          }.`
      );
    }
  }
}

const routeSource = fs.existsSync(ROUTE_SOURCE) ? fs.readFileSync(ROUTE_SOURCE, 'utf8') : '';
const titlesBlock = /export const ROUTE_TITLES[^=]*=\s*\{([\s\S]*?)\n\};/.exec(routeSource)?.[1] ?? '';
// Quoted keys (`'e-legs'`) are the same route ids as bare ones (`herd`), so read both forms.
const shippedRoutes = [
  ...titlesBlock.matchAll(/^\s{2}(?:'([^']+)'|"([^"]+)"|([A-Za-z][\w]*)):/gm),
].map((entry) => entry[1] ?? entry[2] ?? entry[3]);

const deepLinkSource = fs.existsSync(DEEP_LINK_SOURCE) ? fs.readFileSync(DEEP_LINK_SOURCE, 'utf8') : '';
const linkableBlock =
  /export const DEEP_LINKABLE_ROUTE_NAMES\s*=\s*\[([\s\S]*?)\]\s*as const/.exec(deepLinkSource)?.[1] ?? '';
const deepLinkable = new Set([...linkableBlock.matchAll(/'([^']+)'/g)].map((entry) => entry[1]));

/** Routes the browser sweep does not measure, printed so a screen is never invisible by omission. */
let notMeasured: string[] = [];

if (shippedRoutes.length === 0) {
  problems.push(`could not read ROUTE_TITLES from ${path.relative(ROOT, ROUTE_SOURCE)} — the sweep coverage cannot be checked`);
} else if (deepLinkable.size === 0) {
  problems.push(
    `could not read DEEP_LINKABLE_ROUTE_NAMES from ${path.relative(ROOT, DEEP_LINK_SOURCE)} — the sweep coverage cannot be checked`
  );
} else {
  const measurable = shippedRoutes.filter((route) => route === 'home' || deepLinkable.has(route));
  notMeasured = shippedRoutes.filter((route) => !measurable.includes(route));
  const missing = measurable.filter((route) => !SWEPT_ROUTES.includes(route as never));
  const overclaimed = SWEPT_ROUTES.filter((route) => !measurable.includes(route));
  const gone = SWEPT_ROUTES.filter((route) => !shippedRoutes.includes(route));
  if (missing.length > 0) {
    problems.push(
      `route(s) ${missing.join(', ')} can be opened with a ?route= link but are not in SWEPT_ROUTES — measure them at ` +
        `${SWEEP_VIEWPORTS.map((viewport) => `${viewport.cssWidth}x${viewport.cssHeight}@${viewport.devicePixelRatio}x`).join(' and ')} ` +
        `(a 1280-wide window at ${SWEEP_VIEWPORTS.map((viewport) => `${viewport.zoomPercent}%`).join(' and ')}) before listing them`
    );
  }
  if (overclaimed.length > 0) {
    problems.push(
      `SWEPT_ROUTES claims ${overclaimed.join(', ')}, but no ?route= link can open ${overclaimed.length === 1 ? 'it' : 'them'} ` +
        `without a preselected record: the browser sweep would measure the dashboard instead. Drop ` +
        `${overclaimed.length === 1 ? 'it' : 'them'} from the sweep list — a screen nobody can link to is printed as not measured, not counted as swept.`
    );
  }
  if (gone.length > 0) {
    problems.push(`SWEPT_ROUTES names ${gone.join(', ')}, which ROUTE_TITLES no longer has — drop it from the sweep list`);
  }
}

if (problems.length > 0) {
  console.error(`[verify:reflow] FAIL — ${problems.length} problem(s):`);
  for (const problem of problems.slice(0, 40)) console.error(`  - ${problem}`);
  if (problems.length > 40) console.error(`  … ${problems.length - 40} more`);
  process.exit(1);
}

console.log(
  `[verify:reflow] PASS — ${scanned} flex-1 form control(s) state a shrink policy, ` +
    `${SWEPT_ROUTES.length} link-openable route(s) swept at ${SWEEP_VIEWPORTS.map((viewport) => `${viewport.cssWidth}x${viewport.cssHeight}@${viewport.devicePixelRatio}x`).join(' / ')}` +
    `${notMeasured.length === 0 ? '' : `, ${notMeasured.length} route(s) no link can open without a preselected record and the browser sweep does not measure (${notMeasured.join(', ')})`}.`
);
