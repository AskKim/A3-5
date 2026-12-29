/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Exports clients, waitlist entries and reservations as CSV files.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * CSV formatters with shared escaping and labels for the CRM tables.
 */

import {
  Animal,
  AnimalReservation,
  ClientContact,
  formatCurrencyCents,
  WaitlistEntry,
  escapeCsvCell,
  UTF8_BOM,
  formatClientKindLabel,
  formatPreferredContactLabel,
} from './shared';
import { evaluateReservationFinancials } from './reservations';

export function formatClientsCsv(clients: readonly ClientContact[]): string {
  const headers = [
    'Client Name',
    'Ranch / Herd Name',
    'Client Type',
    'Preferred Contact',
    'Phone',
    'Email',
    'City / State',
    'Address',
    'Tags',
    'Notes',
  ];
  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const c of clients) {
    lines.push(
      [
        c.fullName,
        c.ranchOrHerdName,
        formatClientKindLabel(c.clientKind),
        formatPreferredContactLabel(c.preferredContact),
        c.phone,
        c.email,
        c.cityState,
        c.shippingAddress,
        (c.tags ?? []).join('; '),
        c.notes,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }
  return UTF8_BOM + lines.join('\r\n');
}

/**
 * Exports buyer waitlist entries for one species to UTF-8 BOM RFC-4180 CSV.
 */
export function formatWaitlistCsv(
  entries: readonly WaitlistEntry[],
  currencyCode = 'USD'
): string {
  const headers = [
    'Queue Rank',
    'Buyer Name',
    'Status',
    'Intent',
    'Desired Breed',
    'Desired Variety',
    'Preferred Sex',
    'Inquiry Date',
    'Follow-Up Date',
    'Requested By',
    'Max Budget',
    'Notes',
  ];
  const lines = [headers.map(escapeCsvCell).join(',')];
  const sorted = [...entries].sort(
    (a, b) => (a.priorityRank || 9999) - (b.priorityRank || 9999) || a.inquiryDateIso.localeCompare(b.inquiryDateIso)
  );
  for (const w of sorted) {
    lines.push(
      [
        w.priorityRank,
        w.clientName,
        w.status,
        w.intent,
        w.desiredBreed,
        w.desiredVariety,
        w.preferredSex,
        w.inquiryDateIso,
        w.followUpDateIso,
        w.requestedByDateIso,
        w.maxBudgetCents && w.maxBudgetCents > 0
          ? formatCurrencyCents(w.maxBudgetCents, currencyCode)
          : '',
        w.notes,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }
  return UTF8_BOM + lines.join('\r\n');
}

/**
 * Exports reservations & deposit tracking rows for one species to UTF-8 BOM RFC-4180 CSV.
 */
export function formatReservationsCsv(
  reservations: readonly AnimalReservation[],
  currencyCode = 'USD'
): string {
  const headers = [
    'Agreement #',
    'Buyer Name',
    'Animal / Litter Pick',
    'Status',
    'Reserved Date',
    'Total Price',
    'Deposit Required',
    'Amount Paid',
    'Balance Remaining',
    'Deposit Due Date',
    'Hold Expires Date',
    'Pickup Date',
    'Payment Method',
    'Notes',
  ];
  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const r of reservations) {
    const fin = evaluateReservationFinancials(r);
    lines.push(
      [
        r.agreementNumber,
        r.clientName,
        r.itemLabel,
        r.status,
        r.reservedDateIso,
        formatCurrencyCents(fin.totalPriceCents, currencyCode),
        formatCurrencyCents(fin.depositRequiredCents, currencyCode),
        formatCurrencyCents(fin.depositPaidCents, currencyCode),
        formatCurrencyCents(fin.balanceRemainingCents, currencyCode),
        r.depositDueDateIso,
        r.holdExpiresDateIso,
        r.pickupScheduledDateIso,
        r.paymentMethod,
        r.notes,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }
  return UTF8_BOM + lines.join('\r\n');
}

