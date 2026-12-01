/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Economics & 4-H Ledger route.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The lazy economics screen and the props the shell hands it. Part of `src/components/routes/`, where one module per route keeps screen work out of the boot-locked `src/App.tsx`.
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
