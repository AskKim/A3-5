/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Prompts Directory route, reached from Admin.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The lazy prompt catalog and its host services load together through
 * `../routeViews/PromptsRouteView`, returning to Admin, its only entry point since IMP-296.
 * Keep this route thin: no direct `adminViewHost` import.
 */

import { lazyNamedRoute } from '@utils/lazyRoute';
import type { RouteRenderContext, RouteView } from './types';
import type { PromptsRouteViewProps } from '../routeViews/PromptsRouteView';

const PromptsRouteView = lazyNamedRoute<PromptsRouteViewProps>(
  () => import('../routeViews/PromptsRouteView'),
  'PromptsRouteView',
  'Prompts Directory'
);

export const promptsRoute = {
  id: 'prompts',
  label: 'Prompts Directory',
  render: (context: RouteRenderContext) => <PromptsRouteView context={context} />,
} as const satisfies RouteView;
