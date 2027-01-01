/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Checks that each part of the code only uses the parts it is allowed to, so the layers cannot quietly entangle.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Layer boundary audit (`npm run verify:layers`).
 *
 * Enforces import direction across the app `src/` tree and the extracted framework source at
 * `packages/engine/src` (`@engine/*`, `@features/*`, `@utils/*`), plus zero DOM globals in pure
 * engine/feature code. Known legacy violations live in `scripts/layer-allowlist.json` (a ratchet):
 * new violations fail, and allowlist entries that no longer occur must be removed.
 */

import fs from 'node:fs';
import path from 'node:path';
import { findModuleCycles } from './lib/module-cycles';
import { FRAMEWORK_ALIAS_DIRS, frameworkRoot, requireEngineSubmodule } from './lib/framework-paths';

const ROOT = path.resolve(import.meta.dirname, '..');
requireEngineSubmodule('[verify:layers]', ROOT);
const FRAMEWORK_ROOT_PREFIX = frameworkRoot();
/** Both source trees the repository ships: the Pedigree app and the extracted engine package. */
const SOURCE_ROOTS = [
  { label: 'src', dir: path.join(ROOT, 'src') },
  { label: `${FRAMEWORK_ROOT_PREFIX}src`, dir: path.join(ROOT, FRAMEWORK_ROOT_PREFIX, 'src') },
] as const;
const ALLOWLIST_PATH = path.join(ROOT, 'scripts', 'layer-allowlist.json');
/**
 * Burn-down ledger for the UI decoupling milestone: components that still load a storage module at
 * runtime. Unlike the layer allowlist this is not a permanent exemption list — the set may only
 * shrink. A new edge fails the audit; a cleared edge must be pruned in the same change.
 */

const UI_COUPLING_BUDGET_PATH = path.join(ROOT, 'scripts', 'ui-storage-coupling-budget.json');

type Layer =
  | 'engine'
  | 'features'
  | 'domain'
  | 'utils'
  | 'app'
  | 'storage'
  | 'native'
  | 'hooks'
  | 'components'
  | 'root';

const ALIASES: Record<string, string> = {
  ...FRAMEWORK_ALIAS_DIRS,
  '@domain': 'src/domain',
  '@app': 'src/app',
};

/** Layers each layer may import from (itself is always allowed). */
const ALLOWED: Record<string, readonly Layer[]> = {
  engine: [],
  features: ['engine'],
  domain: ['engine'],
  utils: ['engine'],
  native: ['engine', 'utils'],
  storage: ['engine', 'domain', 'utils'],
  app: ['engine', 'features', 'domain', 'utils', 'storage', 'native'],
  hooks: ['engine', 'domain', 'utils', 'app', 'storage'],
  components: ['engine', 'features', 'domain', 'utils', 'app', 'storage', 'hooks'],
};

/**
 * Files exempt from DOM-global checks: host-facing engine adapters, plus the opt-in QR browser
 * adapter that the engine package exports under `./features/qr-scanner/browser`.
 */
const DOM_EXEMPT = /^src\/engine\/(bridge|storage)\/|^src\/features\/qr-scanner\/qrScannerBrowser\.ts$/;
const DOM_PATTERN = /\b(window|document|localStorage|sessionStorage|navigator|indexedDB)\.[A-Za-z]/;
const DOMAIN_DOM_EXEMPT = /^src\/domain\/(breederShowcase)\.ts$/;
const DOMAIN_DOM_PATTERN = /\b(window|document|localStorage|sessionStorage)\.[A-Za-z]/;

function normalizeFrameworkPath(relPath: string): string {
  return FRAMEWORK_ROOT_PREFIX && relPath.startsWith(FRAMEWORK_ROOT_PREFIX)
    ? relPath.slice(FRAMEWORK_ROOT_PREFIX.length)
    : relPath;
}

