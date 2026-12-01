/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Bench route (`bench`): fast sequential weights, BCS, trims and moves.
 */

import type { ComponentProps } from 'react';
import { lazyNamedRoute } from '../../utils/lazyRoute';
import type { RouteRenderContext, RouteView } from './types';

const BenchScreen = lazyNamedRoute<
  ComponentProps<typeof import('../BenchScreen')['BenchScreen']>
>(() => import('../BenchScreen'), 'BenchScreen', 'Bench');

export const benchRoute = {
  id: 'bench',
  label: 'Bench',
  render: ({ store, snapshot, activeSpeciesData, navigate }: RouteRenderContext) => (
    <BenchScreen
      activeData={activeSpeciesData}
      settings={snapshot.settings}
      onCommitEntry={store.commitBenchEntry}
      onOpenAnimal={(animalId) => {
        store.setSelectedAnimalId(animalId);
        navigate('herd');
      }}
      onBackToHub={() => navigate('dashboard')}
    />
  ),
} as const satisfies RouteView;
