/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Client CRM route (`crm`): buyer contacts, waitlist matching and reservations.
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
