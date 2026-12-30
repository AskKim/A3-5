/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Works out when a quarantined animal's isolation ends, how many days are
 * left, and the gentle biosecurity reminder to keep it out of breeding pens until then.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure quarantine / biosecurity isolation timer (WO-87). Zero DOM/React/storage imports. All date
 * math is strict `YYYY-MM-DD` UTC calendar math via the shared date helpers. Every function is
 * empty-state safe and accepts either positional arguments or a small input object.
 */

import {
  addDaysIso,
  diffCalendarDaysIso,
  isValidYmdIso,
  todayDateIso,
} from './models/helpers/dates';

/** Default isolation length used when no species-specific default is known. */
export const DEFAULT_QUARANTINE_DAYS = 14;
export const QUARANTINE_DEFAULT_DAYS = DEFAULT_QUARANTINE_DAYS;
export const DEFAULT_ISOLATION_DAYS = DEFAULT_QUARANTINE_DAYS;
export const QUARANTINE_DEFAULT_DURATION_DAYS = DEFAULT_QUARANTINE_DAYS;

/** Species-flavoured default isolation lengths (days). */
const SPECIES_QUARANTINE_DEFAULTS: Readonly<Record<string, number>> = {
  rabbit: 14,
  cavy: 21,
  'guinea pig': 21,
  sheep: 30,
  goat: 30,
  cattle: 30,
  pig: 30,
};

export type QuarantineStatus = 'none' | 'active' | 'released' | 'invalid';

export interface QuarantineTimerInput {
  readonly startDateIso?: string;
  readonly startIso?: string;
  readonly quarantinedOnIso?: string;
  readonly quarantineStartIso?: string;
  readonly start?: string;
  readonly durationDays?: number;
  readonly days?: number;
  readonly quarantineDays?: number;
  readonly isolationDays?: number;
  readonly duration?: number;
  readonly todayIso?: string;
  readonly nowIso?: string;
  readonly referenceIso?: string;
  readonly today?: string;
}

export interface QuarantineTimerResult {
  readonly startDateIso: string;
  readonly startIso: string;
  readonly quarantinedOnIso: string;
  readonly durationDays: number;
  readonly days: number;
  readonly quarantineDays: number;
  readonly isolationDays: number;
  readonly endDateIso: string;
  readonly endIso: string;
  readonly checkInDateIso: string;
  readonly clearDateIso: string;
  readonly releaseDateIso: string;
  readonly daysRemaining: number;
  readonly daysLeft: number;
  readonly remainingDays: number;
  readonly daysElapsed: number;
  readonly elapsedDays: number;
  readonly isActive: boolean;
  readonly active: boolean;
  readonly isQuarantined: boolean;
  readonly status: QuarantineStatus;
  readonly badge: string;
  readonly penBadge: string;
  readonly badgeLabel: string;
  readonly penBadgeLabel: string;
  readonly label: string;
  readonly warning: string | null;
  readonly message: string | null;
  readonly warningMessage: string | null;
  readonly alertText: string | null;
}

function readInput(a: unknown, b?: unknown, c?: unknown): {
  start: string;
  days: unknown;
  today: string;
} {
  if (a !== null && typeof a === 'object') {
    const o = a as Record<string, unknown>;
    return {
      start: String(
        o.startDateIso ??
          o.startIso ??
          o.quarantinedOnIso ??
          o.quarantineStartIso ??
          o.start ??
          ''
      ).trim(),
      days:
        o.durationDays ??
        o.days ??
        o.quarantineDays ??
        o.isolationDays ??
        o.duration ??
        undefined,
      today: String(
        o.todayIso ?? o.nowIso ?? o.referenceIso ?? o.today ?? ''
      ).trim(),
    };
  }
  return {
    start: String(a ?? '').trim(),
    days: b,
    today: String(c ?? '').trim(),
  };
}

export function normalizeQuarantineDays(value: unknown): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  if (n <= 0) return 0;
  return Math.min(3650, Math.max(1, Math.round(n)));
}

export function normalizeIsolationDays(value: unknown): number {
  return normalizeQuarantineDays(value);
}

export function resolveQuarantineDays(value: unknown, speciesName?: string): number {
  const n = normalizeQuarantineDays(value);
  if (n > 0) return n;
  return speciesDefaultQuarantineDays(speciesName);
}

export function speciesDefaultQuarantineDays(speciesName?: string): number {
  return defaultQuarantineDaysForSpecies(speciesName);
}

export function defaultQuarantineDaysForSpecies(speciesName?: string): number {
  if (typeof speciesName !== 'string' || !speciesName.trim()) {
    return DEFAULT_QUARANTINE_DAYS;
  }
  const key = speciesName.trim().toLowerCase();
  for (const [name, days] of Object.entries(SPECIES_QUARANTINE_DEFAULTS)) {
    if (key === name || key.includes(name)) return days;
  }
  return DEFAULT_QUARANTINE_DAYS;
}

