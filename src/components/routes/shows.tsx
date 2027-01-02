/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Shows & Events route: this species' show entries, placements, awards,
 * E-Legs, entry forms and remark cards.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The lazy shows screen and the props the shell hands it. Part of `src/components/routes/`, where one
 * module per route keeps screen work out of the boot-locked `src/App.tsx`.
 *
 * This route is what makes `shows` a real module: it has a screen in the route table, so hiding the
 * module removes the screen and its chunk leaves the release build, while the judge's own notebook
 * in `judge` is untouched.
 */

import type { ComponentProps } from 'react';
import { lazyNamedRoute } from '@utils/lazyRoute';
import { todayDateIso } from '../../domain/models';
import type { RouteRenderContext, RouteView } from './types';

const ShowsScreen = lazyNamedRoute<
  ComponentProps<typeof import('../ShowsScreen')['ShowsScreen']>
>(() => import('../ShowsScreen'), 'ShowsScreen', 'Shows & Events');

export const showsRoute = {
  id: 'shows',
  label: 'Shows & Events',
  render: ({ store, snapshot, activeSpeciesData, navigate }: RouteRenderContext) => (
    <ShowsScreen
      shows={activeSpeciesData.shows}
      animals={activeSpeciesData.animals}
      careLogs={activeSpeciesData.careLogs}
      speciesProfile={activeSpeciesData.speciesProfile}
      settings={snapshot.settings}
      herdById={activeSpeciesData.herdById}
      today={todayDateIso()}
      onBackToHub={() => navigate('dashboard')}
      onOpenAnimal={(animalId) => {
        store.setSelectedAnimalId(animalId);
        navigate('herd');
      }}
      onOpenELegs={() => navigate('e-legs')}
      onSaveShow={store.saveShow}
      onDeleteShow={store.deleteShow}
      onUpdateSettings={store.updateSettings}
    />
  ),
} as const satisfies RouteView;
