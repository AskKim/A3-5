/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: rebuilds the two T1 repro files and prints how many animals the importer keeps.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Rebuilds the two shelved T1 repro files (`out/import-audit-duplicate-tag-herd.csv` and
 * `out/import-audit-keeper-csv-awkward.csv`) and prints the counts the importer gives for each, so a
 * fixing run can compare before and after without the audit chat's folder.
 *
 * Run: npx tsx out/import-audit-repro.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import { exportAnimalsCsv } from '../src/domain/csvExport';
import { UniversalPedigreeImporter } from '../src/domain/importers/universalPedigreeImporter';
import { makeAnimal, makeEmptySnapshot, makeSettings } from '../src/domain/__tests__/testFixtures';

const outDir = path.join(process.cwd(), 'out');

function run(label: string, fileName: string, csv: string): void {
  const preview = UniversalPedigreeImporter.parse(
    [{ fileName, bytes: new TextEncoder().encode(csv) }],
    makeEmptySnapshot(),
    { fallbackSpeciesName: 'Rabbit' }
  );
  console.log(`${label} — ${preview.animals.length} animal(s), warnings ${JSON.stringify(preview.warnings)}`);
  for (const animal of preview.animals) {
    console.log(`  kept: ${JSON.stringify(animal.name)} / ${JSON.stringify(animal.tattoo)} / ${JSON.stringify(animal.notes)}`);
  }
}

const duplicateTagHerd = [
  'Name,Tattoo_ID,Notes',
  'Comet,C-9,"kept in barn A, gentle"',
  'Cobalt,C-9,kept in barn B',
].join('\r\n');
fs.writeFileSync(path.join(outDir, 'import-audit-duplicate-tag-herd.csv'), duplicateTagHerd);

const keeperHerd = [
  makeAnimal('keeper-1', { name: 'Daisy', tattoo: 'D-1', sex: 'Female', notes: 'line one' }),
  makeAnimal('keeper-2', { name: 'Comet', tattoo: 'C-9', sex: 'Male', notes: 'line two, with comma' }),
  makeAnimal('keeper-3', { name: 'Clover', tattoo: 'SAME-1', sex: 'Female', notes: 'first SAME-1 animal' }),
  makeAnimal('keeper-4', { name: 'Copper', tattoo: 'SAME-1', sex: 'Male', notes: 'second SAME-1 animal' }),
  makeAnimal('keeper-5', { name: 'Fern 🌿', tattoo: 'F-2', sex: 'Female' }),
  makeAnimal('keeper-6', { name: 'Ghost', tattoo: 'G-7', sex: 'Male' }),
];
const keeperCsv = exportAnimalsCsv(keeperHerd, [], makeSettings(), undefined, []);
fs.writeFileSync(path.join(outDir, 'import-audit-keeper-csv-awkward.csv'), keeperCsv);

console.log(`built 6-animal keeper export of ${keeperHerd.length} animal(s)`);
run('SHELF import-audit-duplicate-tag-herd.csv — 2 rows with tag C-9', 'import-audit-duplicate-tag-herd.csv', duplicateTagHerd);
run('SHELF import-audit-keeper-csv-awkward.csv — the app export of 6 animals', 'import-audit-keeper-csv-awkward.csv', keeperCsv);
