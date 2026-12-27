/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Admin route: module ownership, prompts and backlog entry points.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The lazy admin screen and the props the shell hands it. Part of `src/components/routes/`, where one module per route keeps screen work out of the boot-locked `src/App.tsx`.
 */

import { type ComponentProps } from 'react';
import { CrashErrorBoundary } from '../CrashErrorBoundary';
import { DevelopmentErrorBoundary } from '../DevelopmentErrorBoundary';
import { lazyNamedRoute } from '@utils/lazyRoute';
import { getDiagnosticsPort } from '../../app/ports/diagnostics';
import type { RouteRenderContext, RouteView } from './types';

const AdminScreen = lazyNamedRoute<
  ComponentProps<typeof import('../AdminScreen')['AdminScreen']>
>(() => import('../AdminScreen'), 'AdminScreen', 'Admin');

export const adminRoute = {
  id: 'admin',
  label: 'Admin',
  render: ({ navigate, snapshot, store }: RouteRenderContext) => (
    <DevelopmentErrorBoundary
      onExitToSettings={() => navigate('settings')}
      onExitToHome={() => navigate('home')}
    >
      <AdminScreen
        onBackToSettings={() => navigate('settings')}
        onOpenPrompts={() => navigate('prompts')}
        onOpenSuggestions={() => navigate('suggestions')}
        onOpenModules={() => navigate('hider-helper')}
        onOpenWorkflows={() => navigate('workflows')}
        snapshot={snapshot}
        store={store}
        onOpenRoute={(route) => navigate(route as Parameters<typeof navigate>[0])}
        crashErrorBoundary={CrashErrorBoundary}
        getDiagnosticsPort={getDiagnosticsPort}
      />
    </DevelopmentErrorBoundary>
  ),
} as const satisfies RouteView;
