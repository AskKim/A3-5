/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The one wording for a withdrawal hold's clear date. When the clear date
 * is missing, the keeper never sees a blank or a date that looks cleared: it says
 * "Missing clear date — HOLD", the same as the withdrawal hold poster.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * T1-02 (FIX-079, FIX-084, FIX-144, FIX-151). Pure TypeScript, zero DOM/React imports. The
 * label never invents a withdrawal interval or a sanction code.
 */

import { formatReadableDate } from './models';

export const WITHDRAWAL_HOLD_MISSING_CLEAR_DATE_LABEL = 'Missing clear date — HOLD';

/**
 * Formats a hold's clear date for any screen. A blank or whitespace-only date returns the
 * missing-date warning; a real date returns `Hold until <readable date>`.
 */
export function formatWithdrawalHoldLabel(clearDateIso?: string | null): string {
  const raw = typeof clearDateIso === 'string' ? clearDateIso.trim() : '';
  if (!raw) return WITHDRAWAL_HOLD_MISSING_CLEAR_DATE_LABEL;
  return `Hold until ${formatReadableDate(raw)}`;
}
