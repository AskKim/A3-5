/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Keeps the app's copy of the page-head words the same as the words the build
 * writes into each page, so the head cannot read one way before hydration and another way after it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `src/app/routeHeadMetadata.ts` duplicates the per-route description sentences that
 * `scripts/prerender.ts` writes into `dist/<route>/index.html`, because the app cannot import a build
 * script (it reaches `node:fs`). This test is the contract that makes the duplication safe: it imports
 * both sides and fails on any drift, and it pins the canonical rule for a screen with no page.
 */

import { describe, expect, it } from 'vitest';
import { DEEP_LINKABLE_ROUTE_NAMES } from '../../domain/deepLinkRoutes';
import { LANDING_PAGE_COPY, PRERENDERED_PAGE_COPY } from '../../../scripts/prerender.ts';
import { canonicalRouteFor, routeHeadMetadata } from '../routeHeadMetadata';

describe('routeHeadMetadata', () => {
  it('states the same description sentence the prerender step writes, for every page', () => {
    for (const route of DEEP_LINKABLE_ROUTE_NAMES) {
      expect(routeHeadMetadata(route, 'title').description).toBe(
        PRERENDERED_PAGE_COPY[route].description
      );
    }
  });

  it('gives the landing page its own sentence and every page-less screen the landing one', () => {
    expect(routeHeadMetadata('home', 'title').description).toBe(LANDING_PAGE_COPY.description);
    // RESCUE-OFFLINE-73-2: Development now has its own prerendered page, so only a screen the
    // build still emits no page for (Genetics) uses the landing sentence.
    for (const route of ['genetics']) {
      expect(routeHeadMetadata(route, 'title').description).toBe(LANDING_PAGE_COPY.description);
    }
  });

  it('carries the tab title the caller composed, unchanged', () => {
    expect(routeHeadMetadata('herd', 'Herd — The Free Pedigree Project')).toEqual({
      title: 'Herd — The Free Pedigree Project',
      description: PRERENDERED_PAGE_COPY.herd.description,
    });
  });

  it('names its own address only where the build emitted a page', () => {
    expect(canonicalRouteFor('home')).toBe('home');
    expect(canonicalRouteFor('herd')).toBe('herd');
    expect(canonicalRouteFor('importExport')).toBe('importExport');
    expect(canonicalRouteFor('shows')).toBe('shows');
    expect(canonicalRouteFor('e-legs')).toBe('e-legs');
    expect(canonicalRouteFor('calendar')).toBe('calendar');
    expect(canonicalRouteFor('genetics')).toBe('home');
    // RESCUE-OFFLINE-73-2: Development is deep-linkable, so `/development/` is its own address.
    expect(canonicalRouteFor('development')).toBe('development');
  });
});