function layerOf(relPath: string): Layer {
  const m = normalizeFrameworkPath(relPath).match(/^src\/([^/]+)/);
  const top = m ? m[1] : '';
  switch (top) {
    case 'engine':
    case 'features':
    case 'domain':
    case 'utils':
    case 'app':
    case 'storage':
    case 'native':
    case 'hooks':
    case 'components':
      return top;
    default:
      return 'root';
  }
}

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__') continue;
      walk(full, out);
    } else if (/\.(ts|tsx)$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

function extractSpecifiers(text: string): string[] {
  const specs: string[] = [];
  // Strip block and line comments first so commented-out examples don't trigger false positives.
  const withoutComments = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  // Match real ES module import/export statements at line starts (single or multi-line).
  const staticRe =
    /(?:^|\n)\s*(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\bfrom\s+)?['"]([^'"]+)['"]/g;
  let match: RegExpExecArray | null;
  while ((match = staticRe.exec(withoutComments)) !== null) {
    specs.push(match[1]);
  }
  // Match dynamic import('...') calls not immediately preceded by quotes.
  const dynamicRe = /(?:^|[^'"`])\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
  while ((match = dynamicRe.exec(withoutComments)) !== null) {
    specs.push(match[1]);
  }
  return specs;
}

/**
 * Static `import`/`export ... from` specifiers only: dynamic `import()` is deliberately not matched.
 * S5 uses this to read every static edge while leaving `await import()` alone.
 */
function extractStaticSpecifiers(text: string): string[] {
  const specs: string[] = [];
  const withoutComments = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  const staticRe =
    /(?:^|\n)\s*(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\bfrom\s+)?['"]([^'"]+)['"]/g;
  let match: RegExpExecArray | null;
  while ((match = staticRe.exec(withoutComments)) !== null) {
    specs.push(match[1]);
  }
  return specs;
}

/**
 * S5 lazy-only storage driver: `sqliteOpfsVfsAdapter` and the `@sqlite.org/sqlite-wasm` package it
 * wraps carry syntax above the ES2018 floor, so they may load only through `await import()` inside
 * the capability probe branch. A static import anywhere in `src/` fails the layer gate.
 */
const LAZY_ONLY_DRIVER_SPECIFIER =
  /(?:^|\/)sqliteOpfsVfsAdapter(?:\.ts)?$|^@sqlite\.org\/sqlite-wasm(?:\/|$)/;

/**
 * Import/export statements that load a module at runtime. Bare `import type` statements are erased at
 * compile time, so a component may name a storage type without acquiring a runtime dependency on it.
 */
function extractRuntimeSpecifiers(text: string): string[] {
  const specs: string[] = [];
  const withoutComments = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  const staticRe =
    /(?:^|\n)\s*(?:import|export)\s+(?!type\s)(?:[\s\S]*?\bfrom\s+)?['"]([^'"]+)['"]/g;
  let match: RegExpExecArray | null;
  while ((match = staticRe.exec(withoutComments)) !== null) {
    specs.push(match[1]);
  }
  const dynamicRe = /(?:^|[^'"`])\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
  while ((match = dynamicRe.exec(withoutComments)) !== null) {
    specs.push(match[1]);
  }
  return specs;
}

function resolveSpecifier(fromRel: string, spec: string): string | null {
  if (spec.startsWith('.')) {
    return path.posix.normalize(path.posix.join(path.posix.dirname(fromRel), spec));
  }
  for (const [alias, target] of Object.entries(ALIASES)) {
    if (spec === alias || spec.startsWith(`${alias}/`)) return spec.replace(alias, target);
  }
  if (spec.startsWith('@/')) return spec.slice(2);
  return null;
}

function featureOf(rel: string): string | null {
  // Root-level contract files (featureModule.interface, index barrel) are shared, not features.
  const m = normalizeFrameworkPath(rel).match(/^src\/features\/([^/]+)\//);
  return m ? m[1] : null;
}

const sourceRoots = SOURCE_ROOTS.map((root) => {
  const label = path.relative(ROOT, root.dir).split(path.sep).join('/') || '.';
  if (!fs.existsSync(root.dir)) {
    console.error(`[verify:layers] FAIL — required source root is missing: ${label}`);
    process.exit(1);
  }
  const files = walk(root.dir);
  if (files.length === 0) {
    console.error(`[verify:layers] FAIL — source root has no non-test TS/TSX files to scan: ${label}`);
    process.exit(1);
  }
  return { label, files };
});
const scannedFiles = sourceRoots.flatMap((root) => root.files);
const scannedSummary = sourceRoots.map((root) => `${root.label}:${root.files.length}`).join(', ');
const sourceTextCache = new Map<string, string>();
function readSourceText(file: string): string {
  const key = path.resolve(file);
  const cached = sourceTextCache.get(key);
  if (cached !== undefined) return cached;
  const text = fs.readFileSync(file, 'utf8');
  sourceTextCache.set(key, text);
  return text;
}

const violations = new Set<string>();
const uiStorageEdges = new Set<string>();

for (const file of scannedFiles) {
  const rel = path.relative(ROOT, file).split(path.sep).join('/');
  const normalizedRel = normalizeFrameworkPath(rel);
  const layer = layerOf(rel);
  const text = readSourceText(file);

  for (const spec of extractStaticSpecifiers(text)) {
    if (LAZY_ONLY_DRIVER_SPECIFIER.test(spec)) {
      violations.add(
        `${rel} -> ${spec} [static import of a lazy-only storage driver; load it with await import() inside the probe branch]`
      );
    }
  }

  const specs = extractSpecifiers(text);
  for (const spec of specs) {
    if (spec.startsWith('node:')) {
      violations.add(`${rel} -> ${spec} [Node built-in forbidden in browser PWA source]`);
    }
  }

  const rules = ALLOWED[layer];
  if (rules) {
    for (const spec of specs) {
      const target = resolveSpecifier(rel, spec);
      if (!target) continue;
      const targetLayer = layerOf(target);
      if (targetLayer !== layer && !rules.includes(targetLayer)) {
        violations.add(`${rel} -> ${target} [${layer} must not import ${targetLayer}]`);
      }
      if (layer === 'features') {
        const from = featureOf(rel);
        const to = /\.[a-z]+$/.test(target) ? featureOf(target) : featureOf(`${target}/`);
        if (from && to && from !== to) {
          violations.add(`${rel} -> ${target} [sibling feature import]`);
        }
      }
    }
  }

  // UI components talk to storage through `src/app` ports (an injected capability with a browser
  // implementation) instead of importing the singleton modules directly. Type-only imports are
  // fine: they are erased and create no runtime dependency.
  if (layer === 'components') {
    for (const spec of extractRuntimeSpecifiers(text)) {
      const target = resolveSpecifier(rel, spec);
      if (!target) continue;
      if (layerOf(target) === 'storage') {
        uiStorageEdges.add(
          `${rel} -> ${target} [components must not import storage singletons; inject an @app port]`
        );
      }
    }
  }

  if ((layer === 'engine' || layer === 'features') && !DOM_EXEMPT.test(normalizedRel)) {
    const code = text
      .split('\n')
      .filter((line) => !/^\s*(\*|\/\/|\/\*)/.test(line))
      .join('\n');
    if (DOM_PATTERN.test(code)) violations.add(`${rel} [DOM global in pure ${layer} code]`);
  }
  if (layer === 'domain' && !DOMAIN_DOM_EXEMPT.test(rel)) {
    const code = text
      .split('\n')
      .filter((line) => !/^\s*(\*|\/\/|\/\*)/.test(line))
      .join('\n');
    if (DOMAIN_DOM_PATTERN.test(code)) violations.add(`${rel} [DOM global in pure domain code]`);
  }
}

const allowlist = new Set<string>(
  fs.existsSync(ALLOWLIST_PATH) ? (JSON.parse(fs.readFileSync(ALLOWLIST_PATH, 'utf8')) as string[]) : []
);

if (process.argv.includes('--write-allowlist')) {
  if (process.env.A35_BASELINE_WRITE !== '1') {
    console.error('[verify:layers] FAIL — baseline was not rewritten: --write-allowlist requires A35_BASELINE_WRITE=1 set by hand in your shell. No npm script sets it, so a gate cannot rewrite its own baseline.');
    process.exit(1);
  }
  fs.writeFileSync(ALLOWLIST_PATH, `${JSON.stringify([...violations].sort(), null, 2)}\n`);
  console.log(`[verify:layers] Wrote ${violations.size} allowlisted violations.`);
  process.exit(0);
}

if (process.argv.includes('--write-ui-budget')) {
  if (process.env.A35_BASELINE_WRITE !== '1') {
    console.error('[verify:layers] FAIL — baseline was not rewritten: --write-ui-budget requires A35_BASELINE_WRITE=1 set by hand in your shell. No npm script sets it, so a gate cannot rewrite its own baseline.');
    process.exit(1);
  }
  fs.writeFileSync(
    UI_COUPLING_BUDGET_PATH,
    `${JSON.stringify([...uiStorageEdges].sort(), null, 2)}\n`
  );
  console.log(`[verify:layers] Wrote ${uiStorageEdges.size} component→storage coupling edge(s).`);
  process.exit(0);
}

const couplingBudget = new Set<string>(
  fs.existsSync(UI_COUPLING_BUDGET_PATH)
    ? (JSON.parse(fs.readFileSync(UI_COUPLING_BUDGET_PATH, 'utf8')) as string[])
    : []
);
const couplingGrowth = [...uiStorageEdges].filter((v) => !couplingBudget.has(v)).sort();
const couplingCleared = [...couplingBudget].filter((v) => !uiStorageEdges.has(v)).sort();

if (couplingGrowth.length > 0) {
  console.error(
    `[verify:layers] FAIL — ${couplingGrowth.length} new component→storage coupling(s); add an @app port instead:`
  );
  for (const v of couplingGrowth) console.error(`  + ${v}`);
}
if (couplingCleared.length > 0) {
  console.error(
    `[verify:layers] FAIL — ${couplingCleared.length} burn-down edge(s) cleared; prune scripts/ui-storage-coupling-budget.json (--write-ui-budget):`
  );
  for (const v of couplingCleared) console.error(`  - ${v}`);
}
if (couplingGrowth.length > 0 || couplingCleared.length > 0) process.exit(1);

const fresh = [...violations].filter((v) => !allowlist.has(v)).sort();
const stale = [...allowlist].filter((v) => !violations.has(v)).sort();

if (fresh.length > 0) {
  console.error(`[verify:layers] FAIL — ${fresh.length} new layer violation(s):`);
  for (const v of fresh) console.error(`  + ${v}`);
}
if (stale.length > 0) {
  console.error(`[verify:layers] FAIL — ${stale.length} stale allowlist entr(ies); remove them:`);
  for (const v of stale) console.error(`  - ${v}`);
}
if (fresh.length > 0 || stale.length > 0) process.exit(1);

// A cycle inside a layer passes every direction rule above (the imports are all legal) and only
// shows up as an undefined binding at runtime or a failing chart in the full suite. Checking the
// graph here means a cycle fails the pre-landing gate that already walks imports.
const moduleCycles = findModuleCycles(ROOT, undefined, readSourceText);
if (moduleCycles.length > 0) {
  console.error(
    `[verify:layers] FAIL — ${moduleCycles.length} circular module import(s); move the shared piece into a leaf module instead of importing back:`
  );
  for (const cycle of moduleCycles) console.error(`  ! ${cycle}`);
  process.exit(1);
}

console.log(
  `[verify:layers] PASS — ${violations.size} allowlisted legacy violation(s), 0 new; ${scannedFiles.length} non-test file(s) scanned across ${sourceRoots.length} source root(s) (${scannedSummary}); component→storage coupling ${uiStorageEdges.size}/${couplingBudget.size} (burn-down only); 0 circular module import(s).`
);
