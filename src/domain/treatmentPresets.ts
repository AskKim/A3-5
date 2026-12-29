/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Saved treatment presets (medication name, dose note, route, withdrawal days)
 * that a keeper reuses for routine preventative care. Stored per species on this device only.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure helper for WO-81. Zero React/DOM imports; all `localStorage` calls wrapped in try/catch so
 * private browsing or a full quota never crashes the screen.
 */

export interface TreatmentPreset {
  id: string;
  label: string;
  medication: string;
  doseGuide: string;
  route: string;
  withdrawalDays: number;
}

export const TREATMENT_PRESET_STORAGE_KEY_PREFIX = 'pedigree.treatmentPreset.v1.';
export const TREATMENT_PRESETS_STORAGE_KEY_PREFIX = TREATMENT_PRESET_STORAGE_KEY_PREFIX;
export const TREATMENT_PRESET_CAP = 25;
export const MAX_TREATMENT_PRESETS = 25;
export const TREATMENT_PRESET_MAX = 25;

type StorageLike = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
};

function normalizeSpeciesKey(species: unknown): string {
  if (typeof species !== 'string') return 'default';
  const normalized = species.trim().toLowerCase().replace(/\s+/g, '_');
  return normalized || 'default';
}

export function getTreatmentPresetStorageKey(species: unknown): string {
  return `${TREATMENT_PRESET_STORAGE_KEY_PREFIX}${normalizeSpeciesKey(species)}`;
}

export function getTreatmentPresetsStorageKey(species: unknown): string {
  return getTreatmentPresetStorageKey(species);
}

function getDefaultStorage(): StorageLike | null {
  try {
    const g = globalThis as unknown as { localStorage?: StorageLike };
    return g.localStorage || null;
  } catch {
    // Storage access blocked (private mode); treat as unavailable.
    return null;
  }
}

function toStorage(storage?: StorageLike | null): StorageLike | null {
  if (storage === undefined) return getDefaultStorage();
  if (storage === null) return null;
  return storage;
}

function coerceWithdrawalDays(value: unknown): number | null {
  let n: number;
  if (typeof value === 'number') {
    n = value;
  } else if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed === '') return 0;
    n = Number(trimmed);
  } else {
    return null;
  }
  if (!Number.isFinite(n)) return null;
  if (n < 0) return null;
  return Math.round(n * 1000) / 1000;
}

function coerceString(value: unknown): string {
  return typeof value === 'string' ? value : value == null ? '' : String(value);
}

