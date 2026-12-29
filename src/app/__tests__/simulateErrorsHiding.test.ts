/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Hidden-build proof for the Admin Simulate errors page.
 *
 * The page is an in-place Admin view, the same shape as Storage Stress and Lost & Found: it is
 * imported only by AdminScreen, owns no route and no module id, and leaves the build when the
 * Admin route is stubbed. The storage/network seams read the simulation bridge off globalThis,
 * so they do not import the page or its registry and a keeper build carries none of it.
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
import { HIDDEN_MODULE_IDS } from '../moduleHiderIds';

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

describe('simulate errors leaves a hidden build', () => {
  it('simulate errors ships inside the Admin route, which the omission plan stubs', () => {
    const parsed = parseRouteScreens(loadRouteSources(ROOT));
    const hiddenRoutes = hiddenRouteIdsFor(parsed.routeIds, HIDDEN_MODULE_IDS);
    expect(hiddenRoutes).toContain('admin');

    const omitted = planHiddenOmission(parsed, hiddenRoutes);
    const admin = omitted.find((screen) => screen.id === 'admin');
    expect(admin?.modulePath).toBe('../routeViews/AdminRouteView');
    expect(admin?.exportName).toBe('AdminRouteView');
  });

  it('the simulate errors page is imported only by the Admin screen it lives in', () => {
    expect(importersOf('./SimulateErrorsPage')).toEqual([
      path.normalize('src/components/AdminScreen.tsx'),
    ]);
    expect(importersOf('../app/simulatedFaults')).toEqual([
      path.normalize('src/components/SimulateErrorsPage.tsx'),
    ]);
  });

  it('simulate errors is not a route or a module of its own', () => {
    const routeIds = loadRouteSources(ROOT).map((file) => file.routeId);
    expect(routeIds).not.toContain('simulate-errors');
    expect(HIDDEN_MODULE_IDS).not.toContain('simulate-errors');
  });
});
