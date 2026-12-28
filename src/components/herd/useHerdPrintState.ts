/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Holds the herd screen's print preview, certificate and batch print form state.
 * PART 2 — FOR AI / DEVELOPERS: The print-preview concern split out of HerdScreen (R11 cluster A).
 */

import { useState } from 'react';
import { isAppRouteEnabled } from '../../app/ModuleHider';
import { BatchPrintOptions, buildDefaultBatchPrintOptions } from '../../domain/batchPrint';
import { BreederShowcaseLayoutMode } from '../../domain/breederShowcase';
import { Animal, WorkspaceSnapshot } from '../../domain/models';
import { PedigreePrintOptions } from '../../domain/syncAndExports';

export function useHerdPrintState(settings: WorkspaceSnapshot['settings']) {
  const [pedigreeDocMode, setPedigreeDocMode] = useState<'formal_certificate' | 'shareable_card'>(
    'formal_certificate'
  );
  const [pedigreePrintOptions, setPedigreePrintOptions] = useState<PedigreePrintOptions>({
    orientation: 'landscape',
    showWeights: true,
    arbaLbsOzDotNotation: false,
    showGenotypes: false,
    showBreederFooter: true,
    breederContactLine: '',
    showBreederLogo: true,
    colorPreset: 'classic_sage',
    borderStyle: 'classic_rule',
    layoutPreset: 'classic_standard',
  });
  const [previewDoc, setPreviewDoc] = useState<{
    title: string;
    filename: string;
    html: string;
    isPedigree?: boolean;
    isShowcase?: boolean;
    hasGenetics?: boolean;
    pedigreeSubject?: Animal;
    cageCardSubject?: Animal;
    birthCertSubject?: Animal;
  } | null>(null);
  const [showcaseOptions, setShowcaseOptions] = useState<{
    scopeAllSpecies: boolean;
    includePhotos: boolean;
    includeGenotypes: boolean;
    layoutMode: BreederShowcaseLayoutMode;
  }>({
    scopeAllSpecies: false,
    includePhotos: true,
    includeGenotypes: false,
    layoutMode: 'showcase_and_sheet',
  });
  const [showcaseHydratedPhotos, setShowcaseHydratedPhotos] = useState<Record<string, string>>({});
  const [birthCertOptions, setBirthCertOptions] = useState<{
    companionFamilyName: string;
    keepsakeMessage: string;
    includePrimaryPhoto: boolean;
  }>({
    companionFamilyName: '',
    keepsakeMessage: '',
    includePrimaryPhoto: true,
  });
  const [familyPortraitPhotosByAnimalId, setFamilyPortraitPhotosByAnimalId] = useState<
    Record<string, string>
  >({});
  const [includeThermalCageCardQr, setIncludeThermalCageCardQr] = useState(true);
  const [pedigreeIncludePhotoOverride, setPedigreeIncludePhotoOverride] = useState<boolean>(
    Boolean(settings.includePhotoOnPedigree)
  );
  const [hydratedPedigreePhoto, setHydratedPedigreePhoto] = useState<{
    photoId: string;
    dataUrl: string;
  } | null>(null);
  const [batchPrintSubjects, setBatchPrintSubjects] = useState<Animal[] | null>(null);
  const [batchPrintOptions, setBatchPrintOptions] = useState<BatchPrintOptions>(() =>
    buildDefaultBatchPrintOptions(
      settings,
      isAppRouteEnabled('cage-cards') ? undefined : { layout: 'stacked_pedigrees' }
    )
  );
  const [batchHydratedPhotos, setBatchHydratedPhotos] = useState<Record<string, string>>({});
  const [batchPhotoHydrating, setBatchPhotoHydrating] = useState(false);

  return [
    pedigreeDocMode,
    setPedigreeDocMode,
    pedigreePrintOptions,
    setPedigreePrintOptions,
    previewDoc,
    setPreviewDoc,
    showcaseOptions,
    setShowcaseOptions,
    showcaseHydratedPhotos,
    setShowcaseHydratedPhotos,
    birthCertOptions,
    setBirthCertOptions,
    familyPortraitPhotosByAnimalId,
    setFamilyPortraitPhotosByAnimalId,
    includeThermalCageCardQr,
    setIncludeThermalCageCardQr,
    pedigreeIncludePhotoOverride,
    setPedigreeIncludePhotoOverride,
    hydratedPedigreePhoto,
    setHydratedPedigreePhoto,
    batchPrintSubjects,
    setBatchPrintSubjects,
    batchPrintOptions,
    setBatchPrintOptions,
    batchHydratedPhotos,
    setBatchHydratedPhotos,
    batchPhotoHydrating,
    setBatchPhotoHydrating,
  ] as const;
}