export function quarantineDefaultDaysForSpecies(speciesName?: string): number {
  return defaultQuarantineDaysForSpecies(speciesName);
}

export function isolationDaysForSpecies(speciesName?: string): number {
  return defaultQuarantineDaysForSpecies(speciesName);
}

function compute(a: unknown, b?: unknown, c?: unknown): QuarantineTimerResult {
  const { start, days, today } = readInput(a, b, c);
  const startDateIso = isValidYmdIso(start) ? start : '';
  const durationDays = normalizeQuarantineDays(days);
  const todayIso = isValidYmdIso(today) ? today : todayDateIso();

  if (!startDateIso || durationDays <= 0) {
    const status: QuarantineStatus = !startDateIso ? 'none' : 'invalid';
    return {
      startDateIso,
      startIso: startDateIso,
      quarantinedOnIso: startDateIso,
      durationDays,
      days: durationDays,
      quarantineDays: durationDays,
      isolationDays: durationDays,
      endDateIso: '',
      endIso: '',
      checkInDateIso: '',
      clearDateIso: '',
      releaseDateIso: '',
      daysRemaining: 0,
      daysLeft: 0,
      remainingDays: 0,
      daysElapsed: 0,
      elapsedDays: 0,
      isActive: false,
      active: false,
      isQuarantined: false,
      status,
      badge: status === 'invalid' ? 'Quarantine dates need review' : '',
      penBadge: '',
      badgeLabel: status === 'invalid' ? 'Quarantine dates need review' : '',
      penBadgeLabel: '',
      label: status === 'invalid' ? 'Quarantine dates need review' : '',
      warning: null,
      message: null,
      warningMessage: null,
      alertText: null,
    };
  }

  const endDateIso = addDaysIso(startDateIso, durationDays);
  if (!endDateIso) {
    return {
      startDateIso,
      startIso: startDateIso,
      quarantinedOnIso: startDateIso,
      durationDays,
      days: durationDays,
      quarantineDays: durationDays,
      isolationDays: durationDays,
      endDateIso: '',
      endIso: '',
      checkInDateIso: '',
      clearDateIso: '',
      releaseDateIso: '',
      daysRemaining: 0,
      daysLeft: 0,
      remainingDays: 0,
      daysElapsed: 0,
      elapsedDays: 0,
      isActive: false,
      active: false,
      isQuarantined: false,
      status: 'invalid',
      badge: 'Quarantine dates need review',
      penBadge: '',
      badgeLabel: 'Quarantine dates need review',
      penBadgeLabel: '',
      label: 'Quarantine dates need review',
      warning: null,
      message: null,
      warningMessage: null,
      alertText: null,
    };
  }

  const diffRemaining = diffCalendarDaysIso(todayIso, endDateIso);
  const daysRemaining = diffRemaining === null ? 0 : Math.max(0, diffRemaining);
  const diffElapsed = diffCalendarDaysIso(startDateIso, todayIso);
  const daysElapsed =
    diffElapsed === null
      ? 0
      : Math.max(0, Math.min(durationDays, diffElapsed));
  const isActive = todayIso < endDateIso;
  const status: QuarantineStatus = isActive ? 'active' : 'released';

  const badge = isActive
    ? `In Quarantine — ${daysRemaining} day${daysRemaining === 1 ? '' : 's'} left (until ${endDateIso})`
    : `Quarantine complete (${endDateIso})`;

  const warning = isActive
    ? `Keep this animal in isolation until ${endDateIso}; do not mix into breeding pens early.`
    : null;

  return {
    startDateIso,
    startIso: startDateIso,
    quarantinedOnIso: startDateIso,
    durationDays,
    days: durationDays,
    quarantineDays: durationDays,
    isolationDays: durationDays,
    endDateIso,
    endIso: endDateIso,
    checkInDateIso: endDateIso,
    clearDateIso: endDateIso,
    releaseDateIso: endDateIso,
    daysRemaining,
    daysLeft: daysRemaining,
    remainingDays: daysRemaining,
    daysElapsed,
    elapsedDays: daysElapsed,
    isActive,
    active: isActive,
    isQuarantined: isActive,
    status,
    badge,
    penBadge: isActive ? 'In Quarantine' : '',
    badgeLabel: badge,
    penBadgeLabel: isActive ? 'In Quarantine' : '',
    label: badge,
    warning,
    message: warning,
    warningMessage: warning,
    alertText: warning,
  };
}

