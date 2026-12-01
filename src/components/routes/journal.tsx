/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Personal Journal route: date-organized notes with tags and ratings.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The lazy journal screen and the props the shell hands it. Part of `src/components/routes/`, where one module per route keeps screen work out of the boot-locked `src/App.tsx`.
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
