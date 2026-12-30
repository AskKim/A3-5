/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Show create/edit/delete, result, upload, validation and save handlers for the Shows screen.
 */
import React, { useCallback } from 'react';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { isImageFileLike, sanitizeFileName } from '../../domain/inputSanitization';
import {
  Animal,
  ShowAnimalResult,
  ShowAwardCode,
  ShowELegAttachment,
  ShowEvent,
  WorkspaceSettings,
} from '../../domain/models';
import {
  computeAnimalShowSummary,
  MAX_SHOW_ELEG_ATTACHMENTS_PER_RESULT,
  mergeEnteredAnimalIdsWithResults,
  normalizeShowResults,
  showResultsAfterTodayMessage,
} from '@askkim/pedigree-shows/showResults';
import {
  evaluateShowWithdrawalConflicts,
  ShowWithdrawalConflictEvaluation,
} from '../../domain/alerts';
import { getImageOptimizerPort } from '@app/ports/imageOptimizer';
import { randomHexToken } from '@engine/primitives/randomToken';
import { nowEpochMs } from '../../domain/models/helpers';
import { SHOW_SANCTIONS } from '../../domain/models';
import type { SpeciesDashboardStore } from '../speciesDashboardStoreProps';
import type { ShowsScreenStateDocPreview } from './showsScreenState';

export interface ShowsScreenHandlerCtx {
  shows: ShowEvent[];
  animals: Animal[];
  careLogs: any[];
  speciesProfile: any;
  settings: WorkspaceSettings;
  herdById: Map<string, Animal>;
  today: string;
  onSaveShow: SpeciesDashboardStore['saveShow'];
  onDeleteShow: SpeciesDashboardStore['deleteShow'];
  showEditorOpen: boolean;
  editingShowId: string | null;
  editingShowRev: number | undefined;
  showName: string;
  showLocation: string;
  showSanction: string;
  showDateIso: string;
  showDeadlineIso: string;
  showNotes: string;
  showAnimalIds: string[];
  showResultsByAnimalId: Record<string, ShowAnimalResult>;
  showIncludeArchivedEntries: boolean;
  showPhotoBusyAnimalId: string | null;
  showSubmitLock: any;
  showFormError: string | null;
  showDateError: string | null;
  eLegLightbox: { imageUrl: string; title: string; subtitle?: string } | null;
  pendingShowWithdrawalWarning: ShowWithdrawalConflictEvaluation | null;
  showDocPreview: ShowsScreenStateDocPreview;
  showDateWithdrawalByAnimalId: Map<string, any>;
  setShowEditorOpen: (v: boolean) => void;
  setEditingShowId: (v: string | null) => void;
  setEditingShowRev: (v: number | undefined) => void;
  setShowName: (v: string) => void;
  setShowLocation: (v: string) => void;
  setShowSanction: (v: string) => void;
  setShowDateIso: (v: string) => void;
  setShowDeadlineIso: (v: string) => void;
  setShowNotes: (v: string) => void;
  setShowAnimalIds: React.Dispatch<React.SetStateAction<string[]>>;
  setShowResultsByAnimalId: React.Dispatch<React.SetStateAction<Record<string, ShowAnimalResult>>>;
  setShowIncludeArchivedEntries: (v: boolean) => void;
  setShowPhotoBusyAnimalId: (v: string | null) => void;
  setShowPhotoError: (v: string | null) => void;
  setShowFormError: (v: string | null) => void;
  setShowDateError: (v: string | null) => void;
  setELegLightbox: (v: any) => void;
  setPendingShowWithdrawalWarning: (v: ShowWithdrawalConflictEvaluation | null) => void;
  setShowDocPreview: React.Dispatch<React.SetStateAction<ShowsScreenStateDocPreview>>;
  addShowButtonRef: React.RefObject<HTMLButtonElement | null>;
}

