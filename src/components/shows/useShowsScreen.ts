/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: All the state, memos and handlers for the Shows & Events screen.
 * PART 2 — FOR AI / DEVELOPERS: Moved out of `ShowsScreen.tsx` so the host stays small.
 * Parts receive this `state` object.
 */
import React from 'react';
import { useCallback, useId, useMemo, useRef, useState } from 'react';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { isModulePanelOn } from '../../app/moduleHiderIds';
import { isImageFileLike, sanitizeFileName } from '../../domain/inputSanitization';
import {
  Animal,
  CareLog,
  SHOW_SANCTIONS,
  ShowAnimalResult,
  ShowEvent,
  SpeciesProfile,
  WorkspaceSettings,
  isAnimalArchived,
} from '../../domain/models';
import {
  computeAnimalShowSummary,
  mergeEnteredAnimalIdsWithResults,
  normalizeShowResults,
} from '@askkim/pedigree-shows/showResults';
import { evaluateShowEntryPreflight } from '../../domain/showEntryCheck';
import {
  buildShowDocumentFileName,
  buildShowEntryMailtoUrl,
  buildShowEntryPlainTextSummary,
  generateShowEntryFormHtml,
  generateShowRemarkCardsHtml,
  RemarkCardLayoutMode,
  ShowEntryDivision,
} from '@askkim/pedigree-shows/showDocuments';
import { getImageOptimizerPort } from '@app/ports/imageOptimizer';
import { randomHexToken } from '@engine/primitives/randomToken';
import { nowEpochMs } from '../../domain/models/helpers';
import type { SpeciesDashboardStore } from '../speciesDashboardStoreProps';
import { buildWithdrawalByAnimalMap, AnimalWithdrawalEvaluation } from '../../domain/alerts';
import { useShowsScreenHandlers } from './showsScreenHandlers';
import type { ShowsScreenHandlerCtx } from './showsScreenState';
import { ShowsScreenState, ShowsScreenStateDocPreview } from './showsScreenState';
const SHOW_SANCTIONS_ARR = SHOW_SANCTIONS;

