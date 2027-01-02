/**
 * PART 1 — FOR HUMANS: Shared types for the bench screen.
 * PART 2 — FOR AI / DEVELOPERS: Shared types for the bench screen.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { WorkspaceSettings } from '../../domain/models';
import type { BenchBatchEntryDraft } from '../../domain/bench';
import type { BenchCommitUndoToken, BenchRevertResult } from '../../hooks/workspaceStore/useCareLogActions';
import type { AnimalSaveDraft } from '../../domain/animalConflicts';
import type {
  BarnTemperatureAlertThresholds,
  BarnTemperatureLog,
} from '../../domain/models/barnClimate';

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
  /** Saves the Clipboard barn temperature log; provided by the route. */
  onSaveBarnTemperatureLogs?: (logs: BarnTemperatureLog[]) => void | Promise<unknown>;
  /** Saves or clears the user-set barn temperature alert levels; provided by the route. */
  onSaveBarnTemperatureThresholds?: (
    thresholds: BarnTemperatureAlertThresholds | undefined
  ) => void | Promise<unknown>;
}
