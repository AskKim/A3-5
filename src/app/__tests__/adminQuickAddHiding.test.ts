/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Hidden-build proof for Admin Quick Add: the button and its code leave a
 * keeper build together with the admin module.
 * PART 2 — FOR AI / DEVELOPERS: Admin is hidden at rest and the omission plan stubs the lazy
 * AdminRouteView; AdminQuickAddPanel is a mounted panel stubbed out of AnimalEditorModal, and
 * everything only it imports leaves with it.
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
import {
  HIDDEN_MODULE_IDS,
  MODULE_MOUNTED_PANELS,
  hiddenBuildStubs,
  isModulePanelOn,
} from '../../app/moduleHiderIds';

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

describe('admin quick-add leaves a keeper build', () => {
  it('is hidden with the admin module and stubbed as a mounted panel', () => {
    expect(HIDDEN_MODULE_IDS).toContain('admin');
    expect(isModulePanelOn('admin')).toBe(false);
    expect(MODULE_MOUNTED_PANELS.admin).toContainEqual({
      modulePath: 'src/components/AdminQuickAddPanel',
      exportName: 'AdminQuickAddPanel',
    });
    expect(hiddenBuildStubs(HIDDEN_MODULE_IDS)).toContainEqual({
      moduleId: 'admin',
      modulePath: 'src/components/AdminQuickAddPanel',
      exportName: 'AdminQuickAddPanel',
    });
  });

  it('keeps the Admin route omitted and the quick-add panel out of the staying graph', () => {
    const parsed = parseRouteScreens(loadRouteSources(ROOT));
    const hiddenRoutes = hiddenRouteIdsFor(parsed.routeIds, HIDDEN_MODULE_IDS);
    expect(hiddenRoutes).toContain('admin');

    const omitted = planHiddenOmission(parsed, hiddenRoutes);
    const admin = omitted.find((screen) => screen.id === 'admin');
    expect(admin?.modulePath).toBe('../routeViews/AdminRouteView');
    expect(admin?.exportName).toBe('AdminRouteView');

    expect(importersOf('./AdminQuickAddPanel')).toEqual([
      path.normalize('src/components/AnimalEditorModal.tsx'),
    ]);
    expect(importersOf('../domain/adminQuickAdd')).toEqual([
      path.normalize('src/app/adminQuickAddPack.ts'),
      path.normalize('src/app/ports/adminQuickAddRun.ts'),
      path.normalize('src/components/AdminQuickAddPanel.tsx'),
      // Type-only import: erased from the build, so no admin quick-add runtime code moves with it.
      path.normalize('src/components/adminPluginTypes.ts'),
    ]);
    expect(importersOf('../app/ports/adminQuickAddRun')).toEqual([
      path.normalize('src/components/AdminQuickAddPanel.tsx'),
    ]);
    expect(importersOf('../app/adminQuickAddPack')).toEqual([
      path.normalize('src/components/AdminInstallerBuildsPage.tsx'),
      path.normalize('src/components/AdminQuickAddPanel.tsx'),
    ]);
  });

  it('admin quick-add is not a route or a module of its own', () => {
    const routeIds = loadRouteSources(ROOT).map((file) => file.routeId);
    expect(routeIds).not.toContain('admin-quick-add');
    expect(HIDDEN_MODULE_IDS).not.toContain('admin-quick-add');
  });
});
