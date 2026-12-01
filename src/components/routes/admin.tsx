/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Admin route (`admin`): module ownership, prompts and backlog entry points.
 */

import type { ComponentProps } from 'react';
import { DevelopmentErrorBoundary } from '../DevelopmentErrorBoundary';
import { lazyNamedRoute } from '../../utils/lazyRoute';
import type { RouteRenderContext, RouteView } from './types';

const AdminScreen = lazyNamedRoute<
  ComponentProps<typeof import('../AdminScreen')['AdminScreen']>
>(() => import('../AdminScreen'), 'AdminScreen', 'Admin');

export const adminRoute = {
  id: 'admin',
  label: 'Admin',
  render: ({ setReturnRouteFromPrompts, navigate }: RouteRenderContext) => (
    <DevelopmentErrorBoundary
      onExitToSettings={() => navigate('settings')}
      onExitToHome={() => navigate('home')}
    >
      <AdminScreen
        onBackToSettings={() => navigate('settings')}
        onOpenPrompts={() => {
          setReturnRouteFromPrompts('admin');
          navigate('prompts');
        }}
        onOpenSuggestions={() => navigate('suggestions')}
        onOpenModules={() => navigate('modules')}
      />
    </DevelopmentErrorBoundary>
  ),
} as const satisfies RouteView;
