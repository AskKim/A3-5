/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Creates and remembers this device's local sync id.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The device-id function moved verbatim out of `src/storage/localSyncFolderHandles.ts` (R10(a));
 * the barrel re-exports it at the same path.
 */

import { generateUuid } from '../../domain/models';
import { getSafeLocalStorage } from '../storageProbes';
import { DEVICE_ID_LS_KEY, reportSyncWriteFailure } from './shared';

export function getOrCreateLocalDeviceId(): string {
  const ls = getSafeLocalStorage();
  if (!ls) return `dev-${generateUuid().slice(0, 8)}`;
  try {
    const existing = ls.getItem(DEVICE_ID_LS_KEY);
    if (existing && existing.trim()) return existing.trim();
    const shortId = `dev-${generateUuid().slice(0, 8)}`;
    ls.setItem(DEVICE_ID_LS_KEY, shortId);
    return shortId;
  } catch (err) {
    reportSyncWriteFailure(err);
    // Capability probe: blocked localStorage falls back to ephemeral device id.
    return `dev-${generateUuid().slice(0, 8)}`;
  }
}
