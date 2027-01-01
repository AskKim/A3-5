/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Settings screen's save feedback and preference savers: the saved notice, the failed message and each preference setter.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `useSettingsSyncBindings` so the bindings hook does not pull the save-notice store and
 * optimization preset type in. Messages, timers and saved payloads are unchanged.
 */

import type { Dispatch, FormEvent, MutableRefObject, SetStateAction } from 'react';
import type { ImageOptimizationPresetId } from '../../domain/imageOptimizationSpec';
import {
  normalizeCurrencyCode,
  type WeightUnit,
  type WorkspaceSettings,
} from '../../domain/models';
import { localSaveNotice } from '../../app/localSaveNotice';
import type { SettingsAndSyncScreenProps } from './settingsSyncTypes';
import type { CareContactsPatch } from './CareContactsBlock';

type SettingsSaveFeedbackInput = [
  workspaceName: string,
  breederName: string,
  breederEmail: string,
  breederPhone: string,
  breederAddress: string,
  breederLocation: string,
  breederZip: string,
  breederCountry: string,
  breederWebsite: string,
  showcaseTagline: string,
  preferredUnit: WeightUnit,
  setPreferredUnit: Dispatch<SetStateAction<WeightUnit>>,
  currencyCode: string,
  setCurrencyCode: Dispatch<SetStateAction<string>>,
  defaultSpecies: string,
  setDefaultSpecies: Dispatch<SetStateAction<string>>,
  pinnedLandingSpecies: string,
  setPinnedLandingSpecies: Dispatch<SetStateAction<string>>,
  defaultGenerations: 3 | 4 | 5 | 6,
  setDefaultGenerations: Dispatch<SetStateAction<3 | 4 | 5 | 6>>,
  imageOptimizationPreset: ImageOptimizationPresetId,
  setImageOptimizationPreset: Dispatch<SetStateAction<ImageOptimizationPresetId>>,
  includePhotoOnPedigree: boolean,
  setIncludePhotoOnPedigree: Dispatch<SetStateAction<boolean>>,
  showShowBreederTerms: boolean,
  setShowShowBreederTerms: Dispatch<SetStateAction<boolean>>,
  breederLogoDataUrl: string,
  autoOffloadRetiredToOpfs: boolean,
  setAutoOffloadRetiredToOpfs: Dispatch<SetStateAction<boolean>>,
  enableJudgeNotebook: boolean,
  setEnableJudgeNotebook: Dispatch<SetStateAction<boolean>>,
  savedNotice: string | null,
  setSavedNotice: Dispatch<SetStateAction<string | null>>,
  savedError: string | null,
  setSavedError: Dispatch<SetStateAction<string | null>>,
  saveNoticeTimerRef: MutableRefObject<number | null>,
  onUpdateSettings: SettingsAndSyncScreenProps['onUpdateSettings'],
];

export function buildSettingsSaveFeedback([
  workspaceName, breederName, breederEmail, breederPhone, breederAddress, breederLocation,
  breederZip, breederCountry, breederWebsite, showcaseTagline, preferredUnit, setPreferredUnit,
  currencyCode, setCurrencyCode, defaultSpecies, setDefaultSpecies, pinnedLandingSpecies,
  setPinnedLandingSpecies, defaultGenerations, setDefaultGenerations, imageOptimizationPreset,
  setImageOptimizationPreset, includePhotoOnPedigree, setIncludePhotoOnPedigree,
  showShowBreederTerms, setShowShowBreederTerms, breederLogoDataUrl, autoOffloadRetiredToOpfs,
  setAutoOffloadRetiredToOpfs, enableJudgeNotebook, setEnableJudgeNotebook, savedNotice,
  setSavedNotice, savedError, setSavedError, saveNoticeTimerRef, onUpdateSettings,
]: SettingsSaveFeedbackInput) {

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
    }, 5000);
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

  /** Saves the three optional care contacts as one patch; an empty contact arrives as undefined. */
  const saveCareContacts = (patch: CareContactsPatch) => {
    savePreferencePatch(patch);
  };

  const makeSaver =
    <T,>(
      key: keyof WorkspaceSettings,
      setValue: (value: T) => void,
      mapValue?: (value: T) => unknown
    ) =>
    (value: T) => {
      setValue(value);
      savePreferencePatch({ [key]: mapValue ? mapValue(value) : value });
    };

  const savePreferredUnit = makeSaver<WeightUnit>('preferredUnit', setPreferredUnit);
  const saveCurrencyCode = makeSaver<string>('currencyCode', setCurrencyCode, (value) =>
    normalizeCurrencyCode(value, 'USD')
  );
  const saveDefaultSpecies = makeSaver<string>('defaultSpecies', setDefaultSpecies);
  const savePinnedLandingSpecies = makeSaver<string>(
    'pinnedLandingSpecies',
    setPinnedLandingSpecies
  );
  const saveDefaultGenerations = makeSaver<3 | 4 | 5 | 6>(
    'defaultGenerations',
    setDefaultGenerations
  );
  const saveImageOptimizationPreset = makeSaver<ImageOptimizationPresetId>(
    'imageOptimizationPreset',
    setImageOptimizationPreset
  );
  const saveIncludePhotoOnPedigree = makeSaver<boolean>(
    'includePhotoOnPedigree',
    setIncludePhotoOnPedigree
  );
  const saveShowShowBreederTerms = makeSaver<boolean>(
    'showShowBreederTerms',
    setShowShowBreederTerms
  );
  const saveAutoOffloadRetiredToOpfs = makeSaver<boolean>(
    'autoOffloadRetiredToOpfs',
    setAutoOffloadRetiredToOpfs
  );
  const saveEnableJudgeNotebook = makeSaver<boolean>(
    'enableJudgeNotebook',
    setEnableJudgeNotebook
  );

  const handleSavePreferences = (e: FormEvent) => {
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
        includePhotoOnPedigree,
        showShowBreederTerms,
        breederLogoDataUrl: breederLogoDataUrl || undefined,
        autoOffloadRetiredToOpfs,
        enableJudgeNotebook,
      }),
      () => triggerSavedFeedback()
    );
  };

  return [
    triggerSavedFeedback,
    saveIdentityPreferences,
    savePreferredUnit,
    saveCurrencyCode,
    saveDefaultSpecies,
    savePinnedLandingSpecies,
    saveDefaultGenerations,
    saveImageOptimizationPreset,
    saveIncludePhotoOnPedigree,
    saveShowShowBreederTerms,
    saveAutoOffloadRetiredToOpfs,
    saveEnableJudgeNotebook,
    handleSavePreferences,
    saveCareContacts,
  ] as const;
}
