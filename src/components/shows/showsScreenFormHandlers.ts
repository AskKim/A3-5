/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Show create/edit handlers and result/upload handlers for the Shows screen.
 *
 * PART 1 — FOR HUMANS: Show create and edit handlers and result and certificate upload handlers for the Shows screen.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Helper module; see the exported functions and types for exact contracts.
 */
import React, { useCallback } from 'react';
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
  MAX_SHOW_ELEG_ATTACHMENTS_PER_RESULT,
  mergeEnteredAnimalIdsWithResults,
  normalizeShowResults,
} from '@askkim/pedigree-shows/showResults';
import { getImageOptimizerPort } from '@app/ports/imageOptimizer';
import { randomHexToken } from '@engine/primitives/randomToken';
import { nowEpochMs } from '../../domain/models/helpers';
import { SHOW_SANCTIONS } from '../../domain/models';
import type { SpeciesDashboardStore } from '../speciesDashboardStoreProps';
import type { ShowsScreenHandlerCtx } from './showsScreenState';

export function useShowsScreenFormHandlers(ctx: ShowsScreenHandlerCtx) {
  const {
    animals, speciesProfile, settings, herdById, today,
    showEditorOpen, editingShowId, editingShowRev,
    showName, showLocation, showSanction, showDateIso, showDeadlineIso, showNotes,
    showAnimalIds, showResultsByAnimalId, showIncludeArchivedEntries,
    setShowEditorOpen, setEditingShowId, setEditingShowRev,
    setShowName, setShowLocation, setShowSanction, setShowDateIso, setShowDeadlineIso, setShowNotes,
    setShowAnimalIds, setShowResultsByAnimalId, setShowIncludeArchivedEntries,
    setShowPhotoError, setShowFormError, setShowDateError,
    setPendingShowWithdrawalWarning,
  } = ctx;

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
      return a ? !animals.some((act: Animal) => act.id === a.id) : false;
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
    setShowResultsByAnimalId((prev: Record<string, ShowAnimalResult>) => {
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
          ? prev.awards.filter((code: ShowAwardCode) => code !== award)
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

  return {
    openNewShowEditor,
    openEditShowEditor,
    updateAnimalShowResult,
    toggleAnimalShowAward,
    handleUploadELegFiles,
  };
}
