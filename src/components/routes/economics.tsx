/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Economics & 4-H Ledger route (`economics`): expenses, receipts, P&L and project books.
 */

import type { ComponentProps } from 'react';
import { lazyNamedRoute } from '../../utils/lazyRoute';
import type { RouteRenderContext, RouteView } from './types';

const EconomicsLedgerScreen = lazyNamedRoute<
  ComponentProps<typeof import('../EconomicsLedgerScreen')['EconomicsLedgerScreen']>
>(() => import('../EconomicsLedgerScreen'), 'EconomicsLedgerScreen', 'Economics & 4-H Ledger');

export const economicsRoute = {
  id: 'economics',
  label: 'Economics & 4-H Ledger',
  render: ({ store, snapshot, activeSpeciesData, navigate }: RouteRenderContext) => (
    <EconomicsLedgerScreen
      activeData={activeSpeciesData}
      settings={snapshot.settings}
      onBackToHub={() => navigate('dashboard')}
      onOpenAnimal={(animalId) => {
        store.setSelectedAnimalId(animalId);
        navigate('herd');
      }}
      onSaveLedgerEntry={store.saveLedgerEntry}
      onDeleteLedgerEntry={store.deleteLedgerEntry}
      onSaveProcessingLog={store.saveProcessingLog}
      onDeleteProcessingLog={store.deleteProcessingLog}
      onSaveYouthProjectBook={store.saveYouthProjectBook}
      onDeleteYouthProjectBook={store.deleteYouthProjectBook}
      onSaveMileageLog={store.saveMileageLog}
      onDeleteMileageLog={store.deleteMileageLog}
      onLoadFullReceiptPhoto={store.loadLedgerEntryReceiptPhotoDataUrl}
    />
  ),
} as const satisfies RouteView;
