/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Shows & Events screen: every show this species is entered in, with its
 * placements, awards, judge notes, E-Leg certificates, entry form and remark cards.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `src/components/ShowsScreen.tsx` — the exhibitor's show work, moved out of `SpeciesDashboardScreen`
 * so `shows` can become its own screen and module. The hub keeps the show summary and a card that
 * opens this screen; the judge's own bookings stay in `JudgeShowsTab`.
 *
 * The state, handlers and dialogs are the dashboard's own code moved verbatim: the editor's fields,
 * the withdrawal guard on the show date, the entry-form/remark-card preview and the E-Leg vault. The
 * screen takes records and store callbacks as props and owns nothing outside this component.
 */
import React, { useCallback, useId, useMemo, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { isModulePanelOn } from '../app/moduleHiderIds';
import { isImageFileLike, sanitizeFileName } from '../domain/inputSanitization';
import { DialogScrollBody, DialogShell } from './DialogShell';
import { PrintPreviewModal } from './PrintPreviewModal';
import { SpeciesShowsHeader } from './speciesDashboard/SpeciesShowsHeader';
import { SpeciesShowsList } from './speciesDashboard/SpeciesShowsList';
import { SpeciesShowEditorHeader } from './speciesDashboard/SpeciesShowEditorHeader';
import { SpeciesShowWithdrawalWarning } from './speciesDashboard/SpeciesShowWithdrawalWarning';
import { SpeciesShowResultsEditor } from './speciesDashboard/SpeciesShowResultsEditor';
import { SpeciesShowFieldsGrid } from './speciesDashboard/SpeciesShowFieldsGrid';
import { SpeciesShowFooter } from './speciesDashboard/SpeciesShowFooter';
import { CertificateLightbox } from './speciesDashboard/CertificateLightbox';
import { ShowsTransferCard } from './shows/ShowsTransferCard';
import {
  AnimalWithdrawalEvaluation,
  buildWithdrawalByAnimalMap,
  evaluateShowWithdrawalConflicts,
  ShowWithdrawalConflictEvaluation,
} from '../domain/alerts';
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
} from '../domain/models';
import {
  computeAnimalShowSummary,
  MAX_SHOW_ELEG_ATTACHMENTS_PER_RESULT,
  mergeEnteredAnimalIdsWithResults,
  normalizeShowResults,
  showResultsAfterTodayMessage,
} from '@askkim/pedigree-shows/showResults';
import { evaluateShowEntryPreflight } from '../domain/showEntryCheck';
import { buildShowPackingList } from '../domain/showPackingList';
import {
  buildShowDocumentFileName,
  buildShowEntryMailtoUrl,
  buildShowEntryPlainTextSummary,
  generateShowEntryFormHtml,
  generateShowRemarkCardsHtml,
  RemarkCardLayoutMode,
  ShowEntryDivision,
} from '../domain/showDocuments';
import { getImageOptimizerPort } from '@app/ports/imageOptimizer';
import { randomHexToken } from '@engine/primitives/randomToken';
import { nowEpochMs } from '../domain/models/helpers';
import type { SpeciesDashboardStore } from './speciesDashboardStoreProps';

const EMPTY_WITHDRAWAL_MAP = new Map<string, AnimalWithdrawalEvaluation>();

export interface ShowsScreenProps {
  shows: ShowEvent[];
  animals: Animal[];
  careLogs: CareLog[];
  speciesProfile: SpeciesProfile;
  settings: WorkspaceSettings;
  herdById: Map<string, Animal>;
  today: string;
  onBackToHub: () => void;
  onOpenAnimal: (animalId: string) => void;
  onSaveShow: SpeciesDashboardStore['saveShow'];
  onDeleteShow: SpeciesDashboardStore['deleteShow'];
}

const SHOW_FIELD_LABEL_CLASS = 'text-base font-semibold uppercase tracking-wide text-[var(--workspace-muted)]';
const SHOW_INPUT_44_CLASS =
  'min-h-[44px] px-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-base';

