#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A field the animal editor collects must be read by a screen, or be declared
 * here with a reason and a row in the owner's register. A field that only gets written is a hole: the
 * keeper types it, the save succeeds, and no screen ever shows it back.
 *
 * The failure behind this check: the acquisition cost was collected and saved while the Economics
 * module was hidden, so the number went in and never came out. The write never failed, so nothing
 * noticed. This check reads the fields the editor saves and asks, for each one, who shows it.
 *
 * Run it with no argument to get the list: one line per field, marked READ, DECLARED or FINDING. It
 * exits 1 when any field is neither read nor declared, so it can sit in the gates once the list is
 * clean.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Source of truth: the object literal passed to `onSave(` in `src/components/AnimalEditorModal.tsx`.
 * This file reads it as text — a balanced-brace scan that keeps string and comment state — because a
 * gate must not need the app's module graph to answer a question about it.
 *
 * A field is READ when a component outside the editor and outside `__tests__` touches it as a
 * property (`.field`) or as a bracketed key (`['field']`). That is the screen that shows it. A
 * field reached only through a domain helper is also READ when the helper reads it and a reachable
 * component calls that helper (the small `HELPER_SCREEN_READERS` map below).
 *
 * A field that no component touches is a FINDING unless it is DECLARED below: one line of reason and,
 * where the owner has to act, the `humanAttentionRegister` row id. A declared row id is checked
 * against the register, so a row that is finished and deleted makes this check red until the
 * declaration is updated or removed.
 *
 * `--list` prints every field with its state and exits 0 even when there are findings, for the first
 * run of a new editor. Without it, findings fail the run.
 *
 * Exit codes: 0 every field is read or declared, 1 a field is neither, 2 the script could not read
 * what it needs.
 */

import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { HUMAN_REGISTER_SECTIONS } from '../src/domain/humanAttentionRegister';
import { MODULE_MOUNTED_PANELS, MODULE_STATUS } from '../src/app/moduleHiderIds';

const ROOT = process.cwd();
const EDITOR_RELATIVE = 'src/components/AnimalEditorModal.tsx';
/** The editor's own folder: form hooks and sections that collect, not screens that show. */
const EDITOR_DIRECTORY = 'src/components/animalEditor';
const COMPONENTS = path.join(ROOT, 'src/components');

interface Declaration {
  /** Why this field is saved with no screen that reads it, in one sentence a reader can judge. */
  readonly reason: string;
  /** The owner's register row that carries the work, when there is one. */
  readonly register?: string;
}

/**
 * Fields the editor saves that no component reads. Each entry is a decision, not a waiver: the reason
 * names where the value goes instead, and the register row names who is waiting.
 */
const DECLARED: Readonly<Record<string, Declaration>> = Object.freeze({
  _concurrentBase: {
    reason: 'A concurrency guard handed to the save path for one write; it is not stored and has no screen.',
  },
  _forceConcurrentOverwrite: {
    reason:
      'A one-call flag that tells the save path to write over a newer copy the keeper confirmed; no screen shows it.',
  },
  suspectedCarrierOf: {
    reason:
      'Shown only by `src/components/animalEditor/AnimalEditorGeneticsSection.tsx`, inside the genetics module. That is the right home: hiding genetics hides the field, and turning it back on brings it back, so no owner ruling is needed.',
  },
  confirmedCarrierOf: {
    reason:
      'Shown only by `src/components/animalEditor/AnimalEditorGeneticsSection.tsx`, inside the genetics module; the module owns it, so it leaves and returns with the module.',
  },
  clearedCarrierOf: {
    reason:
      'Shown only by `src/components/animalEditor/AnimalEditorGeneticsSection.tsx`, inside the genetics module; the module owns it, so it leaves and returns with the module.',
  },
  purchaseCostCents: {
    reason:
      'Read by the hidden economics ledger and the hidden reports; the editor\u2019s own input is behind ModuleOwned economics, so it collects nothing today. Kim ruled on 2026-12-15 that money fields stay with the hidden economics module.',
  },
});

/** Fields that are identity, never a hideable display: a key part of the record, not layout. */
const IDENTITY_FIELDS = new Set(['registrationNumber', 'grandChampionNumber']);

/**
 * Fields a reachable screen reads through a domain helper instead of touching the property itself.
 * The helper source must read the field and the screen must call that helper; a helper nobody calls
 * is not a screen read. Keep this map small: new fields should be read on the screen that shows them.
 */
const HELPER_SCREEN_READERS: Readonly<
  Record<string, readonly { readonly helper: string; readonly source: string }[]>
