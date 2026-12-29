// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Breeding bindings paths: draft restore, orphaned parent clearing, no-doe auto quick-add,
 * a preselected growth doe (active, archived and male), blocked session storage, and loading a
 * pairing handed over from the comparison matrix.
 */

import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  useBreedingBindings,
  type BreedingScreenProps,
} from '../breeding/useBreedingBindings';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import { writeFormDraft } from '../../domain/models/helpers';
import { activeDataFrom } from './activeSpeciesDataFixture';
import type { BreedingRecord } from '../../domain/models';

const TS = '2026-01-15T12:00:00.000Z';
const speciesName = 'Rabbit';

function makeRecord(overrides: Partial<BreedingRecord> & Pick<BreedingRecord, 'id'>): BreedingRecord {
  return {
    species: speciesName,
    sireId: 'sire-1',
    damId: 'dam-1',
    sireName: 'Clover',
    damName: 'Willow',
    bredDateIso: '2026-03-01',
    expectedDueDateIso: '2026-04-01',
    actualBirthDateIso: '',
    projectedCoiPercent: 0,
    liveCount: 0,
    stillbornCount: 0,
    fosteredCount: 0,
    weanedCount: 0,
    offspringCreated: false,
    status: 'Bred',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

const sire = makeAnimal('sire-1', { name: 'Clover', sex: 'Male' });
const dam = makeAnimal('dam-1', { name: 'Willow', sex: 'Female' });
const archivedDoe = makeAnimal('dam-arch', {
  name: 'Hazel',
  sex: 'Female',
  status: 'Archived',
});
const record = makeRecord({ id: 'br-1' });

function makeProps(
  overrides: {
    animals?: ReturnType<typeof makeAnimal>[];
    preselectedGrowthAnimalIds?: string[] | null;
    onConsumePreselectedGrowthAnimalIds?: () => void;
  } = {}
): BreedingScreenProps {
  const snapshot = makeEmptySnapshot({
    settings: makeSettings(),
    speciesProfiles: [makeSpeciesProfile(speciesName)],
    animals: overrides.animals ?? [sire, dam],
    breedings: [record],
  });
  const activeData = activeDataFrom(snapshot, speciesName);
  return {
    activeData,
    settings: makeSettings(),
    onLogBreeding: vi.fn(async () => true),
    onUpdateOutcome: vi.fn(async () => true),
    onDeleteBreeding: vi.fn(),
    preselectedGrowthAnimalIds: overrides.preselectedGrowthAnimalIds ?? null,
    onConsumePreselectedGrowthAnimalIds: overrides.onConsumePreselectedGrowthAnimalIds ?? vi.fn(),
  };
}

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  window.sessionStorage.clear();
  vi.restoreAllMocks();
});

describe('useBreedingBindings paths', () => {
  it('restores a saved pairing draft', () => {
    writeFormDraft(`breeding-logger:initial|${speciesName}`, {
      sireId: 'sire-1',
      damId: 'dam-1',
      quickSireName: '',
      quickDamName: '',
      bredDateIso: '2026-03-02',
      status: 'Born',
      notes: 'saved draft note',
      serviceFeeDirection: 'none',
      serviceFeeInput: '',
      autoCascade: false,
    });
    const { result } = renderHook(() => useBreedingBindings(makeProps()));
    expect(result.current.breedingDraftRestored).toBe(true);
    expect(result.current.bredDateIso).toBe('2026-03-02');
    expect(result.current.status).toBe('Born');
    expect(result.current.notes).toBe('saved draft note');
    expect(result.current.autoCascade).toBe(false);
  });

  it('clears sire and dam ids that are no longer candidates', () => {
    const { result, rerender } = renderHook(() => useBreedingBindings(makeProps()));
    act(() => {
      result.current.setSireId('gone-sire');
      result.current.setDamId('gone-dam');
    });
    rerender();
    expect(result.current.sireId).toBe('');
    expect(result.current.damId).toBe('');
  });

  it('turns on the quick-add dam field when there are no does', () => {
    const { result } = renderHook(() =>
      useBreedingBindings(makeProps({ animals: [sire] }))
    );
    expect(result.current.usingQuickDam).toBe(true);
  });

  it('preselects an active doe from Growth and clears the handoff', () => {
    const onConsume = vi.fn();
    const { result } = renderHook(() =>
      useBreedingBindings(
        makeProps({ preselectedGrowthAnimalIds: ['dam-1'], onConsumePreselectedGrowthAnimalIds: onConsume })
      )
    );
    expect(result.current.damId).toBe('dam-1');
    expect(result.current.usingQuickDam).toBe(false);
    expect(onConsume).toHaveBeenCalled();
  });

  it('includes archived parents when the preselected growth doe is archived', () => {
    const onConsume = vi.fn();
    const { result } = renderHook(() =>
      useBreedingBindings(
        makeProps({
          animals: [sire, dam, archivedDoe],
          preselectedGrowthAnimalIds: ['dam-arch'],
          onConsumePreselectedGrowthAnimalIds: onConsume,
        })
      )
    );
    expect(result.current.includeArchivedParents).toBe(true);
    expect(result.current.damId).toBe('dam-arch');
    expect(onConsume).toHaveBeenCalled();
  });

  it('ignores a preselected growth animal that is male', () => {
    const onConsume = vi.fn();
    const { result } = renderHook(() =>
      useBreedingBindings(
        makeProps({ preselectedGrowthAnimalIds: ['sire-1'], onConsumePreselectedGrowthAnimalIds: onConsume })
      )
    );
    expect(result.current.damId).toBe('');
    expect(onConsume).toHaveBeenCalled();
  });

  it('survives blocked session storage when looking for a pairing handoff', () => {
    const original = window.sessionStorage.getItem.bind(window.sessionStorage);
    const spy = vi.spyOn(window.sessionStorage, 'getItem');
    spy.mockImplementationOnce((key) => original(key));
    spy.mockImplementation(() => {
      throw new Error('blocked');
    });
    const { result } = renderHook(() => useBreedingBindings(makeProps()));
    expect(result.current.editingPairing).toBeNull();
  });

  it('loads a pairing handed over from the comparison matrix', () => {
    const { result } = renderHook(() => useBreedingBindings(makeProps()));
    act(() => {
      result.current.handleLoadPairingFromMatrix('sire-1', 'dam-1');
    });
    expect(result.current.sireId).toBe('sire-1');
    expect(result.current.damId).toBe('dam-1');
    expect(result.current.usingQuickSire).toBe(false);
    expect(result.current.usingQuickDam).toBe(false);
  });
});
