/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The E-Legs route: each animal's legs toward a Grand Championship, its
 * judges, certificate numbers and certificate photos, with "log a leg" and "add certificate".
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The lazy E-Legs screen and the props the shell hands it. Part of `src/components/routes/`, where one
 * module per route keeps screen work out of the boot-locked `src/App.tsx`.
 *
 * This route is what makes `e-legs` a real module: it has a screen in the route table, so hiding the
 * module removes the screen and its chunk leaves the release build, while show records and the
 * profile's leg summary stay in `shows` and `herd`.
 *
 * The two writes are the store's own existing paths: a `Show / Leg` care entry (one leg) and
 * `saveShow` (a certificate photo attached to that show's result). No new storage table, no second
 * copy of a leg on the animal.
 */

import type { ComponentProps } from 'react';
import { lazyNamedRoute } from '@utils/lazyRoute';
import { todayDateIso } from '../../domain/models';
import { isAppRouteEnabled } from '@app/ModuleHider';
import type { RouteRenderContext, RouteView } from './types';

const ELegsScreen = lazyNamedRoute<
  ComponentProps<typeof import('../ELegsScreen')['ELegsScreen']>
>(() => import('../ELegsScreen'), 'ELegsScreen', 'E-Legs');

export const eLegsRoute = {
  id: 'e-legs',
  label: 'E-Legs',
  render: ({ store, snapshot, activeSpeciesData, navigate }: RouteRenderContext) => (
    <ELegsScreen
      animals={activeSpeciesData.animals}
      shows={activeSpeciesData.shows}
      careLogs={activeSpeciesData.careLogs}
      speciesProfile={activeSpeciesData.speciesProfile}
      settings={snapshot.settings}
      today={todayDateIso()}
      onBackToHub={() => navigate('home')}
      onOpenAnimal={(animalId) => {
        store.setSelectedAnimalId(animalId);
        navigate('herd');
      }}
      onGoToHerd={isAppRouteEnabled('herd') ? () => navigate('herd') : undefined}
      onAddRabbit={isAppRouteEnabled('herd') ? () => navigate('herd') : undefined}
      onSaveShow={store.saveShow}
      onLogCareEntry={store.addCareLog}
    />
  ),
} as const satisfies RouteView;
