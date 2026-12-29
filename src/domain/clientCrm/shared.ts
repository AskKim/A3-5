/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared types, labels and helpers for the client CRM.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * CRM interfaces, active and terminal status sets, labels and re-exported shared helpers.
 */

import { AnimalWithdrawalEvaluation, calendarDaysBetweenOrNaN } from '../alerts';
import { escapeCsvCell, UTF8_BOM } from '../csvExport';
import { escapeSafeHtml, sanitizeSafeRasterImageDataUrl } from '../inputSanitization';
import {
  Animal,
  AnimalReservation,
  WorkspaceSettings,
  BreedingRecord,
  CLIENT_KINDS,
  ClientContact,
  ClientKind,
  formatCurrencyCents,
  formatReadableDate,
  formatSexForSpecies,
  isAnimalInHerd,
  isSameSpecies,
  normalizeCurrencyCode,
  PREFERRED_CONTACT_METHODS,
  PreferredContactMethod,
  ReservationStatus,
  SpeciesProfile,
  TaskCategory,
  TaskPriority,
  todayDateIso,
  WaitlistEntry,
} from '../models';

export * from '../alerts';
export * from '../csvExport';
export * from '../inputSanitization';
export * from '../models';

export interface ReservationFinancialEvaluation {
  totalPriceCents: number;
  depositRequiredCents: number;
  depositPaidCents: number;
  depositRemainingCents: number;
  balanceRemainingCents: number;
  depositCoveragePercent: number;
  totalPaidPercent: number;
  isDepositSatisfied: boolean;
  isPaidInFull: boolean;
  suggestedStatus: ReservationStatus;
}

export type CrmReminderKind =
  | 'deposit_overdue'
  | 'deposit_due_soon'
  | 'hold_expiring'
  | 'balance_due'
  | 'pickup_upcoming'
  | 'waitlist_follow_up';

export type CrmReminderUrgency = 'overdue' | 'due_soon' | 'upcoming';

export interface CrmFollowUpReminder {
  id: string;
  kind: CrmReminderKind;
  urgency: CrmReminderUrgency;
  entityType: 'reservation' | 'waitlist';
  entityId: string;
  clientId: string;
  clientName: string;
  title: string;
  detail: string;
  targetDateIso: string;
  daysDelta: number;
  linkedAnimalId?: string;
  linkedBreedingId?: string;
  suggestedTaskTitle: string;
  suggestedTaskCategory: TaskCategory;
  suggestedTaskPriority: TaskPriority;
}

export interface WaitlistMatchCandidate {
  kind: 'animal' | 'breeding';
  id: string;
  label: string;
  sublabel: string;
  score: number;
  reasons: string[];
}

export interface CrmDashboardSummary {
  totalClients: number;
  activeWaitlistCount: number;
  matchedWaitlistCount: number;
  activeReservationsCount: number;
  completedReservationsCount: number;
  reservedRevenueCents: number;
  collectedDepositsCents: number;
  outstandingDepositsCents: number;
  outstandingBalancesCents: number;
  reminders: CrmFollowUpReminder[];
  overdueReminderCount: number;
  dueSoonReminderCount: number;
}

export interface SalesAgreementHtmlInput {
  reservation: AnimalReservation;
  client?: ClientContact | null;
  animal?: Animal | null;
  breeding?: BreedingRecord | null;
  sire?: Animal | null;
  dam?: Animal | null;
  settings: WorkspaceSettings;
  speciesProfile?: SpeciesProfile | null;
  activeWithdrawal?: AnimalWithdrawalEvaluation | null;
  generatedDateIso?: string;
}

export const ACTIVE_WAITLIST_STATUSES = new Set<WaitlistEntry['status']>(['Active', 'Matched']);
export const TERMINAL_RESERVATION_STATUSES = new Set<ReservationStatus>([
  'Picked Up / Completed',
  'Cancelled',
]);

export function formatClientKindLabel(kind: ClientKind): string {
  return CLIENT_KINDS.find((k) => k.value === kind)?.label ?? 'Buyer';
}

export function formatPreferredContactLabel(method: PreferredContactMethod): string {
  return PREFERRED_CONTACT_METHODS.find((m) => m.value === method)?.label ?? 'SMS';
}