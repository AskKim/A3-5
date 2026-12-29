/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Works out a reservation deposit, balance and suggested agreement number.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure reservation financial evaluation and agreement-number builder.
 */

import {
  AnimalReservation,
  ReservationStatus,
  ReservationFinancialEvaluation,
  TERMINAL_RESERVATION_STATUSES,
} from './shared';

export function evaluateReservationFinancials(
  reservation: Pick<
    AnimalReservation,
    'status' | 'totalPriceCents' | 'depositRequiredCents' | 'depositPaidCents'
  >
): ReservationFinancialEvaluation {
  const totalPriceCents = Math.max(0, Math.round(Number(reservation.totalPriceCents) || 0));
  const depositRequiredCents = Math.max(
    0,
    Math.round(Number(reservation.depositRequiredCents) || 0)
  );
  const depositPaidCents = Math.max(0, Math.round(Number(reservation.depositPaidCents) || 0));

  const depositRemainingCents = Math.max(0, depositRequiredCents - depositPaidCents);
  const balanceRemainingCents = Math.max(0, totalPriceCents - depositPaidCents);

  const depositCoveragePercent =
    depositRequiredCents > 0
      ? Math.min(100, Math.round((depositPaidCents / depositRequiredCents) * 100))
      : depositPaidCents > 0
        ? 100
        : 0;

  const totalPaidPercent =
    totalPriceCents > 0
      ? Math.min(100, Math.round((depositPaidCents / totalPriceCents) * 100))
      : depositPaidCents > 0
        ? 100
        : 0;

  const isDepositSatisfied =
    depositRequiredCents > 0 ? depositPaidCents >= depositRequiredCents : depositPaidCents > 0;
  const isPaidInFull = totalPriceCents > 0 && depositPaidCents >= totalPriceCents;

  let suggestedStatus: ReservationStatus = reservation.status;
  if (!TERMINAL_RESERVATION_STATUSES.has(reservation.status)) {
    if (isPaidInFull) {
      suggestedStatus =
        reservation.status === 'Ready for Pickup' ? 'Ready for Pickup' : 'Paid in Full';
    } else if (isDepositSatisfied && (reservation.status === 'Inquiry Hold' || reservation.status === 'Pending Deposit')) {
      suggestedStatus = 'Deposit Paid';
    } else if (depositRequiredCents > 0 && depositPaidCents < depositRequiredCents && reservation.status === 'Inquiry Hold') {
      suggestedStatus = 'Pending Deposit';
    }
  }

  return {
    totalPriceCents,
    depositRequiredCents,
    depositPaidCents,
    depositRemainingCents,
    balanceRemainingCents,
    depositCoveragePercent,
    totalPaidPercent,
    isDepositSatisfied,
    isPaidInFull,
    suggestedStatus,
  };
}

/**
 * Resolves the next sequential Sales Agreement number (`SA-0001`, `SA-0002`, ...) for a species.
 */

export function buildSuggestedAgreementNumber(
  existingReservations: readonly Pick<AnimalReservation, 'agreementNumber'>[],
  prefix = 'SA'
): string {
  let maxNum = 0;
  for (const res of existingReservations) {
    const raw = (res.agreementNumber || '').trim();
    const match = raw.match(/(\d+)\s*$/);
    if (match) {
      const parsed = Number(match[1]);
      if (Number.isFinite(parsed) && parsed > maxNum) {
        maxNum = parsed;
      }
    }
  }
  const cleanPrefix = (prefix || 'SA').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '') || 'SA';
  return `${cleanPrefix}-${String(maxNum + 1).padStart(4, '0')}`;
}

/**
 * Evaluates automated CRM follow-up reminders across buyer waitlists and reservations
 * using pure calendar date math (`YYYY-MM-DD`).
 */
