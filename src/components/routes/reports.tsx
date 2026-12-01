/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Reports route (`reports`): printable rosters and inventory summaries.
 */

import type { ComponentProps } from 'react';
import { lazyNamedRoute } from '../../utils/lazyRoute';
import type { RouteRenderContext, RouteView } from './types';

const ReportsScreen = lazyNamedRoute<
  ComponentProps<typeof import('../ReportsScreen')['ReportsScreen']>
>(() => import('../ReportsScreen'), 'ReportsScreen', 'Reports');

export const reportsRoute = {
  id: 'reports',
  label: 'Reports',
  render: ({ store, snapshot, activeSpeciesName, navigate }: RouteRenderContext) => (
    <ReportsScreen
      snapshot={snapshot}
      activeSpeciesName={activeSpeciesName}
      speciesProfiles={snapshot.speciesProfiles}
      onSelectSpecies={(name) => store.selectSpeciesWorkspace(name, 'reports')}
      onOpenAnimal={(animalId) => {
        store.setSelectedAnimalId(animalId);
        navigate('herd');
      }}
    />
  ),
} as const satisfies RouteView;
