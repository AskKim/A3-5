/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The pedigree screen's print and blank-template dialogs, photo hydration for the print sheet, and the link-parent candidate lists.
 * PART 2 — FOR AI / DEVELOPERS: Dialog and link concern split out of `usePedigreeScreenBindings`.
 */

import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import {
  Animal,
  isAnimalArchived,
  SpeciesProfile,
  WorkspaceSettings,
} from '../../domain/models';
import { PEDIGREE_BLANK_WRITE_IN_GENERATIONS } from '../../domain/pedigreeDepthRules';
import { wouldCreateCycle } from '../../domain/pedigreeCalculator';
import { foldSearchText } from '../../domain/inputSanitization';
import {
  buildDefaultBreederContactLine,
  PedigreePrintOptions,
} from '../../domain/syncAndExports';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import type { PedigreeSlot } from '../../domain/pedigreeCalculator';

export function usePedigreeDialogs(
  subject: Animal | null,
  subjectPrimaryPhoto: { id: string; dataUrl?: string; thumbnailDataUrl?: string } | undefined,
  speciesProfile: SpeciesProfile,
  animals: Animal[],
  herdById: Map<string, Animal>,
  settings: WorkspaceSettings,
  generations: import('../../domain/models').PedigreeGenerationDepth,
  allAnimals: Animal[],
  primaryPhotoByAnimalId: Map<string, { id: string; dataUrl?: string; thumbnailDataUrl?: string }>,
  lazyAncestorsById: Map<string, Animal>,
  onLoadPedigreeNeighborhood: ((rootIds: string[], maxDepth: number) => Promise<Animal[]>) | undefined,
  onLoadFullPhoto: ((photoId: string) => Promise<string | null>) | undefined,
  onLoadFullPhotosBatch: ((photoIds: string[]) => Promise<Record<string, string>>) | undefined,
  setLazyAncestorsById: import('react').Dispatch<
    import('react').SetStateAction<Map<string, Animal>>
  >
) {

  const [printHydrating, setPrintHydrating] = useState<boolean>(false);
  const [linkingSlot, setLinkingSlot] = useState<PedigreeSlot | null>(null);
  const [includeArchivedInLink, setIncludeArchivedInLink] = useState(false);
  const [linkSearchQuery, setLinkSearchQuery] = useState('');
  const [creatingParentSlot, setCreatingParentSlot] = useState<PedigreeSlot | null>(null);
  const [showPrintModal, setShowPrintModal] = useState<boolean>(false);
  const [printIncludePhoto, setPrintIncludePhoto] = useState<boolean>(
    Boolean(settings.includePhotoOnPedigree)
  );
  const [showBlankTemplateModal, setShowBlankTemplateModal] = useState<boolean>(false);
  const [blankTemplateOptions, setBlankTemplateOptions] = useState<{
    generations: 3 | 4 | 5 | 6;
    includeFarmHeader: boolean;
  }>({
    generations: PEDIGREE_BLANK_WRITE_IN_GENERATIONS,
    includeFarmHeader: true,
  });
  const [pedigreeDocMode, setPedigreeDocMode] = useState<'formal_certificate' | 'shareable_card'>('formal_certificate');
  const [hydratedSubjectPhoto, setHydratedSubjectPhoto] = useState<{
    photoId: string;
    dataUrl: string;
  } | null>(null);
  const [familyPortraitPhotosByAnimalId, setFamilyPortraitPhotosByAnimalId] = useState<
    Record<string, string>
  >({});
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

  const closeLinkingDialog = useCallback(() => setLinkingSlot(null), []);
  const linkingDialogRef = useAccessibleDialog({
    isOpen: Boolean(linkingSlot),
    onClose: closeLinkingDialog,
  });

  useEffect(() => {
    if (
      !showPrintModal ||
      !printIncludePhoto ||
      !subjectPrimaryPhoto ||
      subjectPrimaryPhoto.dataUrl ||
      !onLoadFullPhoto
    ) {
      if (!showPrintModal || (hydratedSubjectPhoto && hydratedSubjectPhoto.photoId !== subjectPrimaryPhoto?.id)) {
        setHydratedSubjectPhoto(null);
      }
      return;
    }
    if (hydratedSubjectPhoto?.photoId === subjectPrimaryPhoto.id) return;
    let cancelled = false;
    void onLoadFullPhoto(subjectPrimaryPhoto.id).then((resolved) => {
      if (!cancelled && resolved) {
        setHydratedSubjectPhoto({ photoId: subjectPrimaryPhoto.id, dataUrl: resolved });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [
    showPrintModal,
    printIncludePhoto,
    subjectPrimaryPhoto,
    onLoadFullPhoto,
    hydratedSubjectPhoto,
  ]);

  useEffect(() => {
    if (
      !showPrintModal ||
      !subject ||
      pedigreePrintOptions.layoutPreset !== 'family_portrait'
    ) {
      setFamilyPortraitPhotosByAnimalId((prev) => (Object.keys(prev).length === 0 ? prev : {}));
      return;
    }
    const animalById = new Map<string, Animal>();
    for (const a of lazyAncestorsById.values()) animalById.set(a.id, a);
    for (const a of allAnimals) animalById.set(a.id, a);

    const sire = subject.sireId ? animalById.get(subject.sireId) : undefined;
    const dam = subject.damId ? animalById.get(subject.damId) : undefined;
    const familyIds = [
      subject.id,
      sire?.id,
      dam?.id,
      sire?.sireId,
      sire?.damId,
      dam?.sireId,
      dam?.damId,
    ].filter((id): id is string => Boolean(id));

    const nextImmediate: Record<string, string> = {};
    const photoIdsToHydrate: Array<{ animalId: string; photoId: string }> = [];
    for (const animalId of familyIds) {
      const rec = primaryPhotoByAnimalId.get(animalId);
      if (!rec) continue;
      if (rec.dataUrl) {
        nextImmediate[animalId] = rec.dataUrl;
      } else {
        if (rec.thumbnailDataUrl) nextImmediate[animalId] = rec.thumbnailDataUrl;
        if (onLoadFullPhotosBatch) {
          photoIdsToHydrate.push({ animalId, photoId: rec.id });
        }
      }
    }
    setFamilyPortraitPhotosByAnimalId(nextImmediate);

    if (photoIdsToHydrate.length === 0 || !onLoadFullPhotosBatch) return;
    let cancelled = false;
    void onLoadFullPhotosBatch(photoIdsToHydrate.map((x) => x.photoId)).then((loadedMap) => {
      if (cancelled) return;
      setFamilyPortraitPhotosByAnimalId((prev) => {
        const merged = { ...prev };
        for (const item of photoIdsToHydrate) {
          if (loadedMap[item.photoId]) {
            merged[item.animalId] = loadedMap[item.photoId];
          }
        }
        return merged;
      });
    });
    return () => {
      cancelled = true;
    };
  }, [
    showPrintModal,
    subject,
    pedigreePrintOptions.layoutPreset,
    lazyAncestorsById,
    allAnimals,
    primaryPhotoByAnimalId,
    onLoadFullPhotosBatch,
  ]);

  const handleOpenPrintModal = useCallback(
    async (docMode: 'formal_certificate' | 'shareable_card' = 'formal_certificate') => {
      if (!subject) return;
      setPedigreeDocMode(docMode);
      setPrintIncludePhoto(Boolean(settings.includePhotoOnPedigree));
      setPedigreePrintOptions((prev) => ({
        ...prev,
        breederContactLine: prev.breederContactLine || buildDefaultBreederContactLine(settings),
      }));
      if (onLoadPedigreeNeighborhood && generations >= 4) {
        setPrintHydrating(true);
        try {
          const fullRows = await onLoadPedigreeNeighborhood([subject.id], generations);
          setLazyAncestorsById((prev) => {
            const next = new Map(prev);
            for (const a of fullRows) next.set(a.id, a);
            return next;
          });
        } finally {
          setPrintHydrating(false);
        }
      }
      setShowPrintModal(true);
    },
    [subject, onLoadPedigreeNeighborhood, generations, settings]
  );

  const handleOpenBlankTemplateModal = useCallback(() => {
    // The write-in form opens at three, the depth ARBA registration needs and the only depth most
    // hands can fill. A keeper who wants more can still pick 4, 5 or 6 in the modal.
    setBlankTemplateOptions({
      generations: PEDIGREE_BLANK_WRITE_IN_GENERATIONS,
      includeFarmHeader: true,
    });
    setPedigreePrintOptions((prev) => ({
      ...prev,
      breederContactLine: prev.breederContactLine || buildDefaultBreederContactLine(settings),
    }));
    setShowBlankTemplateModal(true);
  }, [settings]);

  // Strictly species-isolated and sex-matching candidate parents when filling an empty slot
  const allSafeLinkCandidates = useMemo(() => {
    if (!linkingSlot || !linkingSlot.childAnimalId) return [];
    const childId = linkingSlot.childAnimalId;
    const wantMale = linkingSlot.expectedSex === 'Male';
    return animals.filter((c) => {
      const sexOk = wantMale ? c.sex === 'Male' : c.sex === 'Female';
      return sexOk && c.id !== childId && !wouldCreateCycle(childId, c.id, herdById);
    });
  }, [linkingSlot, animals, herdById]);

  const archivedLinkCount = useMemo(
    () => allSafeLinkCandidates.filter((c) => isAnimalArchived(c)).length,
    [allSafeLinkCandidates]
  );

  const deferredLinkSearchQuery = useDeferredValue(linkSearchQuery);
  const visibleLinkCandidates = useMemo(() => {
    const base = includeArchivedInLink
      ? allSafeLinkCandidates
      : allSafeLinkCandidates.filter((c) => !isAnimalArchived(c));
    if (!includeArchivedInLink) return base;
    const q = foldSearchText(deferredLinkSearchQuery);
    if (!q) return base;
    return base.filter((c) =>
      foldSearchText(
        [c.name, c.tattoo, c.breed, c.variety, c.registrationNumber].join(' ')
      ).includes(q)
    );
  }, [allSafeLinkCandidates, includeArchivedInLink, deferredLinkSearchQuery]);

  return {
    allSafeLinkCandidates,
    archivedLinkCount,
    blankTemplateOptions,
    closeLinkingDialog,
    creatingParentSlot,
    familyPortraitPhotosByAnimalId,
    handleOpenBlankTemplateModal,
    handleOpenPrintModal,
    hydratedSubjectPhoto,
    includeArchivedInLink,
    linkSearchQuery,
    linkingDialogRef,
    linkingSlot,
    pedigreeDocMode,
    pedigreePrintOptions,
    printHydrating,
    printIncludePhoto,
    setBlankTemplateOptions,
    setCreatingParentSlot,
    setFamilyPortraitPhotosByAnimalId,
    setHydratedSubjectPhoto,
    setIncludeArchivedInLink,
    setLinkSearchQuery,
    setLinkingSlot,
    setPedigreeDocMode,
    setPedigreePrintOptions,
    setPrintHydrating,
    setPrintIncludePhoto,
    setShowBlankTemplateModal,
    setShowPrintModal,
    showBlankTemplateModal,
    showPrintModal,
    visibleLinkCandidates,
  };
}

