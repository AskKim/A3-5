/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Suggestions Backlog route, reached from Admin.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The lazy backlog screen and its host services load together through
 * `../routeViews/SuggestionsRouteView`. Keep this route thin: no direct `adminViewHost` import.
 */

import { lazyNamedRoute } from '@utils/lazyRoute';
import type { RouteRenderContext, RouteView } from './types';
import type { SuggestionsRouteViewProps } from '../routeViews/SuggestionsRouteView';

const SuggestionsRouteView = lazyNamedRoute<SuggestionsRouteViewProps>(
  () => import('../routeViews/SuggestionsRouteView'),
  'SuggestionsRouteView',
  'Suggestion Backlog'
);

export const suggestionsRoute = {
  id: 'suggestions',
  label: 'Suggestion Backlog',
  render: (context: RouteRenderContext) => <SuggestionsRouteView context={context} />,
} as const satisfies RouteView;
