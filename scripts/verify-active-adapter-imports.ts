/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A process-wide handle is a door, and doors attract keys. This check fails
 * when anything other than the store hook and the Storage Stress port imports the one-adapter
 * registry, so the handle cannot quietly become a second store.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `npm run verify:active-adapter` — the import guard for `src/storage/activeWorkspaceAdapter.ts`.
 *
 * The registry exposes exactly two functions and is meant to have exactly two importers:
 *
 *   1. `src/hooks/useWorkspaceStore.ts` — the writer, in the one place it builds the adapter;
 *   2. `src/app/ports/storageStress.ts` — the reader the Storage Stress page goes through.
 *
 * It scans every tracked `.ts`/`.tsx` file under `src/` and `scripts/` for a static or dynamic
 * import of the module, so a re-export, a type-only hop or a side-effect import counts as a use.
 * A third importer is a failure, not a warning: the reason the handle is not a store key is that it
 * has one consumer, and a second consumer removes that reason. A missing importer is a failure too,
 * because a registry nothing reads is dead code the guard should not protect.
 *
 * Exit codes: 0 when the importer set is exactly the two files, 1 when it is any other set.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const TARGET = 'src/storage/activeWorkspaceAdapter';
const EXPECTED = [
  'src/hooks/useWorkspaceStore.ts',
  'src/app/ports/storageStress.ts',
] as const;

/** Every `.ts`/`.tsx` file under the folders this guard reads. */
function walk(dir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__' || entry.name === 'node_modules') continue;
      walk(full, out);
    } else if (/\.(ts|tsx)$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

/** True when this file imports the registry, by any static or dynamic specifier. */
function importsRegistry(file: string): boolean {
  const text = fs.readFileSync(file, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '');
  const specifiers = [
    ...text.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g),
  ].map((match) => match[1]);
  return specifiers.some((specifier) => {
    if (!specifier.includes('activeWorkspaceAdapter')) return false;
    const resolved = path.resolve(path.dirname(file), specifier);
    return path.relative(ROOT, resolved).replace(/\\/g, '/') === TARGET;
  });
}

const files = [...walk(path.join(ROOT, 'src')), ...walk(path.join(ROOT, 'scripts'))];
const importers = files
  .filter((file) => path.relative(ROOT, file).replace(/\\/g, '/') !== `${TARGET}.ts`)
  .filter(importsRegistry)
  .map((file) => path.relative(ROOT, file).replace(/\\/g, '/'))
  .sort();

const missing = EXPECTED.filter((file) => !importers.includes(file));
const extra = importers.filter((file) => !(EXPECTED as readonly string[]).includes(file));

const problems: string[] = [];
if (missing.length > 0) {
  problems.push(
    `the registry lost a caller: ${missing.join(', ')} no longer imports ${TARGET} — a handle nothing reads is dead code, and the two callers are the whole design`
  );
}
if (extra.length > 0) {
  problems.push(
    `${extra.join(', ')} imports ${TARGET}; only ${EXPECTED.join(' and ')} may. A third importer turns a one-consumer handle into a second store — pass the value through the existing port instead`
  );
}

if (problems.length > 0) {
  console.error(`[verify:active-adapter] FAIL — ${problems.length} problem(s):`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

console.log(
  `[verify:active-adapter] PASS — ${TARGET} has exactly its two callers (${EXPECTED.join(', ')}), and no other module imports it.`
);
