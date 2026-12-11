/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Settings route: preferences, storage defense, sync and diagnostics.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The Settings route, part of `src/components/routes/`, where one module per route keeps screen work
 * out of the boot-locked `src/App.tsx`.
 *
 * The screen and its props builder are one lazy module (`../routeViews/SettingsRouteView`): importing
 * `buildSettingsScreenProps` here put an eager 5.7 KiB builder in the boot chunk for a screen this
 * route loads lazily, and the measured boot budget caught it (2026-12-11). Keep the route thin — it
 * owns the id, the label and the lazy handle, nothing else.
 */

import { lazyNamedRoute } from '../../utils/lazyRoute';
import type { RouteRenderContext, RouteView } from './types';
import type { SettingsRouteViewProps } from '../routeViews/SettingsRouteView';

const SettingsRouteView = lazyNamedRoute<SettingsRouteViewProps>(
  () => import('../routeViews/SettingsRouteView'),
  'SettingsRouteView',
  'Settings'
);

export const settingsRoute = {
  id: 'settings',
  label: 'Settings',
  render: (context: RouteRenderContext) => <SettingsRouteView context={context} />,
} as const satisfies RouteView;
