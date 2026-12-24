/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The breeder logo upload and remove handlers.
 * PART 2 — FOR AI / DEVELOPERS: Sub-hook of `useSettingsSyncBindings` (breeder logo).
 */

import React, { useState } from 'react';
import { sanitizeSafeRasterImageDataUrl } from '../../domain/inputSanitization';
import { getImageOptimizerPort } from '../../app/ports/imageOptimizer';
import type { SettingsAndSyncScreenProps } from './settingsSyncTypes';
import type { usePreferenceFormState } from './usePreferenceFormState';

export function useBreederLogoHandlers(input: {
  form: ReturnType<typeof usePreferenceFormState>;
  onUpdateSettings: SettingsAndSyncScreenProps['onUpdateSettings'];
  triggerSavedFeedback: (message?: string) => void;
}) {
  const { form, onUpdateSettings, triggerSavedFeedback } = input;
  const { setBreederLogoDataUrl, setLogoError, setLogoUploading } = form;
  const [logoClearing, setLogoClearing] = useState(false);

  const handleUploadBreederLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setLogoError(null);
    setLogoUploading(true);
    try {
      const optimized = await getImageOptimizerPort().optimizeImageFile(file, 'compact');
      const nextUrl = sanitizeSafeRasterImageDataUrl(
        optimized.thumbnailDataUrl || optimized.dataUrl
      );
      if (!nextUrl) {
        throw new Error('Could not process the selected logo image.');
      }
      setBreederLogoDataUrl(nextUrl);
      const saved = await onUpdateSettings({ breederLogoDataUrl: nextUrl }, { silent: true });
      if (saved === false) {
        setLogoError('Could not save the logo. Free some space, then try again.');
        return;
      }
      triggerSavedFeedback('Logo uploaded and saved.');
    } catch {
      // Reported beside the upload control, which is where the owner retries from.
      setLogoError('Could not use the selected logo image. Choose a JPG, PNG, or WebP image and try again.');
    } finally {
      setLogoUploading(false);
    }
  };

  const handleClearBreederLogo = () => {
    if (logoClearing) return;
    setLogoError(null);
    setLogoClearing(true);
    setBreederLogoDataUrl('');
    const report = (saved?: boolean) => {
      setLogoClearing(false);
      if (saved === false) {
        setLogoError('Could not remove the logo. Free some space, then try again.');
        return;
      }
      triggerSavedFeedback('Logo removed.');
    };
    const result = onUpdateSettings({ breederLogoDataUrl: undefined }, { silent: true });
    if (result && typeof (result as Promise<boolean>).then === 'function') {
      void (result as Promise<boolean>).then(report, () => report(false));
      return;
    }
    report();
  };

  return {
    handleUploadBreederLogo,
    handleClearBreederLogo,
    logoClearing,
  };
}
