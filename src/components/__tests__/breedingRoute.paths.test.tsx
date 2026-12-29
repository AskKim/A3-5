// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The Breeding route passes the active species data, settings and store actions
 * to the lazy BreedingScreen. Mount it with a fake store and verify every prop
 * callback, including optional recovery backup navigation.
 */

import { Suspense } from 'react';
import { cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { breedingRoute } from '../routes/breeding';
import type { RouteRenderContext } from '../routes/types';

const captured = vi.hoisted(() => ({
  screenProps: null as Record<string, unknown> | null,
}));

vi.mock('../BreedingScreen', () => ({
  BreedingScreen: (props: Record<string, unknown>) => {
    captured.screenProps = props;
    return <div>Breeding screen</div>;
  },
}));

afterEach(() => {
  cleanup();
  captured.screenProps = null;
  vi.clearAllMocks();
});

function makeStore() {
  return {
    logBreedingWithCascade: vi.fn(),
    updateBreedingOutcome: vi.fn(),
    saveImportedBreedings: vi.fn(),
    recalculateBreedingPostBirthTasks: vi.fn(),
    deleteBreeding: vi.fn(async () => undefined),
    preselectedGrowthAnimalIds: ['a1', 'a2'],
    setPreselectedGrowthAnimalIds: vi.fn(),
    updateSpeciesTargetWeightCurve: vi.fn(),
    updateSettings: vi.fn(async () => undefined),
  };
}

async function renderRoute(
  store: ReturnType<typeof makeStore>,
  options: { openHubDoor?: ((section: string) => void) | undefined } = {}
) {
  const navigate = vi.fn();
  const snapshot = { settings: { weightUnit: 'g' } };
  const activeSpeciesData = { speciesProfile: { name: 'Rabbit' }, animals: [] };
  const context = {
    store,
    snapshot,
    activeSpeciesData,
    navigate,
    openHubDoor: options.openHubDoor,
  } as unknown as RouteRenderContext;
  render(<Suspense fallback={<div>loading</div>}>{breedingRoute.render(context)}</Suspense>);
  await waitFor(() => expect(captured.screenProps).not.toBeNull());
  return { props: captured.screenProps as Record<string, unknown>, navigate, snapshot, activeSpeciesData };
}

describe('breedingRoute', () => {
  it('wires every BreedingScreen callback to the store and shell', async () => {
    const store = makeStore();
    const openHubDoor = vi.fn();
    const { props, navigate, snapshot, activeSpeciesData } = await renderRoute(store, {
      openHubDoor,
    });

    expect(props.activeData).toBe(activeSpeciesData);
    expect(props.settings).toBe(snapshot.settings);
    expect(props.preselectedGrowthAnimalIds).toEqual(['a1', 'a2']);

    const params = { damId: 'd', sireId: 's' };
    (props.onLogBreeding as (p: unknown) => unknown)(params);
    expect(store.logBreedingWithCascade).toHaveBeenCalledWith(params);

    const existing = { id: 'b1' };
    const patch = { status: 'Born' };
    (props.onUpdateOutcome as (e: unknown, p: unknown) => unknown)(existing, patch);
    expect(store.updateBreedingOutcome).toHaveBeenCalledWith(existing, patch);

    const records = [{ id: 'b2' }];
    (props.onSaveImportedBreedings as (r: unknown) => unknown)(records);
    expect(store.saveImportedBreedings).toHaveBeenCalledWith(records);

    (props.onOpenRecoveryBackups as (() => void) | undefined)?.();
    expect(openHubDoor).toHaveBeenCalledWith('backup');

    (props.onGoToHerd as () => void)();
    expect(navigate).toHaveBeenCalledWith('herd');

    (props.onRecalculatePostBirthTasks as (id: string) => unknown)('b3');
    expect(store.recalculateBreedingPostBirthTasks).toHaveBeenCalledWith('b3');

    (props.onDeleteBreeding as (id: string) => void)('b4');
    expect(store.deleteBreeding).toHaveBeenCalledWith('b4');

    (props.onConsumePreselectedGrowthAnimalIds as () => void)();
    expect(store.setPreselectedGrowthAnimalIds).toHaveBeenCalledWith(null);

    const curve = { target: 100 };
    (props.onSaveTargetWeightCurve as (c: unknown) => unknown)(curve);
    expect(store.updateSpeciesTargetWeightCurve).toHaveBeenCalledWith(curve);

    (props.onOpenGrowthLab as () => void)();
    expect(navigate).toHaveBeenCalledWith('growth');

    const settingsPatch = { weightUnit: 'kg' };
    const settingsOptions = { silent: true };
    (props.onUpdateSettings as (p: unknown, o: unknown) => void)(settingsPatch, settingsOptions);
    expect(store.updateSettings).toHaveBeenCalledWith(settingsPatch, settingsOptions);
  });

  it('omits recovery backup navigation when the hub door is absent', async () => {
    const store = makeStore();
    const { props } = await renderRoute(store);
    expect(props.onOpenRecoveryBackups).toBeUndefined();
  });
});
