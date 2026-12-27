/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Prompts Directory and its host services, loaded when the route opens.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The lazy half of `src/components/routes/prompts.tsx`. Keeps `adminViewHost` off the boot route
 * and inside the hidden-stubbed Admin cluster.
 */

import { DevelopmentErrorBoundary } from '../DevelopmentErrorBoundary';
import { buildAdminPromptsServices } from '../../app/adminViewHost';
import { PromptsDirectoryScreen } from '../PromptsDirectoryScreen';
import type { RouteRenderContext } from '../routes/types';

/** Props the route hands over: the shell's own render context, unchanged. */
export interface PromptsRouteViewProps {
  readonly context: RouteRenderContext;
}

export function PromptsRouteView({ context }: PromptsRouteViewProps) {
  return (
    <DevelopmentErrorBoundary
      onExitToSettings={() => context.navigate('settings')}
      onExitToHome={() => context.navigate('home')}
    >
      <PromptsDirectoryScreen
        onBackToAdmin={() => context.navigate('admin')}
        {...buildAdminPromptsServices()}
      />
    </DevelopmentErrorBoundary>
  );
}
