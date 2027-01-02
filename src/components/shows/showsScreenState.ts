/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Shared state types for the Shows screen parts.
 *
 * PART 1 — FOR HUMANS: Shared state types for the Shows screen parts, including the state object and handler context.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Helper module; see the exported functions and types for exact contracts.
 */
import React from 'react';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import type {
  Animal,
  CareLog,
  ShowAnimalResult,
  ShowAwardCode,
  ShowELegAttachment,
  ShowEvent,
  SpeciesProfile,
  WorkspaceSettings,
} from '../../domain/models';
import type { SpeciesDashboardStore } from '../speciesDashboardStoreProps';
import type {
  AnimalWithdrawalEvaluation,
  ShowWithdrawalConflictEvaluation,
} from '../../domain/alerts';
import type { RemarkCardLayoutMode, ShowEntryDivision } from '@askkim/pedigree-shows/showDocuments';
import { evaluateShowEntryPreflight } from '../../domain/showEntryCheck';

export type ShowsScreenStateDocPreview = {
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
  showDocPreview: ShowsScreenStateDocPreview;
  showDocSyncBreeder: boolean;
  updateShowDocPreviewField: (
    field:
      | 'exhibitorName'
      | 'exhibitorAddress'
      | 'exhibitorPhone'
      | 'exhibitorEmail'
      | 'exhibitorArbaNumber',
    value: string
  ) => void;
  setShowDocSyncBreeder: (v: boolean) => void;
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

// Re-export for convenience.
export type { SpeciesDashboardStore };

export interface ShowsScreenHandlerCtx {
  shows: ShowEvent[];
  animals: Animal[];
  careLogs: any[];
  speciesProfile: any;
  settings: WorkspaceSettings;
  herdById: Map<string, Animal>;
  today: string;
  onSaveShow: SpeciesDashboardStore['saveShow'];
  onDeleteShow: SpeciesDashboardStore['deleteShow'];
  onUpdateSettings?: SpeciesDashboardStore['updateSettings'];
  showEditorOpen: boolean;
  editingShowId: string | null;
  editingShowRev: number | undefined;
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
  showSubmitLock: any;
  showFormError: string | null;
  showDateError: string | null;
  eLegLightbox: { imageUrl: string; title: string; subtitle?: string } | null;
  pendingShowWithdrawalWarning: ShowWithdrawalConflictEvaluation | null;
  showDocPreview: ShowsScreenStateDocPreview;
  showDateWithdrawalByAnimalId: Map<string, any>;
  setShowDocSyncBreeder: (v: boolean) => void;
  setShowEditorOpen: (v: boolean) => void;
  setEditingShowId: (v: string | null) => void;
  setEditingShowRev: (v: number | undefined) => void;
  setShowName: (v: string) => void;
  setShowLocation: (v: string) => void;
  setShowSanction: (v: string) => void;
  setShowDateIso: (v: string) => void;
  setShowDeadlineIso: (v: string) => void;
  setShowNotes: (v: string) => void;
  setShowAnimalIds: React.Dispatch<React.SetStateAction<string[]>>;
  setShowResultsByAnimalId: React.Dispatch<React.SetStateAction<Record<string, ShowAnimalResult>>>;
  setShowIncludeArchivedEntries: (v: boolean) => void;
  setShowPhotoBusyAnimalId: (v: string | null) => void;
  setShowPhotoError: (v: string | null) => void;
  setShowFormError: (v: string | null) => void;
  setShowDateError: (v: string | null) => void;
  setELegLightbox: (v: any) => void;
  setPendingShowWithdrawalWarning: (v: ShowWithdrawalConflictEvaluation | null) => void;
  setShowDocPreview: React.Dispatch<React.SetStateAction<ShowsScreenStateDocPreview>>;
  addShowButtonRef: React.RefObject<HTMLButtonElement | null>;
}
