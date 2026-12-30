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
import { DialogScrollBody, DialogShell } from '../DialogShell';
import { PrintPreviewModal } from '../PrintPreviewModal';
import { SpeciesShowsHeader } from '../speciesDashboard/SpeciesShowsHeader';
import { SpeciesShowsList } from '../speciesDashboard/SpeciesShowsList';
import { SpeciesShowEditorHeader } from '../speciesDashboard/SpeciesShowEditorHeader';
import { SpeciesShowWithdrawalWarning } from '../speciesDashboard/SpeciesShowWithdrawalWarning';
import { SpeciesShowResultsEditor } from '../speciesDashboard/SpeciesShowResultsEditor';
import { SpeciesShowFieldsGrid } from '../speciesDashboard/SpeciesShowFieldsGrid';
import { SpeciesShowFooter } from '../speciesDashboard/SpeciesShowFooter';
import { CertificateLightbox } from '../speciesDashboard/CertificateLightbox';
import { ShowsTransferCard } from './ShowsTransferCard';
import {
  AnimalWithdrawalEvaluation,
  buildWithdrawalByAnimalMap,
  evaluateShowWithdrawalConflicts,
  ShowWithdrawalConflictEvaluation,
} from '../../domain/alerts';
import {
  Animal,
  CareLog,
  SHOW_SANCTIONS,
  ShowAnimalResult,
  ShowAwardCode,
  ShowELegAttachment,
  ShowEvent,
  SpeciesProfile,
  WorkspaceSettings,
  isAnimalArchived,
} from '../../domain/models';
import {
  computeAnimalShowSummary,
  MAX_SHOW_ELEG_ATTACHMENTS_PER_RESULT,
  mergeEnteredAnimalIdsWithResults,
  normalizeShowResults,
  showResultsAfterTodayMessage,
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
} from '../../domain/showDocuments';
import { getImageOptimizerPort } from '@app/ports/imageOptimizer';
import { randomHexToken } from '@engine/primitives/randomToken';
import { nowEpochMs } from '../../domain/models/helpers';
import type { SpeciesDashboardStore } from '../speciesDashboardStoreProps';

const EMPTY_WITHDRAWAL_MAP = new Map<string, AnimalWithdrawalEvaluation>();

type ShowsScreenStateDocPreview = {
  show: ShowEvent;
  kind: 'entry_form' | 'remark_cards';
  division: ShowEntryDivision;
  exhibitorName: string;
  exhibitorAddress: string;
  exhibitorPhone: string;
  exhibitorEmail: string;
  exhibitorArbaNumber: string;
  secretaryEmail: string;
  entryFeePerAnimal: string;
  remarkLayout: RemarkCardLayoutMode;
  includeFurWool: boolean;
} | null;

