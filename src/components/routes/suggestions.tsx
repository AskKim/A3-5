/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Suggestions Backlog route, reached from Admin.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The lazy backlog screen inside its `DevelopmentErrorBoundary`. Part of `src/components/routes/`, where one module per route keeps screen work out of the boot-locked `src/App.tsx`.
 */

import type { ComponentProps } from 'react';
import { DevelopmentErrorBoundary } from '../DevelopmentErrorBoundary';
import { lazyNamedRoute } from '@utils/lazyRoute';
import { buildAdminSuggestionsServices } from '../../app/adminViewHost';
import type { RouteRenderContext, RouteView } from './types';

const SuggestionsBacklogScreen = lazyNamedRoute<
  ComponentProps<typeof import('../SuggestionsBacklogScreen')['SuggestionsBacklogScreen']>
>(() => import('../SuggestionsBacklogScreen'), 'SuggestionsBacklogScreen', 'Suggestion Backlog');

export const suggestionsRoute = {
  id: 'suggestions',
  label: 'Suggestion Backlog',
  render: ({ navigate, openHubDoor }: RouteRenderContext) => (
    <DevelopmentErrorBoundary
      onExitToSettings={() => navigate('settings')}
      onExitToHome={() => navigate('home')}
    >
      <SuggestionsBacklogScreen
        onBackToAdmin={() => navigate('admin')}
        onOpenRecoveryBackups={openHubDoor ? () => openHubDoor('backup') : undefined}
        {...buildAdminSuggestionsServices()}
      />
    </DevelopmentErrorBoundary>
  ),
} as const satisfies RouteView;
