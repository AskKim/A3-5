/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Admin Workflows route: the list of GitHub workflows, readable inside the app.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The lazy workflows screen inside its `DevelopmentErrorBoundary`. Part of `src/components/routes/`,
 * one module per route so the shell stays boot-locked.
 */

import type { ComponentProps } from 'react';
import { DevelopmentErrorBoundary } from '../DevelopmentErrorBoundary';
import { lazyNamedRoute } from '@utils/lazyRoute';
import { buildAdminWorkflowsData } from '../../app/adminViewHost';
import type { RouteRenderContext, RouteView } from './types';

const AdminWorkflowsScreen = lazyNamedRoute<
  ComponentProps<typeof import('../AdminWorkflowsScreen')['AdminWorkflowsScreen']>
>(() => import('../AdminWorkflowsScreen'), 'AdminWorkflowsScreen', 'Workflows');

export const workflowsRoute = {
  id: 'workflows',
  label: 'Workflows',
  render: ({ navigate }: RouteRenderContext) => (
    <DevelopmentErrorBoundary
      onExitToSettings={() => navigate('settings')}
      onExitToHome={() => navigate('home')}
    >
      <AdminWorkflowsScreen
        onBackToAdmin={() => navigate('admin')}
        {...buildAdminWorkflowsData()}
      />
    </DevelopmentErrorBoundary>
  ),
} as const satisfies RouteView;
