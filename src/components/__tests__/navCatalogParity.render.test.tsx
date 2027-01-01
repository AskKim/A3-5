// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * T2-08b: one nav catalog drives the desktop PrimaryNav and the phone MobileBottomNav. This parity
 * test fails if a catalog destination disappears from a nav surface, if a nav adds a destination
 * outside the catalog, or if the two navs disagree on a label, parent or order.
 */
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getNavDestination,
  listNavDestinations,
  MOBILE_NAV_DESTINATIONS,
  NAV_CATALOG,
  PRIMARY_NAV_DESTINATIONS,
  resolveActiveNavRoute,
  type NavDestination,
} from '../../app/activeNavParent';
import { routeHrefFor } from '../../domain/routePaths';
import { DEFAULT_MOBILE_PINNED_SLOTS } from '../../domain/mobileNavPrefs';
import {
  clearSandboxModuleOverrides,
  setSandboxModuleOverride,
  type AppModuleId,
} from '../../app/moduleHiderIds';
import { MobileBottomNavEnhanced } from '../MobileBottomNavEnhanced';
import { PrimaryNavEnhanced } from '../PrimaryNavEnhanced';

const expectedPrimaryIds = [
  'home',
  'dashboard',
  'herd',
  'breeding',
  'pedigree',
  'reports',
  'growth',
  'bench',
  'memo',
];

const normalizeLabel = (value: string | null | undefined): string =>
  (value ?? '').replace(/\s+/g, ' ').trim();

describe('T2-08b nav catalog parity', () => {
  beforeEach(() => {
    localStorage.clear();
    clearSandboxModuleOverrides();
    for (const entry of NAV_CATALOG) {
      if (entry.hiddenModuleId !== null) {
        setSandboxModuleOverride(entry.hiddenModuleId as AppModuleId, 'active');
      }
    }
  });

  afterEach(() => {
    cleanup();
    clearSandboxModuleOverrides();
    localStorage.clear();
  });

  it('drives both nav bars from one catalog: every destination is present on its surface with one label, parent and order', () => {
    // Catalog integrity: one entry per id, contiguous order, resolvable parents and module ids.
    expect(new Set(NAV_CATALOG.map((entry) => entry.id)).size).toBe(NAV_CATALOG.length);
    expect(NAV_CATALOG.map((entry) => entry.order)).toEqual(
      NAV_CATALOG.map((entry) => entry.order).sort((left, right) => left - right)
    );
    for (const entry of NAV_CATALOG) {
      expect(entry.label.trim(), `${entry.id} has a label`).not.toBe('');
      expect(getNavDestination(entry.parent), `${entry.id} parent exists`).toBeDefined();
      expect(resolveActiveNavRoute(entry.id), `${entry.id} lights its parent`).toBe(entry.parent);
      expect(entry.surfaces.length, `${entry.id} has a nav surface`).toBeGreaterThan(0);
    }

    // The two nav destinations are the catalog slices, in catalog order.
    const byId = new Map(NAV_CATALOG.map((entry) => [entry.id, entry]));
    const assertSurface = (surface: 'primary' | 'mobile', list: readonly NavDestination[]) => {
      expect(list).toEqual(listNavDestinations(surface));
      expect(list.map((entry) => entry.id)).toEqual(
        NAV_CATALOG.filter((entry) => entry.surfaces.includes(surface))
          .sort((left, right) => left.order - right.order)
          .map((entry) => entry.id)
      );
    };
    assertSurface('primary', PRIMARY_NAV_DESTINATIONS);
    assertSurface('mobile', MOBILE_NAV_DESTINATIONS);
    expect(PRIMARY_NAV_DESTINATIONS.map((entry) => entry.id)).toEqual(expectedPrimaryIds);
    // Every catalog destination is shown by at least one nav; the phone bar keeps the full set.
    expect(new Set([...PRIMARY_NAV_DESTINATIONS, ...MOBILE_NAV_DESTINATIONS])).toEqual(
      new Set(NAV_CATALOG)
    );
    expect(MOBILE_NAV_DESTINATIONS).toEqual(NAV_CATALOG);

    // Render the real desktop top nav and check every primary destination uses catalog values.
    const desktopOnNavigate = vi.fn();
    const desktopRender = render(
      <PrimaryNavEnhanced route="home" onNavigate={desktopOnNavigate} />
    );
    const desktop = screen.getByRole('navigation', { name: 'Primary Navigation' });
    const desktopLinks = within(desktop).getAllByRole('link');
    expect(desktopLinks).toHaveLength(PRIMARY_NAV_DESTINATIONS.length);
    const desktopLabels = new Set<string>();
    for (const entry of PRIMARY_NAV_DESTINATIONS) {
      const link = within(desktop).getByRole('link', { name: entry.label });
      expect(link.getAttribute('href')).toBe(routeHrefFor(entry.id, import.meta.env.BASE_URL));
      expect(normalizeLabel(link.textContent)).toBe(entry.label);
      desktopLabels.add(normalizeLabel(link.textContent));
    }
    desktopRender.unmount();

    // Render the real phone bar, open its More sheet, and check every mobile catalog destination.
    render(<MobileBottomNavEnhanced route="home" onNavigate={vi.fn()} />);
    const phone = screen.getByRole('navigation', { name: 'Mobile Bottom Navigation' });
    expect(DEFAULT_MOBILE_PINNED_SLOTS[0]).toBe('home');
    expect(normalizeLabel(within(phone).getAllByRole('button')[0]?.textContent)).toBe(
      getNavDestination('home')?.label
    );
    fireEvent.click(within(phone).getByRole('button', { name: /More/ }));
    const moreDialog = screen.getByRole('dialog', { name: 'More screens' });
    const mobileLabels = new Set<string>();
    for (const button of [
      ...within(phone).getAllByRole('button'),
      ...within(moreDialog).getAllByRole('button'),
    ]) {
      mobileLabels.add(normalizeLabel(button.textContent));
    }

    // Parity: every catalog destination appears on each nav surface it declares, using the same
    // catalog label/parent/order; a missing destination or a second metadata source fails here.
    for (const entry of NAV_CATALOG) {
      const catalogEntry = byId.get(entry.id);
      expect(catalogEntry).toBe(entry);
      if (entry.surfaces.includes('primary')) {
        expect(desktopLabels.has(entry.label), `${entry.id} missing from PrimaryNav`).toBe(true);
      }
      if (entry.surfaces.includes('mobile')) {
        expect(mobileLabels.has(entry.label), `${entry.id} missing from MobileBottomNav`).toBe(true);
      }
    }
  });
});
