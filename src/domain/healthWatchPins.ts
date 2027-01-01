/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Stores short "Watch Closely" pins for animals so a keeper can follow a small
 * health concern for 3 or 7 days without adding a formal task. Pins stay until the keeper clears
 * them, even after the check-in date passes.
 * PART 2 — FOR AI / DEVELOPERS: Pure helper for WO-86. Zero DOM/React imports. The start day is
 * the keeper's local calendar day and day arithmetic uses UTC calendar dates on that day, and every
 * localStorage call sits inside try/catch so blocked storage or a full quota never crashes the
 * screen. Pins are species-scoped and capped at 50 active pins.
 */
import { localDateIsoFromDate } from '@engine/primitives/localDate';

export type HealthWatchDurationDays = 3 | 7;

export interface HealthWatchPin {
  animalId: string;
  species: string;
  reason: string;
  startedIso: string;
  checkInIso: string;
  durationDays: HealthWatchDurationDays;
}

export interface HealthWatchPinInput {
  animalId: string;
  reason: string;
  durationDays: HealthWatchDurationDays;
  /** Defaults to the current time. */
  startedIso?: string;
}

export interface HealthWatchMutationResult {
  pins: HealthWatchPin[];
  saved: boolean;
}

export const HEALTH_WATCH_STORAGE_KEY_PREFIX = 'pedigree.healthWatchPins.v1.';
export const HEALTH_WATCH_MAX_ACTIVE_PINS = 50;

type HealthWatchStorageLike = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})/;

function normalizeSpeciesKey(species: unknown): string {
  if (typeof species !== 'string') return 'default';
  const normalized = species.trim().toLowerCase().replace(/\s+/g, '_');
  return normalized || 'default';
}

export function getHealthWatchStorageKey(species: unknown): string {
  return `${HEALTH_WATCH_STORAGE_KEY_PREFIX}${normalizeSpeciesKey(species)}`;
}

function getDefaultStorage(): HealthWatchStorageLike | null {
  try {
    const g = globalThis as unknown as { localStorage?: HealthWatchStorageLike };
    return g.localStorage || null;
  } catch {
    // Storage access blocked (private mode or sandboxed frame); treat as unavailable.
    return null;
  }
}

function toStorage(storage?: HealthWatchStorageLike | null): HealthWatchStorageLike | null {
  if (storage === undefined) return getDefaultStorage();
  if (storage === null) return null;
  return typeof storage.getItem === 'function' && typeof storage.setItem === 'function'
    ? storage
    : null;
}

/** Reads a YYYY-MM-DD UTC calendar date from a date or timestamp string; null when invalid. */
function utcDatePart(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const match = ISO_DATE_RE.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return `${match[1]}-${match[2]}-${match[3]}`;
}

/** Adds whole days to a UTC calendar date and returns YYYY-MM-DD; returns '' on a bad date. */
export function addUtcDaysIso(dateOrIso: string, days: number): string {
  const part = utcDatePart(dateOrIso);
  if (!part || !Number.isFinite(days)) return '';
  const [year, month, day] = part.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + Math.trunc(days)));
  return date.toISOString().slice(0, 10);
}

/** True when today's UTC date is on or after the pin's check-in date. Never mutates the pin. */
export function isWatchCheckInDue(pin: Pick<HealthWatchPin, 'checkInIso'>, todayIso: string): boolean {
  const checkIn = utcDatePart(pin.checkInIso);
  const today = utcDatePart(todayIso);
  if (!checkIn || !today) return false;
  return today >= checkIn;
}

function coerceText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function sanitizePin(raw: unknown, fallbackSpecies: string): HealthWatchPin | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const record = raw as Record<string, unknown>;
  const animalId = coerceText(record.animalId);
  const startedIso = coerceText(record.startedIso);
  if (!animalId || !startedIso || Number.isNaN(Date.parse(startedIso))) return null;
  const durationDays = record.durationDays === 7 ? 7 : record.durationDays === 3 ? 3 : null;
  if (durationDays === null) return null;
  const checkInPart = utcDatePart(record.checkInIso);
  const computedCheckIn = addUtcDaysIso(localDateIsoFromDate(new Date(startedIso)), durationDays);
  const checkInIso = checkInPart || computedCheckIn;
  if (!checkInIso) return null;
  const reason = coerceText(record.reason) || 'Watch closely';
  const species = coerceText(record.species) || fallbackSpecies;
  return {
    animalId,
    species,
    reason,
    startedIso,
    checkInIso,
    durationDays,
  };
}

function sanitizeList(rawPins: readonly unknown[], fallbackSpecies: string): HealthWatchPin[] {
  const seen = new Set<string>();
  const out: HealthWatchPin[] = [];
  for (const item of rawPins) {
    const pin = sanitizePin(item, fallbackSpecies);
    if (!pin || seen.has(pin.animalId)) continue;
    seen.add(pin.animalId);
    out.push(pin);
    if (out.length >= HEALTH_WATCH_MAX_ACTIVE_PINS) break;
  }
  return out;
}

