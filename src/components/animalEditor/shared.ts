/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Shared types and helpers for the animal editor modal split.
 *
 * PART 1 — FOR HUMANS: Shared types and the money parser for the animal editor modal split.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Defines `AnimalEditorModalProps` and `parseMoneyToCents` used by the modal and its parts.
 */
import type { ShowEvent, WorkspaceSnapshot } from '../../domain/models';
import {
  Animal,
  BiologicalSex,
  CageLocation,
  CareLog,
  isPlainMoneyInput,
  SpeciesProfile,
  WeightUnit,
} from '../../domain/models';
import type { ImageOptimizationPresetId, OptimizedImagePayload } from '../../domain/imageOptimizationSpec';
import type { AnimalSaveDraft } from '../animalEditorModalDomainRules';

export const parseMoneyToCents = (raw: string): number => {
  if (!isPlainMoneyInput(raw)) return 0;
  const parsed = Number.parseFloat(raw.replace(/[$,]/g, '').trim());
  if (!Number.isFinite(parsed) || parsed <= 0) return 0;
  return Math.round(parsed * 100);
};

export interface AnimalEditorModalProps {
  initialAnimal: Animal | null;
  /** The workspace restore stamp when the editor opened, so a later restore stops a stale save. */
  workspaceRestoreAtIso?: string;
  speciesProfile: SpeciesProfile;
  speciesAnimals: Animal[];
  speciesCages: CageLocation[];
  animalCareLogs?: CareLog[];
  animalShows?: ShowEvent[];
  preferredUnit: WeightUnit;
  currencyCode?: string;
  optimizationPresetId?: ImageOptimizationPresetId;
  defaultBreederName: string;
  defaultOwnerName: string;
  forcedSex?: BiologicalSex;
  opfsSupported?: boolean;
  autoOffloadRetiredToOpfs?: boolean;
  onSave: (
    draft: AnimalSaveDraft,
    pendingPhotos?: Array<OptimizedImagePayload & { caption?: string }>
  ) => Promise<string | null | void> | string | void;
  onOffloadRetiredAnimal?: (animalId: string) => Promise<void> | void;
  onSetAutoOffloadRetired?: (enabled: boolean) => void;
  onDelete?: (animal: Animal) => Promise<boolean | void> | boolean | void;
  /** The live workspace, so the delete screen counts real records (DEF-DEL-INUSE). */
  deleteSnapshot?: () => WorkspaceSnapshot;
  /** The live workspace, for the admin-owned Quick Add panel on the Add screen only. */
  quickAddSnapshot?: WorkspaceSnapshot;
  /** Refreshes the herd snapshot after Quick Add writes or clears qadd rows directly. */
  onQuickAddRefresh?: () => Promise<void> | void;
  /** Archive instead of deleting: the recommended choice on the delete screen. */
  onArchive?: (animal: Animal) => Promise<void> | void;
  /** Opens this species' settings, where the uniqueness level is changed. */
  onOpenSpeciesSettings?: () => void;
  /**
   * Saves the unit the keeper picked as this species' default, so the next animal opens in it.
   * Called once, after a save that used a different unit from the species default.
   */
  onRememberWeightUnit?: (unit: WeightUnit) => void | Promise<void>;
  /** Opens Recovery & Backups from the save-failure alert while this editor is open. */
  onOpenRecoveryBackups?: () => void;
  /** Opens an existing matching animal record from the duplicate hint (new-animal mode only). */
  onOpenExistingAnimal?: (animalId: string) => void;
  onClose: (savedAnimalId?: string) => void;
}
