/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Saved Favorite Trips (feed mill, vet, fairgrounds, show hall) with
 * pre-filled origin, destination, round-trip miles and vehicle, plus a 1-tap "Log Mileage for
 * This Show" jump from a show entry into the Mileage & Tax panel.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure helper for WO-96. Zero DOM/React imports. All storage access goes through an optional
 * adapter (falling back to a guarded localStorage lookup when present). Updating a saved
 * favorite trip template never touches already logged mileage entries — presets and logs are
 * stored under separate keys and this module never writes to mileage storage.
 */

import { defaultStorage } from './models';
import {
  DEFAULT_IRS_MILEAGE_RATE_CENTS,
  generateUuid,
  MileageLog,
  MileageTripPurpose,
  normalizeMileageTripPurpose,
  ShowEvent,
  todayDateIso,
  YMD_DATE,
} from './models';
import { addDaysIso, diffCalendarDaysIso, isValidYmdIso } from './models';

export const FAVORITE_TRIP_STORAGE_KEY_PREFIX = 'pedigree.favoriteTrip.v1.';
export const FAVORITE_TRIPS_STORAGE_KEY_PREFIX = FAVORITE_TRIP_STORAGE_KEY_PREFIX;
export const MAX_FAVORITE_TRIPS = 50;
export const FAVORITE_TRIP_CAP = MAX_FAVORITE_TRIPS;

export interface FavoriteTripStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

export interface FavoriteTrip {
  id: string;
  label: string;
  name?: string;
  origin: string;
  destination: string;
  miles: number;
  roundTripMiles?: number;
  roundTrip?: boolean;
  vehicleLabel: string;
  vehicle?: string;
  purpose?: MileageTripPurpose;
  rateCentsPerMile?: number;
  taxDeductible?: boolean;
  notes?: string;
  linkedShowId?: string;
  _rev?: number;
  createdAt?: string;
  updatedAt?: string;
}

function safeStr(v: unknown): string {
  return typeof v === 'string' ? v.trim() : v == null ? '' : String(v).trim();
}

function coerceMiles(value: unknown): number | null {
  if (value === undefined || value === null || value === '') return 0;
  let n: number;
  if (typeof value === 'number') n = value;
  else if (typeof value === 'string') {
    const t = value.trim();
    if (t === '') return 0;
    n = Number(t);
  } else return null;
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 10) / 10;
}

function coerceRate(value: unknown): number | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  const n = typeof value === 'number' ? value : Number(String(value).trim());
  if (!Number.isFinite(n) || n < 0) return undefined;
  return Math.round(n);
}

function toStorage(storage?: FavoriteTripStorageLike | null): FavoriteTripStorageLike | null {
  if (storage === undefined) return defaultStorage() as FavoriteTripStorageLike | null;
  if (storage === null) return null;
  return storage;
}

function normalizeSpeciesKey(species: unknown): string {
  if (typeof species !== 'string') return 'default';
  const normalized = species.trim().toLowerCase().replace(/\s+/g, '_');
  return normalized || 'default';
}

export function getFavoriteTripStorageKey(species: unknown): string {
  return `${FAVORITE_TRIP_STORAGE_KEY_PREFIX}${normalizeSpeciesKey(species)}`;
}

export const getFavoriteTripsStorageKey = getFavoriteTripStorageKey;
export const getFavoriteTripKey = getFavoriteTripStorageKey;

