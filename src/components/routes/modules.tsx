/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Module Reference route (`modules`): the generated module inventory, reached from Admin.
 */

import type { ComponentProps } from 'react';
import { DevelopmentErrorBoundary } from '../DevelopmentErrorBoundary';
import { lazyNamedRoute } from '../../utils/lazyRoute';
import type { RouteRenderContext, RouteView } from './types';

const ModuleReferenceScreen = lazyNamedRoute<
  ComponentProps<typeof import('../ModuleReferenceScreen')['ModuleReferenceScreen']>
>(() => import('../ModuleReferenceScreen'), 'ModuleReferenceScreen', 'Module Reference');

export const modulesRoute = {
  id: 'modules',
  label: 'Module Reference',
  render: ({ navigate }: RouteRenderContext) => (
    <DevelopmentErrorBoundary
      onExitToSettings={() => navigate('settings')}
      onExitToHome={() => navigate('home')}
    >
      <ModuleReferenceScreen onBackToAdmin={() => navigate('admin')} />
    </DevelopmentErrorBoundary>
  ),
} as const satisfies RouteView;
