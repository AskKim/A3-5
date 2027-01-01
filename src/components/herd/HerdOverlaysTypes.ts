/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared types for the herd page overlays: preview documents and the props the herd screen passes to the overlays.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Type declarations moved verbatim from `HerdOverlaysContent.tsx` on 2027-01-01 so the print preview sibling imports them without a module cycle. `HerdOverlaysContent.tsx` re-exports them in the same order.
 */
import type { Dispatch, RefObject, SetStateAction } from 'react';
import type {
  Animal,
  CareLog,
  PedigreeGenerationDepth,
  SpeciesProfile,
  WeightUnit,
  WorkspaceSettings,
  WorkspaceSnapshot,
} from '../../domain/models';
import type { AnimalSaveDraft } from '../../domain/animalConflicts';
import type { BatchPrintOptions } from '../../domain/batchPrint';
import type { BreederShowcaseLayoutMode, generateBreederShowcaseHtml } from '../../domain/breederShowcase';
import type { OptimizedImagePayload } from '../../domain/imageOptimizationSpec';
import type { PedigreePrintOptions } from '../../domain/syncAndExports';
import type { ShareablePedigreeCardOptions } from '../../domain/shareablePedigreeCard';
import type { SpeciesMigrationOptions } from '../../domain/speciesMigration';
import type { ThermalCageCardOptions } from '@askkim/qr-codes/thermalCageCard';
import type { generatePetBirthCertificateHtml } from '../../domain/alternativeCertificates';
import type { HerdScreenStore } from '../herdScreenStoreProps';

type BreederShowcaseOptions = NonNullable<Parameters<typeof generateBreederShowcaseHtml>[1]>;
type PetBirthCertificateOptions = NonNullable<Parameters<typeof generatePetBirthCertificateHtml>[4]>;
type Setter<T> = (value: T | ((prev: T) => T)) => void;

export type PreviewDocument = {
  title: string;
  filename: string;
  html: string;
  isPedigree?: boolean | undefined;
  isShowcase?: boolean | undefined;
  hasGenetics?: boolean | undefined;
  pedigreeSubject?: Animal | undefined;
  cageCardSubject?: Animal | undefined;
  birthCertSubject?: Animal | undefined;
};