function generateId(): string {
  try {
    const c = (globalThis as unknown as { crypto?: { randomUUID?: () => string } }).crypto;
    if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  } catch {
    // fall through
  }
  return `favorite-trip-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function sanitizeFavoriteTrip(raw: unknown, allowGenerateId = true): FavoriteTrip | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const miles = coerceMiles(r.miles ?? r.roundTripMiles ?? r.round_trip_miles);
  if (miles === null) return null;
  const idRaw = safeStr(r.id);
  const id = idRaw || (allowGenerateId ? generateId() : '');
  if (!id) return null;
  const labelRaw = safeStr(r.label ?? r.name ?? r.title);
  const origin = safeStr(r.origin);
  const destination = safeStr(r.destination);
  const vehicleLabel = safeStr(r.vehicleLabel ?? r.vehicle ?? r.vehicleName);
  const label = labelRaw || (destination || origin ? `${origin || 'Origin'} → ${destination || 'Destination'}` : 'Favorite Trip');
  const purpose =
    typeof r.purpose === 'string'
      ? normalizeMileageTripPurpose(r.purpose)
      : 'Show Travel';
  const roundTrip =
    typeof r.roundTrip === 'boolean'
      ? r.roundTrip
      : typeof r.round_trip === 'boolean'
      ? (r.round_trip as boolean)
      : true;
  const trip: FavoriteTrip = {
    id,
    label,
    name: label,
    origin,
    destination,
    miles,
    roundTripMiles: miles,
    roundTrip,
    vehicleLabel,
    vehicle: vehicleLabel,
    purpose,
    rateCentsPerMile: coerceRate(r.rateCentsPerMile ?? r.rate),
    taxDeductible: typeof r.taxDeductible === 'boolean' ? r.taxDeductible : true,
    notes: typeof r.notes === 'string' ? r.notes : r.notes == null ? '' : String(r.notes),
    linkedShowId: safeStr(r.linkedShowId ?? r.linkedShow) || undefined,
    _rev: typeof r._rev === 'number' ? r._rev : undefined,
    createdAt: typeof r.createdAt === 'string' ? r.createdAt : undefined,
    updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : undefined,
  };
  return trip;
}

export function normalizeFavoriteTrip(raw: unknown, allowGenerateId = true): FavoriteTrip | null {
  return sanitizeFavoriteTrip(raw, allowGenerateId);
}

function loadArray(species: unknown, storage?: FavoriteTripStorageLike | null): FavoriteTrip[] {
  const st = toStorage(storage);
  if (!st) return [];
  const key = getFavoriteTripStorageKey(species);
  try {
    const raw = st.getItem(key);
    if (typeof raw !== 'string' || raw.trim() === '') return [];
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      // corrupt JSON; fall back to empty list
      return [];
    }
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const out: FavoriteTrip[] = [];
    for (const item of parsed) {
      const trip = sanitizeFavoriteTrip(item, true);
      if (!trip) continue;
      if (seen.has(trip.id)) continue;
      seen.add(trip.id);
      out.push(trip);
      if (out.length >= MAX_FAVORITE_TRIPS) break;
    }
    return out;
  } catch {
    // storage read failed; fall back to empty list
    return [];
  }
}

function persist(species: unknown, trips: FavoriteTrip[], storage?: FavoriteTripStorageLike | null): boolean {
  const st = toStorage(storage);
  if (!st) return false;
  const key = getFavoriteTripStorageKey(species);
  try {
    st.setItem(key, JSON.stringify(trips.slice(0, MAX_FAVORITE_TRIPS)));
    return true;
  } catch {
    // storage write failed; report not saved
    return false;
  }
}

export function loadFavoriteTrips(species: unknown = 'default', storage?: FavoriteTripStorageLike | null): FavoriteTrip[] {
  if (species && typeof species === 'object' && typeof (species as FavoriteTripStorageLike).getItem === 'function') {
    return loadArray('default', species as FavoriteTripStorageLike);
  }
  return loadArray(species, storage);
}

export const loadFavoriteTrip = loadFavoriteTrips;
export const getFavoriteTrips = loadFavoriteTrips;
export const getFavoriteTrip = loadFavoriteTrips;
export const readFavoriteTrips = loadFavoriteTrips;

export function saveFavoriteTrip(...args: unknown[]): boolean {
  let species: unknown = 'default';
  let trip: unknown = null;
  let storage: FavoriteTripStorageLike | null | undefined;
  const first = args[0];
  const second = args[1];
  const third = args[2];
  if (typeof first === 'string') {
    species = first;
    if (second && typeof second === 'object' && (second as FavoriteTripStorageLike).getItem && !('origin' in (second as object)) && !('destination' in (second as object)) && !('miles' in (second as object)) && !('label' in (second as object)) && !('id' in (second as object))) {
      // (species, storage) with no trip
      storage = second as FavoriteTripStorageLike;
      return false;
    }
    trip = second;
    if (third && typeof third === 'object') storage = third as FavoriteTripStorageLike;
    else if (second && typeof second === 'object' && (second as FavoriteTripStorageLike).getItem && trip && typeof trip === 'object' && (trip as FavoriteTripStorageLike).getItem) {
      // adjust
    }
  } else if (first && typeof first === 'object') {
    const obj = first as Record<string, unknown>;
    const isStorage = typeof (first as FavoriteTripStorageLike).getItem === 'function';
    const isTrip = 'origin' in obj || 'destination' in obj || 'miles' in obj || 'label' in obj || 'name' in obj || 'id' in obj;
    if (isStorage && second && typeof second === 'object') {
      storage = first as FavoriteTripStorageLike;
      const o2 = second as Record<string, unknown>;
      if ('origin' in o2 || 'destination' in o2 || 'miles' in o2 || 'label' in o2 || 'name' in o2 || 'id' in o2) {
        trip = second;
      }
    } else if (isTrip) {
      trip = first;
      if (second && typeof second === 'object' && (second as FavoriteTripStorageLike).getItem) {
        storage = second as FavoriteTripStorageLike;
      } else if (third && typeof third === 'object') {
        storage = third as FavoriteTripStorageLike;
      }
    } else if (isStorage) {
      storage = first as FavoriteTripStorageLike;
      trip = second;
      if (third && typeof third === 'object') storage = third as FavoriteTripStorageLike;
    }
  }
  if (!trip || typeof trip !== 'object' || Array.isArray(trip)) return false;
  const normalized = sanitizeFavoriteTrip(trip, true);
  if (!normalized) return false;
  const st = toStorage(storage);
  const existing = loadArray(species, st);
  const idx = existing.findIndex((p) => p.id === normalized.id);
  if (idx === -1 && existing.length >= MAX_FAVORITE_TRIPS) return false;
  const next = [...existing];
  if (idx === -1) next.push(normalized);
  else next[idx] = normalized;
  return persist(species, next, st);
}

export const upsertFavoriteTrip = saveFavoriteTrip;
export const addFavoriteTrip = saveFavoriteTrip;
export const createFavoriteTrip = saveFavoriteTrip;

export function deleteFavoriteTrip(...args: unknown[]): boolean {
  let species: unknown = 'default';
  let id: string | null = null;
  let storage: FavoriteTripStorageLike | null | undefined;
  const first = args[0];
  const second = args[1];
  const third = args[2];
  if (typeof first === 'string') {
    if (typeof second === 'string') {
      species = first;
      id = second;
      if (third && typeof third === 'object') storage = third as FavoriteTripStorageLike;
    } else if (second && typeof second === 'object' && (second as FavoriteTripStorageLike).getItem) {
      // (id, storage) with default species
      id = first;
      species = 'default';
      storage = second as FavoriteTripStorageLike;
    } else {
      return false;
    }
  } else {
    return false;
  }
  if (!id) return false;
  const st = toStorage(storage);
  const existing = loadArray(species, st);
  const next = existing.filter((p) => p.id !== id);
  return persist(species, next, st);
}

export const removeFavoriteTrip = deleteFavoriteTrip;
export const deleteFavoriteTripById = deleteFavoriteTrip;

export function clearFavoriteTrips(species: unknown = 'default', storage?: FavoriteTripStorageLike | null): boolean {
  if (species && typeof species === 'object' && typeof (species as FavoriteTripStorageLike).getItem === 'function') {
    return persist('default', [], species as FavoriteTripStorageLike);
  }
  return persist(species, [], storage);
}

export const resetFavoriteTrips = clearFavoriteTrips;

// Date helpers (pure UTC YYYY-MM-DD)
export function isValidFavoriteTripDate(value: unknown): boolean {
  return typeof value === 'string' && YMD_DATE.test(value.trim());
}

export const isValidYmd = isValidFavoriteTripDate;
export const isYmdDate = isValidFavoriteTripDate;

export function normalizeYmd(value: unknown): string {
  if (typeof value !== 'string') return '';
  const t = value.trim();
  return YMD_DATE.test(t) ? t : '';
}

export function addDaysYmd(iso: unknown, days: unknown): string | null {
  if (typeof iso !== 'string' || !YMD_DATE.test(iso.trim())) return null;
  const n = typeof days === 'number' ? days : Number(days);
  if (!Number.isFinite(n)) return null;
  try {
    return addDaysIso(iso.trim(), Math.trunc(n));
  } catch {
    // invalid date math input
    return null;
  }
}

export function diffDaysYmd(a: unknown, b: unknown): number | null {
  if (typeof a !== 'string' || typeof b !== 'string') return null;
  if (!YMD_DATE.test(a.trim()) || !YMD_DATE.test(b.trim())) return null;
  try {
    return diffCalendarDaysIso(a.trim(), b.trim());
  } catch {
    // invalid date math input
    return null;
  }
}

// Show -> mileage jump
export function buildMileageDraftFromShow(show: ShowEvent | null | undefined, options?: {
  species?: string;
  origin?: string;
  vehicleLabel?: string;
  rateCentsPerMile?: number;
  todayIso?: string;
}): Partial<MileageLog> {
  const s = (show && typeof show === 'object' ? show : {}) as Partial<ShowEvent>;
  const showId = safeStr(s.id);
  const showName = safeStr(s.name);
  const species = safeStr(s.species) || safeStr(options?.species) || 'Rabbit';
  const location = safeStr(s.location);
  const eventDate = isValidYmdIso(s.eventDateIso) ? String(s.eventDateIso).trim() : (options?.todayIso && isValidYmdIso(options.todayIso) ? String(options.todayIso).trim() : todayDateIso());
  const origin = safeStr(options?.origin);
  const destination = location || showName || 'Show';
  return {
    id: generateUuid(),
    species,
    dateIso: eventDate,
    purpose: 'Show Travel',
    origin,
    destination,
    roundTrip: true,
    miles: 0,
    rateCentsPerMile: options?.rateCentsPerMile ?? DEFAULT_IRS_MILEAGE_RATE_CENTS,
    taxDeductible: true,
    notes: showName ? `Show: ${showName}` : '',
    ...(showId ? { linkedShowId: showId } : {}),
    vehicleLabel: safeStr(options?.vehicleLabel),
  };
}

export const logMileageForShow = buildMileageDraftFromShow;
export const showToMileageDraft = buildMileageDraftFromShow;
export const buildMileageLogFromShow = buildMileageDraftFromShow;
export const createMileageDraftFromShow = buildMileageDraftFromShow;
export const mileageDraftFromShow = buildMileageDraftFromShow;

// Favorite trip -> mileage draft
export function favoriteTripToMileageDraft(trip: unknown, options?: {
  species?: string;
  dateIso?: string;
  linkedShowId?: string;
}): Partial<MileageLog> {
  const t = sanitizeFavoriteTrip(trip, true);
  const base: Partial<MileageLog> = t
    ? {
        id: generateUuid(),
        species: safeStr(options?.species) || 'Rabbit',
        dateIso: (options?.dateIso && isValidYmdIso(options.dateIso)) ? String(options.dateIso).trim() : todayDateIso(),
        purpose: t.purpose || 'Show Travel',
        origin: t.origin,
        destination: t.destination,
        roundTrip: t.roundTrip !== false,
        miles: t.miles,
        rateCentsPerMile: t.rateCentsPerMile ?? DEFAULT_IRS_MILEAGE_RATE_CENTS,
        taxDeductible: t.taxDeductible !== false,
        notes: t.notes || '',
        vehicleLabel: t.vehicleLabel,
        ...(t.linkedShowId ? { linkedShowId: t.linkedShowId } : {}),
      }
    : {
        id: generateUuid(),
        species: safeStr(options?.species) || 'Rabbit',
        dateIso: todayDateIso(),
        purpose: 'Show Travel',
        origin: '',
        destination: '',
        roundTrip: true,
        miles: 0,
        rateCentsPerMile: DEFAULT_IRS_MILEAGE_RATE_CENTS,
        taxDeductible: true,
        notes: '',
      };
  if (options?.linkedShowId) base.linkedShowId = options.linkedShowId;
  if (options?.dateIso && isValidYmdIso(options.dateIso)) base.dateIso = String(options.dateIso).trim();
  return base;
}

export const favoriteTripToMileageLog = favoriteTripToMileageDraft;
export const applyFavoriteTrip = favoriteTripToMileageDraft;
export const favoriteTripToLog = favoriteTripToMileageDraft;
export const tripToMileageDraft = favoriteTripToMileageDraft;
export const tripToMileageLog = favoriteTripToMileageDraft;

// Empty-state safe list helpers
export function safeFavoriteTrips(value: unknown): FavoriteTrip[] {
  if (!Array.isArray(value)) return [];
  const out: FavoriteTrip[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    const t = sanitizeFavoriteTrip(item, true);
    if (!t) continue;
    if (seen.has(t.id)) continue;
    seen.add(t.id);
    out.push(t);
    if (out.length >= MAX_FAVORITE_TRIPS) break;
  }
  return out;
}

export const coerceFavoriteTrips = safeFavoriteTrips;
export const normalizeFavoriteTrips = safeFavoriteTrips;

// Aliases for naming variants used elsewhere
export type FavoriteTripPreset = FavoriteTrip;
export type SavedTrip = FavoriteTrip;
export type SavedFavoriteTrip = FavoriteTrip;
export type TripPreset = FavoriteTrip;
export type FavoriteTripRecord = FavoriteTrip;
