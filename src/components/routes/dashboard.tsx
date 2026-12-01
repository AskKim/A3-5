/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Species Dashboard route (`dashboard`): the active species' overview screen.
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
