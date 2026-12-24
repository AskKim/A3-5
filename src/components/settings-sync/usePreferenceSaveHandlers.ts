/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Save notices, the save handlers, and the breeder logo upload handlers.
 * PART 2 — FOR AI / DEVELOPERS: Sub-hook of `useSettingsSyncBindings` (preference saves).
 */

import React, { useEffect, useRef, useState } from 'react';
import { WeightUnit, normalizeCurrencyCode, WorkspaceSettings } from '../../domain/models';
import { ImageOptimizationPresetId } from '../../domain/imageOptimizationSpec';
import { localSaveNotice } from '../../app/localSaveNotice';
import type { SettingsAndSyncScreenProps } from './settingsSyncTypes';
import type { usePreferenceFormState } from './usePreferenceFormState';

export function usePreferenceSaveHandlers(input: {
  form: ReturnType<typeof usePreferenceFormState>;
  onUpdateSettings: SettingsAndSyncScreenProps['onUpdateSettings'];
}) {
  const { form, onUpdateSettings } = input;
  const {
    workspaceName,
    breederName,
    breederEmail,
    breederPhone,
    breederAddress,
    breederLocation,
    breederZip,
    breederCountry,
    breederWebsite,
    showcaseTagline,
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
    setLogoError,
    setLogoUploading,
    autoOffloadRetiredToOpfs,
    setAutoOffloadRetiredToOpfs,
    enableJudgeNotebook,
    setEnableJudgeNotebook,
  } = form;
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [savedError, setSavedError] = useState<string | null>(null);
  const saveNoticeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (saveNoticeTimerRef.current !== null) {
        window.clearTimeout(saveNoticeTimerRef.current);
      }
    };
  }, []);

  const SAVE_FAILED_MESSAGE = 'Preferences were not saved. Free some space, then try again.';

  const triggerSavedError = (msg: string) => {
    if (saveNoticeTimerRef.current !== null) {
      window.clearTimeout(saveNoticeTimerRef.current);
      saveNoticeTimerRef.current = null;
    }
    setSavedNotice(null);
    setSavedError(msg);
  };

  const triggerSavedFeedback = (msg = 'Preferences saved successfully.') => {
    if (saveNoticeTimerRef.current !== null) {
      window.clearTimeout(saveNoticeTimerRef.current);
    }
    setSavedError(null);
    setSavedNotice(localSaveNotice(msg));
    saveNoticeTimerRef.current = window.setTimeout(() => {
      setSavedNotice(null);
      saveNoticeTimerRef.current = null;
    }, 2800);
  };

  /** Reports the host's save result: a promise is awaited, and false never shows the saved notice. */
  const reportSaveResult = (result: Promise<boolean> | void, onSaved: () => void) => {
    if (result && typeof (result as Promise<boolean>).then === 'function') {
      void (result as Promise<boolean>).then(
        (saved) => {
          if (saved === false) triggerSavedError(SAVE_FAILED_MESSAGE);
          else onSaved();
        },
        () => triggerSavedError(SAVE_FAILED_MESSAGE)
      );
      return;
    }
    onSaved();
  };

  const savePreferencePatch = (patch: Partial<WorkspaceSettings>, message?: string) => {
    reportSaveResult(onUpdateSettings(patch, { silent: true }), () => triggerSavedFeedback(message));
  };

  const identityPreferencePatch = (): Partial<WorkspaceSettings> => ({
    workspaceName: workspaceName.trim() || 'My Workspace',
    workspaceNameOnboarded: true,
    breederName: breederName.trim(),
    breederEmail: breederEmail.trim() || undefined,
    breederPhone: breederPhone.trim() || undefined,
    breederAddress: breederAddress.trim() || undefined,
    breederLocation: breederLocation.trim() || undefined,
    breederZip: breederZip.trim() || undefined,
    breederCountry: breederCountry.trim() || undefined,
    breederWebsite: breederWebsite.trim() || undefined,
    showcaseTagline: showcaseTagline.trim() || undefined,
  });

  const saveIdentityPreferences = () => {
    savePreferencePatch(identityPreferencePatch());
  };

  const savePreferredUnit = (value: WeightUnit) => {
    setPreferredUnit(value);
    savePreferencePatch({ preferredUnit: value });
  };

  const saveCurrencyCode = (value: string) => {
    setCurrencyCode(value);
    savePreferencePatch({ currencyCode: normalizeCurrencyCode(value, 'USD') });
  };

  const saveDefaultSpecies = (value: string) => {
    setDefaultSpecies(value);
    savePreferencePatch({ defaultSpecies: value });
  };

  const savePinnedLandingSpecies = (value: string) => {
    setPinnedLandingSpecies(value);
    savePreferencePatch({ pinnedLandingSpecies: value });
  };

  const saveDefaultGenerations = (value: 3 | 4 | 5 | 6) => {
    setDefaultGenerations(value);
    savePreferencePatch({ defaultGenerations: value });
  };

  const saveImageOptimizationPreset = (value: ImageOptimizationPresetId) => {
    setImageOptimizationPreset(value);
    savePreferencePatch({ imageOptimizationPreset: value });
  };

  const saveShowHomeSummaryGrid = (value: boolean) => {
    setShowHomeSummaryGrid(value);
    savePreferencePatch({ showHomeSummaryGrid: value });
  };

  const saveIncludePhotoOnPedigree = (value: boolean) => {
    setIncludePhotoOnPedigree(value);
    savePreferencePatch({ includePhotoOnPedigree: value });
  };

  const saveShowShowBreederTerms = (value: boolean) => {
    setShowShowBreederTerms(value);
    savePreferencePatch({ showShowBreederTerms: value });
  };

  const saveAutoOffloadRetiredToOpfs = (value: boolean) => {
    setAutoOffloadRetiredToOpfs(value);
    savePreferencePatch({ autoOffloadRetiredToOpfs: value });
  };

  const saveEnableJudgeNotebook = (value: boolean) => {
    setEnableJudgeNotebook(value);
    savePreferencePatch({ enableJudgeNotebook: value });
  };

  const handleSavePreferences = (e: React.FormEvent) => {
    e.preventDefault();
    reportSaveResult(
      onUpdateSettings({
        ...identityPreferencePatch(),
        preferredUnit,
        currencyCode: normalizeCurrencyCode(currencyCode, 'USD'),
        defaultSpecies,
        pinnedLandingSpecies,
        defaultGenerations,
        imageOptimizationPreset,
        showHomeSummaryGrid,
        includePhotoOnPedigree,
        showShowBreederTerms,
        breederLogoDataUrl: breederLogoDataUrl || undefined,
        autoOffloadRetiredToOpfs,
        enableJudgeNotebook,
      }),
      () => triggerSavedFeedback()
    );
  };

  return {
    ...form,
    savedNotice,
    setSavedNotice,
    savedError,
    setSavedError,
    saveNoticeTimerRef,
    triggerSavedFeedback,
    saveIdentityPreferences,
    setPreferredUnit: savePreferredUnit,
    setCurrencyCode: saveCurrencyCode,
    setDefaultSpecies: saveDefaultSpecies,
    setPinnedLandingSpecies: savePinnedLandingSpecies,
    setDefaultGenerations: saveDefaultGenerations,
    setImageOptimizationPreset: saveImageOptimizationPreset,
    setShowHomeSummaryGrid: saveShowHomeSummaryGrid,
    setIncludePhotoOnPedigree: saveIncludePhotoOnPedigree,
    setShowShowBreederTerms: saveShowShowBreederTerms,
    setAutoOffloadRetiredToOpfs: saveAutoOffloadRetiredToOpfs,
    setEnableJudgeNotebook: saveEnableJudgeNotebook,
    handleSavePreferences,
  };
}
