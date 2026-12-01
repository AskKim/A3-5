/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Species Memo route (`memo`): free-form per-species notes.
 */

import type { ComponentProps } from 'react';
import { lazyNamedRoute } from '../../utils/lazyRoute';
import type { RouteRenderContext, RouteView } from './types';

const SpeciesMemoScreen = lazyNamedRoute<
  ComponentProps<typeof import('../SpeciesMemoScreen')['SpeciesMemoScreen']>
>(() => import('../SpeciesMemoScreen'), 'SpeciesMemoScreen', 'Species Memo');

export const memoRoute = {
  id: 'memo',
  label: 'Species Memo',
  render: ({ store, activeSpeciesData, navigate }: RouteRenderContext) => (
    <SpeciesMemoScreen
      speciesProfile={activeSpeciesData.speciesProfile}
      onSaveMemo={store.saveSpeciesMemo}
      onBackToHub={() => navigate('dashboard')}
      onOpenJournal={() => navigate('journal')}
    />
  ),
} as const satisfies RouteView;
