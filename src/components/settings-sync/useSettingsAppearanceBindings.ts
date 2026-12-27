/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Settings screen's appearance controls: theme colors and the breeder logo upload and clear actions.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `useSettingsSyncBindings` so the bindings hook does not pull the theme palette, logo
 * image optimizer and input-sanitization modules in. Handlers and messages are unchanged.
 */

import type { ChangeEvent, Dispatch, SetStateAction } from 'react';
import {
  type CustomThemeColors,
  DEFAULT_WARM_THEME_COLORS,
  resolveActiveThemeName,
} from '../../domain/themePalette';
import { isImageFileLike, sanitizeSafeRasterImageDataUrl } from '../../domain/inputSanitization';
import { getImageOptimizerPort } from '../../app/ports/imageOptimizer';
import type { SettingsAndSyncScreenProps } from './settingsSyncTypes';

export type SettingsAppearanceBindingsInput = [
  settings: SettingsAndSyncScreenProps['snapshot']['settings'],
  breederLogoDataUrl: string,
  setBreederLogoDataUrl: Dispatch<SetStateAction<string>>,
  logoUploading: boolean,
  setLogoUploading: Dispatch<SetStateAction<boolean>>,
  logoClearing: boolean,
  setLogoClearing: Dispatch<SetStateAction<boolean>>,
  logoError: string | null,
  setLogoError: Dispatch<SetStateAction<string | null>>,
  onUpdateSettings: SettingsAndSyncScreenProps['onUpdateSettings'],
  triggerSavedFeedback: (msg?: string) => void,
];

export function buildSettingsAppearanceBindings([
  settings,
  breederLogoDataUrl,
  setBreederLogoDataUrl,
  logoUploading,
  setLogoUploading,
  logoClearing,
  setLogoClearing,
  logoError,
  setLogoError,
  onUpdateSettings,
  triggerSavedFeedback,
]: SettingsAppearanceBindingsInput) {

  const safeSettingsLogoDataUrl = sanitizeSafeRasterImageDataUrl(settings.breederLogoDataUrl);
  const isDark = settings.themeMode === 'dark';
  const customColors: CustomThemeColors = settings.customColors || {};
  const activeThemeName = resolveActiveThemeName(customColors);

  const activeColorValue = (key: keyof CustomThemeColors): string => {
    const val = customColors[key];
    if (val && /^#[0-9a-fA-F]{6}$/.test(val)) return val.toUpperCase();
    return DEFAULT_WARM_THEME_COLORS[key];
  };

  const handleColorPick = (key: keyof CustomThemeColors, hex: string) => {
    if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return;
    onUpdateSettings(
      {
        customColors: {
          ...customColors,
          [key]: hex.toUpperCase(),
        },
      },
      { silent: true }
    );
  };

  const handleApplyPreset = (colors: CustomThemeColors) => {
    onUpdateSettings({
      customColors: { ...colors },
    });
  };

  const handleResetColors = () => {
    onUpdateSettings({
      customColors: {},
    });
  };

  const handleUploadBreederLogo = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!isImageFileLike(file)) {
      setLogoError('Choose a JPG or PNG logo image.');
      return;
    }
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
      setLogoError('Choose a JPG or PNG logo image.');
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

  const colorPickerBase: Array<{
    suffix: 'Primary' | 'Accent' | 'Male' | 'Canvas' | 'Surface';
    label: string;
    hint: string;
    darkLabel?: string;
    darkHint?: string;
  }> = [
    {
      suffix: 'Primary',
      label: 'Primary Action Fill',
      hint: 'Main buttons & active lineage outlines',
    },
    {
      suffix: 'Accent',
      label: 'Warm Copper / Dam Chip',
      hint: 'Selected filter chips, nav tabs & Dam line',
    },
    {
      suffix: 'Male',
      label: 'Sire / Male Accent',
      hint: 'Sire pedigree Bezier curves & male tags',
    },
    {
      suffix: 'Canvas',
      label: 'Parchment Background',
      hint: 'Warm outer page background',
      darkLabel: 'Page Background',
      darkHint: 'Deep outer page background',
    },
    {
      suffix: 'Surface',
      label: 'Card & Panel Surface',
      hint: 'Elevated cards, header & modals',
    },
  ];
  const colorPickersForMode: Array<{
    key: keyof CustomThemeColors;
    label: string;
    hint: string;
  }> = colorPickerBase.map(({ suffix, label, hint, darkLabel, darkHint }) => ({
    key: `${isDark ? 'dark' : 'light'}${suffix}`,
    label: isDark ? darkLabel ?? label : label,
    hint: isDark ? darkHint ?? hint : hint,
  }));

  return {
    safeSettingsLogoDataUrl,
    isDark,
    customColors,
    activeThemeName,
    activeColorValue,
    handleColorPick,
    handleApplyPreset,
    handleResetColors,
    handleUploadBreederLogo,
    handleClearBreederLogo,
    colorPickersForMode,
  };
}
