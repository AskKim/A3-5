/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The herd list for one species, and the full profile page for a single animal.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Species-Isolated Herd Registry & Dedicated Single-Animal Profile Screen (`Herd`).
 *
 * Strictly displays ONLY animals where `animal.species === activeData.speciesProfile.name`.
 * Features:
 * - Multi-select checkboxes + Bulk actions (Move to Archived, Restore to Active, Move Species, Delete)
 * - Live (N) counts on all 6 filter tabs (All, Males, Females, Juniors, Active, Archived)
 * - Dedicated full-width Animal Page when inspecting/editing a specific animal
 * - Option to embed primary animal photo on printed .HTM / PDF pedigrees
 */

import {
  AlertCircle,
  AlertTriangle,
  Archive,
  ArchiveRestore,
  ArrowLeft,
  ArrowRightLeft,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  FileText,
  GitFork,
  Plus,
  Printer,
  RotateCcw,
  Search,
  ShieldAlert,
  Tag,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import React, { ComponentProps, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { lazyNamedRoute } from '../utils/lazyRoute';
import { HerdModalSuspenseBoundary } from './herd/HerdModalSuspenseBoundary';
import { useSpeciesReset } from '../utils/useSpeciesReset';
import { bindHerdScreenActions } from './herdScreenStoreProps';
import type { HerdScreenStore } from './herdScreenStoreProps';
import { useAccessibleDialog } from '../utils/useAccessibleDialog';
import { HerdLegLightbox } from './herd/HerdLegLightbox';
import { HerdCareJournal } from './herd/HerdCareJournal';
import { HerdBatchPrintPreview } from './herd/HerdBatchPrintPreview';
import { useAsyncKeyedLock, useAsyncSubmitLock } from '../utils/useAsyncSubmitLock';
import { useVirtualWindow } from '../utils/useVirtualWindow';
import { evaluateSetupState } from '../domain/onboarding';
import { WeightTrendSvg } from './herd/WeightTrendSvg';
import {
  AnimalWithdrawalEvaluation,
  buildWithdrawalByAnimalMap,
} from '../domain/alerts';
import { AnimalSaveDraft, getConflictSortPriority } from '../domain/animalConflicts';
import {
  analyzeAnimalCarrierLineage,
  AnimalCarrierLineageAnalysis,
  doesAnimalMatchCarrierFilter,
  formatClearedProofBadge,
  getAnimalCarrierDisclosures,
  getCarrierTraitSuggestionsForSpecies,
  HerdCarrierFilterMode,
} from '../domain/carrierGenetics';
import {
  analyzeAlleleProvenance,
  formatGenotypeArray,
  getGeneticsSpecForSpecies,
  inferHiddenAlleles,
} from '../domain/geneticsEngine';
import { OptimizedImagePayload } from '../domain/imageOptimizationSpec';
import {
  addDaysIso,
  Animal,
  AnimalConflictKind,
  WorkspaceSnapshot,
  WorkspaceSettings,
  CareLog,
  CareLogType,
  doesAnimalNeedAttention,
  formatCurrencyCents,
  formatIsoDateForDisplay,
  formatReadableDate,
  formatSexForSpecies,
  formatWeight,
  getSpeciesIdentifierLabels,
  getWeightInputMeta,
  countSpeciesTestingRecords,
  isAnimalArchived,
  isSampleTestingId,
  isAnimalAvailableForSale,
  normalizeOwnershipType,
  parseWeightInputToGrams,
  resolveSpeciesWeightUnit,
  SpeciesProfile,
  todayDateIso,
  UltrasoundResult,
  WoolHarvest,
} from '../domain/models';
import {
  buildPetBirthCertificateFileName,
  generatePetBirthCertificateHtml,
} from '../domain/alternativeCertificates';
import {
  createSpeciesCoiEvaluator,
  getPedigreeCompletenessSummary,
} from '../domain/pedigreeCalculator';
import { SpeciesMigrationOptions } from '../domain/speciesMigration';
import {
  BatchPrintOptions,
  buildDefaultBatchPrintOptions,
  getBatchPrintLayoutSpec,
  resolveBatchPrintAnimals,
} from '../domain/batchPrint';
import {
  BreederShowcaseLayoutMode,
  buildBreederShowcaseFileName,
  generateBreederShowcaseHtml,
} from '../domain/breederShowcase';
import {
  buildShareablePedigreeCardFileName,
  generateShareablePedigreeCardHtml,
} from '../domain/shareablePedigreeCard';
import { computeAnimalShowSummary } from '../domain/showResults';
import {
  buildDefaultBreederContactLine,
  generateEvansPedigreeHtml,
  generateThermalCageCardHtml,
  PedigreePrintOptions,
} from '../domain/syncAndExports';
import { ArchivedHerdIndexEntry } from '../domain/backupVault';
import type { ActiveSpeciesData } from '../hooks/workspaceStore/storeFacades';
import { AnimalPhotoGallery } from './AnimalPhotoGallery';
import { ColorGeneticsNotice } from './ColorGeneticsNotice';
import { ColoredGenotypeDisplay } from './ColoredGenotypeDisplay';
import { DialogShell } from './DialogShell';

const AnimalEditorModal = lazyNamedRoute<
  ComponentProps<typeof import('./AnimalEditorModal')['AnimalEditorModal']>
>(() => import('./AnimalEditorModal'), 'AnimalEditorModal', 'Animal Editor');

const ArchivedHerdsModal = lazyNamedRoute<
  ComponentProps<typeof import('./ArchivedHerdsModal')['ArchivedHerdsModal']>
>(() => import('./ArchivedHerdsModal'), 'ArchivedHerdsModal', 'Archived Herds');

const PrintPreviewModal = lazyNamedRoute<
  ComponentProps<typeof import('./PrintPreviewModal')['PrintPreviewModal']>
>(() => import('./PrintPreviewModal'), 'PrintPreviewModal', 'Print Preview');

const SpeciesMigrationModal = lazyNamedRoute<
  ComponentProps<typeof import('./SpeciesMigrationModal')['SpeciesMigrationModal']>
>(() => import('./SpeciesMigrationModal'), 'SpeciesMigrationModal', 'Species Migration');

const WoolHarvestPanel = lazyNamedRoute<
  ComponentProps<typeof import('./WoolHarvestPanel')['WoolHarvestPanel']>
>(() => import('./WoolHarvestPanel'), 'WoolHarvestPanel', 'Wool & Fiber Panel');

export const HERD_PAGE_SIZE = 50;

interface HerdScreenProps {
  store: HerdScreenStore;
  snapshot: WorkspaceSnapshot;
  activeData: ActiveSpeciesData;
  onOpenPedigreeForAnimal: (animalId: string) => void;
  requestedWithdrawalFocusNonce?: number | undefined;
  onConsumeWithdrawalFocus?: (() => void) | undefined;
  onOpenBench: () => void;
  isConstrainedDevice?: boolean | undefined;
  onOpenHealthReference?: ((section?: 'all' | 'wikis' | 'pdfs') => void) | undefined;
}

type HerdFilterTab =
  | 'all'
  | 'Male'
  | 'Female'
  | 'Junior'
  | 'Active'
  | 'ForSale'
  | 'Archived'
  | 'Sample'
  | 'Withdrawal'
  | 'NeedsAttention'
  | 'Conflicts';

type HerdSortOption =
  | 'default'
  | 'conflicts_first'
  | 'withdrawal_soonest'
  | 'name'
  | 'tattoo'
  | 'newest_dob';

export function HerdScreen({
  store,
  snapshot,
  activeData,
  onOpenPedigreeForAnimal,
  requestedWithdrawalFocusNonce = 0,
  onConsumeWithdrawalFocus,
  onOpenBench,
  isConstrainedDevice = false,
  onOpenHealthReference,
}: HerdScreenProps) {
  const {
    onSaveAnimal,
    onDeleteAnimal,
    onDeleteAnimalsBatch,
    onMigrateAnimalsSpecies,
    onToggleIncludePhotoOnPedigree,
    onDeleteCareLog,
    onIgnoreConflicts,
    onRestoreConflictAlert,
    onUpdateSettings,
  } = bindHerdScreenActions(store);
  const settings = snapshot.settings;
  const allAnimals = snapshot.animals;
  const speciesProfiles = snapshot.speciesProfiles;
  const selectedAnimalId = store.selectedAnimalId;
  const requestedConflictFocusNonce = store.requestedHerdConflictNonce;
  const {
    speciesProfile,
    animals,
    photosByAnimalId,
    primaryPhotoByAnimalId,
    herdById,
    conflictsByAnimalId,
    conflictedAnimalCount,
    coiByAnimalId,
    cages,
    careLogs,
    shows,
    woolHarvests = [],
  } = activeData;

  const effectiveWeightUnit = resolveSpeciesWeightUnit(speciesProfile, settings);
  const weightMeta = getWeightInputMeta(effectiveWeightUnit);
  const idLabels = getSpeciesIdentifierLabels(speciesProfile.name);

  const [query, setQuery] = useState('');
  // A workspace that holds only sample records opens on the live herd: the sample data ships
  // archived ancestors and opening on `all` would show them before the keeper's own records.
  const sampleOnlyWorkspace = useMemo(() => {
    const setup = evaluateSetupState(snapshot);
    return setup.sampleRecordCount > 0 && setup.realRecordCount === 0;
  }, [snapshot]);
  const [filterKey, setFilterKey] = useState<HerdFilterTab>(sampleOnlyWorkspace ? 'Active' : 'all');
  const speciesSampleRecordCount = useMemo(
    () => countSpeciesTestingRecords(snapshot, speciesProfile.name),
    [snapshot, speciesProfile.name]
  );
  const isSampleAnimal = (animal: { id: string }) => isSampleTestingId(animal.id);
  const [sortBy, setSortBy] = useState<HerdSortOption>('default');
  const [carrierFilterMode, setCarrierFilterMode] = useState<HerdCarrierFilterMode>('all');
  const [carrierTraitQuery, setCarrierTraitQuery] = useState('');
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [confirmBatchDelete, setConfirmBatchDelete] = useState(false);
  const [migrationModalState, setMigrationModalState] = useState<{
    mode: 'single' | 'multi-select';
    animalIds: string[];
  } | null>(null);

  useSpeciesReset(speciesProfile.name, () => {
    setCheckedIds([]);
    setConfirmBatchDelete(false);
    setMigrationModalState(null);
    setBatchPrintSubjects(null);
    setBatchHydratedPhotos({});
    setBatchPhotoHydrating(false);
    setCarrierFilterMode('all');
    setCarrierTraitQuery('');
  });

  useEffect(() => {
    if (requestedConflictFocusNonce && requestedConflictFocusNonce > 0) {
      setFilterKey('Conflicts');
      setSortBy('conflicts_first');
    }
  }, [requestedConflictFocusNonce]);

  useEffect(() => {
    if (requestedWithdrawalFocusNonce && requestedWithdrawalFocusNonce > 0) {
      setFilterKey('Withdrawal');
      setSortBy('withdrawal_soonest');
      onConsumeWithdrawalFocus?.();
    }
  }, [requestedWithdrawalFocusNonce, onConsumeWithdrawalFocus]);

  const [editingAnimal, setEditingAnimal] = useState<Animal | null>(null);
  const [showAnimalModal, setShowAnimalModal] = useState(false);
  // One ask per species per session before the first own animal is written into a herd that still
  // holds sample rows: remove them first (the default) or knowingly keep both.
  const [showSampleBeforeAdd, setShowSampleBeforeAdd] = useState(false);
  const [sampleAddDecided, setSampleAddDecided] = useState<Record<string, boolean>>({});
  const beginAddAnimal = () => {
    if (speciesSampleRecordCount > 0 && !sampleAddDecided[speciesProfile.name]) {
      setShowSampleBeforeAdd(true);
      return;
    }
    setEditingAnimal(null);
    setShowAnimalModal(true);
  };
  const finishSampleAsk = async (removeFirst: boolean) => {
    setShowSampleBeforeAdd(false);
    setSampleAddDecided((prev) => ({ ...prev, [speciesProfile.name]: true }));
    if (removeFirst) await store.deleteSpeciesTestingData(speciesProfile.name);
    setEditingAnimal(null);
    setShowAnimalModal(true);
  };
  const [showArchivedHerdsModal, setShowArchivedHerdsModal] = useState(false);

  // Print preview state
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
    layoutPreset: 'evans_standard',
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
    buildDefaultBatchPrintOptions(settings)
  );
  const [batchHydratedPhotos, setBatchHydratedPhotos] = useState<Record<string, string>>({});
  const [batchPhotoHydrating, setBatchPhotoHydrating] = useState(false);

  useEffect(() => {
    const photoSubject = previewDoc?.pedigreeSubject ?? previewDoc?.birthCertSubject;
    const shouldIncludePhoto = previewDoc?.pedigreeSubject
      ? pedigreeIncludePhotoOverride
      : previewDoc?.birthCertSubject
        ? birthCertOptions.includePrimaryPhoto
        : false;
    if (!photoSubject || !shouldIncludePhoto) {
      if (hydratedPedigreePhoto !== null) {
        setHydratedPedigreePhoto(null);
      }
      return;
    }
    const primary = primaryPhotoByAnimalId.get(photoSubject.id);
    if (!primary || primary.dataUrl || !store.loadAnimalPhotoDataUrl) return;
    if (hydratedPedigreePhoto?.photoId === primary.id) return;
    let cancelled = false;
    void store.loadAnimalPhotoDataUrl(primary.id).then((resolved) => {
      if (!cancelled && resolved) {
        setHydratedPedigreePhoto({ photoId: primary.id, dataUrl: resolved });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [
    previewDoc,
    pedigreeIncludePhotoOverride,
    birthCertOptions.includePrimaryPhoto,
    primaryPhotoByAnimalId,
    store.loadAnimalPhotoDataUrl,
    hydratedPedigreePhoto,
  ]);

  useEffect(() => {
    if (
      !previewDoc?.isPedigree ||
      !previewDoc.pedigreeSubject ||
      pedigreePrintOptions.layoutPreset !== 'family_portrait'
    ) {
      setFamilyPortraitPhotosByAnimalId((prev) => (Object.keys(prev).length === 0 ? prev : {}));
      return;
    }
    const animalById = new Map<string, Animal>(allAnimals.map((a) => [a.id, a]));
    const subj = previewDoc.pedigreeSubject;
    const sire = subj.sireId ? animalById.get(subj.sireId) : undefined;
    const dam = subj.damId ? animalById.get(subj.damId) : undefined;
    const familyIds = [
      subj.id,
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
        photoIdsToHydrate.push({ animalId, photoId: rec.id });
      }
    }
    setFamilyPortraitPhotosByAnimalId(nextImmediate);

    if (photoIdsToHydrate.length === 0) return;
    let cancelled = false;
    void store.loadAnimalPhotoDataUrlsBatch(photoIdsToHydrate.map((x) => x.photoId)).then((loadedMap) => {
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
    previewDoc,
    pedigreePrintOptions.layoutPreset,
    allAnimals,
    primaryPhotoByAnimalId,
    store.loadAnimalPhotoDataUrlsBatch,
  ]);

  useEffect(() => {
    if (!batchPrintSubjects || batchPrintSubjects.length === 0 || !batchPrintOptions.includePhotos) {
      setBatchPhotoHydrating(false);
      return;
    }
    const layoutSpec = getBatchPrintLayoutSpec(batchPrintOptions.layout);
    if (!layoutSpec.prefersFullResPhotos) {
      setBatchPhotoHydrating(false);
      return;
    }

    const missingPhotoIds: string[] = [];
    for (const animal of batchPrintSubjects) {
      if (missingPhotoIds.length >= 40) break;
      const primary = primaryPhotoByAnimalId.get(animal.id);
      if (primary && !primary.dataUrl && !(primary.id in batchHydratedPhotos)) {
        missingPhotoIds.push(primary.id);
      }
    }
    if (missingPhotoIds.length === 0) {
      setBatchPhotoHydrating(false);
      return;
    }

    let cancelled = false;
    setBatchPhotoHydrating(true);

    const hydrate = async () => {
      try {
        const nextEntries: Record<string, string> = {};
        if (store.loadAnimalPhotoDataUrlsBatch) {
          const loaded = await store.loadAnimalPhotoDataUrlsBatch(missingPhotoIds);
          for (const photoId of missingPhotoIds) {
            nextEntries[photoId] = loaded[photoId] || '';
          }
        } else if (store.loadAnimalPhotoDataUrl) {
          for (const photoId of missingPhotoIds) {
            if (cancelled) return;
            const url = await store.loadAnimalPhotoDataUrl(photoId);
            nextEntries[photoId] = url || '';
          }
        }
        if (!cancelled && Object.keys(nextEntries).length > 0) {
          setBatchHydratedPhotos((prev) => ({ ...prev, ...nextEntries }));
        }
      } catch {
        // Fall back cleanly to thumbnails when full-res hydration fails
      } finally {
        if (!cancelled) {
          setBatchPhotoHydrating(false);
        }
      }
    };

    void hydrate();
    return () => {
      cancelled = true;
    };
  }, [
    batchPrintSubjects,
    batchPrintOptions.includePhotos,
    batchPrintOptions.layout,
    primaryPhotoByAnimalId,
    batchHydratedPhotos,
    store.loadAnimalPhotoDataUrlsBatch,
    store.loadAnimalPhotoDataUrl,
  ]);

  useEffect(() => {
    if (!previewDoc?.isShowcase || !showcaseOptions.includePhotos || isConstrainedDevice) {
      return;
    }
    const missingIds: string[] = [];
    const targetAnimals = snapshot.animals.filter(
      (a) =>
        isAnimalAvailableForSale(a) &&
        (showcaseOptions.scopeAllSpecies || a.species === speciesProfile.name)
    );
    const targetAnimalIdSet = new Set(targetAnimals.map((a) => a.id));
    for (const p of snapshot.animalPhotos) {
      if (missingIds.length >= 40) break;
      if (!targetAnimalIdSet.has(p.animalId)) continue;
      if (!p.dataUrl && !(p.id in showcaseHydratedPhotos)) {
        missingIds.push(p.id);
      }
    }
    if (missingIds.length === 0) return;

    let cancelled = false;
    const run = async () => {
      try {
        if (store.loadAnimalPhotoDataUrlsBatch) {
          const loaded = await store.loadAnimalPhotoDataUrlsBatch(missingIds);
          if (!cancelled && Object.keys(loaded).length > 0) {
            setShowcaseHydratedPhotos((prev) => ({ ...prev, ...loaded }));
          }
        } else if (store.loadAnimalPhotoDataUrl) {
          const entries: Record<string, string> = {};
          for (const pid of missingIds) {
            if (cancelled) return;
            const url = await store.loadAnimalPhotoDataUrl(pid);
            if (url) entries[pid] = url;
          }
          if (!cancelled && Object.keys(entries).length > 0) {
            setShowcaseHydratedPhotos((prev) => ({ ...prev, ...entries }));
          }
        }
      } catch {
        // Keep thumbnails cleanly if hydration fails
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [
    previewDoc?.isShowcase,
    showcaseOptions.includePhotos,
    showcaseOptions.scopeAllSpecies,
    isConstrainedDevice,
    snapshot.animals,
    snapshot.animalPhotos,
    speciesProfile.name,
    showcaseHydratedPhotos,
    store.loadAnimalPhotoDataUrlsBatch,
    store.loadAnimalPhotoDataUrl,
  ]);

  // Quick Cage-Side Care/Weight Log state
  const [showLogForm, setShowLogForm] = useState(false);
  const [logType, setLogType] = useState<CareLogType>('Weight Check');
  const [logTitle, setLogTitle] = useState('');
  const [logDateIso, setLogDateIso] = useState(todayDateIso());
  const [logWeightInput, setLogWeightInput] = useState('');
  const [logShowLeg, setLogShowLeg] = useState(false);
  const [logNotes, setLogNotes] = useState('');
  const [logMedicationName, setLogMedicationName] = useState('');
  const [logDosage, setLogDosage] = useState('');
  const [logAdministrationRoute, setLogAdministrationRoute] = useState('');
  const [logWithdrawalDays, setLogWithdrawalDays] = useState('');
  const [logBodyConditionScore, setLogBodyConditionScore] = useState('');
  const [logFamachaScore, setLogFamachaScore] = useState('');
  const [logFecalEggCount, setLogFecalEggCount] = useState('');
  const [logUltrasoundResult, setLogUltrasoundResult] = useState<UltrasoundResult>('');
  const [logUltrasoundFetalCount, setLogUltrasoundFetalCount] = useState('');

  const todayIso = todayDateIso();
  const withdrawalByAnimalId = useMemo<Map<string, AnimalWithdrawalEvaluation>>(
    () => buildWithdrawalByAnimalMap(careLogs, { todayIso }),
    [careLogs, todayIso]
  );

  // Live filter tab counts (single O(n) pass)
  const {
    maleCount,
    femaleCount,
    juniorCount,
    activeCount,
    forSaleCount,
    archivedCount,
    needsAttentionCount,
    withdrawalCount,
  } = useMemo(() => {
    let male = 0;
    let female = 0;
    let junior = 0;
    let active = 0;
    let forSale = 0;
    let archived = 0;
    let needsAttention = 0;
    let withdrawal = 0;
    for (const a of animals) {
      if (a.sex === 'Male') male++;
      else if (a.sex === 'Female') female++;
      if (a.status === 'Junior') junior++;
      if (isAnimalArchived(a)) archived++;
      else active++;
      if (isAnimalAvailableForSale(a)) forSale++;
      if (doesAnimalNeedAttention(a)) needsAttention++;
      if (withdrawalByAnimalId.get(a.id)?.isActive) withdrawal++;
    }
    return {
      maleCount: male,
      femaleCount: female,
      juniorCount: junior,
      activeCount: active,
      forSaleCount: forSale,
      archivedCount: archived,
      needsAttentionCount: needsAttention,
      withdrawalCount: withdrawal,
    };
  }, [animals, withdrawalByAnimalId]);

  const speciesGeneticsSpec = useMemo(
    () => getGeneticsSpecForSpecies(speciesProfile.name),
    [speciesProfile.name]
  );

  const carrierSuggestions = useMemo(
    () => getCarrierTraitSuggestionsForSpecies(speciesProfile.name),
    [speciesProfile.name]
  );

  const hasCarrierFilter = carrierFilterMode !== 'all' || carrierTraitQuery.trim().length > 0;

  const fullCarrierAnalysisById = useMemo(() => {
    const map = new Map<string, AnimalCarrierLineageAnalysis>();
    if (!hasCarrierFilter) return map;
    for (const a of animals) {
      map.set(a.id, analyzeAnimalCarrierLineage(a, herdById));
    }
    return map;
  }, [animals, herdById, hasCarrierFilter]);

  const filteredAnimals = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = animals.filter((a) => {
      const archived = isAnimalArchived(a);
      if (filterKey === 'Male' && a.sex !== 'Male') return false;
      if (filterKey === 'Female' && a.sex !== 'Female') return false;
      if (filterKey === 'Junior' && a.status !== 'Junior') return false;
      if (filterKey === 'Active' && archived) return false;
      if (filterKey === 'ForSale' && !isAnimalAvailableForSale(a)) return false;
      if (filterKey === 'Archived' && !archived) return false;
      if (filterKey === 'Withdrawal' && !withdrawalByAnimalId.get(a.id)?.isActive) return false;
      if (filterKey === 'NeedsAttention' && !doesAnimalNeedAttention(a)) return false;
      if (filterKey === 'Sample' && !isSampleTestingId(a.id)) return false;
      if (filterKey === 'Conflicts' && !conflictsByAnimalId.get(a.id)?.hasAnyConflict) {
        return false;
      }

      if (hasCarrierFilter) {
        const analysis = fullCarrierAnalysisById.get(a.id);
        if (!analysis || !doesAnimalMatchCarrierFilter(analysis, carrierFilterMode, carrierTraitQuery)) {
          return false;
        }
      }

      if (!q) return true;
      return (
        a.name.toLowerCase().includes(q) ||
        a.id.toLowerCase().includes(q) ||
        a.tattoo.toLowerCase().includes(q) ||
        a.registrationNumber.toLowerCase().includes(q) ||
        a.grandChampionNumber.toLowerCase().includes(q) ||
        a.breed.toLowerCase().includes(q) ||
        a.variety.toLowerCase().includes(q) ||
        a.cageLocation.toLowerCase().includes(q)
      );
    });

    if (sortBy === 'default') return filtered;

    return [...filtered].sort((a, b) => {
      if (sortBy === 'conflicts_first') {
        const pa = getConflictSortPriority(conflictsByAnimalId.get(a.id));
        const pb = getConflictSortPriority(conflictsByAnimalId.get(b.id));
        if (pa !== pb) return pa - pb;
        return a.name.localeCompare(b.name);
      }
      if (sortBy === 'withdrawal_soonest') {
        const wa = withdrawalByAnimalId.get(a.id)?.daysRemaining ?? Number.POSITIVE_INFINITY;
        const wb = withdrawalByAnimalId.get(b.id)?.daysRemaining ?? Number.POSITIVE_INFINITY;
        if (wa !== wb) return wa - wb;
        return a.name.localeCompare(b.name);
      }
      if (sortBy === 'name') {
        return a.name.localeCompare(b.name);
      }
      if (sortBy === 'tattoo') {
        return (a.tattoo || '').localeCompare(b.tattoo || '') || a.name.localeCompare(b.name);
      }
      if (sortBy === 'newest_dob') {
        return (b.birthDateIso || '').localeCompare(a.birthDateIso || '') || a.name.localeCompare(b.name);
      }
      return 0;
    });
  }, [
    animals,
    query,
    filterKey,
    sortBy,
    hasCarrierFilter,
    carrierFilterMode,
    carrierTraitQuery,
    fullCarrierAnalysisById,
    conflictsByAnimalId,
    withdrawalByAnimalId,
  ]);

  // Only show dedicated Animal Page when user explicitly opened an animal (`selectedAnimalId`)
  const activeAnimal = useMemo(() => {
    if (selectedAnimalId && herdById.has(selectedAnimalId)) {
      return herdById.get(selectedAnimalId)!;
    }
    return null;
  }, [selectedAnimalId, herdById]);

  const activeAnimalLogs = useMemo(
    () => (activeAnimal ? careLogs.filter((l) => l.animalId === activeAnimal.id) : []),
    [careLogs, activeAnimal]
  );

  const activeAnimalWithdrawal = useMemo(
    () => (activeAnimal ? withdrawalByAnimalId.get(activeAnimal.id) ?? null : null),
    [activeAnimal, withdrawalByAnimalId]
  );

  const activeAnimalShowSummary = useMemo(
    () => (activeAnimal ? computeAnimalShowSummary(activeAnimal, shows, careLogs) : null),
    [activeAnimal, shows, careLogs]
  );

  const activeAnimalWoolHarvests = useMemo(
    () => (activeAnimal ? woolHarvests.filter((wh) => wh.animalId === activeAnimal.id) : []),
    [activeAnimal, woolHarvests]
  );

  const [eLegLightbox, setELegLightbox] = useState<{
    imageUrl: string;
    title: string;
    subtitle?: string;
  } | null>(null);
  const closeELegLightbox = useCallback(() => setELegLightbox(null), []);
  const eLegLightboxRef = useAccessibleDialog({
    isOpen: Boolean(eLegLightbox),
    onClose: closeELegLightbox,
  });

  const editingAnimalCareLogs = useMemo(
    () => (editingAnimal ? careLogs.filter((l) => l.animalId === editingAnimal.id) : []),
    [careLogs, editingAnimal]
  );

  const [visibleCareLogCount, setVisibleCareLogCount] = useState(30);
  const careLogSubmitLock = useAsyncSubmitLock({ postSettleCooldownMs: 250 });
  const inlineAnimalLock = useAsyncKeyedLock();

  useEffect(() => {
    setVisibleCareLogCount(30);
  }, [activeAnimal?.id]);

  const weightPoints = useMemo(
    () =>
      [...activeAnimalLogs]
        .filter((l) => l.weightGrams > 0)
        .sort((a, b) => a.dateIso.localeCompare(b.dateIso)),
    [activeAnimalLogs]
  );

  const offspring = useMemo(
    () =>
      activeAnimal
        ? animals.filter((a) => a.sireId === activeAnimal.id || a.damId === activeAnimal.id)
        : [],
    [animals, activeAnimal]
  );

  const alleleInference = useMemo(
    () =>
      activeAnimal
        ? inferHiddenAlleles(activeAnimal, herdById, animals, speciesProfile.name)
        : null,
    [activeAnimal, herdById, animals, speciesProfile.name]
  );

  const activeAlleleProvenance = useMemo(
    () =>
      activeAnimal
        ? analyzeAlleleProvenance(activeAnimal, herdById, animals, speciesProfile.name, {
            includeInferred: true,
          })
        : null,
    [activeAnimal, herdById, animals, speciesProfile.name]
  );

  const activeCarriers = useMemo(
    () => getAnimalCarrierDisclosures(activeAnimal),
    [activeAnimal]
  );

  const herdVirtual = useVirtualWindow({
    itemCount: filteredAnimals.length,
    estimateSize: 80,
    overscan: isConstrainedDevice ? 3 : 8,
    initialFallbackCount: isConstrainedDevice ? 20 : HERD_PAGE_SIZE,
    resetKey: `${speciesProfile.name}::${filterKey}::${sortBy}::${query}::${carrierFilterMode}::${carrierTraitQuery}`,
  });

  const visibleAnimals = useMemo(
    () =>
      filteredAnimals.length > 0 &&
      herdVirtual.windowRange.endIndex >= herdVirtual.windowRange.startIndex
        ? filteredAnimals.slice(
            herdVirtual.windowRange.startIndex,
            herdVirtual.windowRange.endIndex + 1
          )
        : [],
    [
      filteredAnimals,
      herdVirtual.windowRange.startIndex,
      herdVirtual.windowRange.endIndex,
    ]
  );

  const carrierAnalysisById = useMemo(() => {
    if (hasCarrierFilter) return fullCarrierAnalysisById;
    const map = new Map<string, AnimalCarrierLineageAnalysis>();
    if (activeAnimal) {
      map.set(activeAnimal.id, analyzeAnimalCarrierLineage(activeAnimal, herdById));
    }
    for (const a of visibleAnimals) {
      if (!map.has(a.id)) {
        map.set(a.id, analyzeAnimalCarrierLineage(a, herdById));
      }
    }
    return map;
  }, [hasCarrierFilter, fullCarrierAnalysisById, activeAnimal, visibleAnimals, herdById]);

  const activeLineageAnalysis = useMemo(
    () => (activeAnimal ? carrierAnalysisById.get(activeAnimal.id) ?? null : null),
    [activeAnimal, carrierAnalysisById]
  );

  const visibleCoiByAnimalId = useMemo(() => {
    if (!activeAnimal && visibleAnimals.length === 0) return coiByAnimalId;
    const needCompute =
      (activeAnimal && !coiByAnimalId.has(activeAnimal.id)) ||
      visibleAnimals.some((a) => !coiByAnimalId.has(a.id));
    if (!needCompute) return coiByAnimalId;
    const evaluator = createSpeciesCoiEvaluator(herdById);
    const map = new Map(coiByAnimalId);
    if (activeAnimal && !map.has(activeAnimal.id)) {
      map.set(activeAnimal.id, evaluator.calculateAnimalCoi(activeAnimal));
    }
    for (const a of visibleAnimals) {
      if (!map.has(a.id)) {
        map.set(a.id, evaluator.calculateAnimalCoi(a));
      }
    }
    return map;
  }, [activeAnimal, visibleAnimals, coiByAnimalId, herdById]);

  const checkedIdSet = useMemo(() => new Set(checkedIds), [checkedIds]);
  const filteredIds = useMemo(() => filteredAnimals.map((a) => a.id), [filteredAnimals]);
  const filteredIdSet = useMemo(() => new Set(filteredIds), [filteredIds]);
  const allShownChecked =
    filteredIds.length > 0 && filteredIds.every((id) => checkedIdSet.has(id));

  const toggleChecked = (id: string) => {
    setConfirmBatchDelete(false);
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAllShown = () => {
    setConfirmBatchDelete(false);
    if (allShownChecked) {
      setCheckedIds((prev) => prev.filter((id) => !filteredIdSet.has(id)));
    } else {
      setCheckedIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
    }
  };

  const resetLogFields = () => {
    setLogType('Weight Check');
    setLogDateIso(todayDateIso());
    setLogTitle('');
    setLogWeightInput('');
    setLogShowLeg(false);
    setLogNotes('');
    setLogMedicationName('');
    setLogDosage('');
    setLogAdministrationRoute('');
    setLogWithdrawalDays('');
    setLogBodyConditionScore('');
    setLogFamachaScore('');
    setLogFecalEggCount('');
    setLogUltrasoundResult('');
    setLogUltrasoundFetalCount('');
  };

  useEffect(() => {
    setShowLogForm(false);
    resetLogFields();
  }, [speciesProfile.id, selectedAnimalId]);

  const safeNonNegNumber = (raw: string, roundInt = false, max = Number.MAX_SAFE_INTEGER): number => {
    const num = Number(raw);
    if (!Number.isFinite(num) || num <= 0) return 0;
    const bounded = Math.min(max, num);
    return roundInt ? Math.round(bounded) : bounded;
  };

  const submitCareLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAnimal) return;
    await careLogSubmitLock.runLocked(async () => {
      const effectiveDate = logDateIso || todayDateIso();
      const withdrawalDays =
        logType === 'Health / Vet' ? safeNonNegNumber(logWithdrawalDays, true, 3650) : 0;
      const withdrawalClearDateIso =
        withdrawalDays > 0 ? addDaysIso(effectiveDate, withdrawalDays) : '';
      const isHealthScore = logType === 'Health Score / BCS';
      const isScan = logType === 'Ultrasound' || logType === 'Palpation';
      const parsedWeight = parseWeightInputToGrams(logWeightInput, effectiveWeightUnit);

      const saved = await store.addCareLog({
        species: speciesProfile.name,
        animalId: activeAnimal.id,
        dateIso: effectiveDate,
        type: logType,
        title: logTitle.trim() || logType,
        weightGrams: Number.isFinite(parsedWeight) && parsedWeight > 0 ? parsedWeight : 0,
        showLegEarned: logShowLeg,
        medicationName: logType === 'Health / Vet' ? logMedicationName.trim() : '',
        dosage: logType === 'Health / Vet' ? logDosage.trim() : '',
        administrationRoute: logType === 'Health / Vet' ? logAdministrationRoute.trim() : '',
        withdrawalDays,
        withdrawalClearDateIso,
        bodyConditionScore: isHealthScore ? safeNonNegNumber(logBodyConditionScore, false, 20) : 0,
        famachaScore: isHealthScore ? safeNonNegNumber(logFamachaScore, true, 5) : 0,
        fecalEggCount: isHealthScore ? safeNonNegNumber(logFecalEggCount, true, 1_000_000) : 0,
        ultrasoundResult: isScan ? logUltrasoundResult : '',
        ultrasoundFetalCount: isScan ? safeNonNegNumber(logUltrasoundFetalCount, true, 100) : 0,
        notes: logNotes.trim(),
      });
      if (saved !== false) {
        resetLogFields();
        setShowLogForm(false);
      }
    });
  };

  const openFormalPedigreePreview = (subject: Animal) => {
    const initialIncludePhoto = Boolean(settings.includePhotoOnPedigree);
    setPedigreeIncludePhotoOverride(initialIncludePhoto);
    const effectiveContactLine =
      pedigreePrintOptions.breederContactLine || buildDefaultBreederContactLine(settings);
    if (effectiveContactLine && !pedigreePrintOptions.breederContactLine) {
      setPedigreePrintOptions((prev) => ({
        ...prev,
        breederContactLine: effectiveContactLine,
      }));
    }
    const primaryPhotoRecord = initialIncludePhoto
      ? primaryPhotoByAnimalId.get(subject.id)
      : undefined;
    const primaryPhoto = primaryPhotoRecord
      ? primaryPhotoRecord.dataUrl ||
        (hydratedPedigreePhoto?.photoId === primaryPhotoRecord.id
          ? hydratedPedigreePhoto.dataUrl
          : primaryPhotoRecord.thumbnailDataUrl)
      : undefined;
    setBatchPrintSubjects(null);
    setBatchHydratedPhotos({});
    setPedigreeDocMode('formal_certificate');
    setPreviewDoc({
      title: `Formal Pedigree (.HTM / PDF) — ${subject.name}`,
      filename: `pedigree-${subject.tattoo || subject.id}.htm`,
      isPedigree: true,
      pedigreeSubject: subject,
      html: generateEvansPedigreeHtml(
        subject,
        allAnimals,
        speciesProfiles,
        settings,
        settings.defaultGenerations,
        primaryPhoto,
        {
          ...pedigreePrintOptions,
          breederContactLine: effectiveContactLine,
          shows,
          careLogs,
          woolHarvests,
          ancestorPhotosByAnimalId:
            pedigreePrintOptions.layoutPreset === 'family_portrait'
              ? familyPortraitPhotosByAnimalId
              : undefined,
        }
      ),
    });
  };

  const openBirthCertificatePreview = (subject: Animal) => {
    setBatchPrintSubjects(null);
    setBatchHydratedPhotos({});
    setBirthCertOptions((prev) => ({
      ...prev,
      companionFamilyName: subject.buyerName || prev.companionFamilyName || '',
    }));
    const primaryRec = primaryPhotoByAnimalId.get(subject.id);
    const photoUrl =
      primaryRec && birthCertOptions.includePrimaryPhoto
        ? primaryRec.dataUrl || primaryRec.thumbnailDataUrl
        : undefined;
    setPreviewDoc({
      title: `Pet Birth Certificate — ${subject.name}`,
      filename: buildPetBirthCertificateFileName(subject),
      birthCertSubject: subject,
      html: generatePetBirthCertificateHtml(subject, allAnimals, speciesProfiles, settings, {
        primaryPhotoDataUrl: photoUrl,
        companionFamilyName: subject.buyerName || birthCertOptions.companionFamilyName,
        keepsakeMessage: birthCertOptions.keepsakeMessage,
      }),
    });
  };

  const openBatchPrintPreview = () => {
    const resolved = resolveBatchPrintAnimals(
      checkedIds,
      filteredAnimals,
      animals,
      speciesProfile.name
    );
    if (resolved.length === 0) return;
    setPreviewDoc(null);
    setHydratedPedigreePhoto(null);
    setBatchHydratedPhotos({});
    setBatchPrintSubjects(resolved);
  };


  const appBaseUrl =
    typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : '';



  return (
    <div className="space-y-5">
      {/* Dedicated Single Animal Profile View */}
      {activeAnimal ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => store.setSelectedAnimalId(null)}
              className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-semibold hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Back to {speciesProfile.name} Herd
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={inlineAnimalLock.isKeyLocked(`archive-${activeAnimal.id}`)}
                onClick={() =>
                  void inlineAnimalLock.runKeyLocked(`archive-${activeAnimal.id}`, () =>
                    store.archiveAnimals([activeAnimal.id], !isAnimalArchived(activeAnimal))
                  )
                }
                className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-55 ${
                  isAnimalArchived(activeAnimal)
                    ? 'border-[var(--workspace-sage)] text-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)]'
                    : 'border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)]'
                }`}
              >
                {isAnimalArchived(activeAnimal) ? (
                  <>
                    <ArchiveRestore className="w-3.5 h-3.5" aria-hidden="true" />
                    Restore to Active Herd
                  </>
                ) : (
                  <>
                    <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                    Move to Archived
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() =>
                  setMigrationModalState({ mode: 'single', animalIds: [activeAnimal.id] })
                }
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <ArrowRightLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Move Species
              </button>
            </div>
          </div>

          {activeAnimalWithdrawal?.isActive && (
            <div
              role="status"
              className="bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <ShieldAlert
                  className="w-5 h-5 text-[var(--workspace-terracotta)] mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <div className="text-xs space-y-1 min-w-0">
                  <div className="font-semibold text-[var(--workspace-ink)] font-mono tabular-nums">
                    Active Medication Withdrawal · {activeAnimalWithdrawal.countdownLabel} · Clears{' '}
                    {formatReadableDate(activeAnimalWithdrawal.clearDateIso)}
                  </div>
                  <p className="text-[var(--workspace-muted)]">
                    Medications: <strong className="text-[var(--workspace-ink)]">{activeAnimalWithdrawal.medicationSummary}</strong>.
                    Hold off on processing, sale without disclosure, or exhibition overlapping the withdrawal window.
                  </p>
                </div>
              </div>
            </div>
          )}

          {doesAnimalNeedAttention(activeAnimal) && (
            <div className="bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <AlertCircle
                  className="w-5 h-5 text-[var(--workspace-terracotta)] mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <div className="text-xs space-y-0.5">
                  <div className="font-semibold text-[var(--workspace-ink)]">
                    This {speciesProfile.name.toLowerCase()} record is marked Needs Attention
                  </div>
                  <p className="text-[var(--workspace-muted)]">
                    Complete any missing details ({idLabels.shortLabel.toLowerCase()}, breed, pedigree, or owner), then resolve
                    to clear the Home &amp; Hub reminders.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 max-w-full">
                <button
                  type="button"
                  onClick={() => {
                    setEditingAnimal(activeAnimal);
                    setShowAnimalModal(true);
                  }}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                  Edit Details
                </button>
                <button
                  type="button"
                  disabled={inlineAnimalLock.isKeyLocked(`attention-${activeAnimal.id}`)}
                  onClick={() =>
                    void inlineAnimalLock.runKeyLocked(`attention-${activeAnimal.id}`, () =>
                      onSaveAnimal({ ...activeAnimal, needsAttention: false })
                    )
                  }
                  className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-60"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Mark Attention Resolved
                </button>
              </div>
            </div>
          )}

          {/* Profile Conflict Alert OR Ignored Soft Warning */}
          {(() => {
            const conflictSummary = conflictsByAnimalId.get(activeAnimal.id);
            if (!conflictSummary || !conflictSummary.hasAnyConflict) return null;
            const urgent = conflictSummary.hasActiveConflict;
            return (
              <div
                role={urgent ? 'alert' : 'status'}
                className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3 ${
                  urgent
                    ? 'bg-[var(--workspace-terracotta-tint)] border-[var(--workspace-terracotta)]'
                    : 'bg-[var(--workspace-surface)] border-[var(--workspace-terracotta)]/65 border-dashed'
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  {urgent ? (
                    <ShieldAlert
                      className="w-5 h-5 text-[var(--workspace-terracotta)] mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <AlertTriangle
                      className="w-5 h-5 text-[var(--workspace-terracotta)]/85 mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <div className="text-xs space-y-1.5 min-w-0">
                    <div className="font-semibold text-[var(--workspace-ink)]">
                      {urgent
                        ? 'Profile Data Conflict Detected'
                        : 'Soft Warning — Conflict Alert Ignored'}
                    </div>
                    <ul className="space-y-1 text-[var(--workspace-muted)]">
                      {conflictSummary.duplicateTattooPeers.length > 0 && (
                        <li>
                          Same {speciesProfile.name} {idLabels.shortLabel.toLowerCase()} &ldquo;
                          <span className="font-mono font-semibold text-[var(--workspace-ink)]">
                            {activeAnimal.tattoo}
                          </span>
                          &rdquo; matches:{' '}
                          {conflictSummary.duplicateTattooPeers.map((dp, idx) => (
                            <React.Fragment key={dp.peer.id}>
                              {idx > 0 && ', '}
                              <button
                                type="button"
                                onClick={() => store.setSelectedAnimalId(dp.peer.id)}
                                className="underline font-medium text-[var(--workspace-ink)] hover:text-[var(--workspace-sage)]"
                              >
                                {dp.peer.name} ({formatSexForSpecies(dp.peer.sex, speciesProfile)})
                              </button>
                            </React.Fragment>
                          ))}
                        </li>
                      )}
                      {conflictSummary.sireSexMismatch && (
                        <li>
                          Linked Sire{' '}
                          <button
                            type="button"
                            onClick={() => store.setSelectedAnimalId(conflictSummary.sireSexMismatch!.parent.id)}
                            className="underline font-medium text-[var(--workspace-ink)] hover:text-[var(--workspace-sage)]"
                          >
                            {conflictSummary.sireSexMismatch.parent.name}
                          </button>{' '}
                          is recorded as{' '}
                          <strong>
                            {formatSexForSpecies(conflictSummary.sireSexMismatch.actualSex, speciesProfile)}
                          </strong>{' '}
                          instead of {speciesProfile.maleLabel}.
                        </li>
                      )}
                      {conflictSummary.damSexMismatch && (
                        <li>
                          Linked Dam{' '}
                          <button
                            type="button"
                            onClick={() => store.setSelectedAnimalId(conflictSummary.damSexMismatch!.parent.id)}
                            className="underline font-medium text-[var(--workspace-ink)] hover:text-[var(--workspace-sage)]"
                          >
                            {conflictSummary.damSexMismatch.parent.name}
                          </button>{' '}
                          is recorded as{' '}
                          <strong>
                            {formatSexForSpecies(conflictSummary.damSexMismatch.actualSex, speciesProfile)}
                          </strong>{' '}
                          instead of {speciesProfile.femaleLabel}.
                        </li>
                      )}
                    </ul>
                    {conflictSummary.isIgnoredWithSoftWarning && (
                      <p className="text-[11px] text-[var(--workspace-muted)]">
                        Active alert is ignored, but this soft warning stays visible until the
                        underlying duplicate {idLabels.shortLabel.toLowerCase()} or parent sex mismatch is fixed.
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 max-w-full">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAnimal(activeAnimal);
                      setShowAnimalModal(true);
                    }}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                    Edit Details
                  </button>
                  {urgent && onIgnoreConflicts && (
                    <button
                      type="button"
                      onClick={() => onIgnoreConflicts(activeAnimal.id, conflictSummary.activeKinds)}
                      className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-semibold hover:bg-[var(--workspace-subtle)] whitespace-nowrap"
                    >
                      Ignore Conflict (Keep Soft Warning)
                    </button>
                  )}
                  {!urgent && onRestoreConflictAlert && (
                    <button
                      type="button"
                      onClick={() => onRestoreConflictAlert(activeAnimal.id)}
                      className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      Re-enable Alert
                    </button>
                  )}
                </div>
              </div>
            );
          })()}

          {activeAnimal.offloadedArchiveKey && (
            <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="space-y-0.5 min-w-0">
                <div className="font-semibold text-[var(--workspace-ink)] flex items-center gap-1.5">
                  <Archive className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                  <span>Pedigree Reference Stub (Photos &amp; Care Logs in OPFS /archives)</span>
                </div>
                <p className="text-[var(--workspace-muted)]">
                  Full-resolution photos and historical care logs were offloaded
                  {activeAnimal.offloadedAtIso
                    ? ` on ${formatIsoDateForDisplay(activeAnimal.offloadedAtIso)}`
                    : ''}{' '}
                  while keeping lineage links intact for descendants.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 max-w-full">
                {store.restoreArchivedHerdBundle && (
                  <button
                    type="button"
                    onClick={() =>
                      void store.restoreArchivedHerdBundle(activeAnimal.offloadedArchiveKey!, {
                        restoreToActiveStatus: false,
                        deleteArchiveAfterRestore: true,
                      })
                    }
                    className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <ArchiveRestore className="w-3.5 h-3.5" aria-hidden="true" />
                    Restore Full Photos &amp; Logs
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowArchivedHerdsModal(true)}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs font-medium hover:bg-[var(--workspace-subtle)] whitespace-nowrap"
                >
                  Open /archives
                </button>
              </div>
            </div>
          )}

          <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-6 space-y-6">
            {/* Header & Cage-Side Print/Tree Actions */}
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-[var(--workspace-border)] pb-5">
              <div className="space-y-1">
                <div className="text-xs text-[var(--workspace-muted)] font-mono">
                  {activeAnimal.tattoo || 'UNMARKED'} · {activeAnimal.species} ·{' '}
                  {activeAnimal.status}
                  {normalizeOwnershipType(activeAnimal.ownershipType) !== 'Owned'
                    ? ` · ${normalizeOwnershipType(activeAnimal.ownershipType)}`
                    : ''}
                  {activeAnimal.culled ? ' · Flagged for Cull' : ''}
                  {isAnimalArchived(activeAnimal) ? ' · Archived (Pedigree Retained)' : ''}
                  {activeAnimal.cageLocation ? ` · ${activeAnimal.cageLocation}` : ''}
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold">
                  {activeAnimal.name}
                </h2>
                <p className="text-sm text-[var(--workspace-muted)]">
                  {formatSexForSpecies(activeAnimal.sex, speciesProfile)} · {activeAnimal.breed}{' '}
                  {activeAnimal.variety} · DOB {formatReadableDate(activeAnimal.birthDateIso)}
                </p>
                {isAnimalAvailableForSale(activeAnimal) && (
                  <p className="text-xs font-medium text-[var(--workspace-sage)] font-mono tabular-nums pt-0.5 flex flex-wrap items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      Listed For Sale
                      {(activeAnimal.askingPriceCents ?? 0) > 0
                        ? ` · ${formatCurrencyCents(activeAnimal.askingPriceCents, settings.currencyCode)}`
                        : ' · Inquire for Price'}
                    </span>
                    {activeAnimal.saleNotes && (
                      <span className="font-sans text-[var(--workspace-muted)] font-normal">
                        — {activeAnimal.saleNotes}
                      </span>
                    )}
                  </p>
                )}
                {(activeAnimal.culled ||
                  activeAnimal.status === 'Sold' ||
                  activeAnimal.status === 'Deceased') && (
                  <p className="text-xs text-[var(--workspace-muted)] font-mono tabular-nums pt-0.5">
                    {[
                      activeAnimal.culled
                        ? `Cull Flag${activeAnimal.cullDateIso ? ` (${formatReadableDate(activeAnimal.cullDateIso)})` : ''}${activeAnimal.cullReason ? `: ${activeAnimal.cullReason}` : ''}`
                        : '',
                      activeAnimal.status === 'Sold' &&
                      (activeAnimal.soldDateIso ||
                        (activeAnimal.salePriceCents ?? 0) > 0 ||
                        activeAnimal.buyerName)
                        ? `Sold${activeAnimal.soldDateIso ? ` ${formatReadableDate(activeAnimal.soldDateIso)}` : ''}${(activeAnimal.salePriceCents ?? 0) > 0 ? ` · ${formatCurrencyCents(activeAnimal.salePriceCents, settings.currencyCode)}` : ''}${activeAnimal.buyerName ? ` · Buyer: ${activeAnimal.buyerName}` : ''}`
                        : '',
                      activeAnimal.status === 'Deceased' &&
                      (activeAnimal.deceasedDateIso || activeAnimal.deathCause)
                        ? `Deceased${activeAnimal.deceasedDateIso ? ` ${formatReadableDate(activeAnimal.deceasedDateIso)}` : ''}${activeAnimal.deathCause ? ` · Cause: ${activeAnimal.deathCause}` : ''}`
                        : '',
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
              </div>

              <div className="space-y-2 shrink-0">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenPedigreeForAnimal(activeAnimal.id)}
                    className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <GitFork className="w-3.5 h-3.5" aria-hidden="true" />
                    Pedigree Tree
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewDoc({
                        title: `Cage Card — ${activeAnimal.name}`,
                        filename: `cage-card-${activeAnimal.tattoo || activeAnimal.id}.htm`,
                        html: generateThermalCageCardHtml(
                          activeAnimal,
                          allAnimals,
                          speciesProfiles,
                          settings,
                          {
                            includeQrCode: includeThermalCageCardQr,
                            appBaseUrl,
                          }
                        ),
                        cageCardSubject: activeAnimal,
                        hasGenetics: Boolean(
                          activeAnimal.genotypeRaw || activeAnimal.genotype.length > 0
                        ),
                      })
                    }
                    className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                    Cage Card
                  </button>
                  <button
                    type="button"
                    onClick={() => openFormalPedigreePreview(activeAnimal)}
                    className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                    .HTM / PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => openBirthCertificatePreview(activeAnimal)}
                    title="Print keepsake Birth Certificate (omits breeder contact & sale pricing)"
                    className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Award className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                    Birth Cert
                  </button>
                  {isAnimalAvailableForSale(activeAnimal) && (
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewDoc({
                          title: `Breeder Showcase — ${speciesProfile.name} For Sale`,
                          filename: buildBreederShowcaseFileName(
                            settings.workspaceName,
                            speciesProfile.name
                          ),
                          html: '',
                          isShowcase: true,
                        })
                      }
                      className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)]/60 text-xs font-semibold hover:brightness-105 inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Tag className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                      Showcase
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAnimal(activeAnimal);
                      setShowAnimalModal(true);
                    }}
                    className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                    Edit
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2">
                  {primaryPhotoByAnimalId.has(activeAnimal.id) && (
                    <label className="flex items-center gap-2 text-xs text-[var(--workspace-muted)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(settings.includePhotoOnPedigree)}
                        onChange={(e) => onToggleIncludePhotoOnPedigree(e.target.checked)}
                      />
                      <span>Print primary photo on .HTM / PDF pedigree</span>
                    </label>
                  )}
                </div>
              </div>
            </div>

            {/* Key Metrics Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs border-b border-[var(--workspace-border)] pb-5">
              <div>
                <div className="text-[var(--workspace-muted)]">Weight</div>
                <div className="font-mono text-sm font-semibold tabular-nums mt-0.5">
                  {formatWeight(activeAnimal.weightGrams, effectiveWeightUnit)}
                </div>
              </div>
              <div>
                <div className="text-[var(--workspace-muted)]">Wright COI</div>
                {(() => {
                  const activeCoi = visibleCoiByAnimalId.get(activeAnimal.id);
                  const comp = activeCoi ? getPedigreeCompletenessSummary(activeCoi) : null;
                  return (
                    <div className="mt-0.5">
                      <div className="font-mono text-sm font-semibold tabular-nums">
                        {(activeCoi?.coiPercent ?? 0).toFixed(2)}% (
                        {activeCoi?.risk.label || 'Outcross'})
                      </div>
                      {comp && (
                        <div className="text-[11px] font-mono tabular-nums text-[var(--workspace-muted)]">
                          {comp.known3Gen}/{comp.max3Gen} 3-gen ({comp.percent3Gen}%)
                          {comp.isIncompleteZeroOutcross ? ' · incomplete pedigree' : ''}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
              <div>
                <div className="text-[var(--workspace-muted)]">Registration / GC</div>
                <div className="font-mono text-sm font-semibold mt-0.5 truncate">
                  {activeAnimal.registrationNumber || 'Unregistered'}
                  {activeAnimal.grandChampionNumber
                    ? ` · ${activeAnimal.grandChampionNumber}`
                    : ''}
                </div>
              </div>
              <div>
                <div className="text-[var(--workspace-muted)]">Show Legs / GC</div>
                <div className="font-mono text-sm font-semibold tabular-nums mt-0.5">
                  {activeAnimalShowSummary?.effectiveLegs ?? activeAnimal.legsCount}
                </div>
                {activeAnimalShowSummary && (
                  <div className="text-[11px] font-mono text-[var(--workspace-sage)] truncate">
                    {activeAnimalShowSummary.gcProgress.shortLabel}
                  </div>
                )}
              </div>
            </div>

            {/* Multi-Photo Optimized Animal Gallery */}
            <AnimalPhotoGallery
              animal={activeAnimal}
              photos={photosByAnimalId.get(activeAnimal.id) || []}
              optimizationPresetId={settings.imageOptimizationPreset}
              onLoadFullPhoto={store.loadAnimalPhotoDataUrl}
              onAddPhotos={async (payloads) => {
                await store.addOptimizedAnimalPhotos(activeAnimal, payloads);
              }}
              onSetPrimary={(photoId) => store.setPrimaryAnimalPhoto(activeAnimal.id, photoId)}
              onUpdateCaption={(photoId, caption) =>
                store.updateAnimalPhotoCaption(photoId, caption)
              }
              onDeletePhoto={(photoId) => store.deleteAnimalPhoto(photoId)}
            />

            {/* Direct Lineage Links (Sire, Dam, Offspring) */}
            <div className="space-y-3 border-b border-[var(--workspace-border)] pb-5">
              <h3 className="text-sm font-semibold">Direct Lineage</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {(['sireId', 'damId'] as const).map((field) => {
                  const isSire = field === 'sireId';
                  const parent = activeAnimal[field] ? herdById.get(activeAnimal[field]) : null;
                  const activeConflict = conflictsByAnimalId.get(activeAnimal.id);
                  const sexMismatch = isSire
                    ? activeConflict?.sireSexMismatch
                    : activeConflict?.damSexMismatch;
                  return (
                    <div
                      key={field}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                        sexMismatch
                          ? 'bg-[var(--workspace-terracotta-tint)]/55 border-[var(--workspace-terracotta)]'
                          : 'bg-[var(--workspace-canvas)] border-[var(--workspace-border)]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-[var(--workspace-muted)]">
                          {isSire
                            ? `Sire (${speciesProfile.maleLabel})`
                            : `Dam (${speciesProfile.femaleLabel})`}
                        </div>
                        {parent ? (
                          <>
                            <button
                              type="button"
                              onClick={() => store.setSelectedAnimalId(parent.id)}
                              className="font-medium text-sm underline hover:text-[var(--workspace-sage)] truncate block mt-0.5"
                            >
                              {parent.name} ({parent.tattoo || 'No ID'})
                              {isAnimalArchived(parent) ? ' [Archived]' : ''}
                            </button>
                            {sexMismatch && (
                              <div className="text-[11px] font-medium text-[var(--workspace-terracotta)] mt-0.5 flex items-center gap-1">
                                <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
                                Sex mismatch: recorded as{' '}
                                {formatSexForSpecies(sexMismatch.actualSex, speciesProfile)}
                              </div>
                            )}
                          </>
                        ) : (
                          <div className="text-sm text-[var(--workspace-muted)] italic mt-0.5">
                            Unknown / Foundation
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {offspring.length > 0 && (
                <div className="text-xs text-[var(--workspace-muted)] pt-1">
                  Recorded {speciesProfile.offspringLabel}s ({offspring.length}):{' '}
                  {offspring.map((kid, idx) => (
                    <React.Fragment key={kid.id}>
                      {idx > 0 && ' · '}
                      <button
                        type="button"
                        onClick={() => store.setSelectedAnimalId(kid.id)}
                        className="underline text-[var(--workspace-ink)] hover:text-[var(--workspace-sage)]"
                      >
                        {kid.name} ({kid.tattoo})
                      </button>
                    </React.Fragment>
                  ))}
                </div>
              )}
            </div>

            {/* Show Honors, Grand Champion Progress & E-Leg Vault */}
            {activeAnimalShowSummary &&
              (activeAnimalShowSummary.showsEntered > 0 ||
                activeAnimalShowSummary.effectiveLegs > 0 ||
                Boolean(activeAnimal.grandChampionNumber) ||
                activeAnimalShowSummary.eLegAttachments.length > 0) && (
                <div className="space-y-3 border-b border-[var(--workspace-border)] pb-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold flex items-center gap-1.5">
                      <Award className="w-4 h-4 text-[var(--workspace-sage)]" aria-hidden="true" />
                      <span>Show Honors, GC Progress &amp; E-Leg Vault</span>
                    </h3>
                    <span
                      className={`px-2 py-0.5 rounded-lg text-xs font-mono font-semibold ${
                        activeAnimalShowSummary.gcProgress.isGrandChampion ||
                        activeAnimalShowSummary.gcProgress.isEligible
                          ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
                          : 'bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-[var(--workspace-ink)]'
                      }`}
                    >
                      {activeAnimalShowSummary.gcProgress.statusLabel}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono">
                      <span>
                        Shows: <strong>{activeAnimalShowSummary.showsEntered}</strong>
                        {activeAnimalShowSummary.awardsSummaryText
                          ? ` · Awards: ${activeAnimalShowSummary.awardsSummaryText}`
                          : ''}
                        {activeAnimalShowSummary.totalPoints > 0
                          ? ` · Points: ${activeAnimalShowSummary.totalPoints}`
                          : ''}
                      </span>
                      <span className="text-[var(--workspace-muted)]">
                        {activeAnimalShowSummary.gcProgress.progressPercent}% toward{' '}
                        {activeAnimalShowSummary.gcProgress.legsTarget}-leg GC
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[var(--workspace-surface)] border border-[var(--workspace-border)] overflow-hidden">
                      <div
                        className="h-full bg-[var(--workspace-sage)] transition-all"
                        style={{
                          width: `${activeAnimalShowSummary.gcProgress.progressPercent}%`,
                        }}
                      />
                    </div>
                  </div>

                  {activeAnimalShowSummary.entries.length > 0 && (
                    <div className="space-y-2 text-xs">
                      {activeAnimalShowSummary.entries.map((entry) => (
                        <div
                          key={entry.showId}
                          className="p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-1"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="font-semibold text-[var(--workspace-ink)]">
                              {entry.showName}{' '}
                              <span className="font-normal text-[var(--workspace-muted)]">
                                · {entry.sanctioningBody} · {formatReadableDate(entry.eventDateIso)}
                                {entry.location ? ` · ${entry.location}` : ''}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {entry.result?.classPlacement && (
                                <span className="px-1.5 py-0.5 rounded bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-medium text-[10.5px]">
                                  {entry.result.classPlacement}
                                </span>
                              )}
                              {entry.result?.awards.map((code) => (
                                <span
                                  key={code}
                                  className="px-1.5 py-0.5 rounded bg-[var(--workspace-sage-tint)] text-[var(--workspace-sage)] font-mono font-semibold text-[10px]"
                                >
                                  {code}
                                </span>
                              ))}
                              {(entry.result?.legsEarned ?? 0) > 0 && (
                                <span className="px-1.5 py-0.5 rounded bg-[var(--workspace-terracotta-tint)] text-[var(--workspace-terracotta)] font-mono font-semibold text-[10px]">
                                  +{entry.result!.legsEarned} Leg
                                  {entry.result!.legsEarned === 1 ? '' : 's'}
                                </span>
                              )}
                              {(entry.result?.pointsEarned ?? 0) > 0 && (
                                <span className="font-mono text-[10.5px] text-[var(--workspace-muted)]">
                                  {entry.result!.pointsEarned} pts
                                </span>
                              )}
                            </div>
                          </div>
                          {(entry.result?.judgeName ||
                            entry.result?.legCertificateNumber ||
                            entry.result?.judgeNotes) && (
                            <div className="text-[11px] text-[var(--workspace-muted)]">
                              {entry.result.judgeName ? `Judge: ${entry.result.judgeName}` : ''}
                              {entry.result.judgeName && entry.result.legCertificateNumber
                                ? ' · '
                                : ''}
                              {entry.result.legCertificateNumber
                                ? `Cert #${entry.result.legCertificateNumber}`
                                : ''}
                              {(entry.result.judgeName || entry.result.legCertificateNumber) &&
                              entry.result.judgeNotes
                                ? ' — '
                                : ''}
                              {entry.result.judgeNotes}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {activeAnimalShowSummary.eLegAttachments.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-xs font-medium text-[var(--workspace-muted)]">
                        E-Leg Certificate Vault ({activeAnimalShowSummary.eLegAttachments.length})
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {activeAnimalShowSummary.eLegAttachments.map((att) => (
                          <button
                            key={att.id}
                            type="button"
                            onClick={() =>
                              setELegLightbox({
                                imageUrl: att.dataUrl || att.thumbnailDataUrl,
                                title: `${activeAnimal.name} — ${att.showName}`,
                                subtitle: [
                                  att.caption || att.fileName,
                                  att.legCertificateNumber
                                    ? `Cert #${att.legCertificateNumber}`
                                    : '',
                                  formatReadableDate(att.eventDateIso),
                                ]
                                  .filter(Boolean)
                                  .join(' · '),
                              })
                            }
                            className="group w-20 rounded-xl overflow-hidden border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:border-[var(--workspace-sage)] text-left"
                          >
                            <img
                              src={att.thumbnailDataUrl || att.dataUrl}
                              alt={att.caption || att.fileName}
                              className="w-full h-16 object-cover"
                            />
                            <div className="px-1.5 py-1 text-[10px] truncate text-[var(--workspace-muted)]">
                              {att.caption || att.showName}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

            {/* Coat Color Genotype, Carrier Disclosures & Allele Inference Panel */}
            {(activeAnimal.genotypeRaw ||
              activeAnimal.genotype.length > 0 ||
              speciesGeneticsSpec ||
              activeAnimal.rufusLevel ||
              activeCarriers.hasAny ||
              Boolean(activeLineageAnalysis?.hasAnyLineagePotential) ||
              (activeLineageAnalysis?.genotypeCleared.length ?? 0) > 0 ||
              (activeLineageAnalysis?.blockedBranches.length ?? 0) > 0) && (
              <div className="space-y-3 border-b border-[var(--workspace-border)] pb-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold">
                      Genetics, Carrier Disclosures &amp; Allele Inference
                    </h3>
                    <ColorGeneticsNotice compact />
                  </div>
                  {alleleInference && alleleInference.notes.length > 0 && (
                    <button
                      type="button"
                      disabled={inlineAnimalLock.isKeyLocked(`alleles-${activeAnimal.id}`)}
                      onClick={() =>
                        void inlineAnimalLock.runKeyLocked(`alleles-${activeAnimal.id}`, () =>
                          onSaveAnimal({
                            ...activeAnimal,
                            genotype: alleleInference.updatedPairs,
                            genotypeRaw: alleleInference.formatted,
                          })
                        )
                      }
                      className="min-h-[34px] px-3 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold whitespace-nowrap disabled:opacity-60"
                    >
                      Save Inferred Alleles ({alleleInference.notes.length})
                    </button>
                  )}
                </div>

                {(activeAnimal.genotypeRaw ||
                  activeAnimal.genotype.length > 0 ||
                  speciesGeneticsSpec ||
                  activeAnimal.rufusLevel) && (
                  <div className="flex flex-wrap items-start justify-between gap-3 px-3 py-2.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm">
                    <ColoredGenotypeDisplay
                      provenance={activeAlleleProvenance}
                      fallbackText={
                        activeAnimal.genotypeRaw ||
                        formatGenotypeArray(activeAnimal.genotype) ||
                        'No loci entered yet'
                      }
                      showLegend
                    />
                    {activeAnimal.rufusLevel && (
                      <span className="text-xs font-medium text-[var(--workspace-terracotta)] shrink-0">
                        Rufus Intensity: {activeAnimal.rufusLevel}
                      </span>
                    )}
                  </div>
                )}

                {(activeCarriers.hasAny || (activeLineageAnalysis?.genotypeCleared.length ?? 0) > 0) && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
                      <div className="text-[var(--workspace-muted)] font-medium">Confirmed Carrier Of</div>
                      <div className="mt-1 font-medium text-[var(--workspace-ink)]">
                        {activeCarriers.confirmed.length > 0
                          ? activeCarriers.confirmed.join(', ')
                          : 'None recorded'}
                      </div>
                    </div>
                    <div className="px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
                      <div className="text-[var(--workspace-muted)] font-medium">Suspected Carrier Of</div>
                      <div className="mt-1 font-medium text-[var(--workspace-terracotta)]">
                        {activeCarriers.suspected.length > 0
                          ? activeCarriers.suspected.join(', ')
                          : 'None recorded'}
                      </div>
                    </div>
                    <div className="px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
                      <div className="text-[var(--workspace-muted)] font-medium">
                        Cleared / Verified Non-Carrier
                      </div>
                      <div className="mt-1 font-medium text-[var(--workspace-sage)]">
                        {activeCarriers.cleared.length > 0 ||
                        (activeLineageAnalysis?.genotypeCleared.length ?? 0) > 0
                          ? [
                              ...activeCarriers.cleared.map(
                                (c) => `${c.trait} (${formatClearedProofBadge(c)})`
                              ),
                              ...(activeLineageAnalysis?.genotypeCleared || []).map(
                                (g) => `${g.trait} (${g.pair})`
                              ),
                            ].join(', ')
                          : 'None recorded'}
                      </div>
                    </div>
                  </div>
                )}

                {activeLineageAnalysis && activeLineageAnalysis.lineagePotential.length > 0 && (
                  <div className="px-3 py-2.5 rounded-xl bg-[var(--workspace-terracotta-tint)]/60 border border-[var(--workspace-terracotta)]/70 text-xs space-y-1">
                    <div className="font-semibold text-[var(--workspace-ink)]">
                      Lineage Potential Carriers (Inherited from Uncleared Pedigree Branches)
                    </div>
                    {activeLineageAnalysis.lineagePotential.map((lp) => (
                      <div key={lp.trait} className="text-[var(--workspace-ink)]">
                        <span className="font-medium">{lp.trait}</span>{' '}
                        <span className="text-[var(--workspace-muted)]">
                          via {lp.viaBranches.join(' & ')} line (
                          {lp.sourceAncestors
                            .slice(0, 2)
                            .map((s) => `${s.name} [Gen ${s.generation}, ${s.status}]`)
                            .join(', ')}
                          )
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {activeLineageAnalysis && activeLineageAnalysis.blockedBranches.length > 0 && (
                  <div className="px-3 py-2 rounded-xl bg-[var(--workspace-sage-tint)]/60 border border-[var(--workspace-sage)]/70 text-xs space-y-0.5">
                    <div className="font-medium text-[var(--workspace-ink)]">
                      Cleared Pedigree Branch Firewalls Active
                    </div>
                    {activeLineageAnalysis.blockedBranches.map((blk, i) => (
                      <div
                        key={`${blk.branch}-${blk.trait}-${i}`}
                        className="text-[11px] text-[var(--workspace-muted)]"
                      >
                        {blk.trait} on {blk.branch} line stopped by{' '}
                        <strong className="text-[var(--workspace-ink)]">{blk.clearedByName}</strong> (
                        {blk.proofLabel})
                      </div>
                    ))}
                  </div>
                )}

                {alleleInference && alleleInference.notes.length > 0 && (
                  <div className="space-y-1 text-xs text-[var(--workspace-sage)]">
                    {alleleInference.notes.map((n, i) => {
                      const locusDef = speciesGeneticsSpec?.loci.find((l) => l.locus === n.locus);
                      return (
                        <div key={i}>
                          Inferred {locusDef ? `${locusDef.name} (${n.locus})` : n.locus}:{' '}
                          <span className="font-mono">{n.before}</span> →{' '}
                          <span className="font-mono font-semibold">{n.after}</span> — {n.reason}
                        </div>
                      );
                    })}
                  </div>
                )}

                {alleleInference && alleleInference.conflicts.length > 0 && (
                  <div className="space-y-1 text-xs text-[var(--workspace-danger)] font-medium">
                    {alleleInference.conflicts.map((c, i) => (
                      <div key={i}>Genetic Conflict: {c}</div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Weight Sparkline & Cage-Side Care / Show Leg Journal */}
            <HerdCareJournal
              activeAnimal={activeAnimal}
              activeAnimalLogs={activeAnimalLogs}
              weightPoints={weightPoints}
              effectiveWeightUnit={effectiveWeightUnit}
              weightMeta={weightMeta}
              showLogForm={showLogForm}
              setShowLogForm={setShowLogForm}
              logType={logType}
              setLogType={setLogType}
              logDateIso={logDateIso}
              setLogDateIso={setLogDateIso}
              logWeightInput={logWeightInput}
              setLogWeightInput={setLogWeightInput}
              logTitle={logTitle}
              setLogTitle={setLogTitle}
              logShowLeg={logShowLeg}
              setLogShowLeg={setLogShowLeg}
              logNotes={logNotes}
              setLogNotes={setLogNotes}
              logMedicationName={logMedicationName}
              setLogMedicationName={setLogMedicationName}
              logDosage={logDosage}
              setLogDosage={setLogDosage}
              logAdministrationRoute={logAdministrationRoute}
              setLogAdministrationRoute={setLogAdministrationRoute}
              logWithdrawalDays={logWithdrawalDays}
              setLogWithdrawalDays={setLogWithdrawalDays}
              logBodyConditionScore={logBodyConditionScore}
              setLogBodyConditionScore={setLogBodyConditionScore}
              logFamachaScore={logFamachaScore}
              setLogFamachaScore={setLogFamachaScore}
              logFecalEggCount={logFecalEggCount}
              setLogFecalEggCount={setLogFecalEggCount}
              logUltrasoundResult={logUltrasoundResult}
              setLogUltrasoundResult={setLogUltrasoundResult}
              logUltrasoundFetalCount={logUltrasoundFetalCount}
              setLogUltrasoundFetalCount={setLogUltrasoundFetalCount}
              careLogSubmitLock={careLogSubmitLock}
              resetLogFields={resetLogFields}
              submitCareLog={submitCareLog}
              visibleCareLogCount={visibleCareLogCount}
              setVisibleCareLogCount={setVisibleCareLogCount}
              onDeleteCareLog={onDeleteCareLog}
              onCompareGrowthForAnimals={store.openGrowthCompareForAnimals}
              onOpenHealthReference={onOpenHealthReference}
            />

            {/* Wool / Fiber Harvests & IAGARB Angora Evaluation */}
            <Suspense fallback={null}>
              <WoolHarvestPanel
                speciesProfile={speciesProfile}
                animalId={activeAnimal.id}
                animalWoolHarvests={activeAnimalWoolHarvests}
                onSaveWoolHarvest={store.saveWoolHarvest}
                onDeleteWoolHarvest={store.deleteWoolHarvest}
              />
            </Suspense>

            {activeAnimal.notes && (
              <div className="border-t border-[var(--workspace-border)] pt-4 text-xs text-[var(--workspace-muted)]">
                <strong className="text-[var(--workspace-ink)]">Notes:</strong> {activeAnimal.notes}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Species-Isolated Herd List View with Multi-Select */
        <>
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1 min-w-0">
              <div className="relative flex-1 max-w-md">
                <Search
                  className="w-4 h-4 text-[var(--workspace-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  aria-label={`Search ${speciesProfile.name} by name, ID, or tag`}
                  placeholder={`Search by name, ID, ${idLabels.shortLabel.toLowerCase()}, breed, variety, or cage...`}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="w-full min-h-[42px] pl-10 pr-9 py-2 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-sm"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear herd search"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[30px] min-w-[30px] rounded-lg text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] overflow-x-auto scrollbar-hidden">
                {(
                  [
                    ['all', `All (${animals.length})`],
                    ['Male', `${speciesProfile.maleLabel}s (${maleCount})`],
                    ['Female', `${speciesProfile.femaleLabel}s (${femaleCount})`],
                    ['Junior', `Juniors (${juniorCount})`],
                    ['Active', `Active (${activeCount})`],
                    ...(forSaleCount > 0 || filterKey === 'ForSale'
                      ? ([['ForSale', `For Sale (${forSaleCount})`]] as const)
                      : []),
                    ['Archived', `Archived (${archivedCount})`],
                    ...(speciesSampleRecordCount > 0 || filterKey === 'Sample'
                      ? ([['Sample', 'Sample']] as const)
                      : []),
                    ...(withdrawalCount > 0 || filterKey === 'Withdrawal'
                      ? ([['Withdrawal', `Withdrawal (${withdrawalCount})`]] as const)
                      : []),
                    ...(needsAttentionCount > 0 || filterKey === 'NeedsAttention'
                      ? ([['NeedsAttention', `Needs Attention (${needsAttentionCount})`]] as const)
                      : []),
                    ...(conflictedAnimalCount > 0 || filterKey === 'Conflicts'
                      ? ([['Conflicts', `Conflicts (${conflictedAnimalCount})`]] as const)
                      : []),
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={filterKey === key}
                    onClick={() => setFilterKey(key)}
                    className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                      filterKey === key
                        ? 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)]'
                        : key === 'Withdrawal' || key === 'NeedsAttention' || key === 'Conflicts'
                        ? 'text-[var(--workspace-terracotta)] hover:bg-[var(--workspace-terracotta-tint)]'
                        : key === 'ForSale'
                        ? 'text-[var(--workspace-sage)] hover:bg-[var(--workspace-sage-tint)]'
                        : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 max-w-full">
              <label htmlFor="herd-sort-select" className="sr-only">
                Sort Herd Records
              </label>
              <select
                id="herd-sort-select"
                aria-label="Sort herd list"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as HerdSortOption)}
                className="min-h-[42px] max-w-full px-3 py-2 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-medium"
              >
                <option value="default">Sort: Default Order</option>
                <option value="conflicts_first">Sort: Conflicts First</option>
                <option value="withdrawal_soonest">Sort: Withdrawal Clear Date</option>
                <option value="name">Sort: Name (A–Z)</option>
                <option value="tattoo">Sort: {idLabels.shortLabel}</option>
                <option value="newest_dob">Sort: Newest DOB</option>
              </select>

              {forSaleCount > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setPreviewDoc({
                      title: `Breeder Showcase — ${speciesProfile.name} For Sale (${forSaleCount})`,
                      filename: buildBreederShowcaseFileName(
                        settings.workspaceName,
                        speciesProfile.name
                      ),
                      html: '',
                      isShowcase: true,
                    })
                  }
                  title="Preview, print stock sheet, or export a zero-server HTML For-Sale Catalog"
                  className="min-h-[42px] max-w-full px-3.5 py-2 rounded-xl border border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)]/55 text-[var(--workspace-ink)] hover:brightness-105 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <Tag className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                  <span>For-Sale Catalog ({forSaleCount})</span>
                </button>
              )}

              {onOpenBench && (
                <button
                  type="button"
                  onClick={onOpenBench}
                  title="Open fast sequential Bench entry mode (Shortcut: K)"
                  className="min-h-[42px] max-w-full px-3.5 py-2 rounded-xl border border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] text-[var(--workspace-ink)] hover:brightness-105 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <ClipboardCheck className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                  <span>Bench</span>
                </button>
              )}

              <button
                type="button"
                onClick={beginAddAnimal}
                className="min-h-[42px] max-w-full px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Add {speciesProfile.name}</span>
              </button>
            </div>
          </div>

          {/* Carrier Trait Screening & Finder Strip */}
          <div className="flex flex-wrap items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs">
            <span className="font-medium text-[var(--workspace-muted)] shrink-0">
              Carrier Finder:
            </span>
            <select
              aria-label="Carrier disclosure filter mode"
              value={carrierFilterMode}
              onChange={(e) => setCarrierFilterMode(e.target.value as HerdCarrierFilterMode)}
              className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
            >
              <option value="all">All Carrier States</option>
              <option value="any_risk">Any Risk (Confirmed, Suspected, or Lineage)</option>
              <option value="confirmed">Confirmed Carriers Only</option>
              <option value="suspected">Suspected Carriers Only</option>
              <option value="lineage_potential">Lineage Potential Only</option>
              <option value="cleared">Cleared / Homozygous Non-Carrier</option>
            </select>
            <input
              type="search"
              list="herd-carrier-trait-list"
              aria-label="Filter by carrier trait"
              placeholder="Filter specific trait (e.g. Dilute, ww, cc)..."
              value={carrierTraitQuery}
              onChange={(e) => setCarrierTraitQuery(e.target.value)}
              className="flex-1 min-w-[200px] max-w-xs min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
            />
            <datalist id="herd-carrier-trait-list">
              {carrierSuggestions.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
            {(carrierFilterMode !== 'all' || carrierTraitQuery.trim()) && (
              <div className="flex items-center gap-2 ml-auto">
                <span className="font-mono tabular-nums text-[var(--workspace-muted)]">
                  {filteredAnimals.length} matching
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setCarrierFilterMode('all');
                    setCarrierTraitQuery('');
                  }}
                  className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs"
                >
                  Clear Filter
                </button>
              </div>
            )}
          </div>

          {/* Multi-Select Bulk Action Bar */}
          {checkedIds.length > 0 && (
            <div className="bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] rounded-2xl px-4 py-3 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs font-semibold font-mono tabular-nums">
                  {checkedIds.length} {speciesProfile.name}
                  {checkedIds.length === 1 ? '' : 's'} selected
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={openBatchPrintPreview}
                    title="Print cage cards, 4-up mini pedigree sheets, 4×6 photo cards, or stacked pedigrees in one pass"
                    className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95 inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                    Batch Print ({checkedIds.length})
                  </button>

                  {store.openGrowthCompareForAnimals && (
                    <button
                      type="button"
                      onClick={() => store.openGrowthCompareForAnimals(checkedIds)}
                      className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <TrendingUp className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                      Compare Rate of Gain ({checkedIds.length})
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      store.archiveAnimals(checkedIds, true);
                      setCheckedIds([]);
                    }}
                    className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                    Move to Archived
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      store.archiveAnimals(checkedIds, false);
                      setCheckedIds([]);
                    }}
                    className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <ArchiveRestore className="w-3.5 h-3.5" aria-hidden="true" />
                    Restore to Active
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setMigrationModalState({ mode: 'multi-select', animalIds: checkedIds })
                    }
                    className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    Move to Species
                  </button>

                  {confirmBatchDelete ? (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteAnimalsBatch(checkedIds);
                          setCheckedIds([]);
                          setConfirmBatchDelete(false);
                        }}
                        className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[var(--workspace-danger)] text-[var(--workspace-on-danger)] text-xs font-semibold whitespace-nowrap"
                      >
                        Confirm Delete ({checkedIds.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmBatchDelete(false)}
                        className="min-h-[36px] px-2.5 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmBatchDelete(true)}
                      className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-medium text-[var(--workspace-danger)] hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Delete Selected
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setCheckedIds([]);
                      setConfirmBatchDelete(false);
                    }}
                    className="min-h-[36px] px-2.5 py-1.5 text-xs underline text-[var(--workspace-muted)]"
                  >
                    Clear
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Herd List Card */}
          <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl overflow-hidden">
            {filteredAnimals.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <p className="text-sm text-[var(--workspace-muted)]">
                  No {speciesProfile.name.toLowerCase()} records match this filter.
                </p>
                {animals.length > 0 && query.trim() && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="min-h-[38px] px-4 py-1.5 rounded-lg border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs font-medium"
                  >
                    Clear Search &ldquo;{query.trim()}&rdquo;
                  </button>
                )}
                {animals.length === 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAnimal(null);
                      setShowAnimalModal(true);
                    }}
                    className="min-h-[40px] px-4 py-2 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold"
                  >
                    Register First {speciesProfile.name}
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="px-4 py-2.5 border-b border-[var(--workspace-border)] bg-[var(--workspace-canvas)]/50 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--workspace-muted)]">
                  <label className="inline-flex items-center gap-2.5 cursor-pointer font-medium text-[var(--workspace-ink)]">
                    <input
                      type="checkbox"
                      checked={allShownChecked}
                      onChange={toggleSelectAllShown}
                      className="w-4 h-4 accent-[var(--workspace-sage)]"
                    />
                    <span>Select All Shown ({filteredAnimals.length})</span>
                  </label>
                  <div className="flex flex-wrap items-center gap-3">
                    <span>Tap any animal row to open its full page</span>
                  </div>
                </div>

                <div
                  ref={herdVirtual.scrollContainerRef}
                  className="max-h-[72vh] overflow-y-auto"
                >
                  {herdVirtual.windowRange.paddingTop > 0 && (
                    <div
                      aria-hidden="true"
                      style={{ height: `${herdVirtual.windowRange.paddingTop}px` }}
                    />
                  )}
                  <div className="divide-y divide-[var(--workspace-border)]">
                    {visibleAnimals.map((a, localIdx) => {
                      const rowIndex = herdVirtual.windowRange.startIndex + localIdx;
                      const isChecked = checkedIdSet.has(a.id);
                      const isArch = isAnimalArchived(a);
                      const coi = visibleCoiByAnimalId.get(a.id);
                      const coverPhoto = primaryPhotoByAnimalId.get(a.id);
                      const photoCount = photosByAnimalId.get(a.id)?.length || 0;
                      const sexColor =
                        a.sex === 'Male'
                          ? 'text-[var(--workspace-slate)]'
                          : a.sex === 'Female'
                          ? 'text-[var(--workspace-terracotta)]'
                          : 'text-[var(--workspace-muted)]';

                      return (
                        <div
                          key={a.id}
                          ref={herdVirtual.measureRowRef(rowIndex)}
                          className={`flex items-center gap-2 px-4 py-3 transition-colors ${
                            isChecked
                              ? 'bg-[var(--workspace-sage-tint)]/60'
                              : 'hover:bg-[var(--workspace-subtle)]/40'
                          }`}
                        >
                          <label
                            className="min-h-[44px] min-w-[40px] flex items-center justify-center cursor-pointer shrink-0"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleChecked(a.id)}
                              aria-label={`Select ${a.name}`}
                              className="w-4 h-4 accent-[var(--workspace-sage)]"
                            />
                          </label>

                          <button
                            type="button"
                            onClick={() => store.setSelectedAnimalId(a.id)}
                            className="flex-1 text-left flex items-center justify-between gap-3 min-w-0 min-h-[44px]"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="relative w-10 h-10 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] overflow-hidden flex items-center justify-center shrink-0">
                                {coverPhoto && (coverPhoto.thumbnailDataUrl || coverPhoto.dataUrl) ? (
                                  <img
                                    src={coverPhoto.thumbnailDataUrl || coverPhoto.dataUrl}
                                    alt={a.name}
                                    loading="lazy"
                                    decoding="async"
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <span className={`font-display text-sm font-semibold ${sexColor}`}>
                                    {(a.name || '?').charAt(0).toUpperCase()}
                                  </span>
                                )}
                                {photoCount > 1 && (
                                  <span className="absolute bottom-0 right-0 px-1 rounded-tl-md bg-black/75 text-white font-mono text-[9px] leading-tight">
                                    {photoCount}
                                  </span>
                                )}
                              </div>

                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                  <span className="font-medium text-sm truncate">{a.name}</span>
                                  {a.tattoo && (
                                    <span className="font-mono text-xs text-[var(--workspace-muted)] shrink-0">
                                      {a.tattoo}
                                    </span>
                                  )}
                                  {isArch && (
                                    <span className="text-[11px] font-medium text-[var(--workspace-muted)] shrink-0">
                                      · Archived
                                    </span>
                                  )}
                                  {isSampleAnimal(a) && (
                                    <span
                                      title="This animal belongs to the built-in sample herd"
                                      className="text-[11px] font-semibold text-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)]/40 rounded-md px-1.5 py-0.5 shrink-0"
                                    >
                                      Sample
                                    </span>
                                  )}
                                  {isAnimalAvailableForSale(a) && (
                                    <span className="text-[11px] font-semibold text-[var(--workspace-sage)] inline-flex items-center gap-1 shrink-0 font-mono tabular-nums">
                                      · <Tag className="w-3 h-3" aria-hidden="true" />
                                      For Sale
                                      {(a.askingPriceCents ?? 0) > 0
                                        ? ` (${formatCurrencyCents(a.askingPriceCents, settings.currencyCode)})`
                                        : ''}
                                    </span>
                                  )}
                                  {doesAnimalNeedAttention(a) && (
                                    <span className="text-[11px] font-semibold text-[var(--workspace-terracotta)] shrink-0">
                                      · Needs Attention
                                    </span>
                                  )}
                                  {(() => {
                                    const rowWithdrawal = withdrawalByAnimalId.get(a.id);
                                    if (!rowWithdrawal?.isActive) return null;
                                    return (
                                      <span
                                        title={`Medication: ${rowWithdrawal.medicationSummary}`}
                                        className="text-[11px] font-semibold text-[var(--workspace-terracotta)] inline-flex items-center gap-1 shrink-0 font-mono tabular-nums"
                                      >
                                        · <ShieldAlert className="w-3 h-3" aria-hidden="true" />
                                        Withdrawal: {rowWithdrawal.shortCountdownLabel} (clears{' '}
                                        {formatReadableDate(rowWithdrawal.clearDateIso)})
                                      </span>
                                    );
                                  })()}
                                  {(() => {
                                    const rowConflict = conflictsByAnimalId.get(a.id);
                                    if (!rowConflict?.hasAnyConflict) return null;
                                    if (rowConflict.hasActiveConflict) {
                                      return (
                                        <span
                                          title={rowConflict.headlineReasons.join('; ')}
                                          className="text-[11px] font-semibold text-[var(--workspace-terracotta)] inline-flex items-center gap-1 shrink-0"
                                        >
                                          · <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                                          Conflict Alert
                                        </span>
                                      );
                                    }
                                    return (
                                      <span
                                        title={rowConflict.headlineReasons.join('; ')}
                                        className="text-[11px] font-medium text-[var(--workspace-terracotta)]/80 inline-flex items-center gap-1 shrink-0"
                                      >
                                        · <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                                        Soft Warning (Ignored)
                                      </span>
                                    );
                                  })()}
                                </div>
                                <div className="text-xs text-[var(--workspace-muted)] mt-0.5 truncate">
                                  <span className={`font-medium ${sexColor}`}>
                                    {formatSexForSpecies(a.sex, speciesProfile)}
                                  </span>{' '}
                                  · {a.breed} {a.variety} · {a.status}
                                  {normalizeOwnershipType(a.ownershipType) !== 'Owned'
                                    ? ` · ${normalizeOwnershipType(a.ownershipType)}`
                                    : ''}
                                  {a.culled ? ' · Flagged Cull' : ''}
                                  {a.offloadedArchiveKey ? ' · Offloaded Stub' : ''}
                                  {a.cageLocation ? ` · ${a.cageLocation}` : ''}
                                </div>
                                {(() => {
                                  const rowAnalysis = carrierAnalysisById.get(a.id);
                                  const parts: string[] = [];
                                  if (a.rufusLevel) parts.push(`Rufus: ${a.rufusLevel} (in dev)`);
                                  if (rowAnalysis?.confirmed.length) {
                                    parts.push(`Conf: ${rowAnalysis.confirmed.join(', ')}`);
                                  }
                                  if (rowAnalysis?.suspected.length) {
                                    parts.push(`Susp: ${rowAnalysis.suspected.join(', ')}`);
                                  }
                                  if (rowAnalysis?.lineagePotential.length) {
                                    parts.push(
                                      `Lineage: ${rowAnalysis.lineagePotential
                                        .map((l) => l.trait)
                                        .join(', ')}`
                                    );
                                  }
                                  if (rowAnalysis?.cleared.length) {
                                    parts.push(
                                      `Cleared: ${rowAnalysis.cleared.map((c) => c.trait).join(', ')}`
                                    );
                                  }
                                  if (parts.length === 0) return null;
                                  return (
                                    <div className="text-[11px] text-[var(--workspace-terracotta)] mt-0.5 truncate">
                                      {parts.join(' · ')}
                                    </div>
                                  );
                                })()}
                              </div>
                            </div>

                            <div className="text-right shrink-0 font-mono tabular-nums">
                              <div className="text-xs font-medium">
                                {formatWeight(a.weightGrams, effectiveWeightUnit)}
                              </div>
                              <div className="text-[11px] text-[var(--workspace-muted)]">
                                COI {(coi?.coiPercent ?? 0).toFixed(1)}% ·{' '}
                                {coi?.knownAncestorsIn3Gen ?? 0}/14
                              </div>
                            </div>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                  {herdVirtual.windowRange.paddingBottom > 0 && (
                    <div
                      aria-hidden="true"
                      style={{ height: `${herdVirtual.windowRange.paddingBottom}px` }}
                    />
                  )}
                </div>

                <div className="px-4 py-2.5 border-t border-[var(--workspace-border)] bg-[var(--workspace-canvas)]/50 flex items-center justify-between gap-3 text-xs">
                  <span className="text-[var(--workspace-muted)] font-mono tabular-nums">
                    Viewing {herdVirtual.windowRange.startIndex + 1}–
                    {herdVirtual.windowRange.endIndex + 1} of {filteredAnimals.length}
                  </span>
                  {herdVirtual.windowRange.startIndex > 0 && (
                    <button
                      type="button"
                      onClick={herdVirtual.scrollToTop}
                      className="min-h-[36px] px-3 py-1 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-semibold hover:bg-[var(--workspace-subtle)] whitespace-nowrap"
                    >
                      Back to Top
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </>
      )}

      {showSampleBeforeAdd && (
        <div className="fixed inset-0 kb-overlay z-50 flex items-center justify-center bg-black/50">
          <DialogShell
            ariaLabelledBy="sample-before-add-title"
            tabIndex={undefined}
            className="w-full max-w-md rounded-2xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] p-5 space-y-3"
          >
            <h2 id="sample-before-add-title" className="font-display text-lg font-semibold">
              Sample {speciesProfile.name.toLowerCase()} data is still here
            </h2>
            <p className="text-xs text-[var(--workspace-muted)]">
              This species holds {speciesSampleRecordCount.toLocaleString()} sample{' '}
              {speciesSampleRecordCount === 1 ? 'record' : 'records'}. Remove them before you add your
              own {speciesProfile.name.toLowerCase()}, or keep both? Only records that came with the
              sample herd are removed — your own are never touched.
            </p>
            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={() => void finishSampleAsk(true)}
                className="min-h-[44px] rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold"
              >
                Remove {speciesSampleRecordCount.toLocaleString()} sample{' '}
                {speciesSampleRecordCount === 1 ? 'record' : 'records'}, then add
              </button>
              <button
                type="button"
                onClick={() => void finishSampleAsk(false)}
                className="min-h-[44px] rounded-xl border border-[var(--workspace-border)] text-xs font-medium"
              >
                Keep both
              </button>
            </div>
          </DialogShell>
        </div>
      )}

      {showAnimalModal && (
        <HerdModalSuspenseBoundary
          routeKey="herd-animal-editor"
          label="Animal Editor"
          onClose={() => setShowAnimalModal(false)}
        >
          <AnimalEditorModal
            initialAnimal={editingAnimal}
            speciesProfile={speciesProfile}
            speciesAnimals={animals}
            speciesCages={cages}
            animalCareLogs={editingAnimalCareLogs}
            preferredUnit={effectiveWeightUnit}
            currencyCode={settings.currencyCode}
            optimizationPresetId={settings.imageOptimizationPreset}
            defaultBreederName={settings.breederName}
            defaultOwnerName={settings.workspaceName}
            opfsSupported={false}
            autoOffloadRetiredToOpfs={Boolean(settings.autoOffloadRetiredToOpfs)}
            onSave={onSaveAnimal}
            onOffloadRetiredAnimal={
              store.offloadAnimalsToOpfsArchive
                ? async (animalId) => {
                    await store.offloadAnimalsToOpfsArchive([animalId]);
                  }
                : undefined
            }
            onSetAutoOffloadRetired={
              onUpdateSettings
                ? (enabled) => onUpdateSettings({ autoOffloadRetiredToOpfs: enabled }, { silent: true })
                : undefined
            }
            onDelete={onDeleteAnimal}
            onClose={() => setShowAnimalModal(false)}
          />
        </HerdModalSuspenseBoundary>
      )}

      {showArchivedHerdsModal && (
        <HerdModalSuspenseBoundary
          routeKey="herd-archived-herds"
          label="Archived Herds"
          onClose={() => setShowArchivedHerdsModal(false)}
        >
          <ArchivedHerdsModal
            isOpen={showArchivedHerdsModal}
            opfsSupported={false}
            archives={[]}
            autoOffloadEnabled={Boolean(settings.autoOffloadRetiredToOpfs)}
            onToggleAutoOffload={(enabled) =>
              onUpdateSettings?.({ autoOffloadRetiredToOpfs: enabled }, { silent: true })
            }
            onRestoreArchive={async (archiveKey, opts) => {
              if (store.restoreArchivedHerdBundle) {
                await store.restoreArchivedHerdBundle(archiveKey, opts);
              }
            }}
            onDownloadArchive={async (archiveKey) => {
              if (store.downloadArchivedHerdBundle) {
                await store.downloadArchivedHerdBundle(archiveKey);
              }
            }}
            onDeleteArchive={async (archiveKey) => {
              if (store.deleteArchivedHerdBundle) {
                await store.deleteArchivedHerdBundle(archiveKey);
              }
            }}
            onClose={() => setShowArchivedHerdsModal(false)}
          />
        </HerdModalSuspenseBoundary>
      )}

      {migrationModalState && (
        <HerdModalSuspenseBoundary
          routeKey="herd-species-migration"
          label="Species Migration"
          onClose={() => setMigrationModalState(null)}
        >
          <SpeciesMigrationModal
            snapshot={snapshot}
            sourceSpecies={speciesProfile.name}
            directAnimalIds={migrationModalState.animalIds}
            mode={migrationModalState.mode}
            onConfirmMigrate={async (ids, target, options) => {
              await onMigrateAnimalsSpecies(ids, target, options);
              setCheckedIds([]);
            }}
            onClose={() => setMigrationModalState(null)}
          />
        </HerdModalSuspenseBoundary>
      )}

      {previewDoc && (() => {
        const resolvedPedigreeSubject = previewDoc.pedigreeSubject;
        const resolvedBirthCertSubject = previewDoc.birthCertSubject;
        const resolvedSubjectForPhoto = resolvedPedigreeSubject ?? resolvedBirthCertSubject;
        const shouldUseSubjectPhoto = resolvedPedigreeSubject
          ? pedigreeIncludePhotoOverride
          : resolvedBirthCertSubject
            ? birthCertOptions.includePrimaryPhoto
            : false;
        const resolvedSubjectPhoto =
          resolvedSubjectForPhoto && shouldUseSubjectPhoto
            ? (() => {
                const primaryRec = primaryPhotoByAnimalId.get(resolvedSubjectForPhoto.id);
                if (!primaryRec) return undefined;
                return (
                  primaryRec.dataUrl ||
                  (hydratedPedigreePhoto?.photoId === primaryRec.id
                    ? hydratedPedigreePhoto.dataUrl
                    : primaryRec.thumbnailDataUrl)
                );
              })()
            : undefined;
        const resolvedPedigreePhoto = resolvedPedigreeSubject ? resolvedSubjectPhoto : undefined;
        const isShareableCard =
          Boolean(resolvedPedigreeSubject) && pedigreeDocMode === 'shareable_card';
        const effectivePedigreeOptions: PedigreePrintOptions = {
          ...pedigreePrintOptions,
          shows,
          careLogs,
          woolHarvests,
          ancestorPhotosByAnimalId:
            pedigreePrintOptions.layoutPreset === 'family_portrait'
              ? familyPortraitPhotosByAnimalId
              : undefined,
        };
        const showcaseSnapshot: WorkspaceSnapshot | null = previewDoc.isShowcase
          ? {
              ...snapshot,
              animalPhotos: snapshot.animalPhotos.map((p) =>
                !p.dataUrl && showcaseHydratedPhotos[p.id]
                  ? { ...p, dataUrl: showcaseHydratedPhotos[p.id] }
                  : p
              ),
            }
          : null;
        const showcaseSpeciesFilter = showcaseOptions.scopeAllSpecies
          ? undefined
          : speciesProfile.name;
        return (
          <HerdModalSuspenseBoundary
            routeKey="herd-print-preview"
            label="Print Preview"
            onClose={() => {
              setPreviewDoc(null);
              setHydratedPedigreePhoto(null);
              setFamilyPortraitPhotosByAnimalId({});
            }}
          >
            <PrintPreviewModal
              title={
                isShareableCard && resolvedPedigreeSubject
                  ? `Shareable Pedigree Card — ${resolvedPedigreeSubject.name}`
                  : previewDoc.isShowcase
                    ? `Breeder Showcase — ${showcaseSpeciesFilter || 'All Species'} For Sale`
                    : previewDoc.title
              }
              filename={
                isShareableCard && resolvedPedigreeSubject
                  ? buildShareablePedigreeCardFileName(resolvedPedigreeSubject)
                  : previewDoc.isShowcase
                    ? buildBreederShowcaseFileName(settings.workspaceName, showcaseSpeciesFilter)
                    : previewDoc.filename
              }
              htmlContent={
                resolvedPedigreeSubject
                  ? isShareableCard
                    ? generateShareablePedigreeCardHtml(
                        resolvedPedigreeSubject,
                        allAnimals,
                        speciesProfiles,
                        settings,
                        settings.defaultGenerations,
                        resolvedPedigreePhoto,
                        {
                          ...effectivePedigreeOptions,
                          appBaseUrl,
                          includeQrCode: Boolean(appBaseUrl),
                        }
                      )
                    : generateEvansPedigreeHtml(
                        resolvedPedigreeSubject,
                        allAnimals,
                        speciesProfiles,
                        settings,
                        settings.defaultGenerations,
                        resolvedPedigreePhoto,
                        effectivePedigreeOptions
                      )
                  : resolvedBirthCertSubject
                    ? generatePetBirthCertificateHtml(
                        resolvedBirthCertSubject,
                        allAnimals,
                        speciesProfiles,
                        settings,
                        {
                          primaryPhotoDataUrl: resolvedSubjectPhoto,
                          companionFamilyName: birthCertOptions.companionFamilyName,
                          keepsakeMessage: birthCertOptions.keepsakeMessage,
                        }
                      )
                    : previewDoc.cageCardSubject
                      ? generateThermalCageCardHtml(
                          previewDoc.cageCardSubject,
                          allAnimals,
                          speciesProfiles,
                          settings,
                          {
                            includeQrCode: includeThermalCageCardQr,
                            appBaseUrl,
                          }
                        )
                      : showcaseSnapshot
                        ? generateBreederShowcaseHtml(showcaseSnapshot, {
                            speciesName: showcaseSpeciesFilter,
                            includePhotos: showcaseOptions.includePhotos,
                            preferThumbnails: isConstrainedDevice,
                            includePedigreeSummary: true,
                            includeGenotypes: showcaseOptions.includeGenotypes,
                            includeContactInfo: true,
                            layoutMode: showcaseOptions.layoutMode,
                            appBaseUrl,
                            includeQrCode: Boolean(appBaseUrl),
                          })
                        : previewDoc.html
              }
              includePrimaryPhoto={
                previewDoc.isPedigree
                  ? pedigreeIncludePhotoOverride
                  : resolvedBirthCertSubject
                    ? birthCertOptions.includePrimaryPhoto
                    : previewDoc.isShowcase
                      ? showcaseOptions.includePhotos
                      : undefined
              }
              onToggleIncludePrimaryPhoto={
                previewDoc.isPedigree
                  ? setPedigreeIncludePhotoOverride
                  : resolvedBirthCertSubject
                    ? (inc) => setBirthCertOptions((prev) => ({ ...prev, includePrimaryPhoto: inc }))
                    : previewDoc.isShowcase
                      ? (inc) => setShowcaseOptions((prev) => ({ ...prev, includePhotos: inc }))
                      : undefined
              }
              includeCageCardQr={
                previewDoc.cageCardSubject ? includeThermalCageCardQr : undefined
              }
              onToggleIncludeCageCardQr={
                previewDoc.cageCardSubject ? setIncludeThermalCageCardQr : undefined
              }
              pedigreePrintOptions={previewDoc.isPedigree ? pedigreePrintOptions : undefined}
              onChangePedigreePrintOptions={
                previewDoc.isPedigree ? setPedigreePrintOptions : undefined
              }
              pedigreeDocMode={previewDoc.isPedigree ? pedigreeDocMode : undefined}
              onChangePedigreeDocMode={
                previewDoc.isPedigree ? setPedigreeDocMode : undefined
              }
              breederLogoDataUrl={previewDoc.isPedigree ? settings.breederLogoDataUrl : undefined}
              onUpdateBreederLogo={
                previewDoc.isPedigree && onUpdateSettings
                  ? (dataUrl) => onUpdateSettings({ breederLogoDataUrl: dataUrl }, { silent: true })
                  : undefined
              }
              onDownloadPdf={
                resolvedPedigreeSubject && !isShareableCard
                  ? async () => {
                      const { buildAndDownloadPedigreePdf } = await import('../app/pedigreePdfActions');
                      await buildAndDownloadPedigreePdf({
                        subject: resolvedPedigreeSubject,
                        allAnimals,
                        speciesProfiles,
                        settings,
                        generations: settings.defaultGenerations,
                        printOptions: effectivePedigreeOptions,
                        primaryPhotoDataUrl: resolvedPedigreePhoto,
                        pdfFilename: `${previewDoc.filename.replace(/\.html?$/i, '')}.pdf`,
                      });
                    }
                  : undefined
              }
              extraToolbarContent={
                resolvedBirthCertSubject ? (
                  <div className="flex flex-wrap items-center gap-2.5">
                    <input
                      type="text"
                      value={birthCertOptions.companionFamilyName}
                      onChange={(e) =>
                        setBirthCertOptions((prev) => ({
                          ...prev,
                          companionFamilyName: e.target.value,
                        }))
                      }
                      placeholder="Companion / adopter family name (optional)"
                      aria-label="Companion or adopter family name"
                      className="min-h-[30px] min-w-[200px] px-2.5 py-0.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                    />
                    <input
                      type="text"
                      value={birthCertOptions.keepsakeMessage}
                      onChange={(e) =>
                        setBirthCertOptions((prev) => ({
                          ...prev,
                          keepsakeMessage: e.target.value,
                        }))
                      }
                      placeholder="Optional keepsake welcome note..."
                      aria-label="Optional keepsake welcome note"
                      className="flex-1 min-w-[200px] min-h-[30px] px-2.5 py-0.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                    />
                    <span className="text-[11px] text-[var(--workspace-muted)]">
                      Privacy mode: Breeder contact info &amp; pricing omitted.
                    </span>
                  </div>
                ) : previewDoc.isShowcase ? (
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showcaseOptions.scopeAllSpecies}
                        onChange={(e) =>
                          setShowcaseOptions((prev) => ({
                            ...prev,
                            scopeAllSpecies: e.target.checked,
                          }))
                        }
                        className="accent-[var(--workspace-sage)]"
                      />
                      <span>Include all species</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showcaseOptions.includeGenotypes}
                        onChange={(e) =>
                          setShowcaseOptions((prev) => ({
                            ...prev,
                            includeGenotypes: e.target.checked,
                          }))
                        }
                        className="accent-[var(--workspace-sage)]"
                      />
                      <span>Show genotypes</span>
                    </label>
                    <select
                      aria-label="Showcase layout mode"
                      value={showcaseOptions.layoutMode}
                      onChange={(e) =>
                        setShowcaseOptions((prev) => ({
                          ...prev,
                          layoutMode: e.target.value as BreederShowcaseLayoutMode,
                        }))
                      }
                      className="min-h-[30px] px-2.5 py-0.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                    >
                      <option value="showcase_and_sheet">Showcase Cards + Stock Sheet</option>
                      <option value="stock_sheet_only">Compact Stock Sheet Only</option>
                    </select>
                  </div>
                ) : undefined
              }
              headerNotice={
                previewDoc.hasGenetics || (previewDoc.isShowcase && showcaseOptions.includeGenotypes)
                  ? <ColorGeneticsNotice compact />
                  : undefined
              }
              onClose={() => {
                setPreviewDoc(null);
                setHydratedPedigreePhoto(null);
                setFamilyPortraitPhotosByAnimalId({});
              }}
            />
          </HerdModalSuspenseBoundary>
        );
      })()}


      {batchPrintSubjects && batchPrintSubjects.length > 0 && (
        <HerdBatchPrintPreview
          batchPrintSubjects={batchPrintSubjects}
          batchPrintOptions={batchPrintOptions}
          setBatchPrintOptions={setBatchPrintOptions}
          batchHydratedPhotos={batchHydratedPhotos}
          batchPhotoHydrating={batchPhotoHydrating}
          primaryPhotoByAnimalId={primaryPhotoByAnimalId}
          allAnimals={allAnimals}
          speciesProfiles={speciesProfiles}
          settings={settings}
          speciesProfile={speciesProfile}
          appBaseUrl={appBaseUrl}
          onClose={() => {
            setBatchPrintSubjects(null);
            setBatchHydratedPhotos({});
            setBatchPhotoHydrating(false);
          }}
        />
      )}

      {/* E-Leg Certificate Full-Screen Lightbox */}
      {eLegLightbox && (
        <HerdLegLightbox
          lightbox={eLegLightbox}
          onClose={closeELegLightbox}
          dialogRef={eLegLightboxRef}
        />
      )}
    </div>
  );
}


