// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Behaviour test for the animal editor form handler table: every action type in the reducer
 * reaches its own field handler and returns the state the old switch returned.
 */

import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import { useAnimalEditorForm } from '../animalEditor/useAnimalEditorForm';

describe('useAnimalEditorForm handler table', () => {
  it('routes every action type to its field handler', () => {
    const { result } = renderHook(() =>
      useAnimalEditorForm({
        initialAnimal: null,
        speciesProfile: makeSpeciesProfile('Rabbit'),
        speciesAnimals: [],
        forcedSex: undefined,
        defaultPrefix: '',
        defaultBreederName: 'Breeder',
        defaultOwnerName: 'Owner',
        preferredUnit: 'lbs_oz',
      })
    );

    const clearedCarrier = [{ trait: 'Dilute', proofType: 'dna_tested' as const }];
    const stagedPreset = { variety: 'Red', conservativeGenotype: 'A_ B_ C_ D_ ee __' };

    act(() => {
      result.current.setTattoo('T-1');
      result.current.setName('Name 1');
      result.current.setBreed('Breed 1');
      result.current.setVariety('Variety 1');
      result.current.setSex('Male');
      result.current.setStatus('Junior');
      result.current.setArchived(true);
      result.current.setNeedsAttention(true);
      result.current.setIncludeArchivedParents(true);
      result.current.setBirthDateIso('2025-01-02');
      result.current.setWeightInput('3 lbs 4 oz');
      result.current.setGenotypeRaw('aa B_');
      result.current.setShowLocusBuilder(true);
      result.current.setRufusLevel('High');
      result.current.setStagedPreset(stagedPreset);
      result.current.setStagedPresetChecks({ W: true });
      result.current.setSuspectedCarrierOf(['Trait A']);
      result.current.setConfirmedCarrierOf(['Trait B']);
      result.current.setClearedCarrierOf(clearedCarrier);
      result.current.setRegistrationNumber('REG-1');
      result.current.setGrandChampionNumber('GC-1');
      result.current.setLegsCount('2');
      result.current.setCageLocation('C-1');
      result.current.setBreederName('Breeder 1');
      result.current.setOwnerName('Owner 1');
      result.current.setOwnershipType('Reference');
      result.current.setCulled(true);
      result.current.setCullKind('Hard');
      result.current.setCullDateIso('2025-02-03');
      result.current.setCullReason('Reason 1');
      result.current.setDeceasedDateIso('2025-03-04');
      result.current.setDeathCause('Cause 1');
      result.current.setSoldDateIso('2025-04-05');
      result.current.setSalePriceInput('25.00');
      result.current.setPurchaseCostInput('10.00');
      result.current.setBuyerName('Buyer 1');
      result.current.setForSale(true);
      result.current.setAskingPriceInput('30.00');
      result.current.setSaleNotes('Sale notes 1');
      result.current.setSireId('sire-1');
      result.current.setDamId('dam-1');
      result.current.setNotes('Notes 1');
    });

    expect(result.current.tattoo).toBe('T-1');
    expect(result.current.name).toBe('Name 1');
    expect(result.current.breed).toBe('Breed 1');
    expect(result.current.variety).toBe('Variety 1');
    expect(result.current.sex).toBe('Male');
    expect(result.current.status).toBe('Junior');
    expect(result.current.archived).toBe(true);
    expect(result.current.needsAttention).toBe(true);
    expect(result.current.includeArchivedParents).toBe(true);
    expect(result.current.birthDateIso).toBe('2025-01-02');
    expect(result.current.weightInput).toBe('3 lbs 4 oz');
    expect(result.current.genotypeRaw).toBe('aa B_');
    expect(result.current.showLocusBuilder).toBe(true);
    expect(result.current.rufusLevel).toBe('High');
    expect(result.current.stagedPreset).toEqual(stagedPreset);
    expect(result.current.stagedPresetChecks).toEqual({ W: true });
    expect(result.current.suspectedCarrierOf).toEqual(['Trait A']);
    expect(result.current.confirmedCarrierOf).toEqual(['Trait B']);
    expect(result.current.clearedCarrierOf).toEqual(clearedCarrier);
    expect(result.current.registrationNumber).toBe('REG-1');
    expect(result.current.grandChampionNumber).toBe('GC-1');
    expect(result.current.legsCount).toBe('2');
    expect(result.current.cageLocation).toBe('C-1');
    expect(result.current.breederName).toBe('Breeder 1');
    expect(result.current.ownerName).toBe('Owner 1');
    expect(result.current.ownershipType).toBe('Reference');
    expect(result.current.culled).toBe(true);
    expect(result.current.cullKind).toBe('Hard');
    expect(result.current.cullDateIso).toBe('2025-02-03');
    expect(result.current.cullReason).toBe('Reason 1');
    expect(result.current.deceasedDateIso).toBe('2025-03-04');
    expect(result.current.deathCause).toBe('Cause 1');
    expect(result.current.soldDateIso).toBe('2025-04-05');
    expect(result.current.salePriceInput).toBe('25.00');
    expect(result.current.purchaseCostInput).toBe('10.00');
    expect(result.current.buyerName).toBe('Buyer 1');
    expect(result.current.forSale).toBe(true);
    expect(result.current.askingPriceInput).toBe('30.00');
    expect(result.current.saleNotes).toBe('Sale notes 1');
    expect(result.current.sireId).toBe('sire-1');
    expect(result.current.damId).toBe('dam-1');
    expect(result.current.notes).toBe('Notes 1');
  });
});
