/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The developer console route: diagnostics, connectivity probes and dev tools.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The Development route, part of `src/components/routes/`.
 *
 * The screen, its error boundary and its props builder are one lazy module
 * (`../routeViews/DevelopmentRouteView`): importing `buildDevelopmentScreenProps` here put an eager
 * 5.1 KiB builder in the boot chunk for a screen this route loads lazily, and the measured boot
 * budget caught it (2026-12-11). Keep the route thin — id, label and the lazy handle.
 */

import { lazyNamedRoute } from '../../utils/lazyRoute';
import type { RouteRenderContext, RouteView } from './types';
import type { DevelopmentRouteViewProps } from '../routeViews/DevelopmentRouteView';

const DevelopmentRouteView = lazyNamedRoute<DevelopmentRouteViewProps>(
  () => import('../routeViews/DevelopmentRouteView'),
  'DevelopmentRouteView',
  'Development'
);

export const developmentRoute = {
  id: 'development',
  label: 'Development',
  render: (context: RouteRenderContext) => <DevelopmentRouteView context={context} />,
} as const satisfies RouteView;
