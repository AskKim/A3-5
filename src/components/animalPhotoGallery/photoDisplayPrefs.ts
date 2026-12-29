/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Remembers, per animal, the keeper's cover photo focal point. It is a display preference only, saved in this browser.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Guarded `localStorage` display preference for WO-77. No stored photo bytes or records change.
 * Every read and write is wrapped in try/catch so blocked or corrupt storage falls back safely.
 */
import type { PhotoFocalPoint } from '../../domain/photoOrder';

const PREFIX = 'pedigree-focal:';

export function readPhotoFocalPoint(animalId: string): PhotoFocalPoint {
  try {
    const saved = localStorage.getItem(PREFIX + animalId);
    return saved === 'top' || saved === 'left' || saved === 'right' ? saved : 'center';
  } catch {
    // Blocked storage: fall back to the default focal point.
    return 'center';
  }
}

export function writePhotoFocalPoint(animalId: string, point: PhotoFocalPoint): void {
  try {
    localStorage.setItem(PREFIX + animalId, point);
  } catch {
    // Storage refused the write; the in-memory state still holds this visit's choice.
  }
}
