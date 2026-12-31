/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Records what a project costs and earns, including meat and pelt yields and 4-H and FFA project books.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Local Economic Ledger, Meat/Pelt Processing Yields & 4-H/FFA Youth Project Books
 * (`src/components/EconomicsLedgerScreen.tsx`).
 *
 * Strictly species-isolated financial, processing harvest, and youth project record-book
 * workspace powered by pure analytics in `src/domain/economicsLedger.ts` and persisted
 * offline-first via SQLite/IndexedDB + delta sync.
 */

import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { EconomicsHeaderBar } from './economics/EconomicsHeaderBar';
import { LedgerTab } from './economics/LedgerTab';
import { ProcessingTab } from './economics/ProcessingTab';
import { ProjectsTab } from './economics/ProjectsTab';
import { EconomicsModals } from './economics/EconomicsModals';
import {
  calculateDressOutPercent,
  computeAnimalProfitMargins,
  computeLitterProfitMargins,
  evaluateProcessingSummary,
  evaluateSpeciesEconomicsSummary,
  evaluateYouthProjectSummary,
  formatEconomicsLedgerCsv,
  formatProcessingLogsCsv,
  getLedgerCategoryLabel,
} from './economicsLedger';

import { SLUG_NON_ALNUM_PATTERN, foldSearchText, isImageFileLike, sanitizeSafeRasterImageDataUrl } from '@askkim/pedigree-host/domain/inputSanitization';
import {
  WorkspaceSettings,
  generateUuid,
  LedgerEntry,
  MileageLog,
  moneyInputError,
  normalizeCurrencyCode,
  ProcessingLog,
  ProcessingStatus,
  resolveSpeciesWeightUnit,
  todayDateIso,
  YouthProjectBook,
  YouthProjectFeedLogEntry,
} from '@askkim/pedigree-host/domain/models';
import { getWeightInputMeta, parseWeightInputToGrams } from '@askkim/pedigree-host/domain/models/weightInput';
import type {
  EconomicsTab,
  LedgerFormDraft,
  ProcessingFormDraft,
  YouthProjectFormDraft,
} from './economics/ledgerDrafts';
import {
  makeEmptyLedgerDraft,
  makeEmptyProcessingDraft,
  makeEmptyProjectDraft,
  parseCurrencyInputToCents,
} from './economics/ledgerDrafts';
import type {
  Animal as _HostAnimal,
  AnimalPhoto as _HostAnimalPhoto,
  BreedingRecord as _HostBreedingRecord,
  CareLog as _HostCareLog,
  ClientContact as _HostClientContact,
  FeedAllocation as _HostFeedAllocation,
  FeedBatch as _HostFeedBatch,
  LedgerEntry as _HostLedgerEntry,
  MileageLog as _HostMileageLog,
  ProcessingLog as _HostProcessingLog,
  ShowEvent as _HostShowEvent,
  SpeciesProfile as _HostSpeciesProfile,
  YouthProjectBook as _HostYouthProjectBook,
} from '@askkim/pedigree-host/domain/models';
type ActiveSpeciesData = {
  speciesProfile: _HostSpeciesProfile;
  animals: _HostAnimal[];
  herdById: Map<string, _HostAnimal>;
  breedings: _HostBreedingRecord[];
  feedBatches: _HostFeedBatch[];
  feedAllocations: _HostFeedAllocation[];
  ledgerEntries: _HostLedgerEntry[];
  processingLogs: _HostProcessingLog[];
  youthProjectBooks: _HostYouthProjectBook[];
  animalPhotos: _HostAnimalPhoto[];
  careLogs: _HostCareLog[];
  mileageLogs: _HostMileageLog[];
  shows: _HostShowEvent[];
  clientContacts: _HostClientContact[];
};
import { useTabListKeyboard } from './shared/useTabListKeyboard';
import { usePedigreeHostUi } from '@askkim/pedigree-host/ui';
const PHOTO_PREPARE_FAILED_SENTENCE = 'Could not prepare that receipt photo. Try another image file.';
import { useAccessibleDialog } from '@askkim/offline-pwa-engine/react/useAccessibleDialog';
import { useAsyncKeyedLock, useAsyncSubmitLock } from '@askkim/offline-pwa-engine/react/useAsyncSubmitLock';
import { MileageTaxPanel } from './MileageTaxPanel';

