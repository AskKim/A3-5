/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared prop and handler types for the animal editor genetics section and its parts.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Defines `AnimalEditorGeneticsSectionProps` and `H` so the section and part files share one contract.
 */
import type { Dispatch, SetStateAction } from 'react';
import { extractHomozygousCoatClearances } from './carrierGenetics';
import { getGeneticsSpecForSpecies, VarietyPresetDefinition } from './geneticsEngine';
import { BiologicalSex, ClearedCarrierRecord, RufusLevel, SpeciesProfile } from './models';

export interface AnimalEditorGeneticsSectionProps {
  speciesProfile: SpeciesProfile;
  baseId: string;
  sex: BiologicalSex;
  speciesGeneticsSpec: ReturnType<typeof getGeneticsSpecForSpecies>;
  speciesVarietyPresets: VarietyPresetDefinition[];
  parsedLocusPairsByCode: Map<string, { allele1: string; allele2: string }>;
  genotypeRaw: string;
  setGenotypeRaw: Dispatch<SetStateAction<string>>;
  setVariety?: Dispatch<SetStateAction<string>>;
  showLocusBuilder: boolean;
  setShowLocusBuilder: Dispatch<SetStateAction<boolean>>;
  rufusLevel: RufusLevel;
  setRufusLevel: Dispatch<SetStateAction<RufusLevel>>;
  stagedPreset: VarietyPresetDefinition | null;
  setStagedPreset: Dispatch<SetStateAction<VarietyPresetDefinition | null>>;
  stagedPresetChecks: Record<string, boolean>;
  setStagedPresetChecks: Dispatch<SetStateAction<Record<string, boolean>>>;
  handleSelectVarietyPreset: (varietyName: string) => void;
  applyAnimalEditorPreset: () => void;
  carrierTraitSuggestions: string[];
  suspectedCarrierOf: string[];
  setSuspectedCarrierOf: Dispatch<SetStateAction<string[]>>;
  confirmedCarrierOf: string[];
  setConfirmedCarrierOf: Dispatch<SetStateAction<string[]>>;
  clearedCarrierOf: ClearedCarrierRecord[];
  setClearedCarrierOf: Dispatch<SetStateAction<ClearedCarrierRecord[]>>;
  handleClearedTraitsChange: (nextTraits: string[]) => void;
  updateClearedProof: (trait: string, patch: Partial<Pick<ClearedCarrierRecord, 'proofType' | 'testBreedingCount'>>) => void;
  liveHomozygousClearances: ReturnType<typeof extractHomozygousCoatClearances>;
}

export interface H {
  varietyHelperOpen: boolean;
  setVarietyHelperOpen: Dispatch<SetStateAction<boolean>>;
  geneticsEnabled: boolean;
}
