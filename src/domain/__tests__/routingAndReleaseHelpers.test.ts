/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Grouped routing and release helpers: deep link routes, published route paths, land status
 * freshness and application release milestones.
 */

import { describe, expect, it } from 'vitest';
import {
  DEEP_LINKABLE_ROUTE_NAMES,
  resolveDeepLinkableRouteName,
} from '../deepLinkRoutes';
import {
  isRouteLandingPath,
  normalizeRouteBase,
  routeHrefFor,
  routeNameFromPathname,
  routeSlugFor,
} from '../routePaths';
import { isHeldTrainStatus, statusBelongsToPush } from '../../../scripts/land';
import {
  ALPHA_3_MILESTONES,
  APP_MILESTONES,
  getMilestonesForRelease,
} from '../milestones';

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

describe('routePaths — a published address that differs from the route name', () => {
  it('publishes Import / Export at the lowercase address', () => {
    expect(routeHrefFor('importExport', '/')).toBe('/import-export/');
    expect(routeHrefFor('importExport', '/A3-5/')).toBe('/A3-5/import-export/');
    expect(routeSlugFor('importExport')).toBe('import-export');
  });

  it('opens the same screen from the address it used to live at', () => {
    expect(routeNameFromPathname('/import-export/', '/')).toBe('importExport');
    expect(routeNameFromPathname('/importExport/', '/')).toBe('importExport');
  });

  it('leaves every other screen on its own name', () => {
    expect(routeSlugFor('herd')).toBe('herd');
    expect(routeHrefFor('herd', '/')).toBe('/herd/');
    expect(routeNameFromPathname('/herd/', '/')).toBe('herd');
  });

  it('publishes Shows and E-Legs at their own addresses so a reload returns to them', () => {
    expect(routeHrefFor('shows', '/')).toBe('/shows/');
    expect(routeNameFromPathname('/shows/', '/')).toBe('shows');
    expect(routeHrefFor('e-legs', '/')).toBe('/e-legs/');
    expect(routeNameFromPathname('/e-legs/', '/')).toBe('e-legs');
  });
});

describe('routePaths — addresses that the build and the app agree on', () => {
  it('names the landing page for `home`, never a page the build does not emit', () => {
    expect(routeHrefFor('home', '/')).toBe('/');
    expect(routeHrefFor('home', '/A3-5/')).toBe('/A3-5/');
    expect(routeHrefFor('/home/', './')).toBe('/');
    expect(routeNameFromPathname('/home/', '/')).toBe(null);
  });

  it('round-trips a deep-linkable screen on a subpath deployment', () => {
    expect(routeHrefFor('herd', '/A3-5')).toBe('/A3-5/herd/');
    expect(routeNameFromPathname('/A3-5/herd/', '/A3-5/')).toBe('herd');
    expect(routeNameFromPathname('/A3-5/herd/animal-1', '/A3-5/')).toBe(null);
    expect(routeNameFromPathname('/A3-5/not-a-screen/', '/A3-5/')).toBe(null);
  });

  it('collapses every deployment-base spelling and recognises the landing path', () => {
    expect(normalizeRouteBase('')).toBe('/');
    expect(normalizeRouteBase('./')).toBe('/');
    expect(normalizeRouteBase('Pedigree')).toBe('/Pedigree/');
    expect(isRouteLandingPath('/', '/')).toBe(true);
    expect(isRouteLandingPath('/A3-5', '/A3-5/')).toBe(true);
    expect(isRouteLandingPath('/A3-5/herd/', '/A3-5/')).toBe(false);
  });
});

describe('statusBelongsToPush', () => {
  const PUSHED_AT = Date.parse('2026-12-13T08:30:21Z');
  const BRANCH = 'queue-1797150618827-bfb76b0';

  it('ignores the previous attempt’s failure on the same commit', () => {
    const stale = {
      state: 'failure',
      description:
        'failed-1797150213342-bfb76b0: verify:bundle-budget: [verify:chunks] FAIL — 1 bundle budget failure(s):',
      createdAt: '2026-12-13T08:25:06Z',
    };
    expect(statusBelongsToPush(stale, BRANCH, PUSHED_AT)).toBe(false);
  });

  it('counts a failure GitHub wrote after this push', () => {
    const fresh = {
      state: 'failure',
      description: 'failed-1797150618827-bfb76b0: largest code chunk: 372KiB exceeds the 371KiB budget',
      createdAt: '2026-12-13T08:31:58Z',
    };
    expect(statusBelongsToPush(fresh, BRANCH, PUSHED_AT)).toBe(true);
  });

  it('counts a status that names this queue branch even when the clocks disagree', () => {
    const named = {
      state: 'failure',
      description: `failed-1797150618827-bfb76b0: ${BRANCH} was refused`,
      createdAt: '2026-12-13T08:20:00Z',
    };
    expect(statusBelongsToPush(named, BRANCH, PUSHED_AT)).toBe(true);
  });

  it('does not guess when GitHub gives no creation time and no branch name', () => {
    expect(statusBelongsToPush({ state: 'error', description: 'something failed', createdAt: '' }, BRANCH, PUSHED_AT)).toBe(false);
  });
});

