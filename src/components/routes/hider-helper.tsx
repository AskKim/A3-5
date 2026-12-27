/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Hide Module Helper route: the module chart and the live switch list on one page.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The lazy Hide Module Helper page and its host data load together through
 * `../routeViews/HiderHelperRouteView`. Keep this route thin: no direct `adminViewHost` import.
 *
 * The route id stays `modules` — it is the id the Admin door navigates to and the id the module
 * hider switches — while the label the shell shows is the page's own name. Both halves of module
 * hiding (the framework/content chart and the live switch list) are on this one page, so Admin
 * keeps a single door and this page keeps a single title.
 */

import { DevelopmentErrorBoundary } from '../DevelopmentErrorBoundary';
import { lazyNamedRoute } from '@utils/lazyRoute';
import type { RouteRenderContext, RouteView } from './types';
import type { HiderHelperRouteViewProps } from '../routeViews/HiderHelperRouteView';

const HiderHelperRouteView = lazyNamedRoute<HiderHelperRouteViewProps>(
  () => import('../routeViews/HiderHelperRouteView'),
  'HiderHelperRouteView',
  'Hide Module Helper'
);

export const hiderHelperRoute = {
  id: 'hider-helper',
  label: 'Hide Module Helper',
  render: (context: RouteRenderContext) => (
    <DevelopmentErrorBoundary
      onExitToSettings={() => context.navigate('settings')}
      onExitToHome={() => context.navigate('home')}
    >
      <HiderHelperRouteView context={context} />
    </DevelopmentErrorBoundary>
  ),
} as const satisfies RouteView;
