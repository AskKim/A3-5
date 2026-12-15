/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { describe, expect, it } from 'vitest';
import {
  DEEP_LINKABLE_ROUTE_NAMES,
  resolveDeepLinkableRouteName,
} from '../deepLinkRoutes';

describe('deep link routes', () => {
  it('accepts every advertised route name', () => {
    for (const name of DEEP_LINKABLE_ROUTE_NAMES) {
      expect(resolveDeepLinkableRouteName(name)).toBe(name);
    }
  });

  it('keeps the advertised screens in workspace order', () => {
    expect(DEEP_LINKABLE_ROUTE_NAMES).toEqual([
      'dashboard',
      'herd',
      'bench',
      'breeding',
      'growth',
      'tasks',
      'shows',
      'e-legs',
      'pedigree',
      'economics',
      'reports',
      'memo',
      'journal',
      'importExport',
      'settings',
    ]);
  });

  it('trims surrounding whitespace from an incoming value', () => {
    expect(resolveDeepLinkableRouteName('  herd ')).toBe('herd');
  });

  it('rejects unknown, empty and missing names', () => {
    expect(resolveDeepLinkableRouteName('chores')).toBeNull();
    expect(resolveDeepLinkableRouteName('')).toBeNull();
    expect(resolveDeepLinkableRouteName('   ')).toBeNull();
    expect(resolveDeepLinkableRouteName(null)).toBeNull();
    expect(resolveDeepLinkableRouteName(undefined)).toBeNull();
  });

  it('never advertises a route that needs a preselected record', () => {
    // These screens are reached through `animalId` / `cageId` / `taskId`, not by name.
    expect(DEEP_LINKABLE_ROUTE_NAMES).not.toContain('home');
    expect(DEEP_LINKABLE_ROUTE_NAMES).not.toContain('development');
  });
});
