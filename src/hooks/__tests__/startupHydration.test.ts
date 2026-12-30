import { describe, expect, it, vi } from 'vitest';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { AppDeepLinkTarget } from '@askkim/qr-codes/qrCode';
import { listRollingSnapshotBackups, loadRollingSnapshotBackup } from '../../storage/storageProtection';
import type { StorageAdapter } from '../../storage/storageAdapter';
import {
  loadStartupWorkspace,
  resolveStartupLanding,
} from '../workspaceStore/useStartupHydration';

vi.mock('../../storage/storageProtection', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/storageProtection')>();
  return {
    ...actual,
    listRollingSnapshotBackups: vi.fn(async () => []),
    loadRollingSnapshotBackup: vi.fn(async () => null),
  };
});

function makeDeepTarget(overrides: Partial<AppDeepLinkTarget> = {}): AppDeepLinkTarget {
  return {
    taskId: '',
    animalId: '',
    cageId: '',
    species: '',
    route: '',
    emergencyReset: false,
    hasDeepLink: false,
    isHandoff: false,
    ...overrides,
  };
}

describe('resolveStartupLanding', () => {
  it('opens the breedable animal from a scanned link in its own species herd', () => {
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('a1', { species: 'Sheep' })],
    });

    const landing = resolveStartupLanding(snapshot, makeDeepTarget({ animalId: 'a1' }), null);

    expect(landing.route).toBe('herd');
    expect(landing.activeSpeciesName).toBe('Sheep');
    expect(landing.selectedAnimalId).toBe('a1');
  });

  it('honours a chore link by highlighting it on the dashboard', () => {
    const snapshot = makeEmptySnapshot({
      tasks: [
        {
          id: 't1',
          title: 'Weigh kits',
          species: 'Rabbit',
        } as never,
      ],
    });

    const landing = resolveStartupLanding(snapshot, makeDeepTarget({ taskId: 't1' }), null);

    expect(landing.route).toBe('dashboard');
    expect(landing.highlightedTaskId).toBe('t1');
  });

  it('says a linked animal was not found instead of opening an empty profile', () => {
    const snapshot = makeEmptySnapshot();

    const landing = resolveStartupLanding(snapshot, makeDeepTarget({ animalId: 'gone' }), null);

    expect(landing.route).toBe('home');
    expect(landing.selectedAnimalId).toBeNull();
    expect(landing.statusMessage).toContain('Scanned animal profile was not found on this device. Open the Herd tab to pick an animal.');
  });

  it('falls back to the matched species when the scanned species exists but the animal does not', () => {
    const snapshot = makeEmptySnapshot();
    snapshot.settings = { ...snapshot.settings, setupCompletedAt: '2026-01-01T00:00:00.000Z' };

    const landing = resolveStartupLanding(
      snapshot,
      makeDeepTarget({ species: 'Sheep', animalId: 'gone', route: 'herd' }),
      null
    );

    expect(landing.route).toBe('herd');
    expect(landing.activeSpeciesName).toBe('Sheep');
    expect(landing.statusMessage).toContain('not found');
  });

  it('uses the route hint when there is no scanned target and setup is finished', () => {
    const snapshot = makeEmptySnapshot();
    snapshot.settings = { ...snapshot.settings, setupCompletedAt: '2026-01-01T00:00:00.000Z' };

    const landing = resolveStartupLanding(snapshot, makeDeepTarget(), 'importExport');

    expect(landing.route).toBe('importExport');
    expect(landing.activeSpeciesName).toBe(snapshot.settings.defaultSpecies);
  });

  it('lands on Home and ignores a deep-link route while setup is unfinished', () => {
    const snapshot = makeEmptySnapshot();

    const landing = resolveStartupLanding(snapshot, makeDeepTarget(), 'breeding');

    expect(landing.route).toBe('home');
    expect(landing.activeSpeciesName).toBe(snapshot.settings.defaultSpecies);
  });

  it('opens the pinned landing species ahead of the default', () => {
    const snapshot = makeEmptySnapshot();
    snapshot.settings = {
      ...snapshot.settings,
      pinnedLandingSpecies: 'Sheep',
      setupCompletedAt: '2026-01-01T00:00:00.000Z',
    };

    const landing = resolveStartupLanding(snapshot, makeDeepTarget(), null);

    expect(landing.route).toBe('dashboard');
    expect(landing.activeSpeciesName).toBe('Sheep');
  });

  it('opens Home on the default species when nothing is pinned', () => {
    const snapshot = makeEmptySnapshot();
    snapshot.settings = { ...snapshot.settings, pinnedLandingSpecies: '' };

    const landing = resolveStartupLanding(snapshot, makeDeepTarget(), null);

    expect(landing.route).toBe('home');
    expect(landing.activeSpeciesName).toBe(snapshot.settings.defaultSpecies);
    expect(landing.statusMessage).toBeNull();
  });
});

describe('loadStartupWorkspace', () => {
  it('recovers a failed initialise from the newest rolling backup instead of throwing', async () => {
    const recovered = makeEmptySnapshot({ animals: [makeAnimal('r1')] });
    vi.mocked(listRollingSnapshotBackups).mockResolvedValueOnce([
      { key: 'rolling-1', savedAtIso: '2026-02-01T00:00:00.000Z' } as never,
    ]);
    vi.mocked(loadRollingSnapshotBackup).mockResolvedValueOnce(recovered);
    const adapter = {
      initialize: vi.fn(async () => {
        throw new Error('database is locked');
      }),
    } as unknown as StorageAdapter;

    const result = await loadStartupWorkspace(adapter, {
      refreshVaultAndColdStore: vi.fn(async () => {}),
    });

    expect(result.kind).toBe('recovered');
    if (result.kind !== 'recovered') return;
    expect(result.recoverySource).toContain('rolling backup');
    expect(result.snapshot.animals).toHaveLength(1);
  });

  it('keeps the prior-use sentinel untouched when storage was wiped', async () => {
    const snapshot = makeEmptySnapshot();
    const adapter = {
      initialize: vi.fn(async () => snapshot),
      getWipedRecoveryContext: vi.fn(() => ({ detected: true })),
    } as unknown as StorageAdapter;
    const refreshVaultAndColdStore = vi.fn(async () => {});

    const result = await loadStartupWorkspace(adapter, { refreshVaultAndColdStore });

    expect(result.kind).toBe('loaded');
    if (result.kind !== 'loaded') return;
    expect(result.wiped).toEqual({ detected: true });
    expect(adapter.initialize).toHaveBeenCalledWith({ lightweightPhotos: true });
  });
});
