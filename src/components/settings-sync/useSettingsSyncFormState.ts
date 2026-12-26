/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Holds the settings screen's form, modal and save-notice state.
 * PART 2 — FOR AI / DEVELOPERS: The settings form-state concern split out of useSettingsSyncBindings (R11 cluster A).
 */

import { useRef, useState } from 'react';
import { ImageOptimizationPresetId } from '../../domain/imageOptimizationSpec';
import { normalizeCurrencyCode, WeightUnit, WorkspaceSettings } from '../../domain/models';
import { sanitizeSafeRasterImageDataUrl } from '../../domain/inputSanitization';

export function useSettingsSyncFormState(settings: WorkspaceSettings) {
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
  const [logoClearing, setLogoClearing] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const [autoOffloadRetiredToOpfs, setAutoOffloadRetiredToOpfs] = useState<boolean>(
    Boolean(settings.autoOffloadRetiredToOpfs)
  );
  const [enableJudgeNotebook, setEnableJudgeNotebook] = useState<boolean>(
    Boolean(settings.enableJudgeNotebook)
  );

  // Modals
  const [showCustomSpeciesModal, setShowCustomSpeciesModal] = useState(false);
  const [showInternalAboutModal, setShowInternalAboutModal] = useState(false);
  const [showPromptsModal, setShowPromptsModal] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [savedError, setSavedError] = useState<string | null>(null);
  const saveNoticeTimerRef = useRef<number | null>(null);

  return [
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
    includePhotoOnPedigree,
    setIncludePhotoOnPedigree,
    showShowBreederTerms,
    setShowShowBreederTerms,
    breederLogoDataUrl,
    setBreederLogoDataUrl,
    logoUploading,
    setLogoUploading,
    logoClearing,
    setLogoClearing,
    logoError,
    setLogoError,
    logoInputRef,
    autoOffloadRetiredToOpfs,
    setAutoOffloadRetiredToOpfs,
    enableJudgeNotebook,
    setEnableJudgeNotebook,
    showCustomSpeciesModal,
    setShowCustomSpeciesModal,
    showInternalAboutModal,
    setShowInternalAboutModal,
    showPromptsModal,
    setShowPromptsModal,
    savedNotice,
    setSavedNotice,
    savedError,
    setSavedError,
    saveNoticeTimerRef,
  ] as const;
}
