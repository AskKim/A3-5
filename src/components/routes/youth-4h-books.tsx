/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The 4-H Project Books route, its own menu entry instead of a tab in Economics.
 * PART 2 — FOR AI / DEVELOPERS: A part of `src/components/routes/`, one module per route so the
 * hidden-omission build plugin can read each route id from its own file and stub a hidden screen.
 */

import type { ComponentProps } from 'react';
import { lazyNamedRoute } from '@utils/lazyRoute';
import type { RouteRenderContext, RouteView } from './types';

const YouthProjectBooksScreen = lazyNamedRoute<
  ComponentProps<typeof import('../YouthProjectBooksScreen')['YouthProjectBooksScreen']>
>(() => import('../YouthProjectBooksScreen'), 'YouthProjectBooksScreen', '4-H Project Books');

export const youth4hBooksRoute = {
  id: 'youth-4h-books',
  label: '4-H Project Books',
  render: ({ store, snapshot, activeSpeciesData, navigate }: RouteRenderContext) => (
    <YouthProjectBooksScreen
      activeData={activeSpeciesData}
      settings={snapshot.settings}
      onBackToHub={() => navigate('dashboard')}
      onSaveYouthProjectBook={store.saveYouthProjectBook}
      onDeleteYouthProjectBook={store.deleteYouthProjectBook}
    />
  ),
} as const satisfies RouteView;