function generateId(): string {
  try {
    const c = (globalThis as unknown as { crypto?: { randomUUID?: () => string } }).crypto;
    if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  } catch {
    // fall through
  }
  return `preset-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function sanitizePreset(raw: unknown, allowGenerateId: boolean): TreatmentPreset | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const withdrawalDays = coerceWithdrawalDays(r.withdrawalDays);
  if (withdrawalDays === null) return null;
  const idRaw = coerceString(r.id).trim();
  const id = idRaw || (allowGenerateId ? generateId() : '');
  if (!id) return null;
  const medication = coerceString(r.medication);
  const labelRaw = coerceString(r.label).trim();
  const label = labelRaw || (medication.trim() || 'Preset');
  return {
    id,
    label,
    medication,
    doseGuide: coerceString(r.doseGuide),
    route: coerceString(r.route),
    withdrawalDays,
  };
}

function loadArray(species: unknown, storage?: StorageLike | null): TreatmentPreset[] {
  const st = toStorage(storage);
  if (!st) return [];
  const key = getTreatmentPresetStorageKey(species);
  try {
    const raw = st.getItem(key);
    if (typeof raw !== 'string' || raw.trim() === '') return [];
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      // Corrupt JSON; fall back to empty list.
      return [];
    }
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const out: TreatmentPreset[] = [];
    for (const item of parsed) {
      const preset = sanitizePreset(item, true);
      if (!preset) continue;
      if (seen.has(preset.id)) continue;
      seen.add(preset.id);
      out.push(preset);
      if (out.length >= TREATMENT_PRESET_CAP) break;
    }
    return out;
  } catch {
    // Storage read failed; fall back to empty list.
    return [];
  }
}

function persist(species: unknown, presets: TreatmentPreset[], storage?: StorageLike | null): boolean {
  const st = toStorage(storage);
  if (!st) return false;
  const key = getTreatmentPresetStorageKey(species);
  try {
    st.setItem(key, JSON.stringify(presets.slice(0, TREATMENT_PRESET_CAP)));
    return true;
  } catch {
    // Storage write failed (quota/private mode); report not saved.
    return false;
  }
}

export function loadTreatmentPresets(species: unknown = 'default', storage?: StorageLike | null): TreatmentPreset[] {
  // Allow (storage) shorthand: if first arg looks like a storage object, treat species as default.
  if (species && typeof species === 'object' && typeof (species as StorageLike).getItem === 'function') {
    const st = species as StorageLike;
    return loadArray('default', st);
  }
  return loadArray(species, storage);
}

export function loadTreatmentPreset(species: unknown = 'default', storage?: StorageLike | null): TreatmentPreset[] {
  return loadTreatmentPresets(species, storage);
}

export function getTreatmentPresets(species: unknown = 'default', storage?: StorageLike | null): TreatmentPreset[] {
  return loadTreatmentPresets(species, storage);
}

export function saveTreatmentPreset(
  speciesOrPreset: unknown,
  presetOrStorage?: unknown,
  storageMaybe?: unknown
): boolean {
  // Heuristic: if first arg is a preset object (has medication/label) and no species string, use default species.
  let species: unknown = 'default';
  let preset: unknown = null;
  let storage: StorageLike | null | undefined;
  if (typeof speciesOrPreset === 'string') {
    species = speciesOrPreset;
    preset = presetOrStorage;
    storage = presetOrStorage && typeof presetOrStorage === 'object' && (presetOrStorage as StorageLike).getItem
      ? undefined
      : (storageMaybe as StorageLike | null | undefined);
    // If second arg is storage (not preset), handle below
    if (preset && typeof preset === 'object' && (preset as StorageLike).getItem && !(preset as TreatmentPreset).medication && !(preset as TreatmentPreset).label) {
      // species, storage (no preset) -> invalid save
      return false;
    }
  } else if (speciesOrPreset && typeof speciesOrPreset === 'object') {
    const obj = speciesOrPreset as Record<string, unknown>;
    if ('medication' in obj || 'label' in obj || 'doseGuide' in obj || 'route' in obj || 'withdrawalDays' in obj || 'id' in obj) {
      preset = speciesOrPreset;
      const maybeStorage = presetOrStorage;
      if (maybeStorage && typeof maybeStorage === 'object' && (maybeStorage as StorageLike).getItem) {
        storage = maybeStorage as StorageLike;
      } else if (storageMaybe && typeof storageMaybe === 'object' && (storageMaybe as StorageLike).getItem) {
        storage = storageMaybe as StorageLike;
      }
    } else if ((speciesOrPreset as StorageLike).getItem) {
      // storage only
      storage = speciesOrPreset as StorageLike;
      preset = presetOrStorage;
      if (storageMaybe && typeof storageMaybe === 'object' && (storageMaybe as StorageLike).getItem) {
        // ignore
      }
    }
  }

  // If a storage object was passed in place of preset (species, storage) with no preset, fail.
  if (!preset || typeof preset !== 'object' || Array.isArray(preset)) {
    return false;
  }

  const normalized = sanitizePreset(preset, true);
  if (!normalized) return false;

  const st = toStorage(storage);
  const existing = loadArray(species, st);
  const idx = existing.findIndex((p) => p.id === normalized.id);
  if (idx === -1 && existing.length >= TREATMENT_PRESET_CAP) {
    return false;
  }
  const next = [...existing];
  if (idx === -1) next.push(normalized);
  else next[idx] = normalized;
  return persist(species, next, st);
}

export function saveTreatmentPresets(
  speciesOrPresets: unknown,
  presetsOrStorage?: unknown,
  storageMaybe?: unknown
): boolean {
  let species: unknown = 'default';
  let presets: unknown = null;
  let storage: StorageLike | null | undefined;
  if (typeof speciesOrPresets === 'string') {
    species = speciesOrPresets;
    presets = presetsOrStorage;
    if (presetsOrStorage && typeof presetsOrStorage === 'object' && (presetsOrStorage as StorageLike).getItem && !Array.isArray(presetsOrStorage)) {
      // (species, storage) with no presets -> clear? treat as empty list
      storage = presetsOrStorage as StorageLike;
      presets = [];
    } else if (storageMaybe && typeof storageMaybe === 'object') {
      storage = storageMaybe as StorageLike;
    }
  } else if (Array.isArray(speciesOrPresets)) {
    presets = speciesOrPresets;
    if (presetsOrStorage && typeof presetsOrStorage === 'object' && (presetsOrStorage as StorageLike).getItem) {
      storage = presetsOrStorage as StorageLike;
    } else if (storageMaybe && typeof storageMaybe === 'object') {
      storage = storageMaybe as StorageLike;
    }
  }
  if (!Array.isArray(presets)) return false;
  const sanitized: TreatmentPreset[] = [];
  const seen = new Set<string>();
  for (const item of presets) {
    const p = sanitizePreset(item, true);
    if (!p) return false;
    if (seen.has(p.id)) continue;
    seen.add(p.id);
    sanitized.push(p);
    if (sanitized.length >= TREATMENT_PRESET_CAP) break;
  }
  const st = toStorage(storage);
  return persist(species, sanitized, st);
}

export function deleteTreatmentPreset(
  speciesOrId: unknown,
  idOrStorage?: unknown,
  storageMaybe?: unknown
): boolean {
  let species: unknown = 'default';
  let id: string | null = null;
  let storage: StorageLike | null | undefined;
  if (typeof speciesOrId === 'string') {
    // Could be (species, id) or (species, storage) or (id) alone
    if (typeof idOrStorage === 'string') {
      species = speciesOrId;
      id = idOrStorage;
      if (storageMaybe && typeof storageMaybe === 'object') storage = storageMaybe as StorageLike;
    } else if (idOrStorage && typeof idOrStorage === 'object' && (idOrStorage as StorageLike).getItem) {
      // (id, storage) with default species? assume speciesOrId is id
      id = speciesOrId;
      species = 'default';
      storage = idOrStorage as StorageLike;
    } else {
      // (species, storage) no id -> false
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

// Aliases
export const addTreatmentPreset = saveTreatmentPreset;
export const upsertTreatmentPreset = saveTreatmentPreset;
export const removeTreatmentPreset = deleteTreatmentPreset;
export const deleteTreatmentPresetById = deleteTreatmentPreset;
export const deletePreset = deleteTreatmentPreset;
export const removePreset = deleteTreatmentPreset;
export const addPreset = saveTreatmentPreset;
export const savePreset = saveTreatmentPreset;
export const upsertPreset = saveTreatmentPreset;
export const loadPreset = loadTreatmentPresets;
export const loadPresets = loadTreatmentPresets;
export const getPresets = loadTreatmentPresets;
export const readTreatmentPresets = loadTreatmentPresets;
export const writeTreatmentPreset = saveTreatmentPreset;
export const clearTreatmentPresets = (species: unknown = 'default', storage?: StorageLike | null): boolean => {
  return persist(species, [], toStorage(storage));
};
export const resetTreatmentPresets = clearTreatmentPresets;

// camelCase storage helpers alias names
export type TreatmentPresetsStorage = StorageLike;
