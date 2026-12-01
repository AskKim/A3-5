/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Client CRM route: buyer contacts, waitlist matching and reservations.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The lazy CRM screen and the props the shell hands it. Part of `src/components/routes/`, where one module per route keeps screen work out of the boot-locked `src/App.tsx`.
 */

import type { ComponentProps } from 'react';
import { lazyNamedRoute } from '../../utils/lazyRoute';
import type { RouteRenderContext, RouteView } from './types';

const ClientCrmScreen = lazyNamedRoute<
  ComponentProps<typeof import('../ClientCrmScreen')['ClientCrmScreen']>
>(() => import('../ClientCrmScreen'), 'ClientCrmScreen', 'Client CRM & Waitlist');

export const crmRoute = {
  id: 'crm',
  label: 'Client CRM & Waitlist',
  render: ({ store, snapshot, activeSpeciesData, navigate }: RouteRenderContext) => (
    <ClientCrmScreen
      activeData={activeSpeciesData}
      settings={snapshot.settings}
      onBackToHub={() => navigate('dashboard')}
      onOpenAnimal={(animalId) => {
        store.setSelectedAnimalId(animalId);
        navigate('herd');
      }}
      onOpenReports={() => navigate('reports')}
      onSaveClient={store.saveClientContact}
      onDeleteClient={store.deleteClientContact}
      onSaveWaitlistEntry={store.saveWaitlistEntry}
      onDeleteWaitlistEntry={store.deleteWaitlistEntry}
      onSaveReservation={store.saveAnimalReservation}
      onDeleteReservation={store.deleteAnimalReservation}
      onCompleteReservationSale={store.completeReservationSale}
      onCreateReminderTask={store.createCrmReminderTask}
    />
  ),
} as const satisfies RouteView;