export interface ShowsScreenState {
  baseId: string;
  woolModuleVisible: boolean;
  today: string;
  animals: Animal[];
  herdById: Map<string, Animal>;
  speciesProfile: SpeciesProfile;
  settings: WorkspaceSettings;
  activeAnimals: Animal[];
  legCountByAnimalId: Map<string, number>;
  addShowButtonRef: React.RefObject<HTMLButtonElement | null>;
  showEditorOpen: boolean;
  editingShowId: string | null;
  editingShowRev: number | undefined;
  showSubmitLock: ReturnType<typeof useAsyncSubmitLock>;
  packingShowId: string;
  checkedPacking: Set<string>;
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
  showPhotoError: string | null;
  showFormError: string | null;
  showDateError: string | null;
  eLegLightbox: { imageUrl: string; title: string; subtitle?: string } | null;
  pendingShowWithdrawalWarning: ShowWithdrawalConflictEvaluation | null;
  showDocPreview: {
    show: ShowEvent;
    kind: 'entry_form' | 'remark_cards';
    division: ShowEntryDivision;
    exhibitorName: string;
    exhibitorAddress: string;
    exhibitorPhone: string;
    exhibitorEmail: string;
    exhibitorArbaNumber: string;
    secretaryEmail: string;
    entryFeePerAnimal: string;
    remarkLayout: RemarkCardLayoutMode;
    includeFurWool: boolean;
  } | null;
  showEditorDialogRef: React.RefObject<HTMLDivElement | null>;
  eLegLightboxRef: React.RefObject<HTMLDivElement | null>;
  showDateWithdrawalByAnimalId: Map<string, AnimalWithdrawalEvaluation>;
  showEntryPreflightByShow: { show: ShowEvent; result: ReturnType<typeof evaluateShowEntryPreflight> }[];
  showEntryPreflightBlockerCount: number;
  renderedShowDocument: any;
  // handlers
  handleDeleteShow: (showId: string) => void;
  closeShowEditor: () => void;
  openNewShowEditor: () => void;
  openEditShowEditor: (show: ShowEvent) => void;
  updateAnimalShowResult: (animalId: string, updater: (prev: ShowAnimalResult) => ShowAnimalResult) => void;
  toggleAnimalShowAward: (animalId: string, award: ShowAwardCode) => void;
  handleUploadELegFiles: (animalId: string, files: FileList | null) => Promise<void>;
  validateShowDraft: () => boolean;
  executeSaveShow: () => Promise<void>;
  submitShow: (e: React.FormEvent) => Promise<void>;
  openShowDocumentPreview: (show: ShowEvent, kind: 'entry_form' | 'remark_cards') => void;
  closeELegLightbox: () => void;
  setPackingShowId: (v: string) => void;
  setCheckedPacking: (v: Set<string>) => void;
  setShowName: (v: string) => void;
  setShowLocation: (v: string) => void;
  setShowSanction: (v: string) => void;
  setShowDateIso: (v: string) => void;
  setShowDeadlineIso: (v: string) => void;
  setShowNotes: (v: string) => void;
  setShowAnimalIds: React.Dispatch<React.SetStateAction<string[]>>;
  setShowResultsByAnimalId: React.Dispatch<React.SetStateAction<Record<string, ShowAnimalResult>>>;
  setShowIncludeArchivedEntries: (v: boolean) => void;
  setShowPhotoError: (v: string | null) => void;
  setShowDocPreview: React.Dispatch<React.SetStateAction<ShowsScreenStateDocPreview>>;
  setShowDateError: (v: string | null) => void;
  setELegLightbox: (v: ShowsScreenState['eLegLightbox']) => void;
  setPendingShowWithdrawalWarning: (v: ShowWithdrawalConflictEvaluation | null) => void;
}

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
  onDeleteShow: SpeciesDashboardStore['deleteShow']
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
  const [showSanction, setShowSanction] = useState(SHOW_SANCTIONS[0]);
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
    useState<ShowWithdrawalConflictEvaluation | null>(null);
  const [showDocPreview, setShowDocPreview] = useState<ShowsScreenStateDocPreview>(null);

  const handleDeleteShow = useCallback(
    (showId: string) => {
      onDeleteShow(showId);
      addShowButtonRef.current?.focus();
    },
    [onDeleteShow]
  );

  const closeShowEditor = useCallback(() => {
    setPendingShowWithdrawalWarning(null);
    setShowPhotoError(null);
    setShowFormError(null);
    setShowDateError(null);
    setShowEditorOpen(false);
  }, []);

  const showEditorDialogRef = useAccessibleDialog({
    isOpen: showEditorOpen,
    onClose: closeShowEditor,
    closeOnEscape: !eLegLightbox,
  });

  const closeELegLightbox = useCallback(() => setELegLightbox(null), []);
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

  const showDateWithdrawalByAnimalId = useMemo<Map<string, AnimalWithdrawalEvaluation>>(
    () =>
      showEditorOpen && showDateIso
        ? buildWithdrawalByAnimalMap(careLogs, { todayIso: showDateIso })
        : EMPTY_WITHDRAWAL_MAP,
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
    setShowPhotoBusyAnimalId(animalId);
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
      setShowPhotoBusyAnimalId(null);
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
    await showSubmitLock.runLocked(async () => {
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

  // Build the state object.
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
    showEditorDialogRef,
    eLegLightboxRef,
    showDateWithdrawalByAnimalId,
    showEntryPreflightByShow,
    showEntryPreflightBlockerCount,
    renderedShowDocument,
    handleDeleteShow,
    closeShowEditor,
    openNewShowEditor,
    openEditShowEditor,
    updateAnimalShowResult,
    toggleAnimalShowAward,
    handleUploadELegFiles,
    validateShowDraft,
    executeSaveShow,
    submitShow,
    openShowDocumentPreview,
    closeELegLightbox,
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
