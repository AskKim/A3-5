/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Suggestions Backlog route (`suggestions`): owner suggestions, reached from Admin.
 */

import type { ComponentProps } from 'react';
import { DevelopmentErrorBoundary } from '../DevelopmentErrorBoundary';
import { lazyNamedRoute } from '../../utils/lazyRoute';
import type { RouteRenderContext, RouteView } from './types';

const SuggestionsBacklogScreen = lazyNamedRoute<
  ComponentProps<typeof import('../SuggestionsBacklogScreen')['SuggestionsBacklogScreen']>
>(() => import('../SuggestionsBacklogScreen'), 'SuggestionsBacklogScreen', 'Suggestion Backlog');

export const suggestionsRoute = {
  id: 'suggestions',
  label: 'Suggestion Backlog',
  render: ({ navigate }: RouteRenderContext) => (
    <DevelopmentErrorBoundary
      onExitToSettings={() => navigate('settings')}
      onExitToHome={() => navigate('home')}
    >
      <SuggestionsBacklogScreen onBackToDevelopment={() => navigate('development')} />
    </DevelopmentErrorBoundary>
  ),
} as const satisfies RouteView;