/** Loads the active watch pins for one species safely; returns [] on missing, corrupt or blocked storage. */
export function loadHealthWatchPins(
  species: unknown,
  storage?: HealthWatchStorageLike | null
): HealthWatchPin[] {
  const store = toStorage(storage);
  if (!store) return [];
  const fallbackSpecies = typeof species === 'string' && species.trim() ? species.trim() : 'default';
  try {
    const raw = store.getItem(getHealthWatchStorageKey(species));
    if (typeof raw !== 'string' || raw.trim() === '') return [];
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      // Corrupt JSON: fall back to an empty list instead of crashing the screen.
      return [];
    }
    if (!Array.isArray(parsed)) return [];
    return sanitizeList(parsed, fallbackSpecies);
  } catch {
    // Storage read blocked or failed: treat as no saved pins.
    return [];
  }
}

/** Persists one species' watch pins safely; returns false when storage is blocked or full. */
export function saveHealthWatchPins(
  species: unknown,
  pins: readonly HealthWatchPin[],
  storage?: HealthWatchStorageLike | null
): boolean {
  const store = toStorage(storage);
  if (!store) return false;
  const fallbackSpecies = typeof species === 'string' && species.trim() ? species.trim() : 'default';
  const clean = sanitizeList(pins, fallbackSpecies);
  try {
    store.setItem(getHealthWatchStorageKey(species), JSON.stringify(clean));
    return true;
  } catch {
    // Storage write failed (quota or private mode): report not saved, never throw.
    return false;
  }
}

/** Adds or updates one animal's pin, replacing any earlier watch on the same animal. */
export function upsertHealthWatchPin(
  species: unknown,
  input: HealthWatchPinInput,
  storage?: HealthWatchStorageLike | null,
  nowIso?: string
): HealthWatchMutationResult {
  const existing = loadHealthWatchPins(species, storage);
  const animalId = coerceText(input.animalId);
  const durationDays = input.durationDays === 7 ? 7 : input.durationDays === 3 ? 3 : null;
  const reason = coerceText(input.reason);
  if (!animalId || durationDays === null || !reason) {
    return { pins: existing, saved: false };
  }
  const existingIndex = existing.findIndex((pin) => pin.animalId === animalId);
  if (existingIndex === -1 && existing.length >= HEALTH_WATCH_MAX_ACTIVE_PINS) {
    return { pins: existing, saved: false };
  }
  const rawStarted = coerceText(nowIso ?? input.startedIso) || new Date().toISOString();
  const startedIso = Number.isNaN(Date.parse(rawStarted)) ? new Date().toISOString() : rawStarted;
  const checkInIso = addUtcDaysIso(localDateIsoFromDate(new Date(startedIso)), durationDays);
  if (!checkInIso) return { pins: existing, saved: false };
  const speciesLabel =
    typeof species === 'string' && species.trim() ? species.trim() : 'default';
  const pin: HealthWatchPin = {
    animalId,
    species: speciesLabel,
    reason,
    startedIso,
    checkInIso,
    durationDays,
  };
  const next = [...existing];
  if (existingIndex === -1) next.push(pin);
  else next[existingIndex] = pin;
  const saved = saveHealthWatchPins(species, next, storage);
  return { pins: saved ? next : existing, saved };
}

/** Removes one animal's pin (the keeper chose Better). */
export function removeHealthWatchPin(
  species: unknown,
  animalId: string,
  storage?: HealthWatchStorageLike | null
): HealthWatchMutationResult {
  const existing = loadHealthWatchPins(species, storage);
  const id = coerceText(animalId);
  if (!id) return { pins: existing, saved: false };
  const next = existing.filter((pin) => pin.animalId !== id);
  if (next.length === existing.length) return { pins: existing, saved: true };
  const saved = saveHealthWatchPins(species, next, storage);
  return { pins: saved ? next : existing, saved };
}

/** Extends one animal's pin by 3 more days from its current check-in date. */
export function extendHealthWatchPin(
  species: unknown,
  animalId: string,
  storage?: HealthWatchStorageLike | null
): HealthWatchMutationResult {
  const existing = loadHealthWatchPins(species, storage);
  const id = coerceText(animalId);
  const index = existing.findIndex((pin) => pin.animalId === id);
  if (index === -1) return { pins: existing, saved: true };
  const current = existing[index];
  const nextCheckIn = addUtcDaysIso(current.checkInIso, 3);
  if (!nextCheckIn) return { pins: existing, saved: false };
  const next = [...existing];
  next[index] = { ...current, checkInIso: nextCheckIn };
  const saved = saveHealthWatchPins(species, next, storage);
  return { pins: saved ? next : existing, saved };
}
