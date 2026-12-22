/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The plug-in contract for adding a livestock species pack in one file.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Species Pack Plugin Contract (`src/domain/models/speciesPack.interface.ts`).
 * Pure TypeScript with zero DOM dependencies and no upward imports into genetics/UI.
 */

import type { SpeciesProfile } from './settingsAndSpecies';

export type SpeciesPackPreset = Omit<SpeciesProfile, 'createdAt' | 'updatedAt'>;

export interface SpeciesPackVarietyOption {
  readonly locus: string;
  readonly suggestedAlleles: string;
  readonly label: string;
  readonly explanation: string;
}

export interface SpeciesPackVarietyPreset {
  readonly variety: string;
  readonly conservativeGenotype: string;
  readonly optionalConfirmations?: readonly SpeciesPackVarietyOption[];
  readonly note?: string;
}

export interface ISpeciesPackPlugin {
  readonly id: string;
  readonly preset: SpeciesPackPreset;
  getVarietyPresets(): readonly SpeciesPackVarietyPreset[];
  readonly optionalModuleIds?: readonly string[];
}

const speciesPackRegistry = new Map<string, ISpeciesPackPlugin>();

export function registerSpeciesPack(pack: ISpeciesPackPlugin): ISpeciesPackPlugin {
  speciesPackRegistry.set(pack.id, pack);
  return pack;
}

export function getSpeciesPack(idOrName: string): ISpeciesPackPlugin | undefined {
  const direct = speciesPackRegistry.get(idOrName);
  if (direct) return direct;
  const clean = idOrName.trim().toLowerCase();
  if (!clean) return undefined;
  for (const pack of speciesPackRegistry.values()) {
    if (
      pack.id.toLowerCase() === clean ||
      pack.preset.id.toLowerCase() === clean ||
      pack.preset.name.trim().toLowerCase() === clean
    ) {
      return pack;
    }
  }
  return undefined;
}

export function listSpeciesPacks(): readonly ISpeciesPackPlugin[] {
  return Array.from(speciesPackRegistry.values());
}