export interface HerdOverlaysDeps {
  allAnimals: Animal[];
  animals: Animal[];
  cages: import('../../hooks/workspaceStore/storeFacades').ActiveSpeciesData['cages'];
  shows: import('../../hooks/workspaceStore/storeFacades').ActiveSpeciesData['shows'];
  careLogs: import('../../hooks/workspaceStore/storeFacades').ActiveSpeciesData['careLogs'];
  woolHarvests: import('../../hooks/workspaceStore/storeFacades').ActiveSpeciesData['woolHarvests'];
  speciesProfile: import('../../hooks/workspaceStore/storeFacades').ActiveSpeciesData['speciesProfile'];
  primaryPhotoByAnimalId: import('../../hooks/workspaceStore/storeFacades').ActiveSpeciesData['primaryPhotoByAnimalId'];
  isConstrainedDevice: boolean;
  appBaseUrl: string;
  batchHydratedPhotos: Record<string, string>;
  batchPhotoHydrating: boolean;
  batchPrintOptions: BatchPrintOptions;
  batchPrintSubjects: Animal[] | null;
  birthCertOptions: { companionFamilyName: string; keepsakeMessage: string; includePrimaryPhoto: boolean; };
  buildBreederShowcaseFileName: (workspaceName: string | undefined, speciesName?: string | undefined, dateIso?: string) => string;
  buildShareablePedigreeCardFileName: (subject: Animal) => string;
  closeELegLightbox: () => void;
  eLegLightbox: { imageUrl: string; title: string; subtitle?: string | undefined; } | null;
  eLegLightboxRef: RefObject<HTMLDivElement | null>;
  editingAnimal: Animal | null;
  editingAnimalCareLogs: CareLog[];
  effectiveWeightUnit: WeightUnit;
  familyPortraitPhotosByAnimalId: Record<string, string>;
  finishSampleAsk: (removeFirst: boolean) => Promise<void>;
  generateBreederShowcaseHtml: (snapshot: WorkspaceSnapshot, options?: BreederShowcaseOptions) => string;
  generateFormalPedigreeHtml: (subject: Animal, allAnimals: Animal[], speciesProfiles: SpeciesProfile[], settings: WorkspaceSettings, generations?: PedigreeGenerationDepth, primaryPhotoDataUrl?: string | undefined, printOptions?: PedigreePrintOptions | undefined) => string;
  generatePetBirthCertificateHtml: (animal: Animal, allAnimals: Animal[], speciesProfiles: SpeciesProfile[], settings: WorkspaceSettings, options?: PetBirthCertificateOptions | undefined) => string;
  generateShareablePedigreeCardHtml: (subject: Animal, allAnimals: Animal[], speciesProfiles: SpeciesProfile[], settings: WorkspaceSettings, generations?: PedigreeGenerationDepth, primaryPhotoDataUrl?: string | undefined, options?: ShareablePedigreeCardOptions | undefined) => string;
  generateThermalCageCardHtml: (animal: Animal, allAnimals: Animal[], speciesProfiles: SpeciesProfile[], settings: WorkspaceSettings, options?: ThermalCageCardOptions | undefined) => string;
  hydratedPedigreePhoto: { photoId: string; dataUrl: string; } | null;
  includeThermalCageCardQr: boolean;
  migrationModalState: { mode: "multi-select" | "single"; animalIds: string[]; } | null;
  onDeleteAnimal: (animal: Animal) => void;
  onDismissSampleBeforeAdd: () => void;
  onMigrateAnimalsSpecies: (animalIds: string[], targetSpecies: string, options?: SpeciesMigrationOptions | undefined) => Promise<void>;
  onOpenImportExportHub?: ((section?: import('../ImportExportHubScreen').ImportExportHubSection) => void) | undefined;
  onSaveAnimal: (draft: AnimalSaveDraft, pendingPhotos?: (OptimizedImagePayload & { caption?: string | undefined; })[] | undefined) => Promise<string | null>;
  onUpdateSettings: (patch: Partial<WorkspaceSettings>, options?: { silent?: boolean | undefined; } | undefined) => void;
  pedigreeDocMode: "formal_certificate" | "shareable_card";
  pedigreeIncludePhotoOverride: boolean;
  pedigreePrintOptions: PedigreePrintOptions;
  previewDoc: PreviewDocument | null;
  setBatchHydratedPhotos: Dispatch<SetStateAction<Record<string, string>>>;
  setBatchPhotoHydrating: Dispatch<SetStateAction<boolean>>;
  setBatchPrintOptions: Dispatch<SetStateAction<BatchPrintOptions>>;
  setBatchPrintSubjects: Dispatch<SetStateAction<Animal[] | null>>;
  setBirthCertOptions: Dispatch<SetStateAction<{ companionFamilyName: string; keepsakeMessage: string; includePrimaryPhoto: boolean; }>>;
  setCheckedIds: Setter<string[]>;
  setFamilyPortraitPhotosByAnimalId: Dispatch<SetStateAction<Record<string, string>>>;
  setHydratedPedigreePhoto: Dispatch<SetStateAction<{ photoId: string; dataUrl: string; } | null>>;
  setIncludeThermalCageCardQr: Dispatch<SetStateAction<boolean>>;
  setMigrationModalState: Dispatch<SetStateAction<{ mode: "multi-select" | "single"; animalIds: string[]; } | null>>;
  setPedigreeDocMode: Dispatch<SetStateAction<"formal_certificate" | "shareable_card">>;
  setPedigreeIncludePhotoOverride: Dispatch<SetStateAction<boolean>>;
  setPedigreePrintOptions: Dispatch<SetStateAction<PedigreePrintOptions>>;
  setPreviewDoc: Dispatch<SetStateAction<PreviewDocument | null>>;
  setShowAnimalModal: Dispatch<SetStateAction<boolean>>;
  setShowColdStoreModal: Dispatch<SetStateAction<boolean>>;
  setShowcaseOptions: Dispatch<SetStateAction<{ scopeAllSpecies: boolean; includePhotos: boolean; includeGenotypes: boolean; layoutMode: BreederShowcaseLayoutMode; }>>;
  settings: WorkspaceSettings;
  showAnimalModal: boolean;
  showColdStoreModal: boolean;
  showSampleBeforeAdd: boolean;
  showSpeciesSettings: boolean;
  setShowSpeciesSettings: Dispatch<SetStateAction<boolean>>;
  showcaseHydratedPhotos: Record<string, string>;
  showcaseOptions: { scopeAllSpecies: boolean; includePhotos: boolean; includeGenotypes: boolean; layoutMode: BreederShowcaseLayoutMode; };
  snapshot: WorkspaceSnapshot;
  speciesProfiles: SpeciesProfile[];
  speciesSampleRecordCount: number;
  store: HerdScreenStore;
}

export type HerdOverlaysProps = HerdOverlaysDeps;