describe('isHeldTrainStatus', () => {
  it('recognises a plain held status as waiting, not a quarantine', () => {
    expect(
      isHeldTrainStatus({
        state: 'error',
        description: 'held: main CI is red, run 42; does not fix the red: still failing',
      })
    ).toBe(true);
    expect(isHeldTrainStatus({ state: 'failure', description: 'failed-1-abc: lint' })).toBe(false);
    expect(isHeldTrainStatus({ state: 'error', description: 'not proved on main: fetch failed' })).toBe(false);
  });
});

describe('milestones — application release deliverables', () => {
  it('defines Alpha 3 milestones with all required deliverables', () => {
    expect(ALPHA_3_MILESTONES.version).toBe('0.1.0-alpha.3');
    expect(ALPHA_3_MILESTONES.label).toBe('Alpha 3');
    expect(ALPHA_3_MILESTONES.status).toBe('in_progress');

    const ids = ALPHA_3_MILESTONES.items.map((item) => item.id);
    expect(ids).toContain('automated-tested-modules');
    expect(ids).toContain('modularity');
    expect(ids).toContain('resolve-outdated-dependencies');
    expect(ids).toContain('qr-device-to-device-sync');
  });

  it('moves the unbuilt QR exchange past Alpha 3 and keeps the caveat visible', () => {
    const qr = ALPHA_3_MILESTONES.items.find((item) => item.id === 'qr-device-to-device-sync');
    expect(qr?.targetRelease).toBe('0.1.0-alpha.4');
    expect(qr?.status).toBe('planned');

    const shipped = ALPHA_3_MILESTONES.items.filter((item) => item.status === 'completed');
    expect(shipped.map((item) => item.id)).toEqual(
      expect.arrayContaining(['modularity', 'resolve-outdated-dependencies'])
    );

    const tested = ALPHA_3_MILESTONES.items.find((item) => item.id === 'automated-tested-modules');
    expect(tested?.details?.join(' ')).toContain('human-level testing');
    expect(tested?.details?.join(' ')).toContain('p2p-sync');
    // The owner waived human testing for this pin; the list says so instead of claiming it happened.
    expect(tested?.details?.join(' ')).toContain('waived for this pin');
    expect(tested?.details?.join(' ')).toContain('allow_unacked');
  });

  it('retrieves Alpha 3 milestone targets from the registry', () => {
    const alpha3 = getMilestonesForRelease('alpha-3');
    expect(alpha3).not.toBeNull();
    expect(alpha3?.items.length).toBeGreaterThanOrEqual(3);

    const alpha2 = getMilestonesForRelease('alpha-2');
    expect(alpha2?.status).toBe('released');

    expect(getMilestonesForRelease('non-existent')).toBeNull();
  });

  it('shelves QR, structural debt, extraction and the registry follow-ups as V4 candidates and polish as a V5 possibility', () => {
    const alpha4 = APP_MILESTONES['alpha-4'];
    expect(alpha4.status).toBe('planned');
    expect(alpha4.items.map((item) => item.id)).toEqual(
      expect.arrayContaining([
        'structural-chunk-debt',
        'standalone-engine-extraction',
        'claim-safety',
        'handoff-landing-check',
        'claim-relationships',
      ])
    );
    // Both follow-ups keep their next-cycle framing and name the mechanism they change.
    const claimSafety = alpha4.items.find((item) => item.id === 'claim-safety');
    const landingCheck = alpha4.items.find((item) => item.id === 'handoff-landing-check');
    expect(claimSafety?.targetRelease).toBe('0.1.0-alpha.4');
    expect(claimSafety?.description).toContain('token');
    expect(landingCheck?.targetRelease).toBe('0.1.0-alpha.4');
    expect(landingCheck?.description).toContain('origin/main');
    expect(landingCheck?.description).toContain('verify:landed');
    // The retired claim-protocol plan's remainder is scheduled, not lost.
    const claimRelationships = alpha4.items.find((item) => item.id === 'claim-relationships');
    expect(claimRelationships?.targetRelease).toBe('0.1.0-alpha.4');
    expect(claimRelationships?.description).toContain('parent');
    expect(alpha4.summary).toContain('claim safety');
    // The QR item lives once, in the Alpha 3 record, retargeted rather than duplicated.
    expect(alpha4.items.map((item) => item.id)).not.toContain('qr-device-to-device-sync');
    expect(alpha4.summary).toContain('QR exchange');

    const alpha5 = APP_MILESTONES['alpha-5'];
    expect(alpha5.status).toBe('planned');
    expect(alpha5.items.map((item) => item.id)).toEqual(
      expect.arrayContaining(['android-splash-polish', 'biometric-app-lock'])
    );
  });
});
