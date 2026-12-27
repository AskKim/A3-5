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
    // RESCUE-OFFLINE-73-2: the rescue cards' `Open the Developer page` link points at
    // `/development/`, so the Developer screen now has its own path and is deep-linkable.
    expect(DEEP_LINKABLE_ROUTE_NAMES).toContain('development');
  });
});
