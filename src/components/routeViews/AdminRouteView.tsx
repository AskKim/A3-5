/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Admin screen and its host data, loaded together when Admin opens.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The lazy half of `src/components/routes/admin.tsx`. Keeping the Admin props builders here, behind
 * the route's `lazyNamedRoute` handle, keeps `adminViewHost` and admin-only app data out of the
 * boot closure and lets the hidden-build omission stub drop the whole Admin cluster.
 */

import { CrashErrorBoundary } from '../CrashErrorBoundary';
import { DevelopmentErrorBoundary } from '../DevelopmentErrorBoundary';
import { getDiagnosticsPort } from '../../app/ports/diagnostics';
import { buildAdminPluginProps } from '../../app/adminViewHost';
import { AdminScreen } from '../AdminScreen';
import type { RouteRenderContext } from '../routes/types';

/** Props the route hands over: the shell's own render context, unchanged. */
export interface AdminRouteViewProps {
  readonly context: RouteRenderContext;
}

export function AdminRouteView({ context }: AdminRouteViewProps) {
  return (
    <DevelopmentErrorBoundary
      onExitToSettings={() => context.navigate('settings')}
      onExitToHome={() => context.navigate('home')}
    >
      <AdminScreen
        onBackToSettings={() => context.navigate('settings')}
        onOpenPrompts={() => context.navigate('prompts')}
        onOpenSuggestions={() => context.navigate('suggestions')}
        onOpenModules={() => context.navigate('hider-helper')}
        onOpenWorkflows={() => context.navigate('workflows')}
        snapshot={context.snapshot}
        store={context.store}
        onOpenRoute={(route) =>
          context.navigate(route as Parameters<typeof context.navigate>[0])
        }
        crashErrorBoundary={CrashErrorBoundary}
        getDiagnosticsPort={getDiagnosticsPort}
        {...buildAdminPluginProps()}
      />
    </DevelopmentErrorBoundary>
  );
}
