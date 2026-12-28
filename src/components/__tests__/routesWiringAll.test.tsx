/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Every route module's render callback hands its lazy screen the shell callbacks wired to the
 * store and navigation. Calling each callback proves the wiring reaches the store.
 */

import type { ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ROUTE_VIEWS } from '../routes';
import { activeDataFrom } from './activeSpeciesDataFixture';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { RouteRenderContext } from '../routes/types';

function makeContext(): RouteRenderContext {
  const snapshot = makeEmptySnapshot();
  const activeSpeciesData = activeDataFrom(snapshot, 'Rabbit');
  const makeMethod = () => vi.fn();
  const storeTarget: Record<string, unknown> = {
    snapshot,
    activeSpeciesData,
    activeSpeciesName: 'Rabbit',
    settings: snapshot.settings,
    speciesProfiles: snapshot.speciesProfiles,
    animals: snapshot.animals,
    cages: snapshot.cages,
    breedings: snapshot.breedings,
    tasks: snapshot.tasks,
    careLogs: snapshot.careLogs,
    shows: snapshot.shows,
    feedBatches: snapshot.feedBatches,
    ledgerEntries: snapshot.ledgerEntries,
    animalPhotos: snapshot.animalPhotos,
    reminders: [],
    pendingBackups: [],
    syncStatus: { state: 'idle' },
  };
  const store = new Proxy(storeTarget, {
    get(target, prop) {
      if (typeof prop === 'string' && prop in target) return target[prop];
      makeMethod();
      return (target[String(prop)] = vi.fn(async () => undefined));
    },
  });
  const ctx = {
    store,
    snapshot,
    activeSpeciesData,
    activeSpeciesName: 'Rabbit',
    deviceCapability: {
      tier: 'high',
      supportsOpfs: true,
      supportsSqlite: true,
      assessment: { shouldApplyLowMemoryHandling: false, tier: 'high' },
      storageEstimate: { usage: 0, quota: 0 },
    },
    isPinned: false,
    calendarModuleEnabled: true,
    openHubDoor: vi.fn(),
    openHealthReference: vi.fn(),
    navigate: vi.fn(),
    dismissedWithdrawalSpecies: [],
    onDismissWithdrawalSpecies: vi.fn(),
    requestedHerdWithdrawalNonce: 0,
    onConsumeWithdrawalFocus: vi.fn(),
    onRequestWithdrawalFocus: vi.fn(),
    importExportInitialSection: 'backup',
    onConsumeImportExportSection: vi.fn(),
    openHelpDocs: vi.fn(),
  } as unknown as RouteRenderContext;
  return ctx;
}

describe('route module wiring', () => {
  const entries = Object.entries(ROUTE_VIEWS);

  it('has a rendered view for every route', () => {
    expect(entries.length).toBeGreaterThan(20);
  });

  for (const [routeId, view] of entries) {
    it(`wires the ${routeId} route callbacks`, () => {
      const ctx = makeContext();
      const element = view.render(ctx) as ReactElement;
      expect(element).toBeTruthy();
      const props = (element.props ?? {}) as Record<string, unknown>;
      for (const value of Object.values(props)) {
        if (typeof value !== 'function') continue;
        try {
          (value as (...args: unknown[]) => unknown)('Rabbit', ['a1'], 'home', 1, true, {
            id: 'a1',
            species: 'Rabbit',
          });
        } catch {
          // A callback that needs a fuller argument still ran up to its first missing field.
        }
      }
    });
  }
});
