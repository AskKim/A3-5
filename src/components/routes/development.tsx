/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The developer console route: diagnostics, connectivity probes and dev tools.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The lazy development screen inside its `DevelopmentErrorBoundary`, with the props the shell hands it. Part of `src/components/routes/`.
 */

import type { ComponentProps } from 'react';
import { DevelopmentErrorBoundary } from '../DevelopmentErrorBoundary';
import { buildDevelopmentScreenProps } from '../developmentScreenStoreProps';
import { lazyNamedRoute } from '../../utils/lazyRoute';
import type { RouteRenderContext, RouteView } from './types';

const DevelopmentScreen = lazyNamedRoute<
  ComponentProps<typeof import('../DevelopmentScreen')['DevelopmentScreen']>
>(() => import('../DevelopmentScreen'), 'DevelopmentScreen', 'Development');

export const developmentRoute = {
  id: 'development',
  label: 'Development',
  render: ({
    store,
    snapshot,
    activeSpeciesName,
    deviceCapability,
    openHubDoor,
    navigate,
  }: RouteRenderContext) => (
    <DevelopmentErrorBoundary
      onExitToSettings={() => navigate('settings')}
      onExitToHome={() => navigate('home')}
    >
      {/* Admin owns the prompts and backlog screens (IMP-296), so Developer no longer offers
          them: an owned screen has one entry point, which is what makes one switch enough. */}
      <DevelopmentScreen
        {...buildDevelopmentScreenProps({
          store,
          snapshot,
          activeSpeciesName,
          deviceCapability,
          openSettings: () => navigate('settings'),
          openImportExportHub: openHubDoor,
        })}
      />
    </DevelopmentErrorBoundary>
  ),
} as const satisfies RouteView;
