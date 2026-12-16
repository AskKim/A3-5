/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: MESSY-1. Two untagged animals with the same name are two animals, not one.
 * The exact fixture docs/fixtures/import-samples/messy-2026-12-16/same-name-no-tag.csv goes through
 * the real reader; both Echo rows must arrive and the app must warn that the name was shared with no
 * tag. Rows that share a real ear tag stay as they were: two different names on one tag stay two
 * animals with the shared-tag warning.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Regression for MESSY-1 in docs/agent/findings/MESSY_DATA_2026-12-16.md. `resolveOrInsertAnimal`
 * used to merge a second untagged row that matched an earlier row by name alone; a name is not an
 * identity, so the second row gets its own id and an `untaggedNameCollisions` warning. Rows that
 * share a real tag keep the existing `tagCollisions` path and both animals.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { UniversalPedigreeImporter } from '../importers/universalPedigreeImporter';
import { makeEmptySnapshot } from './testFixtures';

const fixturePath = path.join(
  process.cwd(),
  'docs/fixtures/import-samples/messy-2026-12-16/same-name-no-tag.csv'
);

function parseCsv(fileName: string, csv: string) {
  return UniversalPedigreeImporter.parse(
    [{ fileName, bytes: new TextEncoder().encode(csv) }],
    makeEmptySnapshot(),
    { fallbackSpeciesName: 'Rabbit' }
  );
}

describe('MESSY-1 untagged same-name rows', () => {
  it('MESSY-1 two untagged animals with the same name both arrive', () => {
    const csv = fs.readFileSync(fixturePath, 'utf8');
    const preview = parseCsv('same-name-no-tag.csv', csv);

    expect(preview.animals).toHaveLength(2);
    expect(preview.animals.map((animal) => animal.name)).toEqual(['Echo', 'Echo']);
    expect(new Set(preview.animals.map((animal) => animal.id)).size).toBe(2);
    expect(preview.animals.map((animal) => animal.notes).sort()).toEqual([
      'First invented Echo with no tag',
      'Second invented Echo with no tag',
    ]);
    expect(preview.warnings).toContain(
      'Two rows shared the name Echo with no ear tag, so both were kept.'
    );
  });

  it('MESSY-1 keeps the shared-tag rule: two names on one tag stay two animals with the tag warning', () => {
    const csv = ['Name,Tattoo,Sex', 'Dup One,DUP-7,Doe', 'Dup Two,DUP-7,Buck'].join('\n');
    const preview = parseCsv('herd.csv', csv);

    expect(preview.animals).toHaveLength(2);
    expect(preview.animals.map((animal) => animal.name).sort()).toEqual(['Dup One', 'Dup Two']);
    expect(preview.warnings).toContain(
      'Two animals have the ear tag DUP-7, so both were kept — check which one you meant.'
    );
  });
});
