/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The screens may only talk to the workspace through the typed facades, and this
 * gate is what keeps that true instead of merely written down.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Facade-door gate over `src/components/`.
 *
 * `src/hooks/workspaceStore/storeFacades.ts` names the parts of the store a screen may touch, and the
 * `*StoreProps.ts` builders map them onto a screen's props. Nothing stopped a component from skipping
 * that door and importing `useWorkspaceStore` for a type or a key its facade never claimed, so the
 * seam was advice rather than a rule. This gate fails on any file under `src/components/` outside
 * `__tests__` that imports the store module directly, and on a builder that stops reading the facades.
 *
 * Tests are exempt on purpose: a suite builds a real store to render against, which is the opposite
 * direction from a screen reaching into it.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const COMPONENTS = path.join(ROOT, 'src/components');
/**
 * Any specifier that reaches the store module — static, dynamic or `require` — not just `from '…'`:
 * `() => import('@/hooks/useWorkspaceStore')` skips the facade door just as surely as a named import.
 */
const STORE_IMPORT = /(?:\bfrom\s*|\bimport\s*\(\s*|\brequire\s*\(\s*)['"][^'"]*hooks\/useWorkspaceStore['"]/;
const FACADE_IMPORT = /from '[^']*workspaceStore\/storeFacades'/;

export interface FacadeDoorInput {
  relative: string;
  text: string;
}

export function facadeDoorProblems(files: FacadeDoorInput[]): string[] {
  if (files.length === 0) {
    return ['no component files to scan; an empty scan hides every facade door'];
  }
  const out: string[] = [];
  for (const { relative, text } of files) {
    if (STORE_IMPORT.test(text)) {
      out.push(`${relative} imports the workspace store directly — take the shape from the facades instead`);
      continue;
    }
    if (relative.endsWith('StoreProps.ts') && !FACADE_IMPORT.test(text)) {
      out.push(`${relative} is a store-props builder but reads no facade — map through the facades`);
    }
  }
  return out;
}

const problems: string[] = [];
let checked = 0;

const walk = (dir: string): string[] => {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__') continue;
      out.push(...walk(full));
      continue;
    }
    if (/\.tsx?$/.test(entry.name)) out.push(full);
  }
  return out;
};

if (!fs.existsSync(COMPONENTS)) {
  console.error(`[verify:facades] FAIL — components directory is missing: ${COMPONENTS}`);
  process.exit(1);
}

const componentFiles = walk(COMPONENTS);
if (componentFiles.length === 0) {
  console.error(`[verify:facades] FAIL — no component files found under ${COMPONENTS}; an empty scan hides every facade door.`);
  process.exit(1);
}

const facadeInputs = componentFiles.map((file) => ({
  relative: path.relative(ROOT, file).split(path.sep).join('/'),
  text: fs.readFileSync(file, 'utf8'),
}));
checked = facadeInputs.length;
problems.push(...facadeDoorProblems(facadeInputs));

if (problems.length > 0) {
  console.error(`[verify:facades] FAIL — ${problems.length} facade-door violation(s):`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

console.log(`[verify:facades] PASS — ${checked} component file(s) reach the store through the facades.`);
