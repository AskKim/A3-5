/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Hide Module Helper route: the module chart and the live switch list on one page.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The lazy Hide Module Helper page inside its `DevelopmentErrorBoundary`. Part of
 * `src/components/routes/`.
 *
 * The route id stays `modules` — it is the id the Admin door navigates to and the id the module
 * hider switches — while the label the shell shows is the page's own name. Both halves of module
 * hiding (the framework/content chart and the live switch list) are on this one page, so Admin
 * keeps a single door and this page keeps a single title.
 */

import type { ComponentProps } from 'react';
import { DevelopmentErrorBoundary } from '../DevelopmentErrorBoundary';
import { lazyNamedRoute } from '@utils/lazyRoute';
import { buildAdminHiderHelperProps } from '../../app/adminViewHost';
import type { RouteRenderContext, RouteView } from './types';

const HideModuleHelperPage = lazyNamedRoute<
  ComponentProps<typeof import('../HideModuleHelperPage')['HideModuleHelperPage']>
>(() => import('../HideModuleHelperPage'), 'HideModuleHelperPage', 'Hide Module Helper');

export const hiderHelperRoute = {
  id: 'hider-helper',
  label: 'Hide Module Helper',
  render: ({ navigate }: RouteRenderContext) => (
    <DevelopmentErrorBoundary
      onExitToSettings={() => navigate('settings')}
      onExitToHome={() => navigate('home')}
    >
      <HideModuleHelperPage
        onBackToAdmin={() => navigate('admin')}
        hiderHelper={buildAdminHiderHelperProps()}
      />
    </DevelopmentErrorBoundary>
  ),
} as const satisfies RouteView;
