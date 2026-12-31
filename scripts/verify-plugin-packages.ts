/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Checks that all 36 extracted plugin npm packages are pinned to exact versions
 * and match their compiled manifests inside `node_modules/@askkim/*`.
 * PART 2 — FOR AI / DEVELOPERS: Staged companion gate to `scripts/verify-framework-manifest.ts`.
 */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const EXPECTED_PLUGINS: ReadonlyArray<{ packageName: string; moduleId: string }> = [
  { packageName: '@askkim/pedigree-admin', moduleId: 'admin' },
  { packageName: '@askkim/health-reference', moduleId: 'healthReference' },
  { packageName: '@askkim/binder', moduleId: 'binder' },
  { packageName: '@askkim/qr-codes', moduleId: 'qr-codes' },
  { packageName: '@askkim/youth-4h-books', moduleId: 'youth-4h-books' },
  { packageName: '@askkim/youth-ffa-books', moduleId: 'youth-ffa-books' },
  { packageName: '@askkim/wool', moduleId: 'wool' },
  { packageName: '@askkim/cages', moduleId: 'cages' },
  { packageName: '@askkim/care-log', moduleId: 'care-log' },
  { packageName: '@askkim/pwa-diagnostics', moduleId: 'pwa-diagnostics' },
  { packageName: '@askkim/pwa-import-export', moduleId: 'pwa-import-export' },
  { packageName: '@askkim/pedigree-calendar', moduleId: 'calendar' },
  { packageName: '@askkim/pedigree-charts', moduleId: 'pedigree-charts' },
  { packageName: '@askkim/pedigree-crm', moduleId: 'crm' },
  { packageName: '@askkim/pedigree-economics', moduleId: 'economics' },
  { packageName: '@askkim/pedigree-elegs', moduleId: 'e-legs' },
  { packageName: '@askkim/pedigree-evans', moduleId: 'evans' },
  { packageName: '@askkim/pedigree-feed', moduleId: 'feed' },
  { packageName: '@askkim/pedigree-genetics', moduleId: 'genetics' },
  { packageName: '@askkim/pedigree-growth', moduleId: 'growth' },
  { packageName: '@askkim/pedigree-herdboss', moduleId: 'herdboss' },
  { packageName: '@askkim/pedigree-journal', moduleId: 'journal' },
  { packageName: '@askkim/pedigree-judge', moduleId: 'judge' },
  { packageName: '@askkim/pedigree-reports', moduleId: 'reports' },
  { packageName: '@askkim/pedigree-shows', moduleId: 'shows' },
  { packageName: '@askkim/pedigree-bench', moduleId: 'bench' },
  { packageName: '@askkim/pedigree-cage-cards', moduleId: 'cage-cards' },
  { packageName: '@askkim/pedigree-cards', moduleId: 'pedigree-cards' },
  { packageName: '@askkim/pedigree-docs', moduleId: 'documentation' },
  { packageName: '@askkim/pedigree-herdboss', moduleId: 'herdboss' },
  { packageName: '@askkim/pedigree-memo', moduleId: 'memo' },
  { packageName: '@askkim/pedigree-ownership', moduleId: 'ownership' },
  { packageName: '@askkim/pedigree-sample-data', moduleId: 'sample-data' },
  { packageName: '@askkim/pedigree-tasks', moduleId: 'tasks' },
  { packageName: '@askkim/pwa-cloud-sync', moduleId: 'cloud-sync' },
  { packageName: '@askkim/pwa-docs', moduleId: 'pwa-docs' },
  { packageName: '@askkim/pwa-p2p-sync', moduleId: 'p2p-sync' },
];

const EXACT_VERSION_RE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

interface RootPackageJson {
  dependencies?: Record<string, string>;
}

interface InstalledPluginPackageJson {
  name?: string;
  version?: string;
}

interface LoadedPluginModule {
  PLUGIN_MANIFEST?: {
    packageName?: string;
    version?: string;
    moduleId?: string;
  };
}

