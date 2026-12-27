/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Hidden-build proof for the Admin Storage Stress tool.
 *
 * The tool is a full-page view inside `AdminScreen`, the same shape as Lost & Found: it costs no
 * route and no module id, so it leaves the build exactly when the Admin route does. `admin` is
 * hidden at rest, the build's omission plan stubs the lazy `AdminRouteView`, and the host props
 * and generator are reachable only through that stubbed module. This test holds those facts,
 * which together prove that a hidden build carries no Storage Stress or Admin host code.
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

describe('storage stress leaves a hidden build', () => {
  it('storage stress ships inside the Admin route, which the omission plan stubs', () => {
    const parsed = parseRouteScreens(loadRouteSources(ROOT));
    const hiddenRoutes = hiddenRouteIdsFor(parsed.routeIds, HIDDEN_MODULE_IDS);
    expect(hiddenRoutes).toContain('admin');

    const omitted = planHiddenOmission(parsed, hiddenRoutes);
    const admin = omitted.find((screen) => screen.id === 'admin');
    expect(admin?.modulePath).toBe('../routeViews/AdminRouteView');
    expect(admin?.exportName).toBe('AdminRouteView');
  });

  it('Admin host props load only from lazy route views that the omission plan stubs', () => {
    const parsed = parseRouteScreens(loadRouteSources(ROOT));
    const hiddenRoutes = hiddenRouteIdsFor(parsed.routeIds, HIDDEN_MODULE_IDS);
    const omitted = planHiddenOmission(parsed, hiddenRoutes);
    const hiddenAdminRoutes = [
      ['admin', '../routeViews/AdminRouteView', 'AdminRouteView'],
      ['prompts', '../routeViews/PromptsRouteView', 'PromptsRouteView'],
      ['suggestions', '../routeViews/SuggestionsRouteView', 'SuggestionsRouteView'],
      ['hider-helper', '../routeViews/HiderHelperRouteView', 'HiderHelperRouteView'],
      ['workflows', '../routeViews/WorkflowsRouteView', 'WorkflowsRouteView'],
    ] as const;
    for (const [id, modulePath, exportName] of hiddenAdminRoutes) {
      expect(omitted.find((screen) => screen.id === id)).toMatchObject({ modulePath, exportName });
    }

    // Only the omission-stubbed route views import the host adapter, so no boot route module
    // statically pulls adminViewHost or admin-only app data into a keeper build.
    expect(importersOf('../../app/adminViewHost')).toEqual([
      path.normalize('src/components/routeViews/AdminRouteView.tsx'),
      path.normalize('src/components/routeViews/HiderHelperRouteView.tsx'),
      path.normalize('src/components/routeViews/PromptsRouteView.tsx'),
      path.normalize('src/components/routeViews/SuggestionsRouteView.tsx'),
      path.normalize('src/components/routeViews/WorkflowsRouteView.tsx'),
    ]);
    for (const adminDataModule of [
      './adminData',
      './backupNowAction',
      './adminWorkflows',
      './adminModuleReference',
      './engineExtractionReport',
      './storageStressRun',
      './ports/storageStress',
      './ports/ideasBacklog',
      './uiItemSwitches',
    ]) {
      expect(importersOf(adminDataModule)).toEqual([
        path.normalize('src/app/adminViewHost.ts'),
      ]);
    }
  });

  it('the storage stress page is imported only by the Admin screen it lives in', () => {
    expect(importersOf('./StorageStressPage')).toEqual([
      path.normalize('src/components/AdminScreen.tsx'),
    ]);
    // The generator reaches the app through the page alone: the page imports it, the one port the
    // page uses imports it for the device line, and the run's write plan imports it for the row
    // types. All three are imported by nothing but the page, so a hidden build that stubs
    // `AdminRouteView` still carries none of them.
    expect(importersOf('../domain/storageStress')).toEqual([
      path.normalize('src/app/ports/storageStress.ts'),
      path.normalize('src/app/storageStressRun.ts'),
      path.normalize('src/components/StorageStressPage.tsx'),
      // Type-only import: erased from the build, so no storage stress runtime code moves with it.
      path.normalize('src/components/adminPluginTypes.ts'),
    ]);
    // The page takes the storage port and run helpers as props from the host adapter, so the
    // direct port importer from components stays the Admin quick-add panel only.
    expect(importersOf('../app/ports/storageStress')).toEqual([
      path.normalize('src/components/AdminQuickAddPanel.tsx'),
    ]);
  });

  it('storage stress is not a route or a module of its own', () => {
    const routeIds = loadRouteSources(ROOT).map((file) => file.routeId);
    expect(routeIds).not.toContain('storage-stress');
    expect(HIDDEN_MODULE_IDS).not.toContain('storage-stress');
  });
});
