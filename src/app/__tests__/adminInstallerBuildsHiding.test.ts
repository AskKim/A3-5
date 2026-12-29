/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Hidden-build proof for the Admin Installer builds page.
 *
 * `AdminInstallerBuildsPage` is rendered inside `AdminScreen`, under the lazy `AdminRouteView` that
 * the omission plan stubs when `admin` is hidden. Its buttons and pack card leave with the Admin
 * route, and its installer and quick-add app data live only in `adminViewHost`.
 */

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  hiddenRouteIdsFor,
  loadRouteSources,
  parseRouteScreens,
  planHiddenOmission,
} from '../../../scripts/hidden-omission-plan';
import { HIDDEN_MODULE_IDS } from '../../app/moduleHiderIds';

const ROOT = process.cwd();

function sourceFiles(directory: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(path.join(ROOT, directory), { withFileTypes: true })) {
    const relative = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__' || entry.name === 'node_modules') continue;
      out.push(...sourceFiles(relative));
      continue;
    }
    if (/\.(ts|tsx)$/.test(entry.name)) out.push(relative);
  }
  return out;
}

function importersOf(specifier: string): string[] {
  return sourceFiles('src')
    .filter((file) => fs.readFileSync(path.join(ROOT, file), 'utf8').includes(specifier))
    .sort();
}

function importedFrom(specifier: string): string[] {
  const needles = [`from '${specifier}'`, `from "${specifier}"`];
  return sourceFiles('src')
    .filter((file) => {
      const source = fs.readFileSync(path.join(ROOT, file), 'utf8');
      return needles.some((needle) => source.includes(needle));
    })
    .sort();
}

describe('admin installer builds leaves a hidden build', () => {
  it('ships inside the Admin route, which the omission plan stubs', () => {
    const parsed = parseRouteScreens(loadRouteSources(ROOT));
    const hiddenRoutes = hiddenRouteIdsFor(parsed.routeIds, HIDDEN_MODULE_IDS);
    expect(hiddenRoutes).toContain('admin');

    const omitted = planHiddenOmission(parsed, hiddenRoutes);
    const admin = omitted.find((screen) => screen.id === 'admin');
    expect(admin?.modulePath).toBe('../routeViews/AdminRouteView');
    expect(admin?.exportName).toBe('AdminRouteView');
  });

  it('is imported only by AdminScreen and takes all app data as host props', () => {
    expect(importersOf('./AdminInstallerBuildsPage')).toEqual([
      path.normalize('src/components/AdminScreen.tsx'),
    ]);
    expect(importedFrom('../AdminScreen')).toEqual([
      path.normalize('src/components/routeViews/AdminRouteView.tsx'),
    ]);

    const pageSource = fs.readFileSync(
      path.join(ROOT, 'src/components/AdminInstallerBuildsPage.tsx'),
      'utf8'
    );
    expect(pageSource).not.toMatch(/from ['"]\.\.\/app\//);
    expect(importedFrom('../app/installerBuilds')).toEqual([]);
    expect(importedFrom('../app/adminQuickAddPack')).toEqual([]);
    expect(importedFrom('./installerBuilds')).toEqual([
      path.normalize('src/app/adminViewHost.ts'),
    ]);
    expect(importedFrom('./adminQuickAddPack')).toEqual([
      path.normalize('src/app/adminViewHost.ts'),
    ]);
  });

  it('admin installer builds is not a route or a module of its own', () => {
    const routeIds = loadRouteSources(ROOT).map((file) => file.routeId);
    expect(routeIds).not.toContain('admin-installer-builds');
    expect(HIDDEN_MODULE_IDS).not.toContain('admin-installer-builds');
  });
});
