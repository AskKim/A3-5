/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared types, the candidate cap constant, the COI badge class helper and the goal finder result state type for the pairing comparison matrix parts.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out from `src/components/PairingComparisonMatrix.tsx` with its part files; every name and type is unchanged.
 */

import type { Animal, BreedingRecord, SpeciesProfile } from '../../domain/models';
import type { GeneticGoalFinderResult } from '../../domain/geneticGoalFinder';
import {
  MAX_MATRIX_CANDIDATES,
  type PairingMatrixRow,
  type buildPairingComparisonMatrix,
} from '../../domain/pairingMatrix';

export type PairingMatrixBuildResult = ReturnType<typeof buildPairingComparisonMatrix>;

export type GoalFinderSearchRecord = {
  result: GeneticGoalFinderResult;
  searchedVariety: string;
  searchedMaxCoiInput: string;
  searchedExcludeCarriers: boolean;
};

export const UI_MAX_SELECTABLE_CANDIDATES = Math.min(24, MAX_MATRIX_CANDIDATES);

export interface PairingComparisonMatrixProps {
  speciesProfile: SpeciesProfile;
  males: Animal[];
  females: Animal[];
  herdById: Map<string, Animal>;
  breedings?: BreedingRecord[];
  activeSireId?: string;
  activeDamId?: string;
  onLoadPairingInLogger: (sireId: string, damId: string) => void;
  onGoToHerd?: () => void;
  onOpenHerd?: () => void;
  onAddRabbit?: () => void;
  onAddAnimal?: () => void;
}

export function renderCoiBadgeClass(row: PairingMatrixRow): string {
    if (row.coiRisk.code === 'HIGH' || row.coiRisk.code === 'CYCLE') {
      return 'bg-[var(--workspace-danger)]/15 text-[var(--workspace-danger)] border-[var(--workspace-danger)]/60';
    }
    if (row.coiRisk.code === 'LINEBRED' || row.coiRisk.code === 'MODERATE') {
      return 'bg-[var(--workspace-terracotta-tint)] text-[var(--workspace-terracotta)] border-[var(--workspace-terracotta)]/60';
    }
    return 'bg-[var(--workspace-sage-tint)] text-[var(--workspace-sage)] border-[var(--workspace-sage)]/50';
}

