/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Red-first seam proof for the Admin Simulate errors page: each active fault is read by the real
 * storage, connectivity, update-check or OCR seam through the global bridge, and stopping the
 * simulation restores the real path. No keeper record is written.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  activateSimulatedFault,
  getActiveSimulatedFaults,
  stopAllSimulatedFaults,
} from '../simulatedFaults';
import { writeDatabaseBytes } from '../../storage/databaseStore';
import { getEffectiveOnlineStatus, resetConnectivityStateForTests } from '../../storage/storageProtection';
import { checkForPwaUpdateNow, resetPwaUpdateManagerForTests } from '../../storage/pwaUpdateManager';
import { scanPedigreeDocumentFile } from '../../storage/pedigreeOcrScanner';

afterEach(() => {
  stopAllSimulatedFaults();
  resetConnectivityStateForTests();
  resetPwaUpdateManagerForTests();
  vi.unstubAllGlobals();
});

describe('simulated fault seams', () => {
  it('refuses a database save before any bytes are written for each storage fault', async () => {
    activateSimulatedFault('save-did-not-hold');
    await expect(writeDatabaseBytes(new Uint8Array([1, 2, 3]), 'test')).rejects.toMatchObject({
      name: 'DatabaseSaveError',
      message: expect.stringContaining('The save did not hold'),
    });

    stopAllSimulatedFaults();
    activateSimulatedFault('storage-full');
    await expect(writeDatabaseBytes(new Uint8Array([1, 2, 3]), 'test')).rejects.toMatchObject({
      name: 'QuotaExceededError',
    });

    stopAllSimulatedFaults();
    activateSimulatedFault('array-buffer');
    await expect(writeDatabaseBytes(new Uint8Array([1, 2, 3]), 'test')).rejects.toThrow(
      /ArrayBuffer allocation failed/
    );

    stopAllSimulatedFaults();
    expect(getActiveSimulatedFaults()).toEqual([]);
  });

  it('makes connectivity report offline and restores it when the simulation stops', () => {
    expect(getEffectiveOnlineStatus()).toBe(true);
    activateSimulatedFault('offline');
    expect(getEffectiveOnlineStatus()).toBe(false);
    stopAllSimulatedFaults();
    expect(getEffectiveOnlineStatus()).toBe(true);
  });

  it('returns unavailable from the update check without any network fetch', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    activateSimulatedFault('update-check-failure');
    await expect(checkForPwaUpdateNow({ force: true })).resolves.toBe('unavailable');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('returns the manual-entry OCR result instead of reading the page', async () => {
    activateSimulatedFault('ocr-failure');
    const scan = await scanPedigreeDocumentFile(
      new File(['simulated'], 'simulated-pedigree.jpg', { type: 'image/jpeg' })
    );
    expect(scan.status).toBe('offline_manual');
    expect(scan.errorMessage).toMatch(/simulated OCR failure/i);
    expect(scan.warnings.join(' ')).toMatch(/manually/i);
  });
});
