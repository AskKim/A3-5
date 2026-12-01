/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Species Dashboard route: the active species' overview screen.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The lazy dashboard screen, wrapped in `buildSpeciesDashboardScreenProps`. Part of `src/components/routes/`, where one module per route keeps screen work out of the boot-locked `src/App.tsx`.
 */

import type { ComponentProps } from 'react';
import { buildSpeciesDashboardScreenProps } from '../speciesDashboardStoreProps';
import { lazyNamedRoute } from '../../utils/lazyRoute';
import type { RouteRenderContext, RouteView } from './types';

const SpeciesDashboardScreen = lazyNamedRoute<
  ComponentProps<typeof import('../SpeciesDashboardScreen')['SpeciesDashboardScreen']>
>(() => import('../SpeciesDashboardScreen'), 'SpeciesDashboardScreen', 'Species Dashboard');

export const dashboardRoute = {
  id: 'dashboard',
  label: 'Species Dashboard',
  render: ({
    store,
    snapshot,
    activeSpeciesData,
    activeSpeciesName,
    isPinned,
    openHubDoor,
    openHealthReference,
    navigate,
  }: RouteRenderContext) => (
    <SpeciesDashboardScreen
      {...buildSpeciesDashboardScreenProps({
        store,
        snapshot,
        activeSpeciesData,
        activeSpeciesName,
        isPinned,
        navigate,
        openAnimal: (animalId) => {
          store.setSelectedAnimalId(animalId);
          navigate('herd');
        },
        openSettings: () => navigate('settings'),
        openImportExportHub: openHubDoor,
        openHealthReference,
      })}
    />
  ),
} as const satisfies RouteView;
