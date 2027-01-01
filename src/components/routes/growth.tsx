/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Growth & Survival Lab route: comparative weight curves and litter survival charts.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The lazy Growth & Survival Lab screen and the props the shell hands it. Part of
 * `src/components/routes/`, where one module per route keeps screen work out of `src/App.tsx`.
 */

import type { ComponentProps } from 'react';
import { isAppRouteEnabled } from '@app/ModuleHider';
import { lazyNamedRoute } from '@utils/lazyRoute';
import type { RouteRenderContext, RouteView } from './types';

const GrowthAndSurvivalScreen = lazyNamedRoute<
  ComponentProps<typeof import('../GrowthAndSurvivalScreen')['GrowthAndSurvivalScreen']>
>(() => import('../GrowthAndSurvivalScreen'), 'GrowthAndSurvivalScreen', 'Growth & Survival Lab');

export const growthRoute = {
  id: 'growth',
  label: 'Growth & Survival Lab',
  render: ({ store, snapshot, activeSpeciesData, navigate }: RouteRenderContext) => (
    <GrowthAndSurvivalScreen
      activeData={activeSpeciesData}
      settings={snapshot.settings}
      preselectedAnimalIds={store.preselectedGrowthAnimalIds}
      onConsumePreselectedAnimalIds={() => store.setPreselectedGrowthAnimalIds(null)}
      onSaveTargetWeightCurve={store.updateSpeciesTargetWeightCurve}
      onBackToBreeding={() => navigate('breeding')}
      onGoToHerd={isAppRouteEnabled('herd') ? () => navigate('herd') : undefined}
    />
  ),
} as const satisfies RouteView;
