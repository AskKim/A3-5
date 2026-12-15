/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Fails when keeper-facing copy in the cold-store, backup, herd, animal
 * profile or Settings screens uses internal words: cold store, cold-store, bundle, stub, vault or
 * OPFS. A hit names the file and the word.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * COLDSTORE-WORDS-1. Scans the keeper-facing copy in the named components and their sub-part
 * folders (ColdStoreModal, FactoryResetPanel, ImportExportHubScreen plus hub/, HerdScreen plus
 * herd/, SettingsAndSyncScreen plus settings-sync/, UnifiedBackupVaultPanel,
 * WipedStorageRecoveryModal, AnimalEditorModal plus animalEditor/). Each file is transformed with
 * esbuild (already used by this repo's build scripts) so comments and type names drop out and the
 * remaining string literals, template chunks and JSX text are the copy a keeper can read.
 */

import fs from 'node:fs';
import path from 'node:path';
import { transformSync } from 'esbuild';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();

/** The screens in scope, including the sub-folders their copy lives in. */
const SCAN_TARGETS = [
  'src/components/ColdStoreModal.tsx',
  'src/components/FactoryResetPanel.tsx',
  'src/components/ImportExportHubScreen.tsx',
  'src/components/UnifiedBackupVaultPanel.tsx',
  'src/components/WipedStorageRecoveryModal.tsx',
  'src/components/HerdScreen.tsx',
  'src/components/AnimalEditorModal.tsx',
  'src/components/SettingsAndSyncScreen.tsx',
  'src/components/AboutModal.tsx',
  'src/components/ExternalImporterPanel.tsx',
  'src/components/importExport',
  'src/components/external-importer',
  'src/components/hub',
  'src/components/herd',
  'src/components/settings-sync',
  'src/components/animalEditor',
] as const;

/** The words a keeper must never read in this copy. */
const BANNED_WORDS: ReadonlyArray<{ label: string; pattern: RegExp }> = [
  { label: 'cold store', pattern: /\bcold[\s-]?store\b/i },
  { label: 'bundle', pattern: /\bbundles?\b/i },
  { label: 'stub', pattern: /\bstubs?\b/i },
  { label: 'vault', pattern: /\bvaults?\b/i },
  { label: 'OPFS', pattern: /\bOPFS\b/ },
];

/**
 * Internal identifiers that a keeper never reads as copy. These are code values, not words to
 * show, and the task keeps every internal identifier as it is.
 */
const INTERNAL_VALUES = new Set([
  'herdboss-transfer-bundle',
  'backup-vault',
  'vault-sync-availability-reason',
]);

function collectSourceFiles(target: string): string[] {
  const absolute = path.join(ROOT, target);
  if (!fs.existsSync(absolute)) return [];
  if (fs.statSync(absolute).isFile()) {
    return /\.(ts|tsx)$/.test(target) && !/\.test\./.test(target) ? [target] : [];
  }
  return fs
    .readdirSync(absolute, { withFileTypes: true })
    .filter((entry) => entry.name !== '__tests__')
    .flatMap((entry) =>
      collectSourceFiles(path.posix.join(target, entry.name))
    )
    .sort();
}

/**
 * Reads every string literal and template-literal text chunk from transformed JavaScript, so
 * JSX text and copy strings are covered and comments, identifiers and type names are not.
 */
function extractStrings(js: string): string[] {
  const out: string[] = [];
  const length = js.length;
  let i = 0;

  const readQuoted = (quote: string): string => {
    let value = '';
    i += 1;
    while (i < length) {
      const char = js[i];
      if (char === '\\') {
        value += js[i + 1] ?? '';
        i += 2;
        continue;
      }
      if (char === quote) {
        i += 1;
        break;
      }
      value += char;
      i += 1;
    }
    return value;
  };

  const readTemplate = (): string => {
    let value = '';
    i += 1;
    while (i < length) {
      const char = js[i];
      if (char === '\\') {
        value += js[i + 1] ?? '';
        i += 2;
        continue;
      }
      if (char === '`') {
        i += 1;
        break;
      }
      if (char === '$' && js[i + 1] === '{') {
        i += 2;
        let depth = 1;
        while (i < length && depth > 0) {
          const inner = js[i];
          if (inner === '\\') {
            i += 2;
            continue;
          }
          if (inner === '`') {
            readTemplate();
            continue;
          }
          if (inner === '"' || inner === "'") {
            readQuoted(inner);
            continue;
          }
          if (inner === '{') depth += 1;
          else if (inner === '}') depth -= 1;
          i += 1;
        }
        value += ' ';
        continue;
      }
      value += char;
      i += 1;
    }
    return value;
  };

  while (i < length) {
    const char = js[i];
    if (char === '"' || char === "'") {
      out.push(readQuoted(char));
      continue;
    }
    if (char === '`') {
      out.push(readTemplate());
      continue;
    }
    if (char === '/' && js[i + 1] === '/') {
      while (i < length && js[i] !== '\n') i += 1;
      continue;
    }
    if (char === '/' && js[i + 1] === '*') {
      i += 2;
      while (i < length && !(js[i] === '*' && js[i + 1] === '/')) i += 1;
      i += 2;
      continue;
    }
    i += 1;
  }
  return out;
}

function findHitsInFile(relativePath: string): string[] {
  const source = fs.readFileSync(path.join(ROOT, relativePath), 'utf8');
  const { code } = transformSync(source, {
    loader: relativePath.endsWith('.tsx') ? 'tsx' : 'ts',
    jsx: 'transform',
    format: 'esm',
    legalComments: 'none',
    target: 'es2022',
  });
  const hits: string[] = [];
  for (const raw of extractStrings(code)) {
    const copy = raw.replace(/\s+/g, ' ').trim();
    if (!copy || INTERNAL_VALUES.has(copy)) continue;
    for (const banned of BANNED_WORDS) {
      if (!banned.pattern.test(copy)) continue;
      hits.push(`${relativePath}: banned word "${banned.label}" in copy: "${copy.slice(0, 140)}"`);
      break;
    }
  }
  return hits;
}

describe('COLDSTORE-WORDS-1: keeper-facing copy avoids cold-store internal words', () => {
  it('finds no cold store, bundle, stub, vault or OPFS words in the keeper copy', () => {
    const files = SCAN_TARGETS.flatMap((target) => collectSourceFiles(target));
    expect(files.length).toBeGreaterThan(40);
    const hits = files.flatMap((file) => findHitsInFile(file));
    expect(hits).toEqual([]);
  });
});
