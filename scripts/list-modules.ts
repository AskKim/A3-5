/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Lists every source file and says whether it is generic or livestock-specific, and can write or check MODULES.md.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Live Workspace Module Listing & Split CLI (`npm run list:modules`).
 *
 * Walks `src/` (excluding `__tests__/` and `*.test.ts*`), classifies every file into
 * Framework / Non-Content-Specific vs. Content-Specific via `src/domain/moduleCatalog.ts`,
 * and optionally writes or verifies `MODULES.md`.
 *
 * Flags:
 *   --json   Print structured JSON report
 *   --write  Regenerate MODULES.md on disk
 *   --check  Verify zero content-name leaks in framework modules and MODULES.md freshness
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  buildModuleCatalog,
  formatModuleCatalogMarkdown,
  MODULE_SUBCATEGORY_LABELS,
  type ModuleSubCategory,
  verifyNoContentNamesInReusableModules,
} from '../src/domain/moduleCatalog';
import {
  ENGINE_DIR,
  FEATURES_DIR,
  UTILS_DIR,
  frameworkRoot,
  requireEngineSubmodule,
} from './lib/framework-paths';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC_DIR = path.join(ROOT, 'src');
const MODULES_MD_PATH = path.join(ROOT, 'MODULES.md');
const FRAMEWORK_BASE = frameworkRoot();
const FRAMEWORK_DIRS = [ENGINE_DIR, FEATURES_DIR, UTILS_DIR];
requireEngineSubmodule('[list:modules]', ROOT);

function normalizeModulePath(relPath: string): string {
  return FRAMEWORK_BASE && relPath.startsWith(FRAMEWORK_BASE)
    ? relPath.slice(FRAMEWORK_BASE.length)
    : relPath;
}

function walkSourceModules(dir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__') continue;
      walkSourceModules(fullPath, out);
    } else if (/\.(ts|tsx|css)$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name)) {
      const rel = path.relative(ROOT, fullPath).split(path.sep).join('/');
      out.push(normalizeModulePath(rel));
    }
  }
  return out;
}

const modulePaths = Array.from(
  new Set([
    ...walkSourceModules(SRC_DIR),
    ...FRAMEWORK_DIRS.flatMap((dir) => walkSourceModules(path.join(ROOT, dir))),
  ])
);
const catalog = buildModuleCatalog(modulePaths);
const reusableNameViolations = verifyNoContentNamesInReusableModules(catalog);

if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ catalog, reusableNameViolations }, null, 2));
  process.exit(reusableNameViolations.length > 0 ? 1 : 0);
}

const markdown = formatModuleCatalogMarkdown(catalog);

if (process.argv.includes('--write')) {
  if (process.env.A35_BASELINE_WRITE !== '1') {
    console.error('[list:modules] FAIL — baseline was not rewritten: --write requires A35_BASELINE_WRITE=1 set by hand in your shell. No npm script sets it, so a gate cannot rewrite its own baseline.');
    process.exit(1);
  }
  fs.writeFileSync(MODULES_MD_PATH, markdown, 'utf8');
  console.log(
    `[list:modules] Wrote MODULES.md (${catalog.nonContentCount} framework/non-content, ${catalog.contentSpecificCount} content-specific, ${catalog.totalModules} total).`
  );
  if (reusableNameViolations.length > 0) {
    console.error('[list:modules] Framework filename violations:', reusableNameViolations);
    process.exit(1);
  }
  process.exit(0);
}

if (process.argv.includes('--check')) {
  if (reusableNameViolations.length > 0) {
    console.error('[list:modules] FAIL — content-specific names found in framework modules:');
    for (const v of reusableNameViolations) console.error(`  - ${v}`);
    process.exit(1);
  }
  if (!fs.existsSync(MODULES_MD_PATH)) {
    console.error('[list:modules] FAIL — MODULES.md does not exist. Run `npx tsx scripts/list-modules.ts --write`.');
    process.exit(1);
  }
  const onDisk = fs.readFileSync(MODULES_MD_PATH, 'utf8');
  if (onDisk !== markdown) {
    console.error('[list:modules] FAIL — MODULES.md is out of sync with src/. Run `npx tsx scripts/list-modules.ts --write`.');
    process.exit(1);
  }
  console.log(
    `[list:modules] PASS — ${catalog.nonContentCount} framework/non-content + ${catalog.contentSpecificCount} content-specific modules verified and synced.`
  );
  process.exit(0);
}

// Default human-readable terminal view
console.log('=== CURRENT MODULES SPLIT ===');
console.log(
  `Total: ${catalog.totalModules} | Reusable Framework: ${catalog.nonContentCount} | Content-Specific: ${catalog.contentSpecificCount}`
);
console.log('\n[1] REUSABLE FRAMEWORK / NON-CONTENT-SPECIFIC');
for (const sub of ['engine-foundation', 'non-content-feature', 'reusable-utility'] as ModuleSubCategory[]) {
  const list = catalog.nonContentModules.filter((m) => m.subCategory === sub);
  console.log(`\n  ${MODULE_SUBCATEGORY_LABELS[sub]} (${list.length}):`);
  for (const m of list) console.log(`    - ${m.path}`);
}

console.log('\n[2] CONTENT-SPECIFIC MODULES');
for (const sub of [
  'domain-engine',
  'app-wiring',
  'storage-adapter',
  'native-wrapper',
  'state-hook',
  'ui-component',
  'app-entry',
] as ModuleSubCategory[]) {
  const list = catalog.contentSpecificModules.filter((m) => m.subCategory === sub);
  console.log(`\n  ${MODULE_SUBCATEGORY_LABELS[sub]} (${list.length}):`);
  for (const m of list) console.log(`    - ${m.path}`);
}
