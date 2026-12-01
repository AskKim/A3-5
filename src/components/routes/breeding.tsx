/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Breeding Lab route (`breeding`): COI pairing checks, Punnett predictions and births.
 */

import type { ComponentProps } from 'react';
import { lazyNamedRoute } from '../../utils/lazyRoute';
import type { RouteRenderContext, RouteView } from './types';

const BreedingScreen = lazyNamedRoute<
  ComponentProps<typeof import('../BreedingScreen')['BreedingScreen']>
>(() => import('../BreedingScreen'), 'BreedingScreen', 'Breeding Lab');

export const breedingRoute = {
  id: 'breeding',
  label: 'Breeding Lab',
  render: ({ store, snapshot, activeSpeciesData }: RouteRenderContext) => (
    <BreedingScreen
      activeData={activeSpeciesData}
      settings={snapshot.settings}
      onLogBreeding={(params) => store.logBreedingWithCascade(params)}
      onUpdateOutcome={(existing, patch) => store.updateBreedingOutcome(existing, patch)}
      onRecalculatePostBirthTasks={(breedingId) =>
        store.recalculateBreedingPostBirthTasks(breedingId)
      }
      onDeleteBreeding={(id) => {
        void store.deleteBreeding(id);
      }}
      preselectedGrowthAnimalIds={store.preselectedGrowthAnimalIds}
      onConsumePreselectedGrowthAnimalIds={() => store.setPreselectedGrowthAnimalIds(null)}
      onSaveTargetWeightCurve={store.updateSpeciesTargetWeightCurve}
      onUpdateSettings={(patch, options) => {
        void store.updateSettings(patch, options);
      }}
    />
  ),
} as const satisfies RouteView;