export function useShowsScreenHandlers(ctx: ShowsScreenHandlerCtx) {
  const {
    shows, animals, careLogs, speciesProfile, settings, herdById, today,
    onSaveShow, onDeleteShow,
    showEditorOpen, editingShowId, editingShowRev,
    showName, showLocation, showSanction, showDateIso, showDeadlineIso, showNotes,
    showAnimalIds, showResultsByAnimalId, showIncludeArchivedEntries,
    showFormError, showDateError, eLegLightbox, pendingShowWithdrawalWarning, showDocPreview,
    showDateWithdrawalByAnimalId,
    setShowEditorOpen, setEditingShowId, setEditingShowRev,
    setShowName, setShowLocation, setShowSanction, setShowDateIso, setShowDeadlineIso, setShowNotes,
    setShowAnimalIds, setShowResultsByAnimalId, setShowIncludeArchivedEntries,
    setShowPhotoError, setShowFormError, setShowDateError,
    setELegLightbox, setPendingShowWithdrawalWarning, setShowDocPreview,
    addShowButtonRef,
  } = ctx;

  const handleDeleteShow = useCallback(
    (showId: string) => {
      onDeleteShow(showId);
      addShowButtonRef.current?.focus();
    },
    [onDeleteShow, addShowButtonRef]
  );

  const closeShowEditor = useCallback(() => {
    setPendingShowWithdrawalWarning(null);
    setShowPhotoError(null);
    setShowFormError(null);
    setShowDateError(null);
    setShowEditorOpen(false);
  }, [setPendingShowWithdrawalWarning, setShowPhotoError, setShowFormError, setShowDateError, setShowEditorOpen]);

  const showEditorDialogRef = useAccessibleDialog({
    isOpen: showEditorOpen,
    onClose: closeShowEditor,
    closeOnEscape: !eLegLightbox,
  });

  const closeELegLightbox = useCallback(() => setELegLightbox(null), [setELegLightbox]);
  const eLegLightboxRef = useAccessibleDialog({
    isOpen: Boolean(eLegLightbox),
    onClose: closeELegLightbox,
  });

  const openNewShowEditor = () => {
    setEditingShowId(null);
    setEditingShowRev(undefined);
    setShowName('');
    setShowLocation('');
    setShowSanction(SHOW_SANCTIONS[0]);
    setShowDateIso(today);
    setShowDeadlineIso('');
    setShowNotes('');
    setShowAnimalIds([]);
    setShowResultsByAnimalId({});
    setShowIncludeArchivedEntries(false);
    setShowPhotoError(null);
    setShowFormError(null);
    setShowDateError(null);
    setPendingShowWithdrawalWarning(null);
    setShowEditorOpen(true);
  };

  const openEditShowEditor = (show: ShowEvent) => {
    setEditingShowId(show.id);
    setEditingShowRev(show._rev);
    setShowName(show.name);
    setShowLocation(show.location || '');
    setShowSanction(show.sanctioningBody || SHOW_SANCTIONS[0]);
    setShowDateIso(show.eventDateIso || today);
    setShowDeadlineIso(show.entryDeadlineIso || '');
    setShowNotes(show.notes || '');
    const normalizedResults = normalizeShowResults(show.results ?? [], { dropEmpty: false });
    const resultMap: Record<string, ShowAnimalResult> = {};
    for (const r of normalizedResults) {
      resultMap[r.animalId] = r;
    }
    const mergedIds = mergeEnteredAnimalIdsWithResults(
      show.enteredAnimalIds ?? [],
      normalizedResults
    );
    const hasArchived = mergedIds.some((id) => {
      const a = herdById.get(id);
      return a ? !animals.some((act) => act.id === a.id) : false;
    });
    setShowAnimalIds(mergedIds);
    setShowResultsByAnimalId(resultMap);
    setShowIncludeArchivedEntries(hasArchived);
    setShowPhotoError(null);
    setShowFormError(null);
    setShowDateError(null);
    setPendingShowWithdrawalWarning(null);
    setShowEditorOpen(true);
  };

  const updateAnimalShowResult = (
    animalId: string,
    updater: (prev: ShowAnimalResult) => ShowAnimalResult
  ) => {
    setShowResultsByAnimalId((prev) => {
      const base: ShowAnimalResult = prev[animalId] ?? {
        animalId,
        classPlacement: '',
        awards: [],
        judgeName: '',
        judgeNotes: '',
        legsEarned: 0,
        pointsEarned: undefined,
        legCertificateNumber: '',
        eLegAttachments: [],
      };
      return {
        ...prev,
        [animalId]: updater(base),
      };
    });
  };

  const toggleAnimalShowAward = (animalId: string, award: ShowAwardCode) => {
    updateAnimalShowResult(animalId, (prev) => {
      const hasAward = prev.awards.includes(award);
      return {
        ...prev,
        awards: hasAward
          ? prev.awards.filter((code) => code !== award)
          : [...prev.awards, award],
      };
    });
  };

  const handleUploadELegFiles = async (animalId: string, files: FileList | null) => {
    if (!files || files.length === 0) return;
    const existingCount = showResultsByAnimalId[animalId]?.eLegAttachments.length ?? 0;
    const remainingSlots = Math.max(0, MAX_SHOW_ELEG_ATTACHMENTS_PER_RESULT - existingCount);
    if (remainingSlots <= 0) {
      setShowPhotoError(
        `Maximum ${MAX_SHOW_ELEG_ATTACHMENTS_PER_RESULT} e-leg certificates per animal per show reached.`
      );
      return;
    }

    const selected = Array.from(files).filter(isImageFileLike).slice(0, remainingSlots);
    if (selected.length === 0) {
      setShowPhotoError('Please choose a certificate image (JPG, PNG, or WebP).');
      return;
    }
    ctx.setShowPhotoBusyAnimalId(animalId);
    setShowPhotoError(null);
    const addedAttachments: ShowELegAttachment[] = [];
    try {
      for (const file of selected) {
        const optimized = await getImageOptimizerPort().optimizeImageFile(file, settings.imageOptimizationPreset);
        addedAttachments.push({
          id: `eleg-${nowEpochMs().toString(36)}-${randomHexToken(3)}`,
          fileName: optimized.originalFileName || sanitizeFileName(file.name) || 'e-leg-certificate',
          mimeType: optimized.mimeType,
          width: optimized.width,
          height: optimized.height,
          storedBytes: optimized.storedBytes,
          thumbnailDataUrl: optimized.thumbnailDataUrl,
          dataUrl: optimized.dataUrl,
          addedAtIso: new Date().toISOString(),
        });
      }
      if (addedAttachments.length > 0) {
        updateAnimalShowResult(animalId, (prev) => ({
          ...prev,
          eLegAttachments: [
            ...prev.eLegAttachments,
            ...addedAttachments,
          ].slice(0, MAX_SHOW_ELEG_ATTACHMENTS_PER_RESULT),
        }));
      }
    } catch (err) {
      // Surfaced to user via setShowPhotoError.
      setShowPhotoError(err instanceof Error ? err.message : 'Unable to process the certificate image.');
    } finally {
      ctx.setShowPhotoBusyAnimalId(null);
    }
  };

  const validateShowDraft = (): boolean => {
    if (!showName.trim()) {
      setShowFormError('Add a show name to save.');
      setShowDateError(null);
      return false;
    }
    if (!showLocation.trim()) {
      setShowFormError('Add a show location to save.');
      setShowDateError(null);
      return false;
    }
    if (showAnimalIds.length === 0) {
      setShowFormError('Add at least one animal to the show string to save.');
      setShowDateError(null);
      return false;
    }
    if (!showDateIso) {
      setShowFormError('Pick the show date first.');
      setShowDateError(null);
      return false;
    }
    setShowFormError(null);
    const enteredIds = showAnimalIds.slice(0, 50);
    const rawResults = enteredIds
      .map((id) => showResultsByAnimalId[id])
      .filter((r): r is ShowAnimalResult => Boolean(r));
    const cleanResults = normalizeShowResults(rawResults, { dropEmpty: true });
    const dateError = showResultsAfterTodayMessage(
      showDateIso,
      today,
      cleanResults.length > 0
    );
    setShowDateError(dateError);
    if (dateError) return false;
    return true;
  };

  const executeSaveShow = async () => {
    if (!validateShowDraft()) return;
    setPendingShowWithdrawalWarning(null);
    await ctx.showSubmitLock.runLocked(async () => {
      const enteredIds = showAnimalIds.slice(0, 50);
      const rawResults = enteredIds
        .map((id) => showResultsByAnimalId[id])
        .filter((r): r is ShowAnimalResult => Boolean(r));
      const cleanResults = normalizeShowResults(rawResults, { dropEmpty: true });
      const saved = await onSaveShow({
        ...(editingShowId
          ? {
              id: editingShowId,
              ...(editingShowRev !== undefined ? { _rev: editingShowRev } : {}),
            }
          : {}),
        species: speciesProfile.name,
        name: showName.trim(),
        location: showLocation.trim(),
        sanctioningBody: showSanction,
        eventDateIso: showDateIso,
        entryDeadlineIso: showDeadlineIso,
        enteredAnimalIds: enteredIds,
        results: cleanResults.length > 0 ? cleanResults : undefined,
        notes: showNotes.trim(),
      });
      if (saved !== false) {
        setEditingShowId(null);
        setEditingShowRev(undefined);
        setShowName('');
        setShowLocation('');
        setShowNotes('');
        setShowAnimalIds([]);
        setShowResultsByAnimalId({});
        setPendingShowWithdrawalWarning(null);
        setShowEditorOpen(false);
      }
    });
  };

  const submitShow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateShowDraft()) return;
    const enteredAnimals = showAnimalIds
      .map((id) => herdById.get(id))
      .filter((a): a is Animal => Boolean(a));
    const conflictEval = evaluateShowWithdrawalConflicts(
      enteredAnimals,
      showAnimalIds,
      careLogs,
      showDateIso,
      { withdrawalByAnimalIdOnShowDate: showDateWithdrawalByAnimalId }
    );
    if (conflictEval.hasConflict) {
      setPendingShowWithdrawalWarning(conflictEval);
      return;
    }
    await executeSaveShow();
  };

  const openShowDocumentPreview = (
    show: ShowEvent,
    kind: 'entry_form' | 'remark_cards'
  ) => {
    setShowDocPreview({
      show,
      kind,
      division: 'Open',
      exhibitorName: settings.breederName || '',
      exhibitorAddress: '',
      exhibitorPhone: '',
      exhibitorEmail: '',
      exhibitorArbaNumber: '',
      secretaryEmail: '',
      entryFeePerAnimal: '',
      remarkLayout: '4up',
      includeFurWool: false,
    });
  };

  return {
    handleDeleteShow,
    closeShowEditor,
    showEditorDialogRef,
    closeELegLightbox,
    eLegLightboxRef,
    openNewShowEditor,
    openEditShowEditor,
    updateAnimalShowResult,
    toggleAnimalShowAward,
    handleUploadELegFiles,
    validateShowDraft,
    executeSaveShow,
    submitShow,
    openShowDocumentPreview,
  };
}