export function useShowsScreen(
  shows: ShowEvent[],
  animals: Animal[],
  careLogs: CareLog[],
  speciesProfile: SpeciesProfile,
  settings: WorkspaceSettings,
  herdById: Map<string, Animal>,
  today: string,
  onBackToHub: () => void,
  onOpenAnimal: (animalId: string) => void,
  onSaveShow: SpeciesDashboardStore['saveShow'],
  onDeleteShow: SpeciesDashboardStore['deleteShow'],
  onUpdateSettings?: SpeciesDashboardStore['updateSettings']
): ShowsScreenState {
  const baseId = useId();
  const woolModuleVisible = isModulePanelOn('wool');
  const activeAnimals = useMemo(
    () => animals.filter((animal) => !isAnimalArchived(animal)),
    [animals]
  );
  const legCountByAnimalId = useMemo(
    () =>
      new Map(
        animals.map((animal) => [
          animal.id,
          computeAnimalShowSummary(animal, shows, careLogs).effectiveLegs,
        ])
      ),
    [animals, shows, careLogs]
  );
  const addShowButtonRef = useRef<HTMLButtonElement>(null);
  const [showEditorOpen, setShowEditorOpen] = useState(false);
  const [editingShowId, setEditingShowId] = useState<string | null>(null);
  const [editingShowRev, setEditingShowRev] = useState<number | undefined>(undefined);
  const showSubmitLock = useAsyncSubmitLock({ postSettleCooldownMs: 250 });
  const [packingShowId, setPackingShowId] = useState<string>('');
  const [checkedPacking, setCheckedPacking] = useState<Set<string>>(new Set());

  const [showName, setShowName] = useState('');
  const [showLocation, setShowLocation] = useState('');
  const [showSanction, setShowSanction] = useState(SHOW_SANCTIONS_ARR[0]);
  const [showDateIso, setShowDateIso] = useState('');
  const [showDeadlineIso, setShowDeadlineIso] = useState('');
  const [showNotes, setShowNotes] = useState('');
  const [showAnimalIds, setShowAnimalIds] = useState<string[]>([]);
  const [showResultsByAnimalId, setShowResultsByAnimalId] = useState<
    Record<string, ShowAnimalResult>
  >({});
  const [showIncludeArchivedEntries, setShowIncludeArchivedEntries] = useState(false);
  const [showPhotoBusyAnimalId, setShowPhotoBusyAnimalId] = useState<string | null>(null);
  const [showPhotoError, setShowPhotoError] = useState<string | null>(null);
  const [showFormError, setShowFormError] = useState<string | null>(null);
  const [showDateError, setShowDateError] = useState<string | null>(null);
  const [eLegLightbox, setELegLightbox] = useState<{
    imageUrl: string;
    title: string;
    subtitle?: string;
  } | null>(null);
  const [pendingShowWithdrawalWarning, setPendingShowWithdrawalWarning] =
    useState<any>(null);
  const [showDocPreview, setShowDocPreview] = useState<ShowsScreenStateDocPreview>(null);
  const [showDocSyncBreeder, setShowDocSyncBreeder] = useState(false);

  const showDateWithdrawalByAnimalId = useMemo<Map<string, AnimalWithdrawalEvaluation>>(
    () =>
      showEditorOpen && showDateIso
        ? buildWithdrawalByAnimalMap(careLogs, { todayIso: showDateIso })
        : new Map(),
    [showEditorOpen, showDateIso, careLogs]
  );

  const showEntryPreflightByShow = useMemo(
    () =>
      shows.map((show) => ({
        show,
        result: evaluateShowEntryPreflight({
          animals,
          enteredAnimalIds: mergeEnteredAnimalIdsWithResults(
            show.enteredAnimalIds ?? [],
            show.results
          ),
          careLogs,
          todayIso: today,
          showDateIso: show.eventDateIso,
        }),
      })),
    [shows, animals, careLogs, today]
  );
  const showEntryPreflightBlockerCount = showEntryPreflightByShow.reduce(
    (n, entry) => n + entry.result.blockers.length,
    0
  );

  const renderedShowDocument = useMemo(() => {
    if (!showDocPreview) return null;
    const entryOpts = {
      division: showDocPreview.division,
      exhibitorName: showDocPreview.exhibitorName,
      exhibitorWorkspace: settings.workspaceName,
      exhibitorAddress: showDocPreview.exhibitorAddress,
      exhibitorPhone: showDocPreview.exhibitorPhone,
      exhibitorEmail: showDocPreview.exhibitorEmail,
      exhibitorArbaNumber: showDocPreview.exhibitorArbaNumber,
      secretaryEmail: showDocPreview.secretaryEmail,
      entryFeePerAnimal: showDocPreview.entryFeePerAnimal,
      defaultEnterFurWool: showDocPreview.includeFurWool,
      woolModuleVisible,
    };
    if (showDocPreview.kind === 'entry_form') {
      return {
        title: `Show Entry Form — ${showDocPreview.show.name}`,
        filename: buildShowDocumentFileName(showDocPreview.show, 'entry-form'),
        html: generateShowEntryFormHtml(
          showDocPreview.show,
          animals,
          speciesProfile,
          settings,
          entryOpts
        ),
        mailtoUrl: buildShowEntryMailtoUrl(
          showDocPreview.show,
          animals,
          speciesProfile,
          settings,
          entryOpts
        ),
        plainTextSummary: buildShowEntryPlainTextSummary(
          showDocPreview.show,
          animals,
          speciesProfile,
          settings,
          entryOpts
        ),
      };
    }
    return {
      title: `Show Remark Cards — ${showDocPreview.show.name}`,
      filename: buildShowDocumentFileName(showDocPreview.show, 'remark-cards'),
      html: generateShowRemarkCardsHtml(
        showDocPreview.show,
        animals,
        speciesProfile,
        settings,
        {
          layoutMode: showDocPreview.remarkLayout,
          division: showDocPreview.division,
          exhibitorName: showDocPreview.exhibitorName || settings.breederName || settings.workspaceName,
          includeExistingJudgeNotes: true,
          woolModuleVisible,
        }
      ),
      mailtoUrl: undefined,
      plainTextSummary: buildShowEntryPlainTextSummary(
        showDocPreview.show,
        animals,
        speciesProfile,
        settings,
        entryOpts
      ),
    };
  }, [showDocPreview, animals, speciesProfile, settings, woolModuleVisible]);

  const updateShowDocPreviewField = useCallback(
    (
      field:
        | 'exhibitorName'
        | 'exhibitorAddress'
        | 'exhibitorPhone'
        | 'exhibitorEmail'
        | 'exhibitorArbaNumber',
      value: string
    ) => {
      setShowDocPreview((prev) => (prev ? { ...prev, [field]: value } : prev));
      if (!showDocSyncBreeder || !onUpdateSettings) return;
      const patch: Partial<WorkspaceSettings> =
        field === 'exhibitorName'
          ? { breederName: value.trim() }
          : field === 'exhibitorAddress'
            ? { breederAddress: value.trim() }
            : field === 'exhibitorPhone'
              ? { breederPhone: value.trim() }
              : field === 'exhibitorEmail'
                ? { breederEmail: value.trim() }
                : {};
      if (Object.keys(patch).length > 0) void onUpdateSettings(patch, { silent: true });
    },
    [showDocSyncBreeder, onUpdateSettings]
  );

  const handleShowDocSyncBreeder = useCallback(
    (checked: boolean) => {
      setShowDocSyncBreeder(checked);
      if (checked && onUpdateSettings && showDocPreview) {
        void onUpdateSettings(
          {
            breederName: showDocPreview.exhibitorName.trim(),
            breederAddress: showDocPreview.exhibitorAddress.trim(),
            breederPhone: showDocPreview.exhibitorPhone.trim(),
            breederEmail: showDocPreview.exhibitorEmail.trim(),
          },
          { silent: true }
        );
      }
    },
    [onUpdateSettings, showDocPreview]
  );

  const ctx: ShowsScreenHandlerCtx = {
    shows, animals, careLogs, speciesProfile, settings, herdById, today,
    onSaveShow, onDeleteShow, onUpdateSettings,
    showSubmitLock,
    showEditorOpen, editingShowId, editingShowRev,
    showName, showLocation, showSanction, showDateIso, showDeadlineIso, showNotes,
    showAnimalIds, showResultsByAnimalId, showIncludeArchivedEntries,
    showPhotoBusyAnimalId: null, showFormError, showDateError,
    eLegLightbox, pendingShowWithdrawalWarning, showDocPreview,
    showDateWithdrawalByAnimalId,
    setShowEditorOpen, setEditingShowId, setEditingShowRev,
    setShowName, setShowLocation, setShowSanction, setShowDateIso, setShowDeadlineIso, setShowNotes,
    setShowAnimalIds, setShowResultsByAnimalId, setShowIncludeArchivedEntries,
    setShowPhotoError, setShowFormError, setShowDateError,
    setELegLightbox, setPendingShowWithdrawalWarning, setShowDocPreview, setShowDocSyncBreeder,
    addShowButtonRef,
    setShowPhotoBusyAnimalId,
  };

  const handlers = useShowsScreenHandlers(ctx);

  const state: ShowsScreenState = {
    baseId,
    woolModuleVisible,
    today,
    animals,
    herdById,
    speciesProfile,
    settings,
    activeAnimals,
    legCountByAnimalId,
    addShowButtonRef,
    showEditorOpen,
    editingShowId,
    editingShowRev,
    showSubmitLock,
    packingShowId,
    checkedPacking,
    showName,
    showLocation,
    showSanction,
    showDateIso,
    showDeadlineIso,
    showNotes,
    showAnimalIds,
    showResultsByAnimalId,
    showIncludeArchivedEntries,
    showPhotoBusyAnimalId,
    showPhotoError,
    showFormError,
    showDateError,
    eLegLightbox,
    pendingShowWithdrawalWarning,
    showDocPreview,
    showDocSyncBreeder,
    updateShowDocPreviewField,
    setShowDocSyncBreeder: handleShowDocSyncBreeder,
    showEditorDialogRef: handlers.showEditorDialogRef,
    eLegLightboxRef: handlers.eLegLightboxRef,
    showDateWithdrawalByAnimalId,
    showEntryPreflightByShow,
    showEntryPreflightBlockerCount,
    renderedShowDocument,
    handleDeleteShow: handlers.handleDeleteShow,
    closeShowEditor: handlers.closeShowEditor,
    openNewShowEditor: handlers.openNewShowEditor,
    openEditShowEditor: handlers.openEditShowEditor,
    updateAnimalShowResult: handlers.updateAnimalShowResult,
    toggleAnimalShowAward: handlers.toggleAnimalShowAward,
    handleUploadELegFiles: handlers.handleUploadELegFiles,
    validateShowDraft: handlers.validateShowDraft,
    executeSaveShow: handlers.executeSaveShow,
    submitShow: handlers.submitShow,
    openShowDocumentPreview: handlers.openShowDocumentPreview,
    closeELegLightbox: handlers.closeELegLightbox,
    setPackingShowId,
    setCheckedPacking,
    setShowName,
    setShowLocation,
    setShowSanction,
    setShowDateIso,
    setShowDeadlineIso,
    setShowNotes,
    setShowAnimalIds,
    setShowResultsByAnimalId,
    setShowIncludeArchivedEntries,
    setShowPhotoError,
    setShowDocPreview,
    setShowDateError,
    setELegLightbox,
    setPendingShowWithdrawalWarning,
  };
  return state;
}
