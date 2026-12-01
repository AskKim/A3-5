/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Judge's Notebook route (`judge`): show schedule, bids, contracts and travel expenses.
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
