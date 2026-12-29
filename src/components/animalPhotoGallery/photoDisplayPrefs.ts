/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Remembers, per animal, the keeper's gallery photo order and the part of the cover photo shown on the Herd card. It is a display preference only, saved in this browser.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Guarded `localStorage` display preferences for WO-77. No stored photo bytes or records change.
 * Every read and write is wrapped in try/catch so blocked or corrupt storage falls back safely.
 */
import {
  DEFAULT_PHOTO_FOCAL_POINT,
  isPhotoFocalPoint,
  type PhotoFocalPoint,
} from '../../domain/photoOrder';

const ORDER_STORAGE_KEY = 'pedigree-photo-order-v1';
const FOCAL_STORAGE_KEY = 'pedigree-photo-focal-v1';

/** Fired in the same tab after a focal point is saved so an open Herd list can update at once. */
export const PHOTO_FOCAL_CHANGE_EVENT = 'pedigree:photo-focal-change';

type StoredMap = Record<string, unknown>;

function readMap(key: string): StoredMap {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(key);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed as StoredMap;
  } catch {
    // Blocked or corrupt storage: fall back to no saved preference.
    return {};
  }
}

function writeMapValue(key: string, animalId: string, value: unknown): boolean {
  try {
    if (typeof localStorage === 'undefined') return false;
    const map = readMap(key);
    map[animalId] = value;
    localStorage.setItem(key, JSON.stringify(map));
    return true;
  } catch {
    // Storage refused the write; the in-memory state still holds this visit's choice.
    return false;
  }
}

export function readPhotoOrder(animalId: string): string[] {
  const saved = readMap(ORDER_STORAGE_KEY)[animalId];
  if (!Array.isArray(saved)) return [];
  return saved.filter((entry): entry is string => typeof entry === 'string');
}

export function writePhotoOrder(animalId: string, orderedIds: readonly string[]): boolean {
  return writeMapValue(ORDER_STORAGE_KEY, animalId, [...orderedIds]);
}

export function readPhotoFocalPoint(animalId: string): PhotoFocalPoint {
  const saved = readMap(FOCAL_STORAGE_KEY)[animalId];
  return isPhotoFocalPoint(saved) ? saved : DEFAULT_PHOTO_FOCAL_POINT;
}

export function writePhotoFocalPoint(animalId: string, point: PhotoFocalPoint): boolean {
  const saved = writeMapValue(FOCAL_STORAGE_KEY, animalId, point);
  try {
    if (typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent(PHOTO_FOCAL_CHANGE_EVENT, { detail: { animalId, point } })
      );
    }
  } catch {
    // The preference is already saved; a failed event only skips the same-tab nudge.
  }
  return saved;
}
