/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Admin Workflows route: the list of GitHub workflows, readable inside the app.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The lazy workflows screen and its host data load together through
 * `../routeViews/WorkflowsRouteView`. Keep this route thin: no direct `adminViewHost` import.
 */

import { DevelopmentErrorBoundary } from '../DevelopmentErrorBoundary';
import { lazyNamedRoute } from '@utils/lazyRoute';
import type { RouteRenderContext, RouteView } from './types';
import type { WorkflowsRouteViewProps } from '../routeViews/WorkflowsRouteView';

const WorkflowsRouteView = lazyNamedRoute<WorkflowsRouteViewProps>(
  () => import('../routeViews/WorkflowsRouteView'),
  'WorkflowsRouteView',
  'Workflows'
);

export const workflowsRoute = {
  id: 'workflows',
  label: 'Workflows',
  render: (context: RouteRenderContext) => (
    <DevelopmentErrorBoundary
      onExitToSettings={() => context.navigate('settings')}
      onExitToHome={() => context.navigate('home')}
    >
      <WorkflowsRouteView context={context} />
    </DevelopmentErrorBoundary>
  ),
} as const satisfies RouteView;
