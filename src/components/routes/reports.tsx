/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Reports route: printable rosters and inventory summaries.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The lazy reports screen and the props the shell hands it. Part of `src/components/routes/`, where one module per route keeps screen work out of the boot-locked `src/App.tsx`.
 */

import type { ComponentProps } from 'react';
import { isAppRouteEnabled } from '@app/ModuleHider';
import { lazyNamedRoute } from '@utils/lazyRoute';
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
      onGoToHerd={isAppRouteEnabled('herd') ? () => navigate('herd') : undefined}
    />
  ),
} as const satisfies RouteView;
