/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: When a keeper imports a sheet that describes an animal already in the herd,
 * the app must find that animal, list the fields that disagree, and then apply the keeper's choice
 * for each one. This suite pins those four steps: the lookup, the contradiction list, the default
 * choices, and the merge that honours an explicit choice.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `src/domain/importers/conflictResolver.ts` — the import conflict path. Each case calls the public
 * function the importer calls and asserts the returned value, so a resolver that silently prefers
 * one side or drops a record turns the case red. No rendering, no store, no IndexedDB.
 */

import { describe, expect, it } from 'vitest';
import {
  buildAnimalContradictions,
  buildInitialConflictSelections,
  findPreexistingAnimalMatch,
  makeConflictSelectionKey,
  resolveAnimalsWithConflictChoices,
} from '../importers/conflictResolver';
import type { AnimalImportConflict } from '../importers/conflictResolver';
import { makeAnimal, makeEmptySnapshot } from './testFixtures';

function existingRuby() {
  return makeAnimal('a1', {
    name: 'Ruby',
    tattoo: 'RB-9',
    sex: 'Female',
    breed: 'New Zealand',
    notes: 'Calm',
  });
}

describe('conflict resolver — matching a row to an animal already in the herd', () => {
  it('builds the documented selection key', () => {
    expect(makeConflictSelectionKey('a1', 'name')).toBe('a1::name');
  });

  it('matches an exact id first, then a tag regardless of case, and never across species', () => {
    const ruby = existingRuby();

    expect(
      findPreexistingAnimalMatch([ruby], {
        species: 'Rabbit',
        candidateDeterministicId: 'a1',
      })
    ).toMatchObject({ matchedBy: 'ID', animal: { id: 'a1' } });

    expect(
      findPreexistingAnimalMatch([ruby], {
        species: 'Rabbit',
        candidateDeterministicId: 'other',
        tattoo: 'rb-9',
      })
    ).toMatchObject({ matchedBy: 'Tag / Tattoo', animal: { id: 'a1' } });

    expect(
      findPreexistingAnimalMatch([ruby], {
        species: 'Goat',
        candidateDeterministicId: 'a1',
        tattoo: 'RB-9',
      })
    ).toBeNull();
  });
});

describe('conflict resolver — listing what disagrees', () => {
  const options = () => ({
    preferredUnit: 'lbs_oz' as const,
    speciesProfiles: makeEmptySnapshot().speciesProfiles,
    allKnownAnimalsById: new Map(),
  });

  it('reports a changed name but not a case-only tag change or a longer note', () => {
    const contradictions = buildAnimalContradictions(
      existingRuby(),
      makeAnimal('a1', {
        name: 'Ruby Two',
        tattoo: 'rb-9',
        sex: 'Female',
        breed: 'New Zealand',
        notes: 'Calm and friendly',
      }),
      options()
    );

    expect(contradictions.map((item) => item.field)).toEqual(['name']);
    expect(contradictions[0]).toMatchObject({ defaultChoice: 'existing', supportsCombine: false });
  });

  it('offers to combine two notes that say different things', () => {
    const contradictions = buildAnimalContradictions(
      existingRuby(),
      makeAnimal('a1', { name: 'Ruby', tattoo: 'RB-9', notes: 'Gentle at shows' }),
      options()
    );

    expect(contradictions.map((item) => item.field)).toEqual(['notes']);
    expect(contradictions[0]).toMatchObject({ supportsCombine: true, defaultChoice: 'combine' });
  });
});

describe('conflict resolver — applying the keeper’s choices', () => {
  it('takes each default choice into the selection map', () => {
    const conflict: AnimalImportConflict = {
      animalId: 'a1',
      species: 'Rabbit',
      displayName: 'Ruby',
      displayTag: 'RB-9',
      matchedBy: 'ID',
      existingAnimal: existingRuby(),
      incomingAnimal: makeAnimal('a1', { name: 'Ruby Two' }),
      contradictions: [
        {
          field: 'name',
          label: 'Name',
          existingDisplay: 'Ruby',
          incomingDisplay: 'Ruby Two',
          supportsCombine: false,
          defaultChoice: 'existing',
        },
        {
          field: 'notes',
          label: 'Notes',
          existingDisplay: 'Calm',
          incomingDisplay: 'Very calm',
          supportsCombine: true,
          defaultChoice: 'combine',
        },
      ],
    };

    expect(buildInitialConflictSelections([conflict])).toEqual({
      'a1::name': 'existing',
      'a1::notes': 'combine',
    });
  });

  it('honours an incoming choice, fills a blank field, and passes a new animal through', () => {
    const snapshot = makeEmptySnapshot({ animals: [existingRuby()] });
    const incomingRuby = makeAnimal('a1', {
      name: 'Ruby Two',
      tattoo: 'RB-9',
      breed: '',
      registrationNumber: 'REG-9',
    });
    const stranger = makeAnimal('a2', { name: 'Clover', tattoo: 'CL-1' });

    const resolved = resolveAnimalsWithConflictChoices([incomingRuby, stranger], snapshot, {
      'a1::name': 'incoming',
    });

    expect(resolved).toHaveLength(2);
    expect(resolved[0].name).toBe('Ruby Two');
    // The incoming row left the breed blank, so the existing breed survives.
    expect(resolved[0].breed).toBe('New Zealand');
    // A blank existing field is enriched from the incoming row.
    expect(resolved[0].registrationNumber).toBe('REG-9');
    expect(resolved[1]).toMatchObject({ id: 'a2', name: 'Clover' });
  });
});