export function ShowsScreen({
  shows,
  animals,
  careLogs,
  speciesProfile,
  settings,
  herdById,
  today,
  onBackToHub,
  onOpenAnimal,
  onSaveShow,
  onDeleteShow,
}: ShowsScreenProps) {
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

  // Show & Results modal state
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
  const [showDocPreview, setShowDocPreview] = useState<{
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
  } | null>(null);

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


  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h1 id="page-title" className="font-display text-lg font-semibold">
            Shows &amp; Events
          </h1>
          <p className="text-base text-[var(--workspace-muted)]">
            Show strings, entries, placements, awards and E-Legs for {speciesProfile.name}
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToHub}
          className="min-h-[44px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] text-base font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Back to {speciesProfile.name} Hub
        </button>
      </div>

      <ShowsTransferCard
        shows={shows}
        animals={animals}
        speciesName={speciesProfile.name}
        workspaceName={settings.workspaceName}
        today={today}
        onSaveShow={onSaveShow}
      />

      <section
        className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-5 space-y-3"
        role="status"
        aria-live="polite"
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h2 className="font-display text-base font-semibold">Entry preflight check</h2>
          <span className="text-base text-[var(--workspace-muted)]">
            {showEntryPreflightBlockerCount === 0
              ? 'No blockers'
              : `${showEntryPreflightBlockerCount} blocker${showEntryPreflightBlockerCount === 1 ? '' : 's'}`}
          </span>
        </div>
        {showEntryPreflightBlockerCount === 0 ? (
          <p className="text-base text-[var(--workspace-muted)]">
            Every entered animal passes the ear #, variety, sex, recent weight and withdrawal checks.
          </p>
        ) : (
          <ul className="space-y-1.5">
            {showEntryPreflightByShow.map(({ show, result }) =>
              result.blockers.length === 0
                ? null
                : result.blockers.map((blocker, idx) => (
                    <li
                      key={`${show.id}-${blocker.animalId}-${blocker.reason}-${idx}`}
                      className="text-base text-[var(--workspace-danger)]"
                    >
                      <span className="font-semibold">{show.name}:</span> {blocker.message}
                    </li>
                  ))
            )}
          </ul>
        )}
      </section>

      <section className="shw bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-5 space-y-4">
        <SpeciesShowsHeader
          speciesName={speciesProfile.name}
          index={0}
          showEditorOpen={showEditorOpen}
          onAddShow={openNewShowEditor}
          reorderControls={null}
          addButtonRef={addShowButtonRef}
        />

        <SpeciesShowsList
          shows={shows}
          onEditShow={openEditShowEditor}
          onOpenShowDocumentPreview={openShowDocumentPreview}
          onDeleteShow={handleDeleteShow}
          herdById={herdById}
          careLogs={careLogs}
          onOpenELegLightbox={setELegLightbox}
          onOpenAnimal={onOpenAnimal}
        />
      </section>

      <section className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-5 space-y-3">
        <h2 className="font-display text-base font-semibold">Show-day packing</h2>
        <label className="flex flex-col gap-1">
          <span className={SHOW_FIELD_LABEL_CLASS}>Show</span>
          <select
            value={packingShowId}
            onChange={(e) => {
              setPackingShowId(e.target.value);
              setCheckedPacking(new Set());
            }}
            className={SHOW_INPUT_44_CLASS}
          >
            <option value="">Choose a show</option>
            {shows.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        {packingShowId && (() => {
          const show = shows.find((s) => s.id === packingShowId);
          if (!show) return null;
          const list = buildShowPackingList(show, animals, careLogs);
          return (
            <ul className="space-y-2" role="list">
              {list.items.map((item) => (
                <li key={item.id}>
                  <label
                    htmlFor={`pack-${item.id}`}
                    className="flex items-center gap-2 min-h-11"
                  >
                    <input
                      id={`pack-${item.id}`}
                      type="checkbox"
                      checked={checkedPacking.has(item.id)}
                      onChange={(e) => {
                        setCheckedPacking((prev) => {
                          const next = new Set(prev);
                          if (e.target.checked) next.add(item.id);
                          else next.delete(item.id);
                          return next;
                        });
                      }}
                      className="min-h-11 min-w-11"
                    />
                    <span>{item.label}</span>
                    {item.category === 'withdrawal' && (
                      <span className="text-[var(--workspace-danger)] font-semibold">
                        (active hold)
                      </span>
                    )}
                  </label>
                </li>
              ))}
            </ul>
          );
        })()}
        {packingShowId && (
          <p role="status" aria-live="polite" className="text-base text-[var(--workspace-muted)]">
            {checkedPacking.size} of{' '}
            {buildShowPackingList(
              shows.find((s) => s.id === packingShowId)! ,
              animals,
              careLogs
            ).items.length}{' '}
            packed
          </p>
        )}
      </section>

      {/* Structured Show, Placements, Awards, Judge Notes & E-Leg Vault Editor Modal */}
      {showEditorOpen && (
        <DialogShell
          dialogRef={showEditorDialogRef}
          ariaLabel={editingShowId ? 'Edit Show & Results' : 'Add Show & Results'}
          onBackdropDismiss={() => {
            if (!showSubmitLock.isSubmitting) closeShowEditor();
          }}
          className="aad-ov fixed inset-0 z-(--z-modal) bg-black/55 backdrop-blur-xs flex items-center justify-center kb-overlay overflow-y-auto scrollbar-themed"
        >
          <form
            onSubmit={submitShow}
            aria-describedby={showFormError ? `${baseId}-show-form-error` : undefined}
            className="aad-p aad-f bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl w-full max-w-3xl kb-sheet-92 flex flex-col overflow-hidden shadow-xl"
          >
            <SpeciesShowEditorHeader
              editingShowId={editingShowId}
              speciesName={speciesProfile.name}
              isSubmitting={showSubmitLock.isSubmitting}
              onClose={closeShowEditor}
            />

            <DialogScrollBody className="aad-b p-5 text-base" contentClassName="space-y-4">
              {showFormError && (
                <p
                  id={`${baseId}-show-form-error`}
                  role="alert"
                  className="text-base font-semibold text-[var(--workspace-danger)]"
                >
                  {showFormError}
                </p>
              )}
              <SpeciesShowFieldsGrid
                baseId={baseId}
                showName={showName}
                showLocation={showLocation}
                setShowName={setShowName}
                setShowLocation={setShowLocation}
                showSanction={showSanction}
                setShowSanction={setShowSanction}
                showDateIso={showDateIso}
                setShowDateIso={(value) => {
                  setShowDateIso(value);
                  setShowDateError(null);
                }}
                showDateError={showDateError}
                showFormError={showFormError}
                showDeadlineIso={showDeadlineIso}
                setShowDeadlineIso={setShowDeadlineIso}
                showNotes={showNotes}
                setShowNotes={setShowNotes}
                showPhotoError={showPhotoError}
                showIncludeArchivedEntries={showIncludeArchivedEntries}
                setShowIncludeArchivedEntries={setShowIncludeArchivedEntries}
                showAnimalIds={showAnimalIds}
                setShowAnimalIds={setShowAnimalIds}
                showDateWithdrawalByAnimalId={showDateWithdrawalByAnimalId}
                setPendingShowWithdrawalWarning={setPendingShowWithdrawalWarning}
                animals={animals}
                activeAnimals={activeAnimals}
                speciesProfile={speciesProfile}
              />


              {/* Per-Animal Structured Placements, Awards, Judge Notes & E-Leg Vault */}
              <SpeciesShowResultsEditor
                baseId={baseId}
                showName={showName}
                showPhotoBusyAnimalId={showPhotoBusyAnimalId}
                showAnimalIds={showAnimalIds}
                legCountByAnimalId={legCountByAnimalId}
                setShowAnimalIds={setShowAnimalIds}
                showResultsByAnimalId={showResultsByAnimalId}
                herdById={herdById}
                showDateWithdrawalByAnimalId={showDateWithdrawalByAnimalId}
                updateAnimalShowResult={updateAnimalShowResult}
                toggleAnimalShowAward={toggleAnimalShowAward}
                handleUploadELegFiles={handleUploadELegFiles}
                onOpenELegLightbox={setELegLightbox}
              />

              <SpeciesShowWithdrawalWarning
                warning={pendingShowWithdrawalWarning}
                isSubmitting={showSubmitLock.isSubmitting}
                onAdjustSelection={() => setPendingShowWithdrawalWarning(null)}
                onSaveAnyway={() => void executeSaveShow()}
              />
            </DialogScrollBody>

            <SpeciesShowFooter
              showAnimalIds={showAnimalIds}
              showSubmitLock={showSubmitLock}
              showPhotoBusyAnimalId={showPhotoBusyAnimalId}
              editingShowId={editingShowId}
              closeShowEditor={closeShowEditor}
              openShowDocumentPreview={openShowDocumentPreview}
              speciesProfile={speciesProfile}
              showName={showName}
              showLocation={showLocation}
              showSanction={showSanction}
              showDateIso={showDateIso}
              showDeadlineIso={showDeadlineIso}
              showNotes={showNotes}
              today={today}
              showResultsByAnimalId={showResultsByAnimalId}
            />
          </form>
        </DialogShell>
      )}

      {/* Show Entry Form & Remark Cards Print / Email Preview — rendered after the editor so it
          paints above the dialog when opened from the editor footer and takes Escape first. */}
      {showDocPreview && renderedShowDocument && (
        <PrintPreviewModal
          title={renderedShowDocument.title}
          filename={renderedShowDocument.filename}
          htmlContent={renderedShowDocument.html}
          mailtoUrl={renderedShowDocument.mailtoUrl}
          plainTextSummary={renderedShowDocument.plainTextSummary}
          onClose={() => setShowDocPreview(null)}
          extraToolbarContent={
            <div className="w-full flex flex-wrap items-end gap-2 pt-2 border-t border-[var(--workspace-border)] text-base">
              <label className="flex flex-col gap-0.5">
                <span className={SHOW_FIELD_LABEL_CLASS}>
                  Document
                </span>
                <select
                  value={showDocPreview.kind}
                  onChange={(e) =>
                    setShowDocPreview((prev) =>
                      prev
                        ? {
                            ...prev,
                            kind: e.target.value === 'remark_cards' ? 'remark_cards' : 'entry_form',
                          }
                        : prev
                    )
                  }
                  className={SHOW_INPUT_44_CLASS}
                >
                  <option value="entry_form">Show Entry Form</option>
                  <option value="remark_cards">Show Remark Cards</option>
                </select>
              </label>

              <label className="flex flex-col gap-0.5">
                <span className={SHOW_FIELD_LABEL_CLASS}>
                  Division
                </span>
                <select
                  value={showDocPreview.division}
                  onChange={(e) =>
                    setShowDocPreview((prev) =>
                      prev
                        ? { ...prev, division: e.target.value === 'Youth' ? 'Youth' : 'Open' }
                        : prev
                    )
                  }
                  className={SHOW_INPUT_44_CLASS}
                >
                  <option value="Open">Open</option>
                  <option value="Youth">Youth</option>
                </select>
              </label>

              <label className="flex flex-col gap-0.5">
                <span className={SHOW_FIELD_LABEL_CLASS}>
                  Exhibitor
                </span>
                <input
                  type="text"
                  value={showDocPreview.exhibitorName}
                  onChange={(e) =>
                    setShowDocPreview((prev) =>
                      prev ? { ...prev, exhibitorName: e.target.value } : prev
                    )
                  }
                  placeholder="Exhibitor Name"
                  className={`${SHOW_INPUT_44_CLASS} w-36 privacy-sensitive`}
                />
              </label>

              {showDocPreview.kind === 'entry_form' ? (
                <>
                  <label className="flex flex-col gap-0.5">
                    <span className={SHOW_FIELD_LABEL_CLASS}>
                      Secretary Email
                    </span>
                    <input
                      type="email"
                      value={showDocPreview.secretaryEmail}
                      onChange={(e) =>
                        setShowDocPreview((prev) =>
                          prev ? { ...prev, secretaryEmail: e.target.value } : prev
                        )
                      }
                      placeholder="secretary@example.org"
                      className={`${SHOW_INPUT_44_CLASS} w-44`}
                    />
                  </label>
                  <label className="flex flex-col gap-0.5">
                    <span className={SHOW_FIELD_LABEL_CLASS}>
                      Fee / Animal ($)
                    </span>
                    <input
                      type="text"
                      value={showDocPreview.entryFeePerAnimal}
                      onChange={(e) =>
                        setShowDocPreview((prev) =>
                          prev ? { ...prev, entryFeePerAnimal: e.target.value } : prev
                        )
                      }
                      placeholder="e.g. 5.00"
                      className={`${SHOW_INPUT_44_CLASS} w-24`}
                    />
                  </label>
                  {woolModuleVisible && (
                    <label className="inline-flex items-center gap-1.5 min-h-[44px]! px-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showDocPreview.includeFurWool}
                        onChange={(e) =>
                          setShowDocPreview((prev) =>
                            prev ? { ...prev, includeFurWool: e.target.checked } : prev
                          )
                        }
                      />
                      <span>Enter Fur / Wool</span>
                    </label>
                  )}
                </>
              ) : (
                <label className="flex flex-col gap-0.5">
                  <span className={SHOW_FIELD_LABEL_CLASS}>
                    Card Layout
                  </span>
                  <select
                    value={showDocPreview.remarkLayout}
                    onChange={(e) =>
                      setShowDocPreview((prev) =>
                        prev
                          ? { ...prev, remarkLayout: e.target.value === '1up' ? '1up' : '4up' }
                          : prev
                      )
                    }
                    className={SHOW_INPUT_44_CLASS}
                  >
                    <option value="4up">4-Up Letter Sheet</option>
                    <option value="1up">1-Up (4x6 Index / Thermal)</option>
                  </select>
                </label>
              )}
          </div>
          }
        />
      )}

      {eLegLightbox && (
        <CertificateLightbox
          eLegLightbox={eLegLightbox}
          closeELegLightbox={closeELegLightbox}
          eLegLightboxRef={eLegLightboxRef}
        />
      )}
    </div>
  );
}
