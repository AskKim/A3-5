/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Breeding Lab route: COI checks, Punnett predictions and births.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The lazy breeding screen and the props the shell hands it. Part of `src/components/routes/`, where one module per route keeps screen work out of the boot-locked `src/App.tsx`.
 */

import type { ComponentProps } from 'react';
import { lazyNamedRoute } from '@utils/lazyRoute';
import { isAppRouteEnabled } from '@app/ModuleHider';
import type { RouteRenderContext, RouteView } from './types';

const BreedingScreen = lazyNamedRoute<
  ComponentProps<typeof import('../BreedingScreen')['BreedingScreen']>
>(() => import('../BreedingScreen'), 'BreedingScreen', 'Breeding Record');

export const breedingRoute = {
  id: 'breeding',
  label: 'Breeding Record',
  render: ({ store, snapshot, activeSpeciesData, navigate, openHubDoor }: RouteRenderContext) => (
    <BreedingScreen
      activeData={activeSpeciesData}
      settings={snapshot.settings}
      onLogBreeding={(params) => store.logBreedingWithCascade(params)}
      onUpdateOutcome={(existing, patch) => store.updateBreedingOutcome(existing, patch)}
      onSaveImportedBreedings={(records) => store.saveImportedBreedings(records)}
      onSaveImportedAnimals={(animals) => store.saveImportedAnimals(animals)}
      onOpenRecoveryBackups={openHubDoor ? () => openHubDoor('backup') : undefined}
      onGoToHerd={isAppRouteEnabled('herd') ? () => navigate('herd') : undefined}
      onRecalculatePostBirthTasks={(breedingId) =>
        store.recalculateBreedingPostBirthTasks(breedingId)
      }
      onDeleteBreeding={(id) => {
        void store.deleteBreeding(id);
      }}
      preselectedGrowthAnimalIds={store.preselectedGrowthAnimalIds}
      onConsumePreselectedGrowthAnimalIds={() => store.setPreselectedGrowthAnimalIds(null)}
      onSaveTargetWeightCurve={store.updateSpeciesTargetWeightCurve}
      onOpenGrowthLab={() => navigate('growth')}
      onCompareLitterKits={(animalIds) => store.openGrowthCompareForAnimals(animalIds)}
      onUpdateSettings={(patch, options) => {
        void store.updateSettings(patch, options);
      }}
    />
  ),
} as const satisfies RouteView;
