/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Personal Journal route (`journal`): date-organized notes with tags and ratings.
 */

import type { ComponentProps } from 'react';
import { lazyNamedRoute } from '../../utils/lazyRoute';
import type { RouteRenderContext, RouteView } from './types';

const JournalScreen = lazyNamedRoute<
  ComponentProps<typeof import('../JournalScreen')['JournalScreen']>
>(() => import('../JournalScreen'), 'JournalScreen', 'Personal Journal');

export const journalRoute = {
  id: 'journal',
  label: 'Personal Journal',
  render: ({ store, snapshot, activeSpeciesData, navigate }: RouteRenderContext) => (
    <JournalScreen
      activeData={activeSpeciesData}
      settings={snapshot.settings}
      onBackToHub={() => navigate('dashboard')}
      onOpenMemo={() => navigate('memo')}
      onOpenAnimal={(animalId) => {
        store.setSelectedAnimalId(animalId);
        navigate('herd');
      }}
      onSaveJournalEntry={store.saveJournalEntry}
      onDeleteJournalEntry={store.deleteJournalEntry}
    />
  ),
} as const satisfies RouteView;
