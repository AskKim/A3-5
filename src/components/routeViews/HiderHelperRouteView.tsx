/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Hide Module Helper page and its host data, loaded when the route opens.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The lazy half of `src/components/routes/hider-helper.tsx`. Keeps `adminViewHost` off the boot
 * route and inside the hidden-stubbed Admin cluster.
 */

import { DevelopmentErrorBoundary } from '../DevelopmentErrorBoundary';
import { buildAdminHiderHelperProps } from '../../app/adminViewHost';
import { HideModuleHelperPage } from '../HideModuleHelperPage';
import type { RouteRenderContext } from '../routes/types';

/** Props the route hands over: the shell's own render context, unchanged. */
export interface HiderHelperRouteViewProps {
  readonly context: RouteRenderContext;
}

export function HiderHelperRouteView({ context }: HiderHelperRouteViewProps) {
  return (
    <DevelopmentErrorBoundary
      onExitToSettings={() => context.navigate('settings')}
      onExitToHome={() => context.navigate('home')}
    >
      <HideModuleHelperPage
        onBackToAdmin={() => context.navigate('admin')}
        hiderHelper={buildAdminHiderHelperProps()}
      />
    </DevelopmentErrorBoundary>
  );
}
