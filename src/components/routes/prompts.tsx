/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Prompts Directory route (`prompts`): the prompt catalog, reached from Admin.
 */

import type { ComponentProps } from 'react';
import { DevelopmentErrorBoundary } from '../DevelopmentErrorBoundary';
import { lazyNamedRoute } from '../../utils/lazyRoute';
import type { RouteRenderContext, RouteView } from './types';

const PromptsDirectoryScreen = lazyNamedRoute<
  ComponentProps<typeof import('../PromptsDirectoryScreen')['PromptsDirectoryScreen']>
>(() => import('../PromptsDirectoryScreen'), 'PromptsDirectoryScreen', 'Prompts Directory');

export const promptsRoute = {
  id: 'prompts',
  label: 'Prompts Directory',
  render: ({ returnRouteFromPrompts, navigate }: RouteRenderContext) => (
    <DevelopmentErrorBoundary
      onExitToSettings={() => navigate('settings')}
      onExitToHome={() => navigate('home')}
    >
      <PromptsDirectoryScreen onBackToDevelopment={() => navigate(returnRouteFromPrompts)} />
    </DevelopmentErrorBoundary>
  ),
} as const satisfies RouteView;