> = Object.freeze({
  cullKind: [{ helper: 'getCullKind', source: 'src/domain/models/helpers.ts' }],
  forSale: [{ helper: 'isAnimalAvailableForSale', source: 'src/domain/models/helpers.ts' }],
});

/** Panel files a hidden module owns, so a reader there is not a screen a keeper can reach. */
function hiddenPanelFiles(): Map<string, string> {
  const owned = new Map<string, string>();
  for (const moduleId of Object.keys(MODULE_MOUNTED_PANELS) as (keyof typeof MODULE_MOUNTED_PANELS)[]) {
    if (MODULE_STATUS[moduleId] !== 'hidden') continue;
    for (const panel of MODULE_MOUNTED_PANELS[moduleId] ?? []) {
      owned.set(`${panel.modulePath}.tsx`, moduleId);
    }
  }
  return owned;
}

/** Human register rows that exist today, by id. */
function registerIds(): Set<string> {
  const ids = new Set<string>();
  for (const section of HUMAN_REGISTER_SECTIONS) {
    for (const item of section.items) ids.add(item.id);
  }
  return ids;
}

/** The object literal handed to `onSave(`, cut out by a brace scan that respects strings and comments. */
function literalFor(source: string): string {
  const call = source.indexOf('await onSave(');
  if (call < 0) throw new Error(`could not find "await onSave(" in ${EDITOR_RELATIVE}`);
  const open = source.indexOf('{', call);
  if (open < 0) throw new Error('the onSave call has no object literal');

  let depth = 0;
  let index = open;
  let quote: string | null = null;
  for (; index < source.length; index += 1) {
    const char = source[index];
    const next = source[index + 1];
    if (quote) {
      if (char === '\\') index += 1;
      else if (char === quote) quote = null;
      continue;
    }
    if (char === '"' || char === "'" || char === '`') {
      quote = char;
      continue;
    }
    if (char === '/' && next === '/') {
      // A line comment can hold braces; skip to the end of the line.
      while (index < source.length && source[index] !== '\n') index += 1;
      continue;
    }
    if (char === '/' && next === '*') {
      index += 2;
      while (index < source.length && !(source[index] === '*' && source[index + 1] === '/')) index += 1;
      index += 1;
      continue;
    }
    if (char === '{' || char === '[' || char === '(') depth += 1;
    else if (char === '}' || char === ']' || char === ')') {
      depth -= 1;
      if (depth === 0) return source.slice(open, index + 1);
    }
  }
  throw new Error('the onSave object literal never closes');
}

