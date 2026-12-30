/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The public prop and dependency types for the animal profile view, split out so profile sections can read them without importing the host back.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Public types for `src/components/herd/AnimalProfileView.tsx` and its profile sections.
 */

import type { ComponentProps, ComponentType, Dispatch, FormEvent, LazyExoticComponent, SetStateAction } from 'react';
import type { useAsyncKeyedLock, useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import type { ActiveSpeciesData } from '../../../hooks/workspaceStore/storeFacades';
import type {
  Animal,
  AnimalConflictKind,
  BreedingRecord,
  CareLog,
  CareLogType,
  SpeciesProfile,
  UltrasoundResult,
  WeightUnit,
  WorkspaceSettings,
  WoolHarvest,
} from '../../../domain/models';
import type { AnimalCarrierLineageAnalysis, getAnimalCarrierDisclosures } from '../../../domain/carrierGenetics';
import type { AnimalWithdrawalEvaluation } from '../../../domain/alerts';
import type { AnimalAlleleProvenanceResult, inferHiddenAlleles } from '../../../domain/genetics/alleleInference';
import type { SpeciesGeneticsSpec } from '../../../domain/geneticsEngine';
import type { CoiAnalysis } from '../../../domain/pedigreeCalculator';
import type { computeAnimalShowSummary } from '@askkim/pedigree-shows/showResults';
import type { AnimalSaveDraft } from '../../../domain/animalConflicts';
import type { OptimizedImagePayload } from '../../../domain/imageOptimizationSpec';
import type { HerdScreenStore } from '../../herdScreenStoreProps';
import type { PreviewDocument } from '../HerdOverlays';
import type { ShowLegRecordResult } from '../HerdCareJournal';

type WoolHarvestPanelProps = ComponentProps<typeof import('../../WoolHarvestPanel')['WoolHarvestPanel']>;

export interface AnimalProfileViewDeps {
  WoolHarvestPanel: LazyExoticComponent<ComponentType<WoolHarvestPanelProps>>;
  activeAlleleProvenance: AnimalAlleleProvenanceResult | null;
  activeAnimal: Animal;
  activeAnimalLogs: CareLog[];
  activeAnimalShowSummary: ReturnType<typeof computeAnimalShowSummary> | null;
  activeAnimalWithdrawal: AnimalWithdrawalEvaluation | null;
  activeAnimalWoolHarvests: WoolHarvest[];
  activeCarriers: ReturnType<typeof getAnimalCarrierDisclosures>;
  activeLineageAnalysis: AnimalCarrierLineageAnalysis | null;
  allAnimals: Animal[];
  alleleInference: ReturnType<typeof inferHiddenAlleles> | null;
  appBaseUrl: string;
  careLogSubmitLock: ReturnType<typeof useAsyncSubmitLock>;
  effectiveWeightUnit: WeightUnit;
  idLabels: { fieldLabel: string; shortLabel: string; placeholder: string; };
  includeThermalCageCardQr: boolean;
  inlineAnimalLock: ReturnType<typeof useAsyncKeyedLock>;
  logAdministrationRoute: string;
  logBodyConditionScore: string;
  logDateIso: string;
  logDosage: string;
  logFamachaScore: string;
  logFecalEggCount: string;
  logMedicationName: string;
  logNotes: string;
  editingCareLogId?: string | null;
  onEditCareLog?: (log: CareLog) => void;
  onRecordShowLeg: () => Promise<ShowLegRecordResult>;
  logTitle: string;
  logType: CareLogType;
  logUltrasoundFetalCount: string;
  logUltrasoundResult: UltrasoundResult;
  logWeightInput: string;
  logWeightUnit?: WeightUnit;
  logWithdrawalDays: string;
  offspring: Animal[];
  onDeleteCareLog: (id: string) => void;
  onIgnoreConflicts: (animalId: string, kinds: AnimalConflictKind[]) => void;
  onOpenHealthReference: ((section?: "all" | "pdfs" | "wikis" | undefined) => void) | undefined;
  onOpenPedigreeForAnimal: (animalId: string) => void;
  onStartBreedingForAnimal?: ((animalId: string) => void) | undefined;
  breedings?: BreedingRecord[] | undefined;
  onRestoreConflictAlert: (animalId: string, kinds?: AnimalConflictKind[] | undefined) => void;
  onSaveAnimal: (draft: AnimalSaveDraft, pendingPhotos?: (OptimizedImagePayload & { caption?: string | undefined; })[] | undefined) => Promise<string | null>;
  onToggleIncludePhotoOnPedigree: (include: boolean) => void;
  openBirthCertificatePreview: (subject: Animal) => void;
  openFormalPedigreePreview: (subject: Animal) => void;
  resetLogFields: () => void;
  setELegLightbox: Dispatch<SetStateAction<{ imageUrl: string; title: string; subtitle?: string | undefined; } | null>>;
  setEditingAnimal: Dispatch<SetStateAction<Animal | null>>;
  setLogAdministrationRoute: Dispatch<SetStateAction<string>>;
  setLogBodyConditionScore: Dispatch<SetStateAction<string>>;
  setLogDateIso: Dispatch<SetStateAction<string>>;
  setLogDosage: Dispatch<SetStateAction<string>>;
  setLogFamachaScore: Dispatch<SetStateAction<string>>;
  setLogFecalEggCount: Dispatch<SetStateAction<string>>;
  setLogMedicationName: Dispatch<SetStateAction<string>>;
  setLogNotes: Dispatch<SetStateAction<string>>;
  setLogTitle: Dispatch<SetStateAction<string>>;
  setLogType: Dispatch<SetStateAction<CareLogType>>;
  setLogUltrasoundFetalCount: Dispatch<SetStateAction<string>>;
  setLogUltrasoundResult: Dispatch<SetStateAction<UltrasoundResult>>;
  setLogWeightInput: Dispatch<SetStateAction<string>>;
  setLogWeightUnit?: Dispatch<SetStateAction<WeightUnit | null>>;
  setLogWithdrawalDays: Dispatch<SetStateAction<string>>;
  setMigrationModalState: Dispatch<SetStateAction<{ mode: "multi-select" | "single"; animalIds: string[]; } | null>>;
  setPreviewDoc: Dispatch<SetStateAction<PreviewDocument | null>>;
  setShowAnimalModal: Dispatch<SetStateAction<boolean>>;
  setShowColdStoreModal: Dispatch<SetStateAction<boolean>>;
  setShowLogForm: Dispatch<SetStateAction<boolean>>;
  setVisibleCareLogCount: Dispatch<SetStateAction<number>>;
  settings: WorkspaceSettings;
  showLogForm: boolean;
  speciesGeneticsSpec: SpeciesGeneticsSpec | null;
  speciesProfile: ActiveSpeciesData['speciesProfile'];
  herdById: Map<string, Animal>;
  conflictsByAnimalId: ActiveSpeciesData['conflictsByAnimalId'];
  photosByAnimalId: ActiveSpeciesData['photosByAnimalId'];
  primaryPhotoByAnimalId: ActiveSpeciesData['primaryPhotoByAnimalId'];
  speciesProfiles: SpeciesProfile[];
  store: HerdScreenStore;
  submitCareLog: (e: FormEvent<Element>) => Promise<void>;
  visibleCareLogCount: number;
  visibleCoiByAnimalId: Map<string, CoiAnalysis>;
  weightMeta: { unitLabel: string; shortUnit: string; placeholder: string; };
  weightPoints: CareLog[];
  orderedAnimalIds?: readonly string[];
}

export type AnimalProfileViewProps = AnimalProfileViewDeps;
