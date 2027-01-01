// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Herd doors leave the other screens with the herd module. The route wrappers already pass
 * optional callback props only when the target module is enabled, so mounting each screen while
 * `herd` is hidden must hand it no herd callback at all.
 */

import { Suspense } from 'react';
import { cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';
import { breedingRoute } from '../routes/breeding';
import { eLegsRoute } from '../routes/e-legs';
import { geneticsRoute } from '../routes/genetics';
import { growthRoute } from '../routes/growth';
import { pedigreeRoute } from '../routes/pedigree';
import { reportsRoute } from '../routes/reports';
import type { RouteRenderContext, RouteView } from '../routes/types';

const captured = vi.hoisted(() => ({
  byScreen: {} as Record<string, Record<string, unknown>>,
}));

vi.mock('../BreedingScreen', () => ({
  BreedingScreen: (props: Record<string, unknown>) => {
    captured.byScreen.breeding = props;
    return <div>breeding</div>;
  },
}));
vi.mock('../ELegsScreen', () => ({
  ELegsScreen: (props: Record<string, unknown>) => {
    captured.byScreen['e-legs'] = props;
    return <div>e-legs</div>;
  },
}));
vi.mock('../GeneticsScreen', () => ({
  GeneticsScreen: (props: Record<string, unknown>) => {
    captured.byScreen.genetics = props;
    return <div>genetics</div>;
  },
}));
vi.mock('../GrowthAndSurvivalScreen', () => ({
  GrowthAndSurvivalScreen: (props: Record<string, unknown>) => {
    captured.byScreen.growth = props;
    return <div>growth</div>;
  },
}));
vi.mock('../PedigreeScreen', () => ({
  PedigreeScreen: (props: Record<string, unknown>) => {
    captured.byScreen.pedigree = props;
    return <div>pedigree</div>;
  },
}));
vi.mock('../ReportsScreen', () => ({
  ReportsScreen: (props: Record<string, unknown>) => {
    captured.byScreen.reports = props;
    return <div>reports</div>;
  },
}));

function makeContext(): RouteRenderContext {
  return {
    store: {
      logBreedingWithCascade: vi.fn(),
      updateBreedingOutcome: vi.fn(),
      saveImportedBreedings: vi.fn(),
      recalculateBreedingPostBirthTasks: vi.fn(),
      deleteBreeding: vi.fn(async () => undefined),
      preselectedGrowthAnimalIds: null,
      setPreselectedGrowthAnimalIds: vi.fn(),
      updateSpeciesTargetWeightCurve: vi.fn(),
      updateSettings: vi.fn(async () => undefined),
      setSelectedAnimalId: vi.fn(),
      selectSpeciesWorkspace: vi.fn(),
      pedigreeAnimalId: null,
      pedigreeGenerations: 3,
      setPedigreeAnimalId: vi.fn(),
      setPedigreeGenerations: vi.fn(),
      saveAnimal: vi.fn(),
      ignoreAnimalConflicts: vi.fn(),
      restoreAnimalConflictAlert: vi.fn(),
      loadAnimalPhotoDataUrl: vi.fn(),
      loadAnimalPhotoDataUrlsBatch: vi.fn(),
      loadPedigreeNeighborhood: vi.fn(),
      checkPedigreeBranchesHaveAncestors: vi.fn(),
    },
    snapshot: {
      settings: {},
      speciesProfiles: [],
      animals: [],
    },
    activeSpeciesData: {
      speciesProfile: { name: 'Rabbit' },
      animals: [],
      shows: [],
      careLogs: [],
      breedings: [],
      tasks: [],
    },
    activeSpeciesName: 'Rabbit',
    navigate: vi.fn(),
    openHubDoor: undefined,
  } as unknown as RouteRenderContext;
}

async function captureRoute(screenName: string, route: RouteView) {
  delete captured.byScreen[screenName];
  render(<Suspense fallback={<div>loading</div>}>{route.render(makeContext())}</Suspense>);
  await waitFor(() => expect(captured.byScreen[screenName]).toBeTruthy());
  return captured.byScreen[screenName]!;
}

afterEach(() => {
  cleanup();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
  vi.clearAllMocks();
});

describe('herd links follow the herd module switch', () => {
  it('removes every herd callback from the routes while herd is hidden', async () => {
    setSandboxModuleOverride('herd', 'hidden');
    resetSandboxModuleOverridesCache();

    const breeding = await captureRoute('breeding', breedingRoute);
    expect(breeding.onGoToHerd).toBeUndefined();

    const eLegs = await captureRoute('e-legs', eLegsRoute);
    expect(eLegs.onGoToHerd).toBeUndefined();
    expect(eLegs.onAddRabbit).toBeUndefined();

    const genetics = await captureRoute('genetics', geneticsRoute);
    expect(genetics.onGoToHerd).toBeUndefined();
    expect(genetics.onAddRabbit).toBeUndefined();

    const growth = await captureRoute('growth', growthRoute);
    expect(growth.onGoToHerd).toBeUndefined();

    const pedigree = await captureRoute('pedigree', pedigreeRoute);
    expect(pedigree.onGoToHerd).toBeUndefined();

    const reports = await captureRoute('reports', reportsRoute);
    expect(reports.onGoToHerd).toBeUndefined();
  });

  it('passes the herd callback again when herd is on', async () => {
    const breeding = await captureRoute('breeding', breedingRoute);

    expect(typeof breeding.onGoToHerd).toBe('function');
  });
});