/** Top-level keys of that literal, by line, with the nesting depth carried line to line. */
function savedFieldKeys(source: string): string[] {
  const literal = literalFor(source);
  const keys: string[] = [];
  let depth = 0;

  for (const line of literal.split('\n')) {
    if (depth === 1) {
      const key = /^\s*([A-Za-z_$][\w$]*)\s*:/.exec(line);
      if (key) keys.push(key[1]);
    }
    const code = line.replace(/(['"`])(?:\\.|(?!\1).)*\1/g, '');
    for (const char of code) {
      if (char === '{' || char === '[' || char === '(') depth += 1;
      else if (char === '}' || char === ']' || char === ')') depth -= 1;
    }
  }
  return [...new Set(keys)];
}

interface ComponentSource {
  readonly relativePath: string;
  readonly text: string;
}

/** Every component file that is not a test and not the editor itself. */
function componentSources(dir: string): ComponentSource[] {
  const found: ComponentSource[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const absolute = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__') continue;
      found.push(...componentSources(absolute));
      continue;
    }
    if (!/\.(tsx?|jsx?)$/.test(entry.name)) continue;
    const relativePath = path.relative(ROOT, absolute);
    // The editor and its own form hooks are the collector, never the screen that shows a value back:
    // counting them would call every field read, which is the hole this check exists to find.
    if (relativePath === EDITOR_RELATIVE || relativePath.startsWith(`${EDITOR_DIRECTORY}/`)) continue;
    found.push({ relativePath, text: readFileSync(absolute, 'utf8') });
  }
  return found;
}

function readersFor(field: string, sources: readonly ComponentSource[]): string[] {
  const property = new RegExp(`\\.${field}\\b`);
  const bracket = new RegExp(`\\[['"\`]${field}['"\`]\\]`);
  return sources
    .filter((source) => property.test(source.text) || bracket.test(source.text))
    .map((source) => source.relativePath);
}

function helperReadersFor(field: string, sources: readonly ComponentSource[]): string[] {
  const specs = HELPER_SCREEN_READERS[field];
  if (!specs) return [];
  const readers = new Set<string>();
  for (const spec of specs) {
    const helperText = readFileSync(path.join(ROOT, spec.source), 'utf8');
    const property = new RegExp(`\\.${field}\\b`);
    const bracket = new RegExp(`\\[['"\`]${field}['"\`]\\]`);
    if (!property.test(helperText) && !bracket.test(helperText)) continue;
    const call = new RegExp(`\\b${spec.helper}\\s*\\(`);
    for (const source of sources) {
      if (call.test(source.text)) readers.add(source.relativePath);
    }
  }
  return [...readers];
}

/** A reader is reachable only when the file it sits in is not owned by a hidden module. */
function splitReaders(readers: readonly string[], hiddenFiles: Map<string, string>) {
  const reachable: string[] = [];
  const hiddenOnly = new Map<string, string>();
  for (const reader of readers) {
    const owner = hiddenFiles.get(reader);
    if (owner) hiddenOnly.set(reader, owner);
    else reachable.push(reader);
  }
  return { reachable, hiddenOnly };
}

function main(): number {
  let keys: string[];
  try {
    keys = savedFieldKeys(readFileSync(path.join(ROOT, EDITOR_RELATIVE), 'utf8'));
  } catch (error) {
    console.error(`[verify-field-owners] UNKNOWN — ${(error as Error).message}`);
    return 2;
  }
  const sources = componentSources(COMPONENTS);
  const rows = registerIds();
  const listOnly = process.argv.includes('--list');

  const missingRows: string[] = [];
  const findings: string[] = [];
  const lines: string[] = [];
  let read = 0;
  let declared = 0;

  const hiddenFiles = hiddenPanelFiles();
  const identityProblems: string[] = [];

  for (const field of keys) {
    const allReaders = new Set([
      ...readersFor(field, sources),
      ...helperReadersFor(field, sources),
    ]);
    const { reachable, hiddenOnly } = splitReaders([...allReaders], hiddenFiles);
    if (reachable.length > 0) {
      read += 1;
      lines.push(`READ ${field} — ${reachable.length} reachable screen file(s), e.g. ${reachable[0]}`);
      continue;
    }
    if (IDENTITY_FIELDS.has(field)) {
      // Kim's ruling: the ARBA registration number is identity, never owned by a hideable module.
      identityProblems.push(field);
      lines.push(
        `IDENTITY ${field} — identity, and no reachable screen shows it` +
          (hiddenOnly.size > 0 ? ` (only ${[...hiddenOnly.values()].join(', ')}, which is hidden)` : '')
      );
      continue;
    }
    const declaration = DECLARED[field];
    if (!declaration && hiddenOnly.size > 0) {
      findings.push(field);
      lines.push(
        `FINDING ${field} — only ${[...hiddenOnly.values()].join(', ')}, which is hidden, shows it, and no reason is declared`
      );
      continue;
    }
    if (declaration?.register && !rows.has(declaration.register)) {
      missingRows.push(`${field} names register row "${declaration.register}", which no longer exists`);
    }
    if (declaration) {
      declared += 1;
      const row = declaration.register ? ` (row ${declaration.register})` : '';
      lines.push(`DECLARED ${field} — ${declaration.reason}${row}`);
      continue;
    }
    findings.push(field);
    lines.push(`FINDING ${field} — no screen reads it and no reason is declared`);
  }

  for (const line of lines) console.log(`[verify-field-owners] ${line}`);
  console.log(
    `[verify-field-owners] ${keys.length} field(s) saved by the animal editor: ${read} read by a screen, ` +
      `${declared} declared with a reason, ${findings.length} with neither.`
  );

  if (identityProblems.length > 0) {
    console.error(
      `[verify-field-owners] FAIL — identity field(s) reachable only through a hidden module: ${identityProblems.join(', ')}. ` +
        'Kim ruled the ARBA registration number is identity: show it on a screen that is always on, or make the showing module unhideable.'
    );
    return 1;
  }
  if (missingRows.length > 0) {
    for (const problem of missingRows) console.error(`[verify-field-owners] ${problem}`);
    console.error('[verify-field-owners] FAIL — a declaration points at a register row that is gone.');
    return 1;
  }
  if (findings.length === 0) {
    console.log('[verify-field-owners] PASS — every saved field is shown by a screen or declared with a reason.');
    return 0;
  }
  if (listOnly) {
    console.log(`[verify-field-owners] LIST — ${findings.length} field(s) need a home: ${findings.join(', ')}`);
    return 0;
  }
  console.error(
    `[verify-field-owners] FAIL — ${findings.length} field(s) with no owning screen: ${findings.join(', ')}. ` +
      'Show it in a screen, or declare it with a reason in scripts/verify-field-owners.ts.'
  );
  return 1;
}

process.exit(main());
