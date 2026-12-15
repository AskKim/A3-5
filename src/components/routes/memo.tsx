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
import { isAppRouteEnabled } from '../../app/ModuleHider';
import type { RouteRenderContext, RouteView } from './types';

const SpeciesMemoScreen = lazyNamedRoute<
  ComponentProps<typeof import('../SpeciesMemoScreen')['SpeciesMemoScreen']>
>(() => import('../SpeciesMemoScreen'), 'SpeciesMemoScreen', 'Memo Pad');

export const memoRoute = {
  id: 'memo',
  label: 'Memo Pad',
  render: ({ store, activeSpeciesData, navigate, openHubDoor }: RouteRenderContext) => (
    <SpeciesMemoScreen
      speciesProfile={activeSpeciesData.speciesProfile}
      onSaveMemo={store.saveSpeciesMemo}
      onBackToHub={() => navigate('dashboard')}
      // The journal module owns this door: while it is hidden the memo header shows no journal
      // button, and the memo screen itself keeps rendering it only when the prop is present.
      onOpenJournal={isAppRouteEnabled('journal') ? () => navigate('journal') : undefined}
      onOpenBackupHub={openHubDoor ? () => openHubDoor('backup') : undefined}
    />
  ),
} as const satisfies RouteView;