interface EconomicsLedgerScreenProps {
  activeData: ActiveSpeciesData;
  settings: WorkspaceSettings;
  onBackToHub: () => void;
  onOpenAnimal: (animalId: string) => void;
  onSaveLedgerEntry: (
    draft: Omit<LedgerEntry, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => Promise<boolean>;
  onDeleteLedgerEntry: (id: string) => Promise<void> | void;
  onSaveProcessingLog: (
    draft: Omit<ProcessingLog, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => Promise<boolean>;
  onDeleteProcessingLog: (id: string) => Promise<void> | void;
  onSaveYouthProjectBook: (
    draft: Omit<YouthProjectBook, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => Promise<boolean>;
  onDeleteYouthProjectBook: (id: string) => Promise<void> | void;
  onSaveMileageLog?: (
    draft: Omit<MileageLog, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => Promise<string | null> | Promise<boolean> | void;
  onDeleteMileageLog?: (id: string) => Promise<void> | void;
  onLoadFullReceiptPhoto?: (entryId: string) => Promise<string | null>;
  optimizeImageFile?: (file: File, profile: 'compact') => Promise<{ dataUrl: string; thumbnailDataUrl: string; storedBytes: number; originalFileName?: string; mimeType?: string; width?: number; height?: number; originalBytes?: number; savingsPercent?: number }>;
}

type LedgerTypeFilter = 'all' | 'expense' | 'income';

export function EconomicsLedgerScreen({
  activeData,
  settings,
  onBackToHub,
  onOpenAnimal,
  onSaveLedgerEntry,
  onDeleteLedgerEntry,
  onSaveProcessingLog,
  onDeleteProcessingLog,
  onSaveYouthProjectBook,
  onDeleteYouthProjectBook,
  onSaveMileageLog,
  onDeleteMileageLog,
  onLoadFullReceiptPhoto,
  optimizeImageFile,
}: EconomicsLedgerScreenProps) {
  const { isAppRouteEnabled, downloadTextFile } = usePedigreeHostUi();
  const {
    speciesProfile,
    animals,
    herdById,
    breedings,
    feedBatches,
    feedAllocations,
    ledgerEntries,
    processingLogs,
    youthProjectBooks,
    animalPhotos,
    careLogs,
  } = activeData;

  const currencyCode = normalizeCurrencyCode(settings.currencyCode, 'USD');
  const weightUnit = resolveSpeciesWeightUnit(speciesProfile, settings);
  const weightMeta = getWeightInputMeta(weightUnit);

  const [activeTab, setActiveTab] = useState<EconomicsTab>('ledger');
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  // Tab 1: Ledger filter & editor
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [ledgerTypeFilter, setLedgerTypeFilter] = useState<LedgerTypeFilter>('all');
  const [ledgerCategoryFilter, setLedgerCategoryFilter] = useState<string>('all');
  const [dateFromIso, setDateFromIso] = useState('');
  const [dateToIso, setDateToIso] = useState('');
  const [ledgerModalOpen, setLedgerModalOpen] = useState(false);
  const [ledgerDraft, setLedgerDraft] = useState<LedgerFormDraft>(makeEmptyLedgerDraft);
  const [receiptBusy, setReceiptBusy] = useState(false);
  const [ledgerError, setLedgerError] = useState<string | null>(null);
  const [lightboxEntry, setLightboxEntry] = useState<LedgerEntry | null>(null);
  const [hydratedLightboxReceipt, setHydratedLightboxReceipt] = useState<{
    entryId: string;
    dataUrl: string;
  } | null>(null);
  const [confirmDeleteLedgerId, setConfirmDeleteLedgerId] = useState<string | null>(null);
  const [marginSubTab, setMarginSubTab] = useState<'litters' | 'animals'>('litters');
  const receiptInputRef = useRef<HTMLInputElement | null>(null);

  // Tab 2: Processing Log editor
  const [procStatusFilter, setProcStatusFilter] = useState<'all' | ProcessingStatus>('all');
  const [procModalOpen, setProcModalOpen] = useState(false);
  const [procDraft, setProcDraft] = useState<ProcessingFormDraft>(makeEmptyProcessingDraft);
  const [procError, setProcError] = useState<string | null>(null);
  const [confirmDeleteProcId, setConfirmDeleteProcId] = useState<string | null>(null);

  // Tab 3: Youth Project Books
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [projectDraft, setProjectDraft] = useState<YouthProjectFormDraft>(() =>
    makeEmptyProjectDraft(settings.breederName || '')
  );
  const [projectError, setProjectError] = useState<string | null>(null);
  const [confirmDeleteProjectId, setConfirmDeleteProjectId] = useState<string | null>(null);
  const [expandedFeedProjectId, setExpandedFeedProjectId] = useState<string | null>(null);
  const [feedLogDateIso, setFeedLogDateIso] = useState<string | null>(null);
  const [feedLogType, setFeedLogType] = useState('');
  const [feedLogQty, setFeedLogQty] = useState('');
  const [feedLogUnit, setFeedLogUnit] = useState('lbs');
  const [feedLogCost, setFeedLogCost] = useState('');
  const [feedLogBatchId, setFeedLogBatchId] = useState('');
  const [feedLogNotes, setFeedLogNotes] = useState('');
  const [reportPreview, setReportPreview] = useState<{
    title: string;
    filename: string;
    htmlContent: string;
  } | null>(null);

  // Async submit & keyed delete locks
  const ledgerSubmitLock = useAsyncSubmitLock();
  const procSubmitLock = useAsyncSubmitLock();
  const projectSubmitLock = useAsyncSubmitLock();
  const feedLogSubmitLock = useAsyncSubmitLock();
  const deleteLock = useAsyncKeyedLock();
  const onTabKeyDown = useTabListKeyboard();

  const youth4hBooksEnabled = Boolean(isAppRouteEnabled?.('youth-4h-books') ?? true);
  const youthFfaBooksEnabled = Boolean(isAppRouteEnabled?.('youth-ffa-books') ?? true);

  // Accessible dialogs
  const ledgerDialogRef = useAccessibleDialog({
    isOpen: ledgerModalOpen,
    onClose: () => setLedgerModalOpen(false),
  });
  const lightboxDialogRef = useAccessibleDialog({
    isOpen: lightboxEntry !== null,
    onClose: () => setLightboxEntry(null),
  });

  useEffect(() => {
    if (!lightboxEntry || lightboxEntry.receiptPhotoDataUrl || !onLoadFullReceiptPhoto) {
      return;
    }
    if (hydratedLightboxReceipt?.entryId === lightboxEntry.id) {
      return;
    }
    let cancelled = false;
    void onLoadFullReceiptPhoto(lightboxEntry.id).then((resolved) => {
      if (!cancelled && resolved) {
        setHydratedLightboxReceipt({ entryId: lightboxEntry.id, dataUrl: resolved });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [lightboxEntry, onLoadFullReceiptPhoto, hydratedLightboxReceipt]);
  const procDialogRef = useAccessibleDialog({
    isOpen: procModalOpen,
    onClose: () => setProcModalOpen(false),
  });
  const projectDialogRef = useAccessibleDialog({
    isOpen: projectModalOpen,
    onClose: () => setProjectModalOpen(false),
  });

  // Derived Analytics
  const econSummary = useMemo(
    () =>
      evaluateSpeciesEconomicsSummary({
        animals,
        breedings,
        ledgerEntries,
        feedBatches,
        processingLogs,
        currencyCode,
        dateFromIso: dateFromIso || undefined,
        dateToIso: dateToIso || undefined,
      }),
    [animals, breedings, ledgerEntries, feedBatches, processingLogs, currencyCode, dateFromIso, dateToIso]
  );

  const animalMargins = useMemo(
    () =>
      computeAnimalProfitMargins({
        animals,
        breedings,
        ledgerEntries,
        feedBatches,
        feedAllocations,
        processingLogs,
        dateFromIso: dateFromIso || undefined,
        dateToIso: dateToIso || undefined,
      }),
    [animals, breedings, ledgerEntries, feedBatches, feedAllocations, processingLogs, dateFromIso, dateToIso]
  );

  const litterMargins = useMemo(
    () =>
      computeLitterProfitMargins({
        animals,
        breedings,
        ledgerEntries,
        feedBatches,
        feedAllocations,
        processingLogs,
        dateFromIso: dateFromIso || undefined,
        dateToIso: dateToIso || undefined,
      }),
    [animals, breedings, ledgerEntries, feedBatches, feedAllocations, processingLogs, dateFromIso, dateToIso]
  );

  const procSummary = useMemo(
    () => evaluateProcessingSummary(processingLogs, todayDateIso()),
    [processingLogs]
  );

  const projectSummaries = useMemo(
    () =>
      youthProjectBooks.map((project) =>
        evaluateYouthProjectSummary(project, { animals, breedings, ledgerEntries })
      ),
    [youthProjectBooks, animals, breedings, ledgerEntries]
  );

  const filteredLedgerEntries = useMemo(() => {
    const q = foldSearchText(ledgerSearch);
    return ledgerEntries.filter((entry) => {
      if (ledgerTypeFilter !== 'all' && entry.entryType !== ledgerTypeFilter) return false;
      if (ledgerCategoryFilter !== 'all' && entry.category !== ledgerCategoryFilter) return false;
      if (dateFromIso && entry.dateIso < dateFromIso) return false;
      if (dateToIso && entry.dateIso > dateToIso) return false;
      if (!q) return true;
      const linkedAnimal = entry.linkedAnimalId ? herdById.get(entry.linkedAnimalId) : undefined;
      const hay = foldSearchText(
        [
          entry.title,
          entry.vendorOrParty,
          getLedgerCategoryLabel(entry.category),
          entry.notes,
          linkedAnimal?.name,
          linkedAnimal?.tattoo,
        ]
          .filter(Boolean)
          .join(' ')
      );
      return hay.includes(q);
    });
  }, [
    ledgerEntries,
    ledgerSearch,
    ledgerTypeFilter,
    ledgerCategoryFilter,
    dateFromIso,
    dateToIso,
    herdById,
  ]);

  const filteredProcessingLogs = useMemo(() => {
    if (procStatusFilter === 'all') return processingLogs;
    return processingLogs.filter((l) => l.status === procStatusFilter);
  }, [processingLogs, procStatusFilter]);

  // Live Dress-Out % preview in modal
  const draftLiveGrams = parseWeightInputToGrams(
    procDraft.liveWeightInput,
    procDraft.liveWeightUnit ?? weightUnit
  );
  const draftDressedGrams = parseWeightInputToGrams(
    procDraft.dressedWeightInput,
    procDraft.dressedWeightUnit ?? weightUnit
  );
  const draftDressOutPreview = calculateDressOutPercent(draftLiveGrams, draftDressedGrams);

  const breedingLabelById = useMemo(() => {
    const map = new Map<string, string>();
    for (const b of breedings) {
      map.set(
        b.id,
        `${b.damName || 'Dam'} × ${b.sireName || 'Sire'} (${b.actualBirthDateIso || b.bredDateIso})`
      );
    }
    return map;
  }, [breedings]);

  const handleExportLedgerCsv = async () => {
    try {
      const csv = formatEconomicsLedgerCsv(filteredLedgerEntries, currencyCode);
      const slug = speciesProfile.name.toLowerCase().replace(SLUG_NON_ALNUM_PATTERN, '-');
      await downloadTextFile(`${slug}-economic-ledger-${todayDateIso()}.csv`, csv, 'text/csv');
      setActionNotice(`Exported ${filteredLedgerEntries.length} ledger entries to CSV.`);
    } catch (err) {
      // Surfaced to user via setActionNotice.
      setActionNotice(err instanceof Error ? err.message : 'Could not export CSV file.');
    }
  };

  const handleExportProcessingCsv = async () => {
    try {
      const csv = formatProcessingLogsCsv(filteredProcessingLogs, weightUnit, currencyCode);
      const slug = speciesProfile.name.toLowerCase().replace(SLUG_NON_ALNUM_PATTERN, '-');
      await downloadTextFile(`${slug}-processing-yields-${todayDateIso()}.csv`, csv, 'text/csv');
      setActionNotice(`Exported ${filteredProcessingLogs.length} processing logs to CSV.`);
    } catch (err) {
      // Surfaced to user via setActionNotice.
      setActionNotice(err instanceof Error ? err.message : 'Could not export CSV file.');
    }
  };

  const handleReceiptFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!isImageFileLike(file)) {
      setLedgerError('Please choose a receipt image (JPG, PNG, or WebP).');
      return;
    }
    setLedgerError(null);
    setReceiptBusy(true);
    try {
      if (!optimizeImageFile) { throw new Error(PHOTO_PREPARE_FAILED_SENTENCE); }
      const optimized = await optimizeImageFile(file, 'compact');
      const safeFull = sanitizeSafeRasterImageDataUrl(optimized.dataUrl);
      const safeThumb = sanitizeSafeRasterImageDataUrl(optimized.thumbnailDataUrl);
      if (!safeFull) {
        setLedgerError(PHOTO_PREPARE_FAILED_SENTENCE);
        return;
      }
      setLedgerDraft((prev) => ({
        ...prev,
        receiptPhotoDataUrl: safeFull,
        receiptPhotoThumbnailDataUrl: safeThumb || safeFull,
        receiptPhotoMimeType: optimized.mimeType,
        receiptPhotoBytes: optimized.storedBytes,
      }));
    } catch {
      // Surfaced to user via setLedgerError.
      setLedgerError(PHOTO_PREPARE_FAILED_SENTENCE);
    } finally {
      setReceiptBusy(false);
    }
  };

  const handleSubmitLedger = async (e: FormEvent) => {
    e.preventDefault();
    const title = ledgerDraft.title.trim();
    const amountCents = parseCurrencyInputToCents(ledgerDraft.amount);
    if (!title) {
      setLedgerError('Please enter a description or item title.');
      return;
    }
    const amountError = moneyInputError(ledgerDraft.amount);
    if (amountError) {
      setLedgerError(amountError);
      return;
    }
    if (amountCents <= 0) {
      setLedgerError('Please enter an amount greater than 0.');
      return;
    }
    setLedgerError(null);
    const res = await ledgerSubmitLock.runLocked(() =>
      onSaveLedgerEntry({
        ...(ledgerDraft.id ? { id: ledgerDraft.id } : {}),
        ...(ledgerDraft._rev !== undefined ? { _rev: ledgerDraft._rev } : {}),
        species: speciesProfile.name,
        dateIso: ledgerDraft.dateIso || todayDateIso(),
        entryType: ledgerDraft.entryType,
        category: ledgerDraft.category,
        amountCents,
        title,
        vendorOrParty: ledgerDraft.vendorOrParty.trim(),
        ...(ledgerDraft.linkedAnimalId ? { linkedAnimalId: ledgerDraft.linkedAnimalId } : {}),
        ...(ledgerDraft.linkedBreedingId ? { linkedBreedingId: ledgerDraft.linkedBreedingId } : {}),
        ...(ledgerDraft.linkedFeedBatchId
          ? { linkedFeedBatchId: ledgerDraft.linkedFeedBatchId }
          : {}),
        ...(ledgerDraft.linkedProjectId ? { linkedProjectId: ledgerDraft.linkedProjectId } : {}),
        ...(ledgerDraft.receiptPhotoDataUrl
          ? { receiptPhotoDataUrl: ledgerDraft.receiptPhotoDataUrl }
          : {}),
        ...(ledgerDraft.receiptPhotoThumbnailDataUrl
          ? { receiptPhotoThumbnailDataUrl: ledgerDraft.receiptPhotoThumbnailDataUrl }
          : {}),
        ...(ledgerDraft.receiptPhotoMimeType
          ? { receiptPhotoMimeType: ledgerDraft.receiptPhotoMimeType }
          : {}),
        ...(ledgerDraft.receiptPhotoBytes
          ? { receiptPhotoBytes: ledgerDraft.receiptPhotoBytes }
          : {}),
        notes: ledgerDraft.notes.trim(),
      })
    );
    if (!res.skipped && res.value) {
      setLedgerModalOpen(false);
    }
  };

  const handleSubmitProcessing = async (e: FormEvent) => {
    e.preventDefault();
    const title = procDraft.title.trim();
    if (!title) {
      setProcError('Please enter a batch or animal processing title.');
      return;
    }
    if (procDraft.status === 'Scheduled' && !procDraft.scheduledDateIso.trim()) {
      setProcError('Scheduled processing entries require a scheduled butcher date.');
      return;
    }
    const procMoneyError =
      moneyInputError(procDraft.processingCost) ||
      moneyInputError(procDraft.meatValue) ||
      moneyInputError(procDraft.peltValue);
    if (procMoneyError) {
      setProcError(procMoneyError);
      return;
    }
    setProcError(null);
    const liveWeightGrams = parseWeightInputToGrams(
      procDraft.liveWeightInput,
      procDraft.liveWeightUnit ?? weightUnit
    );
    const dressedWeightGrams = parseWeightInputToGrams(
      procDraft.dressedWeightInput,
      procDraft.dressedWeightUnit ?? weightUnit
    );
    const processingCostCents = parseCurrencyInputToCents(procDraft.processingCost);
    const meatValueCents = parseCurrencyInputToCents(procDraft.meatValue);
    const peltValueCents = parseCurrencyInputToCents(procDraft.peltValue);

    const res = await procSubmitLock.runLocked(() =>
      onSaveProcessingLog({
        ...(procDraft.id ? { id: procDraft.id } : {}),
        ...(procDraft._rev !== undefined ? { _rev: procDraft._rev } : {}),
        species: speciesProfile.name,
        title,
        status: procDraft.status,
        scheduledDateIso: procDraft.scheduledDateIso.trim(),
        harvestDateIso: procDraft.harvestDateIso.trim(),
        ...(procDraft.linkedAnimalId ? { linkedAnimalId: procDraft.linkedAnimalId } : {}),
        ...(procDraft.linkedBreedingId ? { linkedBreedingId: procDraft.linkedBreedingId } : {}),
        animalCount: Math.max(1, Number.parseInt(procDraft.animalCount, 10) || 1),
        liveWeightGrams,
        dressedWeightGrams,
        ...(draftDressOutPreview !== undefined ? { dressOutPercent: draftDressOutPreview } : {}),
        peltCount: Math.max(0, Number.parseInt(procDraft.peltCount, 10) || 0),
        peltGrade: procDraft.peltGrade,
        peltColorNotes: procDraft.peltColorNotes.trim(),
        ...(processingCostCents > 0 ? { processingCostCents } : {}),
        ...(meatValueCents > 0 ? { meatValueCents } : {}),
        ...(peltValueCents > 0 ? { peltValueCents } : {}),
        notes: procDraft.notes.trim(),
      })
    );
    if (!res.skipped && res.value) {
      setProcModalOpen(false);
    }
  };

  const handleSubmitProject = async (e: FormEvent) => {
    e.preventDefault();
    const projectTitle = projectDraft.projectTitle.trim();
    if (!projectTitle) {
      setProjectError('Please enter a project title.');
      return;
    }
    const projectMoneyError =
      moneyInputError(projectDraft.startingInventoryValue) ||
      moneyInputError(projectDraft.endingInventoryValue);
    if (projectMoneyError) {
      setProjectError(projectMoneyError);
      return;
    }
    setProjectError(null);
    const existingBook = projectDraft.id
      ? youthProjectBooks.find((p) => p.id === projectDraft.id)
      : undefined;

    const res = await projectSubmitLock.runLocked(() =>
      onSaveYouthProjectBook({
        ...(projectDraft.id ? { id: projectDraft.id } : {}),
        ...(projectDraft._rev !== undefined ? { _rev: projectDraft._rev } : {}),
        species: speciesProfile.name,
        organization: projectDraft.organization,
        projectTitle,
        memberName: projectDraft.memberName.trim(),
        clubOrChapter: projectDraft.clubOrChapter.trim(),
        leaderOrAdvisor: projectDraft.leaderOrAdvisor.trim(),
        projectYear: projectDraft.projectYear.trim() || todayDateIso().slice(0, 4),
        startDateIso: projectDraft.startDateIso.trim() || todayDateIso(),
        endDateIso: projectDraft.endDateIso.trim(),
        status: projectDraft.status,
        linkedAnimalIds: projectDraft.linkedAnimalIds,
        linkedBreedingIds: projectDraft.linkedBreedingIds,
        startingInventoryValueCents: parseCurrencyInputToCents(projectDraft.startingInventoryValue),
        endingInventoryValueCents: parseCurrencyInputToCents(projectDraft.endingInventoryValue),
        feedLogs: existingBook?.feedLogs ?? [],
        goalsAndReflection: projectDraft.goalsAndReflection.trim(),
        showAndCommunityNotes: projectDraft.showAndCommunityNotes.trim(),
        notes: projectDraft.notes.trim(),
      })
    );
    if (!res.skipped && res.value) {
      setProjectModalOpen(false);
    }
  };

  const handleAddProjectFeedLog = async (project: YouthProjectBook, e: FormEvent) => {
    e.preventDefault();
    const feedType = feedLogType.trim();
    const qty = Number.parseFloat(feedLogQty);
    const costCents = parseCurrencyInputToCents(feedLogCost);
    if (!feedType) {
      setActionNotice('Please enter a feed or ration description for the project feed log.');
      return;
    }
    const feedMoneyError = moneyInputError(feedLogCost);
    if (feedMoneyError) {
      setActionNotice(feedMoneyError);
      return;
    }
    const newEntry: YouthProjectFeedLogEntry = {
      id: generateUuid(),
      dateIso: feedLogDateIso || todayDateIso(),
      feedType,
      quantity: Number.isFinite(qty) && qty > 0 ? Number(qty.toFixed(2)) : 0,
      unit: feedLogUnit.trim() || 'lbs',
      costCents,
      ...(feedLogBatchId ? { linkedFeedBatchId: feedLogBatchId } : {}),
      ...(feedLogNotes.trim() ? { notes: feedLogNotes.trim() } : {}),
    };
    const res = await feedLogSubmitLock.runLocked(() =>
      onSaveYouthProjectBook({
        ...project,
        feedLogs: [newEntry, ...(project.feedLogs ?? [])],
      })
    );
    if (!res.skipped && res.value) {
      setFeedLogType('');
      setFeedLogQty('');
      setFeedLogCost('');
      setFeedLogBatchId('');
      setFeedLogNotes('');
    }
  };

  const handleRemoveProjectFeedLog = async (
    project: YouthProjectBook,
    entryId: string
  ) => {
    await deleteLock.runKeyLocked(`yfl:${entryId}`, () =>
      onSaveYouthProjectBook({
        ...project,
        feedLogs: (project.feedLogs ?? []).filter((fl) => fl.id !== entryId),
      })
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <EconomicsHeaderBar
        {...{
          actionNotice,
          activeTab,
          handleExportLedgerCsv,
          handleExportProcessingCsv,
          ledgerEntries,
          procSummary,
          processingLogs,
          setActionNotice,
          setActiveTab,
          setLedgerDraft,
          setLedgerError,
          setLedgerModalOpen,
          setProcDraft,
          setProcError,
          setProcModalOpen,
          setProjectDraft,
          setProjectError,
          setProjectModalOpen,
          speciesProfile,
          youthProjectBooks,
          activeData,
          settings,
          onBackToHub,
          youth4hBooksEnabled,
          youthFfaBooksEnabled,
          onTabKeyDown,
        }}
      />

      <LedgerTab
        {...{
          activeTab,
          animalMargins,
          animals,
          breedingLabelById,
          confirmDeleteLedgerId,
          currencyCode,
          dateFromIso,
          dateToIso,
          deleteLock,
          econSummary,
          filteredLedgerEntries,
          herdById,
          ledgerCategoryFilter,
          ledgerSearch,
          ledgerTypeFilter,
          litterMargins,
          marginSubTab,
          setConfirmDeleteLedgerId,
          setDateFromIso,
          setDateToIso,
          setLedgerCategoryFilter,
          setLedgerDraft,
          setLedgerError,
          setLedgerModalOpen,
          setLedgerSearch,
          setLedgerTypeFilter,
          setLightboxEntry,
          setMarginSubTab,
          speciesProfile,
          onOpenAnimal,
          onDeleteLedgerEntry,
        }}
      />

      <ProcessingTab
        {...{
          activeTab,
          confirmDeleteProcId,
          currencyCode,
          deleteLock,
          filteredProcessingLogs,
          herdById,
          procStatusFilter,
          procSummary,
          setConfirmDeleteProcId,
          setProcDraft,
          setProcError,
          setProcModalOpen,
          setProcStatusFilter,
          speciesProfile,
          weightUnit,
          onOpenAnimal,
          onDeleteProcessingLog,
        }}
      />

      <ProjectsTab
        {...{
          activeTab,
          confirmDeleteProjectId,
          currencyCode,
          deleteLock,
          expandedFeedProjectId,
          feedLogCost,
          feedLogDateIso: feedLogDateIso ?? todayDateIso(),
          feedLogQty,
          feedLogSubmitLock,
          feedLogType,
          feedLogUnit,
          handleAddProjectFeedLog,
          handleRemoveProjectFeedLog,
          projectSummaries,
          setConfirmDeleteProjectId,
          setExpandedFeedProjectId,
          setFeedLogCost,
          setFeedLogDateIso,
          setFeedLogQty,
          setFeedLogType,
          setFeedLogUnit,
          setProjectDraft,
          setProjectError,
          setProjectModalOpen,
          setReportPreview,
          speciesProfile,
          settings,
          animalPhotos,
          careLogs,
          onDeleteYouthProjectBook,
          youth4hBooksEnabled,
          youthFfaBooksEnabled,
        }}
      />

      {/* TAB 4: MILEAGE & TAX REPORT LOG */}
      {activeTab === 'mileage' && onSaveMileageLog && onDeleteMileageLog && (
        <MileageTaxPanel
          activeData={activeData}
          settings={settings}
          onSaveMileageLog={onSaveMileageLog}
          onDeleteMileageLog={onDeleteMileageLog}
        />
      )}

      <EconomicsModals
        {...{
          animals,
          breedings,
          currencyCode,
          draftDressOutPreview,
          feedBatches,
          handleReceiptFileChange,
          handleSubmitLedger,
          handleSubmitProcessing,
          handleSubmitProject,
          hydratedLightboxReceipt,
          ledgerDialogRef,
          ledgerDraft,
          ledgerError,
          ledgerModalOpen,
          ledgerSubmitLock,
          lightboxDialogRef,
          lightboxEntry,
          procDialogRef,
          procDraft,
          procError,
          procModalOpen,
          procSubmitLock,
          projectDialogRef,
          projectDraft,
          projectError,
          projectModalOpen,
          projectSubmitLock,
          receiptBusy,
          receiptInputRef,
          reportPreview,
          setLedgerDraft,
          setLedgerModalOpen,
          setLightboxEntry,
          setProcDraft,
          setProcModalOpen,
          setProjectDraft,
          setProjectModalOpen,
          setReportPreview,
          speciesProfile,
          weightUnit,
          youthProjectBooks,
          youth4hBooksEnabled,
          youthFfaBooksEnabled,
        }}
      />
    </div>
  );
}
