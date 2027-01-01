// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { getGeneticsSpecForSpecies } from '../../domain/geneticsEngine';
import { makeEmptySnapshot, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import { GeneticsScreen } from '../GeneticsScreen';
import { activeDataFrom } from './activeSpeciesDataFixture';

describe('Genetics Lab species neutrality', () => {
  afterEach(cleanup);

  it('leaks zero rabbit loci onto non-rabbit species', () => {
    const nonRabbitSpecies = [
      'Goat',
      'Sheep',
      'Cattle',
      'Swine',
      'Alpaca',
      'Guinea Pig',
      'Chinchilla',
      'Ferret',
      'Cat',
      'Dog',
    ];

    for (const speciesName of nonRabbitSpecies) {
      const speciesProfile = makeSpeciesProfile(speciesName);
      const snapshot = makeEmptySnapshot({
        speciesProfiles: [makeSpeciesProfile('Rabbit'), speciesProfile],
        animals: [],
      });
      const view = render(
        <GeneticsScreen
          activeData={activeDataFrom(snapshot, speciesProfile.name)}
          onBackToHub={() => {}}
          onOpenBreeding={() => {}}
        />
      );
      const spec = getGeneticsSpecForSpecies(speciesProfile.name);
      expect(spec, speciesName).toBeTruthy();

      const alleleSelects = screen
        .getAllByRole('combobox')
        .filter((el) => /allele [12]$/.test(el.getAttribute('aria-label') || ''));
      expect(alleleSelects.length, speciesName).toBeGreaterThan(0);

      for (const select of alleleSelects) {
        const label = select.getAttribute('aria-label') || '';
        const locus = spec!.loci.find((l) =>
          ['allele 1', 'allele 2'].some(
            (slot) =>
              label === `Hypothetical ${speciesProfile.name} Genotype ${l.name} ${slot}`
          )
        );
        expect(locus, label).toBeTruthy();
        expect(Array.from((select as HTMLSelectElement).options).map((o) => o.value)).toEqual([
          '_',
          ...locus!.alleles,
        ]);
      }

      expect(view.container.textContent, speciesName).not.toMatch(/\bRabbit\b/i);
      view.unmount();
    }
  });
});