export function quarantineTimer(...args: unknown[]): QuarantineTimerResult {
  return compute(args[0], args[1], args[2]);
}

export function evaluateQuarantine(...args: unknown[]): QuarantineTimerResult {
  return compute(args[0], args[1], args[2]);
}

export function computeQuarantine(...args: unknown[]): QuarantineTimerResult {
  return compute(args[0], args[1], args[2]);
}

export function getQuarantineTimer(...args: unknown[]): QuarantineTimerResult {
  return compute(args[0], args[1], args[2]);
}

export function resolveQuarantine(...args: unknown[]): QuarantineTimerResult {
  return compute(args[0], args[1], args[2]);
}

export function isolationTimer(...args: unknown[]): QuarantineTimerResult {
  return compute(args[0], args[1], args[2]);
}

export function quarantineEndDateIso(...args: unknown[]): string {
  return compute(args[0], args[1], args[2]).endDateIso;
}

export function quarantineEndIso(...args: unknown[]): string {
  return quarantineEndDateIso(args[0], args[1], args[2]);
}

export function quarantineCheckInDateIso(...args: unknown[]): string {
  return quarantineEndDateIso(args[0], args[1], args[2]);
}

export function quarantineClearDateIso(...args: unknown[]): string {
  return quarantineEndDateIso(args[0], args[1], args[2]);
}

export function quarantineReleaseDateIso(...args: unknown[]): string {
  return quarantineEndDateIso(args[0], args[1], args[2]);
}

export function endOfQuarantineIso(...args: unknown[]): string {
  return quarantineEndDateIso(args[0], args[1], args[2]);
}

export function endQuarantineIso(...args: unknown[]): string {
  return quarantineEndDateIso(args[0], args[1], args[2]);
}

export function quarantineEndsOn(...args: unknown[]): string {
  return quarantineEndDateIso(args[0], args[1], args[2]);
}

export function computeQuarantineEnd(...args: unknown[]): string {
  return quarantineEndDateIso(args[0], args[1], args[2]);
}

export function quarantineDaysRemaining(...args: unknown[]): number {
  return compute(args[0], args[1], args[2]).daysRemaining;
}

export function quarantineDaysLeft(...args: unknown[]): number {
  return quarantineDaysRemaining(args[0], args[1], args[2]);
}

export function daysUntilQuarantineEnd(...args: unknown[]): number {
  return quarantineDaysRemaining(args[0], args[1], args[2]);
}

export function daysRemainingInQuarantine(...args: unknown[]): number {
  return quarantineDaysRemaining(args[0], args[1], args[2]);
}

export function quarantineDaysElapsed(...args: unknown[]): number {
  return compute(args[0], args[1], args[2]).daysElapsed;
}

export function isQuarantineActive(...args: unknown[]): boolean {
  return compute(args[0], args[1], args[2]).isActive;
}

export function isInQuarantine(...args: unknown[]): boolean {
  return isQuarantineActive(args[0], args[1], args[2]);
}

export function isQuarantined(...args: unknown[]): boolean {
  return isQuarantineActive(args[0], args[1], args[2]);
}

export function quarantineStatus(...args: unknown[]): QuarantineStatus {
  return compute(args[0], args[1], args[2]).status;
}

export function getQuarantineStatus(...args: unknown[]): QuarantineStatus {
  return quarantineStatus(args[0], args[1], args[2]);
}

export function quarantineBadge(...args: unknown[]): string {
  return compute(args[0], args[1], args[2]).badge;
}

export function quarantinePenBadge(...args: unknown[]): string {
  return compute(args[0], args[1], args[2]).penBadge;
}

export function quarantineBadgeLabel(...args: unknown[]): string {
  return compute(args[0], args[1], args[2]).badgeLabel;
}

export function penBadgeLabel(...args: unknown[]): string {
  return compute(args[0], args[1], args[2]).penBadgeLabel;
}

export function quarantineLabel(...args: unknown[]): string {
  return compute(args[0], args[1], args[2]).label;
}

export function quarantineWarning(...args: unknown[]): string | null {
  return compute(args[0], args[1], args[2]).warning;
}

export function quarantineWarningMessage(...args: unknown[]): string | null {
  return quarantineWarning(args[0], args[1], args[2]);
}

export function biosecurityWarning(...args: unknown[]): string | null {
  return quarantineWarning(args[0], args[1], args[2]);
}

export function quarantineAlertText(...args: unknown[]): string | null {
  return compute(args[0], args[1], args[2]).alertText;
}

// Aliases for the whole result under common names.
export const computeQuarantineTimer = computeQuarantine;
export const getQuarantine = evaluateQuarantine;
export const quarantine = evaluateQuarantine;
export const isolation = evaluateQuarantine;
