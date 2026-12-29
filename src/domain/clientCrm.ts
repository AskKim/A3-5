/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Buyers, waitlists, reservations and sales agreements.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Facade re-exporting client CRM helpers from `clientCrm/`.
 */

export type { CrmFollowUpReminder, WaitlistMatchCandidate } from './clientCrm/shared';
export { formatClientKindLabel, formatPreferredContactLabel } from './clientCrm/shared';
export { evaluateReservationFinancials, buildSuggestedAgreementNumber } from './clientCrm/reservations';
export { evaluateCrmFollowUpReminders } from './clientCrm/reminders';
export { findWaitlistMatches } from './clientCrm/waitlist';
export { formatClientsCsv, formatWaitlistCsv, formatReservationsCsv } from './clientCrm/csv';
export { generateSalesAgreementHtml } from './clientCrm/agreement';
