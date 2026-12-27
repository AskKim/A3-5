/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Workflows screen and its host data, loaded when the route opens.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The lazy half of `src/components/routes/workflows.tsx`. Keeps `adminViewHost` off the boot route
 * and inside the hidden-stubbed Admin cluster.
 */

import { DevelopmentErrorBoundary } from '../DevelopmentErrorBoundary';
import { buildAdminWorkflowsData } from '../../app/adminViewHost';
import { AdminWorkflowsScreen } from '../AdminWorkflowsScreen';
import type { RouteRenderContext } from '../routes/types';

/** Props the route hands over: the shell's own render context, unchanged. */
export interface WorkflowsRouteViewProps {
  readonly context: RouteRenderContext;
}

export function WorkflowsRouteView({ context }: WorkflowsRouteViewProps) {
  return (
    <DevelopmentErrorBoundary
      onExitToSettings={() => context.navigate('settings')}
      onExitToHome={() => context.navigate('home')}
    >
      <AdminWorkflowsScreen
        onBackToAdmin={() => context.navigate('admin')}
        {...buildAdminWorkflowsData()}
      />
    </DevelopmentErrorBoundary>
  );
}
