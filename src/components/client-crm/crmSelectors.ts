/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: the CRM's search and filter rules, kept out of the screen so the panels stay readable.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure selectors for `src/components/ClientCrmScreen.tsx`: the client-id lookup, the reservable
 * animal and open-pairing lists, the three tab filters and the next queue rank. The screen keeps
 * the `useMemo` calls and their dependency lists; only the bodies live here.
 */

import type { AnimalReservation, ClientContact, ClientKind, WaitlistEntry } from '../../domain/models';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import { isAnimalInHerd } from '../../domain/models';
import { foldSearchText } from '../../domain/inputSanitization';
import type { ReservationFilter, WaitlistFilter } from './crmTypes';

export function buildClientMap(clients: ClientContact[]): Map<string, ClientContact> {
  return new Map(clients.map((c) => [c.id, c]));
}

export function buildAvailableAnimals(animals: ActiveSpeciesData['animals']) {
  return animals.filter((a) => isAnimalInHerd(a));
}

export function buildActiveBreedings(breedings: ActiveSpeciesData['breedings']) {
  return breedings.filter((b) => b.status !== 'Missed' && b.status !== 'Weaned');
}

export function filterReservations(
  reservations: AnimalReservation[],
  filter: ReservationFilter,
  queryLower: string,
  clientById: Map<string, ClientContact>
): AnimalReservation[] {
  return reservations.filter((res) => {
    if (filter === 'active') {
      if (res.status === 'Picked Up / Completed' || res.status === 'Cancelled') return false;
    } else if (filter === 'pending_deposit') {
      if (res.status !== 'Inquiry Hold' && res.status !== 'Pending Deposit') return false;
    } else if (filter === 'paid_ready') {
      if (
        res.status !== 'Deposit Paid' &&
        res.status !== 'Paid in Full' &&
        res.status !== 'Ready for Pickup'
      ) {
        return false;
      }
    } else if (filter === 'completed') {
      if (res.status !== 'Picked Up / Completed') return false;
    } else if (filter === 'cancelled') {
      if (res.status !== 'Cancelled') return false;
    }

    if (!queryLower) return true;
    const client = clientById.get(res.clientId);
    const haystack = foldSearchText(
      [
        res.agreementNumber,
        res.clientName,
        client?.fullName,
        client?.phone,
        client?.email,
        res.itemLabel,
        res.status,
        res.paymentMethod,
        res.notes,
      ]
        .filter(Boolean)
        .join(' ')
    );
    return haystack.includes(queryLower);
  });
}

export function filterWaitlist(
  entries: WaitlistEntry[],
  filter: WaitlistFilter,
  queryLower: string,
  clientById: Map<string, ClientContact>
): WaitlistEntry[] {
  return entries.filter((w) => {
    if (filter === 'active_matched') {
      if (w.status !== 'Active' && w.status !== 'Matched') return false;
    } else if (filter === 'deposited') {
      if (w.status !== 'Deposited') return false;
    } else if (filter === 'fulfilled') {
      if (w.status !== 'Fulfilled') return false;
    } else if (filter === 'paused_cancelled') {
      if (w.status !== 'Paused' && w.status !== 'Cancelled') return false;
    }

    if (!queryLower) return true;
    const client = clientById.get(w.clientId);
    const haystack = foldSearchText(
      [
        w.clientName,
        client?.fullName,
        client?.phone,
        client?.email,
        w.desiredBreed,
        w.desiredVariety,
        w.intent,
        w.status,
        w.notes,
      ]
        .filter(Boolean)
        .join(' ')
    );
    return haystack.includes(queryLower);
  });
}

export function filterClients(
  clients: ClientContact[],
  kind: 'all' | ClientKind,
  queryLower: string
): ClientContact[] {
  return clients.filter((c) => {
    if (kind !== 'all' && c.clientKind !== kind) return false;
    if (!queryLower) return true;
    const haystack = foldSearchText(
      [
        c.fullName,
        c.ranchOrHerdName,
        c.email,
        c.phone,
        c.cityState,
        ...(c.tags ?? []),
        c.notes,
      ]
        .filter(Boolean)
        .join(' ')
    );
    return haystack.includes(queryLower);
  });
}

export function nextWaitlistRank(entries: WaitlistEntry[]): string {
  let maxRank = 0;
  for (const w of entries) {
    if (w.priorityRank > maxRank) maxRank = w.priorityRank;
  }
  return String(maxRank + 1);
}
