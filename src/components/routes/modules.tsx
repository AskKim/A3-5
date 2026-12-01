/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Module Reference route: the generated module inventory.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The lazy module screen inside its `DevelopmentErrorBoundary`. Part of `src/components/routes/`.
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
