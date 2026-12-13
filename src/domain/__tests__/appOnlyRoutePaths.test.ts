/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A pasted `/admin/` opens the Admin screen instead of a dead 404, and it
 * still gets no public page of its own.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * DEFECT "/admin/ 404": `routeNameFromPathname` refuses every screen with no published page, so a
 * pasted path landed on the landing page with nothing to show for it. `resolveAppOnlyRouteName`
 * opens such a screen by path (and by the `?route=` alias the 404 fallback writes) without joining
 * the published set, and refuses it when its module is switched off.
 */

import { describe, expect, it } from 'vitest';
import {
  APP_ONLY_ROUTE_NAMES,
  DEEP_LINKABLE_ROUTE_NAMES,
  resolveAppOnlyRouteName,
} from '../deepLinkRoutes';
import { routeHintFromPathname } from '../../hooks/workspaceStore/deepLinkRouteNotice';

describe('the app-only screens a pasted path may open', () => {
  it('names the path the 404 fallback hands to the app', () => {
    // The fallback writes the last path segment as `?route=`, and the hint reader is what turns the
    // same path into a screen name, so both halves are checked together.
    expect(routeHintFromPathname('/admin/')).toBe('admin');
    expect(resolveAppOnlyRouteName(routeHintFromPathname('/admin/'))).toBe('admin');
    expect(resolveAppOnlyRouteName('admin')).toBe('admin');
  });

  it('keeps every app-only screen out of the published set', () => {
    for (const name of APP_ONLY_ROUTE_NAMES) {
      expect(DEEP_LINKABLE_ROUTE_NAMES).not.toContain(name);
    }
  });

  it('refuses the screen when its module is switched off', () => {
    expect(resolveAppOnlyRouteName('admin', () => false)).toBeNull();
    expect(resolveAppOnlyRouteName('admin', () => true)).toBe('admin');
  });

  it('stays quiet for a typo, an empty hint and a foreign segment', () => {
    expect(resolveAppOnlyRouteName('admn')).toBeNull();
    expect(resolveAppOnlyRouteName('')).toBeNull();
    expect(resolveAppOnlyRouteName(null)).toBeNull();
    expect(routeHintFromPathname('/admin/animal-1/')).toBeNull();
  });
});
