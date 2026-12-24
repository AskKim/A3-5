/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The preference form state, settings sync effect, and theme colour controls.
 * PART 2 — FOR AI / DEVELOPERS: Sub-hook of `useSettingsSyncBindings` (form state and colours).
 */

import { useEffect, useRef, useState } from 'react';
import { WeightUnit, normalizeCurrencyCode } from '../../domain/models';
import { ImageOptimizationPresetId } from '../../domain/imageOptimizationSpec';
import { CustomThemeColors, DEFAULT_WARM_THEME_COLORS } from '../../domain/themePalette';
import { sanitizeSafeRasterImageDataUrl } from '../../domain/inputSanitization';
import type { SettingsAndSyncScreenProps } from './settingsSyncTypes';

export function usePreferenceFormState(input: {
  settings: SettingsAndSyncScreenProps['snapshot']['settings'];
  onUpdateSettings: SettingsAndSyncScreenProps['onUpdateSettings'];
}) {
  const { settings, onUpdateSettings } = input;
  // Form State
  const [workspaceName, setWorkspaceName] = useState(settings.workspaceName);
  const [breederName, setBreederName] = useState(settings.breederName);
  const [breederEmail, setBreederEmail] = useState(settings.breederEmail || '');
  const [breederPhone, setBreederPhone] = useState(settings.breederPhone || '');
  const [breederAddress, setBreederAddress] = useState(settings.breederAddress || '');
  const [breederLocation, setBreederLocation] = useState(settings.breederLocation || '');
  const [breederZip, setBreederZip] = useState(settings.breederZip || '');
  const [breederCountry, setBreederCountry] = useState(settings.breederCountry || '');
  const [breederWebsite, setBreederWebsite] = useState(settings.breederWebsite || '');
  const [showcaseTagline, setShowcaseTagline] = useState(settings.showcaseTagline || '');
  const [preferredUnit, setPreferredUnit] = useState<WeightUnit>(settings.preferredUnit);
  const [currencyCode, setCurrencyCode] = useState<string>(() =>
    normalizeCurrencyCode(settings.currencyCode, 'USD')
  );
  const [defaultSpecies, setDefaultSpecies] = useState(settings.defaultSpecies);
  const [pinnedLandingSpecies, setPinnedLandingSpecies] = useState(settings.pinnedLandingSpecies);
  const [defaultGenerations, setDefaultGenerations] = useState<3 | 4 | 5 | 6>(
    settings.defaultGenerations
  );
  const [imageOptimizationPreset, setImageOptimizationPreset] =
    useState<ImageOptimizationPresetId>(settings.imageOptimizationPreset || 'balanced');
  const [showHomeSummaryGrid, setShowHomeSummaryGrid] = useState<boolean>(
    settings.showHomeSummaryGrid !== false
  );
  const [includePhotoOnPedigree, setIncludePhotoOnPedigree] = useState<boolean>(
    Boolean(settings.includePhotoOnPedigree)
  );
  const [showShowBreederTerms, setShowShowBreederTerms] = useState<boolean>(
    settings.showShowBreederTerms !== false
  );
  const [breederLogoDataUrl, setBreederLogoDataUrl] = useState<string>(
    sanitizeSafeRasterImageDataUrl(settings.breederLogoDataUrl)
  );
  const [logoUploading, setLogoUploading] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const [autoOffloadRetiredToOpfs, setAutoOffloadRetiredToOpfs] = useState<boolean>(
    Boolean(settings.autoOffloadRetiredToOpfs)
  );
  const [enableJudgeNotebook, setEnableJudgeNotebook] = useState<boolean>(
    Boolean(settings.enableJudgeNotebook)
  );

  useEffect(() => {
    setWorkspaceName(settings.workspaceName);
    setBreederName(settings.breederName);
    setBreederEmail(settings.breederEmail || '');
    setBreederPhone(settings.breederPhone || '');
    setBreederAddress(settings.breederAddress || '');
    setBreederLocation(settings.breederLocation || '');
    setBreederZip(settings.breederZip || '');
    setBreederCountry(settings.breederCountry || '');
    setBreederWebsite(settings.breederWebsite || '');
    setShowcaseTagline(settings.showcaseTagline || '');
    setPreferredUnit(settings.preferredUnit);
    setCurrencyCode(normalizeCurrencyCode(settings.currencyCode, 'USD'));
    setDefaultSpecies(settings.defaultSpecies);
    setPinnedLandingSpecies(settings.pinnedLandingSpecies);
    setDefaultGenerations(settings.defaultGenerations);
    setImageOptimizationPreset(settings.imageOptimizationPreset || 'balanced');
    setShowHomeSummaryGrid(settings.showHomeSummaryGrid !== false);
    setIncludePhotoOnPedigree(Boolean(settings.includePhotoOnPedigree));
    setShowShowBreederTerms(settings.showShowBreederTerms !== false);
    setBreederLogoDataUrl(sanitizeSafeRasterImageDataUrl(settings.breederLogoDataUrl));
    setAutoOffloadRetiredToOpfs(Boolean(settings.autoOffloadRetiredToOpfs));
    setEnableJudgeNotebook(Boolean(settings.enableJudgeNotebook));
  }, [settings]);

  const isDark = settings.themeMode === 'dark';
  const customColors: CustomThemeColors = settings.customColors || {};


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

  const colorPickersForMode: Array<{
    key: keyof CustomThemeColors;
    label: string;
    hint: string;
  }> = isDark
    ? [
        {
          key: 'darkPrimary',
          label: 'Primary Action Fill',
          hint: 'Main buttons & active lineage outlines',
        },
        {
          key: 'darkAccent',
          label: 'Warm Copper / Dam Chip',
          hint: 'Selected filter chips, nav tabs & Dam line',
        },
        {
          key: 'darkMale',
          label: 'Sire / Male Accent',
          hint: 'Sire pedigree Bezier curves & male tags',
        },
        {
          key: 'darkCanvas',
          label: 'Page Background',
          hint: 'Deep outer page background',
        },
        {
          key: 'darkSurface',
          label: 'Card & Panel Surface',
          hint: 'Elevated cards, header & modals',
        },
      ]
    : [
        {
          key: 'lightPrimary',
          label: 'Primary Action Fill',
          hint: 'Main buttons & active lineage outlines',
        },
        {
          key: 'lightAccent',
          label: 'Warm Copper / Dam Chip',
          hint: 'Selected filter chips, nav tabs & Dam line',
        },
        {
          key: 'lightMale',
          label: 'Sire / Male Accent',
          hint: 'Sire pedigree Bezier curves & male tags',
        },
        {
          key: 'lightCanvas',
          label: 'Parchment Background',
          hint: 'Warm outer page background',
        },
        {
          key: 'lightSurface',
          label: 'Card & Panel Surface',
          hint: 'Elevated cards, header & modals',
        },
      ];

  return {
    workspaceName,
    setWorkspaceName,
    breederName,
    setBreederName,
    breederEmail,
    setBreederEmail,
    breederPhone,
    setBreederPhone,
    breederAddress,
    setBreederAddress,
    breederLocation,
    setBreederLocation,
    breederZip,
    setBreederZip,
    breederCountry,
    setBreederCountry,
    breederWebsite,
    setBreederWebsite,
    showcaseTagline,
    setShowcaseTagline,
    preferredUnit,
    setPreferredUnit,
    currencyCode,
    setCurrencyCode,
    defaultSpecies,
    setDefaultSpecies,
    pinnedLandingSpecies,
    setPinnedLandingSpecies,
    defaultGenerations,
    setDefaultGenerations,
    imageOptimizationPreset,
    setImageOptimizationPreset,
    showHomeSummaryGrid,
    setShowHomeSummaryGrid,
    includePhotoOnPedigree,
    setIncludePhotoOnPedigree,
    showShowBreederTerms,
    setShowShowBreederTerms,
    breederLogoDataUrl,
    setBreederLogoDataUrl,
    logoInputRef,
    logoUploading,
    setLogoUploading,
    logoError,
    setLogoError,
    autoOffloadRetiredToOpfs,
    setAutoOffloadRetiredToOpfs,
    enableJudgeNotebook,
    setEnableJudgeNotebook,
    isDark,
    customColors,
    activeColorValue,
    handleColorPick,
    handleApplyPreset,
    handleResetColors,
    colorPickersForMode,
  };
}