async function main(): Promise<void> {
  const root = process.cwd();
  const rootPkgPath = path.join(root, 'package.json');
  const rootPkg = JSON.parse(fs.readFileSync(rootPkgPath, 'utf8')) as RootPackageJson;
  const deps = rootPkg.dependencies ?? {};
  const errors: string[] = [];

  for (const { packageName, moduleId } of EXPECTED_PLUGINS) {
    const declared = deps[packageName];
    if (!declared) {
      errors.push(`${packageName} is missing from package.json dependencies.`);
      continue;
    }
    if (!EXACT_VERSION_RE.test(declared)) {
      errors.push(`${packageName} must be pinned to an exact version, found "${declared}".`);
    }

    const pkgDir = path.join(root, 'node_modules', ...packageName.split('/'));
    const installedPkgPath = path.join(pkgDir, 'package.json');
    if (!fs.existsSync(installedPkgPath)) {
      errors.push(`${packageName} is not installed at ${installedPkgPath}. Run npm ci.`);
      continue;
    }
    const installedPkg = JSON.parse(fs.readFileSync(installedPkgPath, 'utf8')) as InstalledPluginPackageJson;
    if (installedPkg.name !== packageName) {
      errors.push(`Installed package at ${pkgDir} has name "${installedPkg.name ?? '(none)'}".`);
    }
    if (installedPkg.version !== declared) {
      errors.push(
        `${packageName}: installed version ${installedPkg.version ?? '(none)'} does not match package.json ${declared}.`
      );
    }

    const entryPath = path.join(pkgDir, 'dist', 'index.js');
    if (!fs.existsSync(entryPath)) {
      errors.push(`${packageName} is missing compiled entry ${entryPath}.`);
      continue;
    }
    const mod = (await import(pathToFileURL(entryPath).href)) as LoadedPluginModule;
    const manifest = mod.PLUGIN_MANIFEST;
    if (!manifest) {
      errors.push(`${packageName} does not export PLUGIN_MANIFEST from dist/index.js.`);
      continue;
    }
    if (manifest.packageName !== packageName) {
      errors.push(`${packageName} PLUGIN_MANIFEST.packageName is "${manifest.packageName ?? '(none)'}".`);
    }
    if (manifest.version !== declared) {
      errors.push(`${packageName} PLUGIN_MANIFEST.version is "${manifest.version ?? '(none)'}", expected "${declared}".`);
    }
    if (manifest.moduleId !== moduleId) {
      errors.push(`${packageName} PLUGIN_MANIFEST.moduleId is "${manifest.moduleId ?? '(none)'}", expected "${moduleId}".`);
    }
  }

  // Also verify shared @askkim/pedigree-host contract package.
  const hostName = '@askkim/pedigree-host';
  const declaredHost = deps[hostName];
  if (!declaredHost) {
    errors.push(`${hostName} is missing from package.json dependencies.`);
  } else if (!EXACT_VERSION_RE.test(declaredHost)) {
    errors.push(`${hostName} must be pinned to an exact version, found "${declaredHost}".`);
  } else {
    const hostDir = path.join(root, 'node_modules', ...hostName.split('/'));
    const hostPkgPath = path.join(hostDir, 'package.json');
    if (!fs.existsSync(hostPkgPath)) {
      errors.push(`${hostName} is not installed at ${hostPkgPath}. Run npm ci.`);
    } else {
      const hostPkg = JSON.parse(fs.readFileSync(hostPkgPath, 'utf8')) as InstalledPluginPackageJson & {
        exports?: Record<string, unknown>;
      };
      if (hostPkg.name !== hostName) {
        errors.push(`Installed package at ${hostDir} has name "${hostPkg.name ?? '(none)'}".`);
      }
      if (hostPkg.version !== declaredHost) {
        errors.push(
          `${hostName}: installed version ${hostPkg.version ?? '(none)'} does not match package.json ${declaredHost}.`
        );
      }
      for (const subpath of ['./source/*', './manifest']) {
        if (!hostPkg.exports || !(subpath in hostPkg.exports)) {
          errors.push(`${hostName} package.json exports is missing "${subpath}".`);
        }
      }
    }
    const hostEntry = path.join(hostDir, 'dist', 'index.js');
    if (!fs.existsSync(hostEntry)) {
      errors.push(`${hostName} is missing compiled entry ${hostEntry}.`);
    } else {
      const hostMod = (await import(pathToFileURL(hostEntry).href)) as {
        HOST_MANIFEST?: { packageName?: string; version?: string; sourceFileCount?: number };
      };
      if (!hostMod.HOST_MANIFEST) {
        errors.push(`${hostName} does not export HOST_MANIFEST from dist/index.js.`);
      } else {
        if (hostMod.HOST_MANIFEST.packageName !== hostName) {
          errors.push(`${hostName} HOST_MANIFEST.packageName is "${hostMod.HOST_MANIFEST.packageName ?? '(none)'}".`);
        }
        if (hostMod.HOST_MANIFEST.version !== declaredHost) {
          errors.push(`${hostName} HOST_MANIFEST.version is "${hostMod.HOST_MANIFEST.version ?? '(none)'}", expected "${declaredHost}".`);
        }
        if (!hostMod.HOST_MANIFEST.sourceFileCount || hostMod.HOST_MANIFEST.sourceFileCount <= 0) {
          errors.push(`${hostName} HOST_MANIFEST.sourceFileCount must be positive.`);
        }
      }
    }
  }

  if (errors.length > 0) {
    console.error(`[verify:plugin-packages] FAIL — ${errors.length} issue(s):`);
    for (const err of errors) console.error(`  - ${err}`);
    process.exit(1);
  }

  console.log(`[verify:plugin-packages] PASS — ${EXPECTED_PLUGINS.length} plugin package(s) + @askkim/pedigree-host pinned and verified.`);
}

void main();
