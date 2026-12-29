#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The sharing plan says the framework will become a package of its own. This gate
 * keeps the draft of that package honest: every `@engine/*` and `@features/*` import the app makes must
 * have a way in through the package's exports, and nothing that the package publishes as plain code may
 * pull in React. If someone adds an import the package cannot offer, or moves a React hook out from
 * under `./react`, this fails before the engine repository exists.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `verify:framework-manifest` — static, no `dist/`, so it runs in the `verify:gates` chain.
 *
 * `src/engine/package.framework.json` is the draft of the package the V4 extraction will publish. A draft
 * that drifts from the code is worse than no draft, so this gate holds it to the tree:
 *
 * 1. Every `@engine/*`, `@engine`, `@features/*` and `@features` specifier imported by a non-test file in
 *    `src/` resolves through the exports map to a file that exists. Test files are left out on purpose:
 *    the cycle-finder suite builds fake imports such as `@engine/thing` in fixture strings, and a broken
 *    real test import is caught by `tsc` anyway.
 * 2. No file reachable from a non-`./react` export imports React, React DOM, or `lucide-react`. The framework
 *    is React-free; its hooks live behind `./react` and nowhere else.
 * 3. Every file in `src/utils/` that does import React is listed under `./react`, so a hook cannot be
 *    published by accident through a path that promises no React.
 * 4. `fflate` is a runtime dependency, and the two SQLite drivers are optional peers — never runtime
 *    dependencies, which would drag a 2 MB wasm binary into every install.
 *
 * Exits 1 and prints every failure, not the first.
 */

import fs from 'node:fs';
import path from 'node:path';

import { frameworkRoot, requireEngineSubmodule, UTILS_DIR } from './lib/framework-paths.ts';

const ROOT_DIR = process.cwd();
const FRAMEWORK_BASE = frameworkRoot();
const MANIFEST_PATH = FRAMEWORK_BASE
  ? path.join(ROOT_DIR, FRAMEWORK_BASE, 'package.json')
  : path.join(ROOT_DIR, 'src', 'engine', 'package.framework.json');
