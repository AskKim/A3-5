/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Settings storage summary and the sanitised breeder logo for the view.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `useSettingsViewDerived` so the settings view hook does not pull in the storage
 * protection port and the input sanitiser. Values and rules are unchanged.
 */

import { sanitizeSafeRasterImageDataUrl } from '../../domain/inputSanitization';
import { readStorageFullKnown } from '../../app/ports/storageProtection';
import {
  STORAGE_FULL_SETTINGS_SUMMARY,
  type SettingsAndSyncScreenProps,
} from './settingsSyncTypes';

export function buildSettingsStorageSummary([
  storageStatus,
  opfsSupported,
  breederLogoDataUrl,
]: [
  storageStatus: SettingsAndSyncScreenProps['storageStatus'],
  opfsSupported: boolean,
  breederLogoDataUrl: string,
]) {
  const storageFullKnown = readStorageFullKnown();
  const storageQuotaSummary = storageFullKnown
    ? STORAGE_FULL_SETTINGS_SUMMARY
    : storageStatus && storageStatus.supported && storageStatus.quotaBytes > 0
      ? `about ${storageStatus.percentUsed}% of the space this browser reports`
      : opfsSupported
      ? 'local files'
      : 'browser storage';

  // The stored logo is sanitised on read and on write; this is the sink's own guarantee, so a future
  // writer that skips both layers cannot turn the `<img src>` into a non-raster `data:` URL.
  const safeBreederLogoDataUrl = sanitizeSafeRasterImageDataUrl(breederLogoDataUrl);

  return {
    storageFullKnown,
    storageQuotaSummary,
    safeBreederLogoDataUrl,
  };
}
