/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Lists follow-up and deposit reminders for buyers and reservations.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Evaluates CRM reminder rows and dashboard summary from clients, waitlists and reservations.
 */

import {
  AnimalReservation,
  ClientContact,
  formatCurrencyCents,
  normalizeCurrencyCode,
  todayDateIso,
  WaitlistEntry,
  calendarDaysBetweenOrNaN,
  CrmFollowUpReminder,
  CrmReminderKind,
  CrmReminderUrgency,
  CrmDashboardSummary,
  ACTIVE_WAITLIST_STATUSES,
} from './shared';
import { evaluateReservationFinancials } from './reservations';

export function evaluateCrmFollowUpReminders(params: {
  clients: readonly ClientContact[];
  waitlistEntries: readonly WaitlistEntry[];
  reservations: readonly AnimalReservation[];
  currencyCode?: string;
  todayIso?: string;
  depositLeadDays?: number;
  holdLeadDays?: number;
  pickupLeadDays?: number;
  waitlistLeadDays?: number;
}): CrmDashboardSummary {
  const todayIso = params.todayIso || todayDateIso();
  const currencyCode = normalizeCurrencyCode(params.currencyCode, 'USD');
  const depositLeadDays = params.depositLeadDays ?? 3;
  const holdLeadDays = params.holdLeadDays ?? 2;
  const pickupLeadDays = params.pickupLeadDays ?? 5;
  const waitlistLeadDays = params.waitlistLeadDays ?? 3;

  const clientById = new Map<string, ClientContact>();
  for (const c of params.clients) {
    clientById.set(c.id, c);
  }

  const resolveBuyerName = (clientId: string, fallbackName: string): string => {
    const found = clientById.get(clientId);
    if (found?.fullName?.trim()) return found.fullName.trim();
    return fallbackName?.trim() || 'Buyer';
  };

  const reminders: CrmFollowUpReminder[] = [];
  let reservedRevenueCents = 0;
  let collectedDepositsCents = 0;
  let outstandingDepositsCents = 0;
  let outstandingBalancesCents = 0;
  let activeReservationsCount = 0;
  let completedReservationsCount = 0;

  for (const res of params.reservations) {
    if (res.status === 'Cancelled') continue;
    const fin = evaluateReservationFinancials(res);
    const buyerName = resolveBuyerName(res.clientId, res.clientName);
    const itemDesc = res.itemLabel?.trim() || res.agreementNumber || 'Reserved stock';

    if (res.status === 'Picked Up / Completed') {
      completedReservationsCount += 1;
      reservedRevenueCents += Math.max(fin.totalPriceCents, fin.depositPaidCents);
      collectedDepositsCents += fin.depositPaidCents;
      continue;
    }

    activeReservationsCount += 1;
    reservedRevenueCents += fin.totalPriceCents;
    collectedDepositsCents += fin.depositPaidCents;
    outstandingDepositsCents += fin.depositRemainingCents;
    outstandingBalancesCents += fin.balanceRemainingCents;

    // 1. Deposit due / overdue reminder
    if (fin.depositRemainingCents > 0 && res.depositDueDateIso) {
      const delta = calendarDaysBetweenOrNaN(todayIso, res.depositDueDateIso);
      if (Number.isFinite(delta) && delta <= depositLeadDays) {
        const isOverdue = delta < 0;
        const kind: CrmReminderKind = isOverdue ? 'deposit_overdue' : 'deposit_due_soon';
        const urgency: CrmReminderUrgency = isOverdue
          ? 'overdue'
          : delta === 0
            ? 'due_soon'
            : 'upcoming';
        const formattedAmt = formatCurrencyCents(fin.depositRemainingCents, currencyCode);
        reminders.push({
          id: `rem-${kind}-${res.id}-${res.depositDueDateIso}`,
          kind,
          urgency,
          entityType: 'reservation',
          entityId: res.id,
          clientId: res.clientId,
          clientName: buyerName,
          title: isOverdue
            ? `Overdue Deposit (${Math.abs(delta)}d) — ${buyerName}`
            : delta === 0
              ? `Deposit Due Today — ${buyerName}`
              : `Deposit Due in ${delta}d — ${buyerName}`,
          detail: `${formattedAmt} deposit remaining on ${itemDesc} (${res.agreementNumber || 'Reservation'}).`,
          targetDateIso: res.depositDueDateIso,
          daysDelta: delta,
          linkedAnimalId: res.animalId,
          linkedBreedingId: res.breedingId,
          suggestedTaskTitle: `Follow up with ${buyerName}: ${formattedAmt} deposit for ${itemDesc}`,
          suggestedTaskCategory: 'Other',
          suggestedTaskPriority: isOverdue || delta === 0 ? 'High' : 'Normal',
        });
      }
    }

    // 2. Inquiry hold expiration reminder (when deposit isn't yet satisfied)
    if (!fin.isDepositSatisfied && res.holdExpiresDateIso) {
      const delta = calendarDaysBetweenOrNaN(todayIso, res.holdExpiresDateIso);
      if (Number.isFinite(delta) && delta <= holdLeadDays) {
        const urgency: CrmReminderUrgency =
          delta < 0 ? 'overdue' : delta === 0 ? 'due_soon' : 'upcoming';
        reminders.push({
          id: `rem-hold_expiring-${res.id}-${res.holdExpiresDateIso}`,
          kind: 'hold_expiring',
          urgency,
          entityType: 'reservation',
          entityId: res.id,
          clientId: res.clientId,
          clientName: buyerName,
          title:
            delta < 0
              ? `Hold Expired (${Math.abs(delta)}d ago) — ${buyerName}`
              : delta === 0
                ? `Hold Expires Today — ${buyerName}`
                : `Hold Expires in ${delta}d — ${buyerName}`,
          detail: `Confirm deposit or release temporary hold on ${itemDesc}.`,
          targetDateIso: res.holdExpiresDateIso,
          daysDelta: delta,
          linkedAnimalId: res.animalId,
          linkedBreedingId: res.breedingId,
          suggestedTaskTitle: `Confirm hold or release ${itemDesc} (${buyerName})`,
          suggestedTaskCategory: 'Other',
          suggestedTaskPriority: delta <= 0 ? 'High' : 'Normal',
        });
      }
    }

    // 3. Balance due reminder
    if (fin.balanceRemainingCents > 0 && res.balanceReminderDateIso) {
      const delta = calendarDaysBetweenOrNaN(todayIso, res.balanceReminderDateIso);
      if (Number.isFinite(delta) && delta <= depositLeadDays) {
        const urgency: CrmReminderUrgency =
          delta < 0 ? 'overdue' : delta === 0 ? 'due_soon' : 'upcoming';
        const balFmt = formatCurrencyCents(fin.balanceRemainingCents, currencyCode);
        reminders.push({
          id: `rem-balance_due-${res.id}-${res.balanceReminderDateIso}`,
          kind: 'balance_due',
          urgency,
          entityType: 'reservation',
          entityId: res.id,
          clientId: res.clientId,
          clientName: buyerName,
          title:
            delta < 0
              ? `Balance Follow-Up Overdue (${Math.abs(delta)}d) — ${buyerName}`
              : delta === 0
                ? `Balance Due Today — ${buyerName}`
                : `Balance Due in ${delta}d — ${buyerName}`,
          detail: `${balFmt} remaining balance on ${itemDesc}.`,
          targetDateIso: res.balanceReminderDateIso,
          daysDelta: delta,
          linkedAnimalId: res.animalId,
          linkedBreedingId: res.breedingId,
          suggestedTaskTitle: `Collect ${balFmt} balance from ${buyerName} (${itemDesc})`,
          suggestedTaskCategory: 'Other',
          suggestedTaskPriority: delta <= 0 ? 'High' : 'Normal',
        });
      }
    }

    // 4. Scheduled pickup / delivery reminder
    if (res.pickupScheduledDateIso) {
      const delta = calendarDaysBetweenOrNaN(todayIso, res.pickupScheduledDateIso);
      if (Number.isFinite(delta) && delta <= pickupLeadDays) {
        const urgency: CrmReminderUrgency =
          delta < 0 ? 'overdue' : delta <= 1 ? 'due_soon' : 'upcoming';
        reminders.push({
          id: `rem-pickup_upcoming-${res.id}-${res.pickupScheduledDateIso}`,
          kind: 'pickup_upcoming',
          urgency,
          entityType: 'reservation',
          entityId: res.id,
          clientId: res.clientId,
          clientName: buyerName,
          title:
            delta < 0
              ? `Missed Pickup (${Math.abs(delta)}d) — ${buyerName}`
              : delta === 0
                ? `Pickup Scheduled Today — ${buyerName}`
                : `Pickup in ${delta}d — ${buyerName}`,
          detail: `${itemDesc} (${res.status})${fin.balanceRemainingCents > 0 ? ` — ${formatCurrencyCents(fin.balanceRemainingCents, currencyCode)} balance at handoff` : ' — Paid in full'}.`,
          targetDateIso: res.pickupScheduledDateIso,
          daysDelta: delta,
          linkedAnimalId: res.animalId,
          linkedBreedingId: res.breedingId,
          suggestedTaskTitle: `Prepare ${itemDesc} handoff & sales agreement for ${buyerName}`,
          suggestedTaskCategory: 'Other',
          suggestedTaskPriority: delta <= 1 ? 'High' : 'Normal',
        });
      }
    }
  }

  let activeWaitlistCount = 0;
  let matchedWaitlistCount = 0;
  for (const w of params.waitlistEntries) {
    if (ACTIVE_WAITLIST_STATUSES.has(w.status)) {
      activeWaitlistCount += 1;
    }
    if (w.status === 'Matched') {
      matchedWaitlistCount += 1;
    }
    if (!ACTIVE_WAITLIST_STATUSES.has(w.status)) continue;
    if (w.followUpDateIso) {
      const delta = calendarDaysBetweenOrNaN(todayIso, w.followUpDateIso);
      if (Number.isFinite(delta) && delta <= waitlistLeadDays) {
        const buyerName = resolveBuyerName(w.clientId, w.clientName);
        const urgency: CrmReminderUrgency =
          delta < 0 ? 'overdue' : delta === 0 ? 'due_soon' : 'upcoming';
        const wishDesc =
          [w.desiredBreed, w.desiredVariety, w.preferredSex !== 'Any' ? w.preferredSex : '']
            .filter(Boolean)
            .join(' · ') || w.intent;
        reminders.push({
          id: `rem-waitlist_follow_up-${w.id}-${w.followUpDateIso}`,
          kind: 'waitlist_follow_up',
          urgency,
          entityType: 'waitlist',
          entityId: w.id,
          clientId: w.clientId,
          clientName: buyerName,
          title:
            delta < 0
              ? `Waitlist Follow-Up Overdue (${Math.abs(delta)}d) — ${buyerName}`
              : delta === 0
                ? `Waitlist Follow-Up Today — ${buyerName}`
                : `Waitlist Follow-Up in ${delta}d — ${buyerName}`,
          detail: `Queue #${w.priorityRank || 1} (${w.status}) seeking ${wishDesc}.`,
          targetDateIso: w.followUpDateIso,
          daysDelta: delta,
          linkedBreedingId: w.preferredBreedingId,
          suggestedTaskTitle: `Contact waitlist buyer ${buyerName} re: ${wishDesc}`,
          suggestedTaskCategory: 'Other',
          suggestedTaskPriority: delta < 0 ? 'High' : 'Normal',
        });
      }
    }
  }

  const urgencyWeight = (u: CrmReminderUrgency): number =>
    u === 'overdue' ? 0 : u === 'due_soon' ? 1 : 2;
  reminders.sort(
    (a, b) =>
      urgencyWeight(a.urgency) - urgencyWeight(b.urgency) ||
      a.daysDelta - b.daysDelta ||
      a.targetDateIso.localeCompare(b.targetDateIso)
  );

  return {
    totalClients: params.clients.length,
    activeWaitlistCount,
    matchedWaitlistCount,
    activeReservationsCount,
    completedReservationsCount,
    reservedRevenueCents,
    collectedDepositsCents,
    outstandingDepositsCents,
    outstandingBalancesCents,
    reminders,
    overdueReminderCount: reminders.filter((r) => r.urgency === 'overdue').length,
    dueSoonReminderCount: reminders.filter((r) => r.urgency === 'due_soon').length,
  };
}

/**
 * Matches an active waitlist request against unreserved live animals and planned/active breedings
 * within the same species.
 */
