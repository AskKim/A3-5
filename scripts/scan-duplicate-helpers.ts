#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Lists helper names that two or more files define with different bodies.
 * PART 2 — FOR AI / DEVELOPERS: Re-runs the W7 scan from the 2026-12-13 spaghetti audit across
 * `src/**\/*.ts` and `src/**\/*.tsx`, tests included. A helper is a named function declaration or
 * a named function/arrow variable. Bodies are compared after comment and whitespace removal.
 */
import fs from 'node:fs';
import path from 'node:path';

interface Definition {
  file: string;
  line: number;
  body: string;
  kind: 'function' | 'arrow';
}

function walk(dir: string, out: string[]): void {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith('.d.ts')) out.push(full);
  }
}

function normalized(text: string): string {
  let out = '';
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    const next = text[i + 1];
    if (ch === '/' && next === '/') {
      while (i < text.length && text[i] !== '\n') i++;
      continue;
    }
    if (ch === '/' && next === '*') {
      i += 2;
      while (i < text.length && !(text[i] === '*' && text[i + 1] === '/')) i++;
      i += 2;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      const quote = ch;
      out += ch;
      i++;
      while (i < text.length) {
        const c = text[i];
        out += c;
        i++;
        if (c === '\\' && i < text.length) {
          out += text[i];
          i++;
        } else if (c === quote) break;
      }
      continue;
    }
    out += ch;
    i++;
  }
  return out.replace(/\s+/g, ' ').trim();
}

