/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: a keeper exports their herd and imports it back. Two animals that share an
 * ear tag are two animals, so both must come back — and the import must say so in one plain sentence.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row T1 of `workorder-import-export-round-trip`. A tag is not proof of identity: the editor's "Add
 * anyway" path and the pre-restore inspector's `duplicateTattooCount` both keep duplicate tags on
 * purpose, so `resolveOrInsertAnimal` must not merge a tag hit that disagrees on name, notes or birth
 * date. This suite exports with `exportAnimalsCsv`, feeds that exact text back through
 * `UniversalPedigreeImporter`, and asserts no animal and no name is lost.
 */
import { describe, expect, it } from 'vitest';
import { exportAnimalsCsv } from '../csvExport';
import { UniversalPedigreeImporter } from '../importers/universalPedigreeImporter';
import { createPedigreeImportState, type ParsedCellMeta } from '../importers/pedigreeImportEngine';
import { makeAnimal, makeEmptySnapshot, makeSettings } from './testFixtures';

function importCsv(csv: string) {
  return UniversalPedigreeImporter.parse(
    [{ fileName: 'herd.csv', bytes: new TextEncoder().encode(csv) }],
    makeEmptySnapshot(),
    { fallbackSpeciesName: 'Rabbit' }
  );
}

function emptyMeta(over: Partial<ParsedCellMeta> = {}): ParsedCellMeta {
  return {
    name: '',
    tattoo: '',
    variety: '',
    breed: '',
    weightGrams: 0,
    birthDateIso: '',
    registrationNumber: '',
    grandChampionNumber: '',
    legsCount: 0,
    genotypeRaw: '',
    sex: 'Unknown',
    notes: '',
    showName: '',
    showAward: '',
    isUnknown: false,
    ...over,
  };
}

describe('a keeper export with two animals on one ear tag comes back whole', () => {
  it('keeps all 6 animals and reports the shared tag in one plain sentence', () => {
    const herd = [
      makeAnimal('a-1', { name: 'Daisy', tattoo: 'D-1', sex: 'Female' }),
      makeAnimal('a-2', { name: 'Comet', tattoo: 'C-9', sex: 'Male', notes: 'bought at the spring show' }),
      makeAnimal('a-3', {
        name: 'Clover',
        tattoo: 'SAME-1',
        sex: 'Female',
        notes: 'first of the twins, stays in the barn',
      }),
      makeAnimal('a-4', {
        name: 'Copper',
        tattoo: 'SAME-1',
        sex: 'Male',
        notes: 'second of the twins, sold to Ada',
      }),
      makeAnimal('a-5', { name: 'Fern 🌿', tattoo: 'F-2', sex: 'Female' }),
      makeAnimal('a-6', { name: 'Ghost', tattoo: 'G-7', sex: 'Male' }),
    ];
    expect(herd).toHaveLength(6);

    const preview = importCsv(exportAnimalsCsv(herd, [], makeSettings(), undefined, []));

    expect(preview.animals).toHaveLength(6);
    expect(preview.animals.map((animal) => animal.name).sort()).toEqual(
      ['Clover', 'Comet', 'Copper', 'Daisy', 'Fern 🌿', 'Ghost'].sort()
    );
    // Both SAME-1 animals are still there, each with its own notes.
    const sameTag = preview.animals.filter((animal) => animal.tattoo === 'SAME-1');
    expect(sameTag).toHaveLength(2);
    expect(sameTag.map((animal) => animal.notes).sort()).toEqual(
      ['first of the twins, stays in the barn', 'second of the twins, sold to Ada'].sort()
    );

    // The keeper is told, in one plain sentence that names the tag.
    const collision = preview.warnings.filter((line) => line.includes('SAME-1'));
    expect(collision).toEqual([
      'Two animals have the ear tag SAME-1, so both were kept — check which one you meant.',
    ]);
    // No parser words reach the keeper.
    expect(collision[0]).not.toMatch(/error|parse|token|undefined/i);
  });

  it('keeps two rows of one tag apart when only the notes differ', () => {
    const csv = [
      'Name,Tattoo_ID,Notes',
      'Comet,C-9,barn A',
      'Cobalt,C-9,barn B',
    ].join('\r\n');

    const preview = importCsv(csv);

    expect(preview.animals).toHaveLength(2);
    expect(preview.warnings).toContain(
      'Two animals have the ear tag C-9, so both were kept — check which one you meant.'
    );
  });

  it('does not claim both were kept when a repeat row folded into the first copy', () => {
    const csv = [
      'Name,Tattoo_ID,Notes',
      'Bramble,BR-1,first copy',
      'Bramble,BR-1,exact duplicate row',
    ].join('\r\n');

    const preview = importCsv(csv);

    expect(preview.animals).toHaveLength(1);
    expect(preview.warnings.join(' ')).not.toContain('both were kept');
  });
});

describe('a second sighting of one animal still merges, and drops nothing', () => {
  it('merges the same tag with the same name and fills the notes it was missing', () => {
    const state = createPedigreeImportState(makeEmptySnapshot(), { fallbackSpeciesName: 'Rabbit' });

    const first = state.resolveOrInsertAnimal(
      'Rabbit',
      emptyMeta({ name: 'Comet', tattoo: 'C-9' }),
      'row-1'
    );
    const second = state.resolveOrInsertAnimal(
      'Rabbit',
      emptyMeta({ name: 'Comet', tattoo: 'C-9', notes: 'kept in barn A' }),
      'row-2'
    );

    expect(state.animalsById.size).toBe(1);
    expect(second.id).toBe(first.id);
    expect(second.notes).toBe('kept in barn A');
    expect(state.warnings.filter((line) => line.includes('C-9'))).toHaveLength(0);
  });
});
