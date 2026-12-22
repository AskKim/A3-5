/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { describe, expect, it } from 'vitest';
import {
  PREDEFINED_SPECIES_PRESETS,
  getSpeciesPack,
  listSpeciesPacks,
  registerSpeciesPack,
  unregisterSpeciesPack,
} from '../speciesPresets';
import type { ISpeciesPackPlugin } from '../speciesPack.interface';
import { getSpeciesVarietyPresets } from '../../genetics/speciesSpecs';

describe('P4 species pack plugin contract', () => {
  it('registers all predefined species presets as packs and keeps synchronous exports intact', () => {
    const packs = listSpeciesPacks();
    expect(packs.length).toBeGreaterThanOrEqual(PREDEFINED_SPECIES_PRESETS.length);

    const rabbitById = getSpeciesPack('species-rabbit');
    expect(rabbitById).toBeDefined();
    expect(rabbitById?.preset.name).toBe('Rabbit');

    const alpacaByName = getSpeciesPack('Alpaca');
    expect(alpacaByName).toBeDefined();
    expect(alpacaByName?.optionalModuleIds).toContain('wool');
  });

  it('supports registering and unregistering a custom species pack and rejects empty ids', () => {
    const llamaPack: ISpeciesPackPlugin = {
      id: 'species-llama',
      preset: {
        id: 'species-llama',
        name: 'Llama',
        gestationDays: 350,
        juniorAgeMonths: 12,
        rebreedDaysAfterBirth: 21,
        weanDaysAfterBirth: 180,
        birthEventLabel: 'Unpacking',
        maleLabel: 'Macho',
        femaleLabel: 'Hembra',
        offspringLabel: 'Cria',
        recordStillbornOffspring: false,
        exampleBreeds: ['Classic', 'Suri'],
        milestones: [],
      },
      optionalModuleIds: ['wool'],
      getVarietyPresets: () => [
        {
          variety: 'Appaloosa',
          conservativeGenotype: 'E_ A_ s_',
        },
      ],
    };

    expect(() => registerSpeciesPack({ ...llamaPack, id: '   ' })).toThrow(/non-empty id/i);

    registerSpeciesPack(llamaPack);
    try {
      expect(getSpeciesPack('species-llama')?.preset.birthEventLabel).toBe('Unpacking');
      const varieties = getSpeciesVarietyPresets('Llama');
      expect(varieties.some((v) => v.variety === 'Appaloosa')).toBe(true);
    } finally {
      expect(unregisterSpeciesPack('species-llama')).toBe(true);
      expect(unregisterSpeciesPack('species-llama')).toBe(false);
      expect(getSpeciesPack('species-llama')).toBeUndefined();
    }
  });
});
