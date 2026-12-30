/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared props and helper types for the BenchScreen split.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Defines `BenchScreenProps`, `BenchViewMode`, `BenchTableDraftValues` and `BenchTableRow`.
 */

import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { WorkspaceSettings } from '../../domain/models';
import type { BenchBatchEntryDraft } from '../../domain/bench';
import type { AnimalSaveDraft } from '../../domain/animalConflicts';
import type {
  BenchCommitUndoToken,
  BenchRevertResult,
} from '../../hooks/workspaceStore/useCareLogActions';

export type BenchViewMode = 'cards' | 'table';

export interface BenchTableDraftValues {
  weightInput: string;
  bcsInput: string;
  notes: string;
}

export interface BenchTableRow {
  animalId: string;
  cageLabel: string;
  name: string;
  lastWeightGrams: number;
}

export interface BenchScreenProps {
  activeData: ActiveSpeciesData;
  settings: WorkspaceSettings;
  onCommitEntry: (
    draft: BenchBatchEntryDraft
  ) => Promise<{
    ok: boolean;
    animalId: string;
    summary: string[];
    reason?: string;
    undoToken?: BenchCommitUndoToken;
  }>;
  onRevertEntry?: (token: BenchCommitUndoToken) => Promise<BenchRevertResult>;
  onOpenAnimal: (animalId: string) => void;
  onOpenPedigree?: (animalId: string) => void;
  onQuickAddAnimal?: (draft: AnimalSaveDraft) => Promise<string | null>;
  onArchiveAnimal?: (animalId: string) => Promise<void>;
  onBackToHub: () => void;
}