const SOURCE_DIR = 'src';
const REACT_IMPORT_RE =
  /(?:from\s*['"]|require\(\s*['"]|import\(\s*['"])(react(?:-dom)?|lucide-react)(?:['"/])/;
const SPECIFIER_RE =
  /(?:from\s*['"]|require\(\s*['"]|import\(\s*['"])((?:@engine|@features)(?:\/[^'"]*)?)['"]/g;

type Manifest = {
  name?: string;
  type?: string;
  exports?: Record<string, string | { types?: string; import?: string }>;
  dependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  peerDependenciesMeta?: Record<string, { optional?: boolean }>;
};

const failures: string[] = [];
const notes: string[] = [];
const fileTextCache = new Map<string, string>();
function readSourceFile(absPath: string): string {
  const cached = fileTextCache.get(absPath);
  if (cached !== undefined) return cached;
  const text = fs.readFileSync(absPath, 'utf8');
  fileTextCache.set(absPath, text);
  return text;
}

function readManifest(): Manifest {
  if (!fs.existsSync(MANIFEST_PATH)) {
    failures.push(
      'src/engine/package.framework.json is missing — the package shell has no draft manifest.'
    );
    return {};
  }
  try {
    return JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8')) as Manifest;
  } catch (error) {
    // The parse error is the finding; the message below carries it to the report, so nothing is lost
    // by not rethrowing here.
    failures.push(`src/engine/package.framework.json is not valid JSON: ${String(error)}`);
    return {};
  }
}

function walkTsFiles(relDir: string): string[] {
  const absDir = path.join(ROOT_DIR, relDir);
  if (!fs.existsSync(absDir)) return [];
  const found: string[] = [];
  for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
    const childRel = path.posix.join(relDir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'dist') continue;
      found.push(...walkTsFiles(childRel));
    } else if (entry.isFile() && /\.(ts|tsx)$/.test(entry.name)) {
      found.push(childRel);
    }
  }
  return found.sort();
}

/** A map target may name a file, a folder, or neither suffix; the build tries these in order. */
function resolveTargetFile(target: string): string | null {
  const rel = path.posix.join(FRAMEWORK_BASE, target.replace(/^\.\//, ''));
  const candidates = [rel, `${rel}.ts`, `${rel}.tsx`, `${rel}/index.ts`, `${rel}/index.tsx`];
  for (const candidate of candidates) {
    const abs = path.join(ROOT_DIR, candidate);
    if (fs.existsSync(abs) && fs.statSync(abs).isFile()) return candidate;
  }
  return null;
}

/** Resolve one specifier through the exports map, wildcard subpaths included. */
function resolveSpecifier(
  specifier: string,
  exportsMap: Record<string, string | { types?: string; import?: string }>
): { subpath: string; file: string } | { subpath: string; error: string } {
  const [scope, ...rest] = specifier.split('/');
  if (scope === '@engine' && rest[0] === 'react' && rest.length >= 2) {
    const subpath = `./react/${rest.slice(1).join('/')}`;
    const entry = exportsMap[subpath];
    if (!entry) {
      return { subpath, error: `no export entry for "${specifier}" (looked for "${subpath}")` };
    }
    const target = (typeof entry === 'string' ? entry : (entry.types ?? entry.import)) ?? '';
    const file = resolveTargetFile(target);
    if (!file) {
      return { subpath, error: `"${specifier}" maps to ${target}, which is not a file in this tree` };
    }
    return { subpath, file };
  }
  const family = scope === '@engine' ? 'engine' : 'features';
  const tail = rest.join('/');
  const subpath = tail ? `./${family}/${tail}` : `./${family}`;
  const direct = exportsMap[subpath];
  const entry =
    direct ??
    exportsMap[`./${family}/*`] ??
    (tail ? Object.entries(exportsMap).find(([key]) => key.startsWith(`./${family}/`))?.[1] : undefined);
  if (!entry) {
    return { subpath, error: `no export entry for "${specifier}" (looked for "${subpath}")` };
  }
  const target = (typeof entry === 'string' ? entry : (entry.types ?? entry.import)) ?? '';
  const resolved = target.includes('*') ? target.replace('*', tail) : target;
  const file = resolveTargetFile(resolved);
  if (!file) {
    return { subpath, error: `"${specifier}" maps to ${target}, which is not a file in this tree` };
  }
  return { subpath, file };
}

/** Files a manifest entry points at, for the React scan. */
function exportedFiles(manifest: Manifest): { file: string; reactEntry: boolean }[] {
  const out: { file: string; reactEntry: boolean }[] = [];
  for (const [subpath, entry] of Object.entries(manifest.exports ?? {})) {
    if (subpath.includes('*')) continue;
    const target = typeof entry === 'string' ? entry : (entry.types ?? entry.import ?? '');
    const file = resolveTargetFile(target);
    if (file) out.push({ file, reactEntry: subpath.startsWith('./react') });
  }
  return out;
}

function main(): void {
  requireEngineSubmodule('[verify:framework-manifest]', ROOT_DIR);
  const manifest = readManifest();
  const exportsMap = manifest.exports ?? {};

  if (manifest.name !== '@askkim/offline-pwa-engine') {
    failures.push(
      `the manifest's name is "${manifest.name ?? '(none)'}" — the extraction package is @askkim/offline-pwa-engine.`
    );
  }
  if (manifest.type !== 'module') failures.push('the manifest does not declare "type": "module".');

  // 1. Every specifier a non-test file imports resolves to a real file.
  const specs = new Map<string, string[]>();
  for (const file of walkTsFiles(SOURCE_DIR)) {
    if (file.includes('__tests__/') || /\.test\.(ts|tsx)$/.test(file)) continue;
    const content = readSourceFile(path.join(ROOT_DIR, file));
    for (const match of content.matchAll(SPECIFIER_RE)) {
      const specifier = match[1];
      const users = specs.get(specifier) ?? [];
      users.push(file);
      specs.set(specifier, users);
    }
  }
  const resolvedFiles = new Set<string>();
  for (const [specifier, users] of [...specs.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const result = resolveSpecifier(specifier, exportsMap);
    if ('error' in result) {
      failures.push(`${result.error} — used by ${users.length} file(s), e.g. ${users[0]}`);
      continue;
    }
    resolvedFiles.add(result.file);
  }

  // 2 and 3. React is reachable only through ./react.
  const reactEntries = new Set<string>();
  for (const { file, reactEntry } of exportedFiles(manifest)) {
    const content = readSourceFile(path.join(ROOT_DIR, file));
    if (!REACT_IMPORT_RE.test(content)) continue;
    if (reactEntry) {
      reactEntries.add(file);
      continue;
    }
    failures.push(
      `${file} imports React but is exported outside ./react — the framework's plain entries must stay React-free.`
    );
  }

  for (const file of walkTsFiles(UTILS_DIR)) {
    const content = readSourceFile(path.join(ROOT_DIR, file));
    if (!REACT_IMPORT_RE.test(content)) continue;
    const listed = [...reactEntries].includes(file) || exportSubpathFor(file, manifest)?.startsWith('./react');
    if (!listed) {
      failures.push(
        `${file} imports React but no ./react export publishes it — add one, so the React-free promise of every other entry holds.`
      );
    }
  }

  // 4. The dependency split the extraction depends on.
  const deps = Object.keys(manifest.dependencies ?? {});
  if (!deps.includes('fflate')) {
    failures.push('the manifest does not list fflate as a runtime dependency.');
  }
  const sqliteDrivers = ['sql.js', '@sqlite.org/sqlite-wasm'];
  for (const driver of sqliteDrivers) {
    if (deps.includes(driver)) {
      failures.push(`${driver} is a runtime dependency — it is an optional peer, or every install pays for it.`);
    }
    if (!Object.keys(manifest.peerDependencies ?? {}).includes(driver)) {
      failures.push(`${driver} is not a peer dependency, so the storage adapter's driver choice is undocumented.`);
    } else if (!manifest.peerDependenciesMeta?.[driver]?.optional) {
      failures.push(`${driver} is a mandatory peer — an install without it would fail.`);
    }
  }

  // 5. Root package.json consumes the published npm engine package and stays in sync with the submodule.
  const rootPkgPath = path.join(ROOT_DIR, 'package.json');
  const rootPkg = JSON.parse(fs.readFileSync(rootPkgPath, 'utf8')) as {
    dependencies?: Record<string, string>;
  };
  const declaredEngine = rootPkg.dependencies?.['@askkim/offline-pwa-engine'];
  if (!declaredEngine) {
    failures.push(
      'root package.json does not declare "@askkim/offline-pwa-engine" in dependencies.'
    );
  } else {
    const installedPkgPath = path.join(
      ROOT_DIR,
      'node_modules',
      '@askkim',
      'offline-pwa-engine',
      'package.json'
    );
    if (fs.existsSync(installedPkgPath)) {
      const installedPkg = JSON.parse(fs.readFileSync(installedPkgPath, 'utf8')) as {
        name?: string;
        version?: string;
      };
      if (installedPkg.name !== '@askkim/offline-pwa-engine') {
        failures.push(
          `installed engine package name is "${installedPkg.name ?? '(none)'}", expected "@askkim/offline-pwa-engine".`
        );
      }
      const manifestVersion = (manifest as { version?: string }).version;
      if (manifestVersion && installedPkg.version && installedPkg.version !== manifestVersion) {
        failures.push(
          `npm package @askkim/offline-pwa-engine@${installedPkg.version} does not match ${FRAMEWORK_BASE}package.json@${manifestVersion} — bump both together.`
        );
      }
    }
  }

  const summary =
    `[verify:framework-manifest] ${specs.size} specifier(s) across ${SOURCE_DIR}/, ` +
    `${resolvedFiles.size} file(s) mapped, ${reactEntries.size} React entry/entries behind ./react, ` +
    `${deps.length} runtime dependency/dependencies`;

  if (failures.length) {
    process.stdout.write(`${summary}\n`);
    for (const failure of failures) process.stdout.write(`  - ${failure}\n`);
    process.stdout.write(
      `[verify:framework-manifest] FAIL — ${failures.length} problem(s) in src/engine/package.framework.json\n`
    );
    process.exit(1);
  }

  for (const note of notes) process.stdout.write(`  · ${note}\n`);
  process.stdout.write(
    `${summary}\n[verify:framework-manifest] PASS — every framework import has an export, and React stays behind ./react.\n`
  );
}

function exportSubpathFor(file: string, manifest: Manifest): string | null {
  for (const [subpath, entry] of Object.entries(manifest.exports ?? {})) {
    if (subpath.includes('*')) continue;
    const target = typeof entry === 'string' ? entry : (entry.types ?? entry.import ?? '');
    if (resolveTargetFile(target) === file) return subpath;
  }
  return null;
}

main();
