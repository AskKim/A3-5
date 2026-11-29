/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A second HerdBoss import must update the animals already in the workspace, not
 * duplicate them, and it must show the breeder which fields disagree before anything is committed.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * HerdBoss merge preview and value vocabulary (`src/domain/__tests__/herdBossMergePreview.test.ts`).
 *
 * The importer's own suite drives a fresh workspace. This one drives an existing one, because matching a
 * preexisting animal is where an import can quietly do damage: a re-imported tag must resolve to the
 * existing id, and every field the two disagree about must surface in `conflicts` instead of being
 * overwritten in silence. The remaining cases pin the vocabulary a breeder actually types —
 * castration words, junior/reference/sold/dead statuses, species from the file name and from the
 * usual synonyms — and the three warning branches that tell a breeder what the archive was missing.
 */

import { describe, expect, it } from 'vitest';
import { HerdBossImporter } from '../importers/herdBossImporter';
import { makeAnimal, makeEmptySnapshot } from './testFixtures';

const enc = (text: string): Uint8Array => new TextEncoder().encode(text);

const PNG = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
  0x89, 0x00, 0x00, 0x00, 0x0a, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00,
  0x05, 0x00, 0x05, 0x0d, 0x0d, 0x2d, 0x0d, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae,
  0x42, 0x60, 0x82,
]);

function parseFiles(
  files: Array<{ fileName: string; bytes: Uint8Array }>,
  snapshot = makeEmptySnapshot(),
  options: Record<string, unknown> = {}
) {
  return HerdBossImporter.parse(files, snapshot, {
    fallbackSpeciesName: 'Rabbit',
    ...options,
  });
}

describe('HerdBoss merge preview', () => {
  it('merges onto the animal already carrying the tag and names every contradicted field', () => {
    const existing = makeEmptySnapshot({
      animals: [
        makeAnimal('hb-animal-rabbit-pd1', {
          name: 'Alpha Doe',
          tattoo: 'PD1',
          sex: 'Female',
          weightGrams: 4000,
        }),
      ],
    });

    const preview = parseFiles(
      [
        {
          fileName: 'animals.csv',
          bytes: enc('ID,Species,Name,Tag,Sex,Weight\n1,Rabbit,Alpha Renamed,PD1,Buck,4400 g\n'),
        },
      ],
      existing
    );

    expect(preview.matchedExistingAnimalsCount).toBe(1);
    // One animal, the existing one: a re-import updates rather than duplicating.
    expect(preview.animals).toHaveLength(1);
    expect(preview.animals[0].id).toBe('hb-animal-rabbit-pd1');
    expect(preview.conflicts).toHaveLength(1);
    const [conflict] = preview.conflicts;
    expect(conflict.matchedBy).toBe('Tag / Tattoo');
    expect(conflict.existingAnimal.name).toBe('Alpha Doe');
    expect(conflict.incomingAnimal.name).toBe('Alpha Renamed');
    expect(conflict.contradictions.map((item) => item.field).sort()).toEqual([
      'name',
      'sex',
      'weightGrams',
    ]);
  });

  it('reports no conflict when the workspace already holds exactly what the archive says', () => {
    const existing = makeEmptySnapshot({
      animals: [
        // The stored sex is the canonical value; `Doe` in the archive resolves to the same thing.
        makeAnimal('hb-animal-rabbit-sn1', {
          name: 'Same Name',
          tattoo: 'SN1',
          sex: 'Female',
          weightGrams: 4000,
        }),
      ],
    });

    const preview = parseFiles(
      [
        {
          fileName: 'animals.csv',
          bytes: enc('ID,Species,Name,Tag,Sex,Weight\n1,Rabbit,Same Name,SN1,Doe,4000 g\n'),
        },
      ],
      existing
    );

    expect(preview.matchedExistingAnimalsCount).toBe(1);
    expect(preview.conflicts).toEqual([]);
  });

  it('keeps a record of the original photo filenames in the notes, five shown plus a count', () => {
    const preview = parseFiles(
      [
        { fileName: 'animals.csv', bytes: enc('ID,Species,Name,Tag,Sex\n1,Rabbit,Many,MP1,Doe\n') },
        ...Array.from({ length: 7 }, (unused, index) => ({
          fileName: `photos/MP1/p${index}.jpg`,
          bytes: PNG,
        })),
      ],
      makeEmptySnapshot(),
      { appendDeferredImageFilenamesToNotes: true }
    );

    expect(preview.stagedPhotos).toHaveLength(7);
    expect(preview.animals[0].notes).toBe(
      'Original HerdBoss photo files (7): p0.jpg, p1.jpg, p2.jpg, p3.jpg, p4.jpg (+2 more)'
    );
  });

  it('reads castration words as sex plus a recorded-status note, and the common words as plain sex', () => {
    const preview = parseFiles([
      {
        fileName: 'animals.csv',
        bytes: enc(
          'ID,Species,Name,Tag,Sex\n1,Goat,A,GA1,wether\n2,Goat,B,GB1,spayed\n3,Cattle,C,GC1,bull\n4,Cattle,D,GD1,heifer\n5,Rabbit,E,GE1,\n'
        ),
      },
    ]);

    expect(preview.animals.map((animal) => animal.sex)).toEqual([
      'Male',
      'Female',
      'Male',
      'Female',
      'Unknown',
    ]);
    expect(preview.animals[0].notes).toBe('Recorded sex/status in HerdBoss: wether');
    expect(preview.animals[1].notes).toBe('Recorded sex/status in HerdBoss: spayed');
  });

  it('maps the status vocabulary a breeder types onto the four herd statuses', () => {
    const preview = parseFiles([
      {
        fileName: 'animals.csv',
        bytes: enc(
          'ID,Species,Name,Tag,Sex,Status\n1,Rabbit,A,SA1,Doe,junior\n2,Rabbit,B,SB1,Doe,ref\n3,Rabbit,C,SC1,Doe,dead\n4,Rabbit,D,SD1,Doe,sold\n5,Rabbit,E,SE1,Doe,\n'
        ),
      },
    ]);

    expect(preview.animals.map((animal) => animal.status)).toEqual([
      'Junior',
      'Retired',
      'Deceased',
      'Sold',
      'Active',
    ]);
  });

  it('takes the species from the file name and from a common synonym', () => {
    const fromFileName = parseFiles([
      { fileName: 'goats.csv', bytes: enc('ID,Name,Tag,Sex\n1,A,G1,doe\n') },
    ]);
    expect(fromFileName.animals[0].species).toBe('Goat');

    const fromSynonym = parseFiles([
      {
        fileName: 'animals.csv',
        bytes: enc('ID,Species,Name,Tag,Sex\n1,BOVINE,B,B1,bull\n2,Silver Fox,C,C1,\n'),
      },
    ]);
    expect(fromSynonym.animals.map((animal) => animal.species)).toEqual(['Cattle', 'Silver Fox']);
  });

  it('says which kind of archive is missing in each dead end', () => {
    const spreadsheetOnly = parseFiles([{ fileName: 'herd.xlsx', bytes: new Uint8Array([1, 2]) }]);
    expect(spreadsheetOnly.warnings.join('\n')).toContain('binary spreadsheet');

    const photosOnly = parseFiles([{ fileName: 'photos/loose.jpg', bytes: PNG }]);
    expect(photosOnly.warnings.join('\n')).toContain('photo/media files');

    const unknownTable = parseFiles([{ fileName: 'mystery.csv', bytes: enc('Foo,Bar\n1,2\n') }]);
    expect(unknownTable.warnings.join('\n')).toContain('No animal, breeding, or care rows');
  });
});