function braceEnd(text: string, open: number): number {
  let depth = 0;
  let quote = '';
  for (let i = open; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];
    if (quote) {
      if (ch === '\\') i++;
      else if (ch === quote) quote = '';
      continue;
    }
    if (ch === '/' && next === '/') {
      while (i < text.length && text[i] !== '\n') i++;
      continue;
    }
    if (ch === '/' && next === '*') {
      i += 2;
      while (i < text.length && !(text[i] === '*' && text[i + 1] === '/')) i++;
      i++;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch;
      continue;
    }
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function parenEnd(text: string, open: number): number {
  let depth = 0;
  let quote = '';
  for (let i = open; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];
    if (quote) {
      if (ch === '\\') i++;
      else if (ch === quote) quote = '';
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch;
      continue;
    }
    if (ch === '(') depth++;
    else if (ch === ')') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function afterParens(text: string, closeParen: number): number {
  let i = closeParen + 1;
  while (/\s/.test(text[i] ?? '')) i++;
  if (text[i] === ':') {
    i++;
    let angle = 0;
    while (i < text.length) {
      const ch = text[i];
      if (ch === '<') angle++;
      else if (ch === '>') angle--;
      else if (angle <= 0 && (ch === '{' || ch === '=')) break;
      i++;
    }
  }
  return i;
}

function findHelpers(text: string): { name: string; line: number; body: string; kind: 'function' | 'arrow' }[] {
  const results: { name: string; line: number; body: string; kind: 'function' | 'arrow' }[] = [];
  const lineAt = (index: number) => text.slice(0, index).split('\n').length;
  const add = (name: string, index: number, body: string, kind: 'function' | 'arrow') => {
    const clean = normalized(body);
    if (clean) results.push({ name, line: lineAt(index), body: clean, kind });
  };

  const fnRe = /(?:^|[^\w$.])(?:export\s+)?(?:default\s+)?(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)\s*(?:<[^>{}]*>)?\s*\(/g;
  for (let m = fnRe.exec(text); m; m = fnRe.exec(text)) {
    const open = text.indexOf('(', m.index + m[0].length - 1);
    const close = parenEnd(text, open);
    if (close < 0) continue;
    const brace = afterParens(text, close);
    if (text[brace] !== '{') continue;
    const end = braceEnd(text, brace);
    if (end < 0) continue;
    add(m[1], m.index, text.slice(brace + 1, end), 'function');
  }

  const varRe = /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*(?::[^=;\n]+)?=\s*/g;
  for (let m = varRe.exec(text); m; m = varRe.exec(text)) {
    let i = m.index + m[0].length;
    while (/\s/.test(text[i] ?? '')) i++;
    let arrowStart = i;
    if (text.startsWith('async', i) && !/[\w$]/.test(text[i + 5] ?? '')) {
      arrowStart = i + 5;
      while (/\s/.test(text[arrowStart] ?? '')) arrowStart++;
    }
    if (text.startsWith('function', arrowStart) && !/[\w$]/.test(text[arrowStart + 8] ?? '')) {
      let p = arrowStart + 8;
      while (/\s/.test(text[p] ?? '')) p++;
      if (/[A-Za-z_$]/.test(text[p] ?? '')) while (/[\w$]/.test(text[p] ?? '')) p++;
      while (/\s/.test(text[p] ?? '')) p++;
      if (text[p] !== '(') continue;
      const close = parenEnd(text, p);
      if (close < 0) continue;
      const brace = afterParens(text, close);
      if (text[brace] !== '{') continue;
      const end = braceEnd(text, brace);
      if (end < 0) continue;
      add(m[1], m.index, text.slice(brace + 1, end), 'arrow');
      continue;
    }
    let p = arrowStart;
    if (text[p] === '(') {
      const close = parenEnd(text, p);
      if (close < 0) continue;
      p = afterParens(text, close);
    } else if (/[A-Za-z_$]/.test(text[p] ?? '')) {
      while (/[\w$]/.test(text[p] ?? '')) p++;
      while (/\s/.test(text[p] ?? '')) p++;
      if (text[p] === ':') {
        p++;
        let angle = 0;
        while (p < text.length) {
          const ch = text[p];
          if (ch === '<') angle++;
          else if (ch === '>') angle--;
          else if (angle <= 0 && ch === '=') break;
          p++;
        }
      }
    } else continue;
    if (!text.startsWith('=>', p)) continue;
    p += 2;
    while (/\s/.test(text[p] ?? '')) p++;
    if (text[p] === '{') {
      const end = braceEnd(text, p);
      if (end < 0) continue;
      add(m[1], m.index, text.slice(p + 1, end), 'arrow');
    } else {
      let end = p;
      let depth = 0;
      let quote = '';
      for (; end < text.length; end++) {
        const ch = text[end];
        if (quote) {
          if (ch === '\\') end++;
          else if (ch === quote) quote = '';
          continue;
        }
        if (ch === "'" || ch === '"' || ch === '`') quote = ch;
        else if ('([{'.includes(ch)) depth++;
        else if (')]}'.includes(ch)) depth--;
        else if (ch === ';' && depth === 0) break;
      }
      add(m[1], m.index, text.slice(p, end), 'arrow');
    }
  }
  return results;
}

const args = new Set(process.argv.slice(2));
const withTests = args.has('--with-tests');
const details = args.has('--details');
const root = process.cwd();
const files: string[] = [];
walk(path.join(root, 'src'), files);
const byName = new Map<string, Definition[]>();
for (const file of files) {
  const relative = path.relative(root, file).replaceAll(path.sep, '/');
  if (!withTests && (relative.includes('/__tests__/') || /\.test\./.test(relative))) continue;
  for (const helper of findHelpers(fs.readFileSync(file, 'utf8'))) {
    const list = byName.get(helper.name) || [];
    list.push({ file: relative, line: helper.line, body: helper.body, kind: helper.kind });
    byName.set(helper.name, list);
  }
}

const groups = [...byName.entries()]
  .map(([name, defs]) => {
    const filesForName = [...new Set(defs.map((def) => def.file))];
    return { name, files: filesForName.sort(), defs, distinctBodies: new Set(defs.map((d) => d.body)).size };
  })
  .filter((entry) => entry.files.length >= 2 && entry.distinctBodies >= 2)
  .sort((a, b) => a.name.localeCompare(b.name) || a.files.join(',').localeCompare(b.files.join(',')));

for (const group of groups) {
  console.log(`${group.name} [${group.files.length} files, ${group.distinctBodies} bodies]`);
  for (const def of group.defs) console.log(`  ${def.file}:${def.line} (${def.kind})${details ? ` ${def.body}` : ''}`);
}
console.log(`COUNT ${groups.length}`);
