/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Judge's Notebook route: show schedule, bids and expenses.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The lazy judge screen and the props the shell hands it. Part of `src/components/routes/`, where one module per route keeps screen work out of the boot-locked `src/App.tsx`.
 */

import type { ComponentProps } from 'react';
import { lazyNamedRoute } from '../../utils/lazyRoute';
import type { RouteRenderContext, RouteView } from './types';

const JudgeNotebookScreen = lazyNamedRoute<
  ComponentProps<typeof import('../JudgeNotebookScreen')['JudgeNotebookScreen']>
>(() => import('../JudgeNotebookScreen'), 'JudgeNotebookScreen', "The Judge's Notebook");

export const judgeRoute = {
  id: 'judge',
  label: "Judge's Notebook",
  render: ({ store, snapshot, activeSpeciesData, navigate }: RouteRenderContext) => (
    <JudgeNotebookScreen
      activeData={activeSpeciesData}
      settings={snapshot.settings}
      onBackToHub={() => navigate('dashboard')}
      onUpdateSettings={(patch, options) => {
        void store.updateSettings(patch, options);
      }}
      onOpenEconomics={() => navigate('economics')}
      onSaveJudgeClub={store.saveJudgeClub}
      onDeleteJudgeClub={store.deleteJudgeClub}
      onSaveJudgeAssignment={store.saveJudgeAssignment}
      onDeleteJudgeAssignment={store.deleteJudgeAssignment}
      onSaveJudgeExpense={store.saveJudgeExpense}
      onDeleteJudgeExpense={store.deleteJudgeExpense}
    />
  ),
} as const satisfies RouteView;
