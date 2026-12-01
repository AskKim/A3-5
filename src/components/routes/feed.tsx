/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Feed Ledger route (`feed`): feed purchases, lot tags and biosecurity purge.
 */

import type { ComponentProps } from 'react';
import { lazyNamedRoute } from '../../utils/lazyRoute';
import type { RouteRenderContext, RouteView } from './types';

const FeedLedgerScreen = lazyNamedRoute<
  ComponentProps<typeof import('../FeedLedgerScreen')['FeedLedgerScreen']>
>(() => import('../FeedLedgerScreen'), 'FeedLedgerScreen', 'Feed Ledger');

export const feedRoute = {
  id: 'feed',
  label: 'Feed Ledger',
  render: ({ store, snapshot, activeSpeciesData, navigate }: RouteRenderContext) => (
    <FeedLedgerScreen
      snapshot={snapshot}
      activeData={activeSpeciesData}
      settings={snapshot.settings}
      onBackToHub={() => navigate('dashboard')}
      onOpenAnimal={(animalId) => {
        store.setSelectedAnimalId(animalId);
        navigate('herd');
      }}
      onSaveFeedBatch={store.saveFeedBatch}
      onDeleteFeedBatch={store.deleteFeedBatch}
      onLogFeedAllocation={store.logFeedAllocation}
      onDeleteFeedAllocation={store.deleteFeedAllocation}
      onRunBiosecurityPurge={store.runFeedTagBiosecurityAutoPurge}
      onUpdateSettings={(patch, options) => {
        void store.updateSettings(patch, options);
      }}
      onLoadFullTagPhoto={store.loadFeedBatchTagPhotoDataUrl}
    />
  ),
} as const satisfies RouteView;
