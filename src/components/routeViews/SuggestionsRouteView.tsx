/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Suggestions Backlog and its host services, loaded when the route opens.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The lazy half of `src/components/routes/suggestions.tsx`. Keeps `adminViewHost` off the boot route
 * and inside the hidden-stubbed Admin cluster.
 */

import { DevelopmentErrorBoundary } from '../DevelopmentErrorBoundary';
import { buildAdminSuggestionsServices } from '../../app/adminViewHost';
import { SuggestionsBacklogScreen } from '../SuggestionsBacklogScreen';
import type { RouteRenderContext } from '../routes/types';

/** Props the route hands over: the shell's own render context, unchanged. */
export interface SuggestionsRouteViewProps {
  readonly context: RouteRenderContext;
}

export function SuggestionsRouteView({ context }: SuggestionsRouteViewProps) {
  return (
    <DevelopmentErrorBoundary
      onExitToSettings={() => context.navigate('settings')}
      onExitToHome={() => context.navigate('home')}
    >
      <SuggestionsBacklogScreen
        onBackToAdmin={() => context.navigate('admin')}
        onOpenRecoveryBackups={
          context.openHubDoor ? () => context.openHubDoor?.('backup') : undefined
        }
        {...buildAdminSuggestionsServices()}
      />
    </DevelopmentErrorBoundary>
  );
}
