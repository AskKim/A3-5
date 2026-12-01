/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Species Memo route: free-form per-species notes.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The lazy memo screen and the props the shell hands it. Part of `src/components/routes/`, where one module per route keeps screen work out of the boot-locked `src/App.tsx`.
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
