/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Admin route: module ownership, prompts and backlog entry points.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The lazy Admin screen and its host data load together through `../routeViews/AdminRouteView`.
 * Keep this route thin: a direct import of `adminViewHost` or admin-only app data here puts it in
 * the boot closure and a keeper build.
 */

import { DevelopmentErrorBoundary } from '../DevelopmentErrorBoundary';
import { lazyNamedRoute } from '@utils/lazyRoute';
import type { RouteRenderContext, RouteView } from './types';
import type { AdminRouteViewProps } from '../routeViews/AdminRouteView';

const AdminRouteView = lazyNamedRoute<AdminRouteViewProps>(
  () => import('../routeViews/AdminRouteView'),
  'AdminRouteView',
  'Admin'
);

export const adminRoute = {
  id: 'admin',
  label: 'Admin',
  render: (context: RouteRenderContext) => (
    <DevelopmentErrorBoundary
      onExitToSettings={() => context.navigate('settings')}
      onExitToHome={() => context.navigate('home')}
    >
      <AdminRouteView context={context} />
    </DevelopmentErrorBoundary>
  ),
} as const satisfies RouteView;
