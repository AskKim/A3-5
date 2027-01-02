/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Show validation, save, submit and document-preview handlers for the Shows screen.
 *
 * PART 1 — FOR HUMANS: Show validation, save, submit and document-preview handlers for the Shows screen.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Helper module; see the exported functions and types for exact contracts.
 */
import React from 'react';
import { isImageFileLike } from '../../domain/inputSanitization';
import {
  Animal,
  ShowAnimalResult,
  ShowEvent,
  WorkspaceSettings,
} from '../../domain/models';
import {
  normalizeShowResults,
  showResultsAfterTodayMessage,
} from '@askkim/pedigree-shows/showResults';
import {
  evaluateShowWithdrawalConflicts,
  ShowWithdrawalConflictEvaluation,
} from '../../domain/alerts';
import type { SpeciesDashboardStore } from '../speciesDashboardStoreProps';
import type { ShowsScreenHandlerCtx } from './showsScreenState';

export function useShowsScreenSaveHandlers(ctx: ShowsScreenHandlerCtx) {
  const {
    animals, careLogs, speciesProfile, settings, herdById, today,
    onSaveShow,
    setShowDocSyncBreeder,
    showEditorOpen, editingShowId, editingShowRev,
    showName, showLocation, showSanction, showDateIso, showDeadlineIso, showNotes,
    showAnimalIds, showResultsByAnimalId,
    showDocPreview,
    showDateWithdrawalByAnimalId,
    setShowEditorOpen, setEditingShowId, setEditingShowRev,
    setShowName, setShowLocation, setShowSanction, setShowDateIso, setShowDeadlineIso, setShowNotes,
    setShowAnimalIds, setShowResultsByAnimalId,
    setShowPhotoError, setShowFormError, setShowDateError,
    setPendingShowWithdrawalWarning, setShowDocPreview,
  } = ctx;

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
    const addressParts = [
      settings.breederAddress,
      settings.breederLocation,
      settings.breederZip,
      settings.breederCountry,
    ]
      .map((part) => (part || '').trim())
      .filter(Boolean);
    setShowDocSyncBreeder(false);
    setShowDocPreview({
      show,
      kind,
      division: 'Open',
      exhibitorName: settings.breederName || '',
      exhibitorAddress: addressParts.join(', '),
      exhibitorPhone: settings.breederPhone || '',
      exhibitorEmail: settings.breederEmail || '',
      exhibitorArbaNumber: '',
      secretaryEmail: '',
      entryFeePerAnimal: '',
      remarkLayout: '4up',
      includeFurWool: false,
    });
  };

  return {
    validateShowDraft,
    executeSaveShow,
    submitShow,
    openShowDocumentPreview,
  };
}
