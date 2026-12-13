/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: rebuilds every `out/import-audit-*` repro file and prints what the shipped
 * importers make of each, so a fixing run can compare before and after without the audit chat's
 * folder. The audit chat's own files are not reachable from another chat, so they are rebuilt here.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Rebuilds the two T1 files (`out/import-audit-duplicate-tag-herd.csv`,
 * `out/import-audit-keeper-csv-awkward.csv`) and the T2–T5 files:
 *   T2 `out/import-audit-long-name-backup.zip` — one animal whose name is 195 characters.
 *   T3 `out/import-audit-truncated-chart.htm` — a 7-animal Evans chart cut to 60% of its bytes.
 *   T4 `out/import-audit-bad-dates.csv` — `2025-02-30`, a date cut at `2023-01`, and `04/01/2024`.
 *   T5 `out/import-audit-csv-with-photo.zip` — one CSV row and `photos/IMG_2043_C-9.jpg`.
 *   T6 `out/import-audit-evans-no-name.htm` — the 7-animal chart whose subject cell lost its Name line.
 *   T8 `out/import-audit-no-name-or-tag.csv` — only Colour, Age and Notes.
 *
 * Run: npx tsx out/import-audit-repro.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import { strToU8, zipSync } from 'fflate';
import { buildCompleteBackupZipArchive, parseBackupArchiveInput } from '../src/domain/backupArchive';
import { exportAnimalsCsv } from '../src/domain/csvExport';
import { EvansPedigreeImporter } from '../src/domain/importers/evansPedigreeImporter';
import { UniversalPedigreeImporter } from '../src/domain/importers/universalPedigreeImporter';
import { makeAnimal, makeEmptySnapshot, makeSettings } from '../src/domain/__tests__/testFixtures';

const outDir = path.join(process.cwd(), 'out');
const encoder = new TextEncoder();

function run(label: string, fileName: string, csv: string): void {
  const preview = UniversalPedigreeImporter.parse(
    [{ fileName, bytes: encoder.encode(csv) }],
    makeEmptySnapshot(),
    { fallbackSpeciesName: 'Rabbit' }
  );
  console.log(`${label} — ${preview.animals.length} animal(s), warnings ${JSON.stringify(preview.warnings)}`);
  for (const animal of preview.animals) {
    console.log(`  kept: ${JSON.stringify(animal.name)} / ${JSON.stringify(animal.tattoo)} / ${JSON.stringify(animal.notes)}`);
  }
}

// ---- T1: a tag that arrives twice -------------------------------------------------------------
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

// ---- T2: a name the restore cuts ----------------------------------------------------------------
const LONG_NAME = `${'Copper Creek Ruby Rose '.repeat(10).slice(0, 193)}🌿`;
const longNameBackup = buildCompleteBackupZipArchive(
  makeEmptySnapshot({ animals: [makeAnimal('ani-long', { name: LONG_NAME, tattoo: 'C-9' })] })
).bytes;
fs.writeFileSync(path.join(outDir, 'import-audit-long-name-backup.zip'), longNameBackup);
const restored = parseBackupArchiveInput(longNameBackup, 'import-audit-long-name-backup.zip', makeSettings());
const restoredName = restored.kind === 'full_snapshot' ? restored.snapshot.animals[0]?.name ?? '' : '';
console.log(
  `SHELF import-audit-long-name-backup.zip — name stored ${LONG_NAME.length} chars, restored ${restoredName.length} chars, ` +
    `same ${restoredName === LONG_NAME}, warnings ${JSON.stringify(restored.kind === 'full_snapshot' ? restored.readWarnings : [])}`
);

// ---- T3: a chart cut short ---------------------------------------------------------------------
const SEVEN_ANIMAL_CHART = `<!DOCTYPE html PUBLIC "-//W3C//DTD HTML 4.01 Transitional//EN">
<html>
<head>
<meta http-equiv="Content-Type" content="text/html; charset=windows-1252">
<title>Pedigree - Copper (CP-1)</title>
</head>
<body bgcolor="#FFFFFF">
<div align="center"><b>Evans Software Pedigree</b></div>
<div>Name: Copper</div>
<div>Ear Tag: CP-1</div>
<div>Breed &amp; Variety: New Zealand, Broken Red</div>
<div>Sex: Doe</div>
<div>DOB: 03/15/2024</div>
<table border="1" cellspacing="0" cellpadding="2">
<tr>
<td rowspan="4" valign="top">Name: Copper<br>Ear Tag: CP-1<br>Sex: Doe<br>DOB: 03/15/2024</td>
<td rowspan="2" valign="top">Name: Oak King<br>Ear Tag: OK-01</td>
<td valign="top">Name: Senior Sire<br>Ear Tag: SS-01</td>
</tr>
<tr><td valign="top">Name: Senior Dam<br>Ear Tag: SD-01</td></tr>
<tr>
<td rowspan="2" valign="top">Name: Valley Queen<br>Ear Tag: VQ-02</td>
<td valign="top">Name: Maternal Grandsire<br>Ear Tag: MS-01</td>
</tr>
<tr><td valign="top">Name: Maternal Granddam<br>Ear Tag: MD-01</td></tr>
</table>
</body>
</html>`;
const wholeChartBytes = encoder.encode(SEVEN_ANIMAL_CHART);
const truncatedChartBytes = wholeChartBytes.slice(0, Math.floor(wholeChartBytes.length * 0.6));
fs.writeFileSync(path.join(outDir, 'import-audit-truncated-chart.htm'), truncatedChartBytes);
const chartPreview = EvansPedigreeImporter.parse(
  [{ fileName: 'import-audit-truncated-chart.htm', bytes: truncatedChartBytes }],
  makeEmptySnapshot(),
  { fallbackSpeciesName: 'Rabbit' }
);
const chartSubject = chartPreview.animals[0];
console.log(
  `SHELF import-audit-truncated-chart.htm — ${wholeChartBytes.length} bytes cut to ${truncatedChartBytes.length}, ` +
    `${chartPreview.animals.length} animal(s), sire ${JSON.stringify(chartSubject?.sireId ?? '')}, ` +
    `dam ${JSON.stringify(chartSubject?.damId ?? '')}, warnings ${JSON.stringify(chartPreview.warnings)}`
);

// ---- T6: a subject cell that copies a field heading ------------------------------------------
const NO_NAME_CHART = SEVEN_ANIMAL_CHART.replace(
  '<td rowspan="4" valign="top">Name: Copper<br>Ear Tag: CP-1<br>Sex: Doe<br>DOB: 03/15/2024</td>',
  '<td rowspan="4" valign="top">Ear Tag: CP-1<br>Sex: Doe<br>DOB: 03/15/2024</td>'
);
fs.writeFileSync(path.join(outDir, 'import-audit-evans-no-name.htm'), NO_NAME_CHART);
const noNamePreview = EvansPedigreeImporter.parse(
  [{ fileName: 'import-audit-evans-no-name.htm', bytes: encoder.encode(NO_NAME_CHART) }],
  makeEmptySnapshot(),
  { fallbackSpeciesName: 'Rabbit' }
);
const noNameSubject = noNamePreview.animals[0];
console.log(
  `SHELF import-audit-evans-no-name.htm — ${noNamePreview.animals.length} animal(s): first ` +
    `name ${JSON.stringify(noNameSubject?.name)} tag ${JSON.stringify(noNameSubject?.tattoo)}, ` +
    `warnings ${JSON.stringify(noNamePreview.warnings)}`
);

// ---- T4: birth dates the reader cannot take as written -----------------------------------------
const badDatesCsv = [
  'Name,Tattoo,Birth Date',
  'Comet,C-9,2025-02-30',
  'Cobalt,C-10,2023-01',
  'Fern,F-2,04/01/2024',
].join('\r\n');
fs.writeFileSync(path.join(outDir, 'import-audit-bad-dates.csv'), badDatesCsv);
const badDatesPreview = UniversalPedigreeImporter.parse(
  [{ fileName: 'import-audit-bad-dates.csv', bytes: encoder.encode(badDatesCsv) }],
  makeEmptySnapshot(),
  { fallbackSpeciesName: 'Rabbit' }
);
console.log(
  `SHELF import-audit-bad-dates.csv — ${badDatesPreview.animals.length} animal(s): ` +
    badDatesPreview.animals.map((a) => `${a.tattoo}=${JSON.stringify(a.birthDateIso)}`).join(' ') +
    `, warnings ${JSON.stringify(badDatesPreview.warnings)}`
);

// ---- T8: a table with neither a name nor a tag column -------------------------------------------
const noNameOrTagCsv = ['Colour,Age,Notes', 'Blue,2 years,gentle', 'Red,1 year,shy'].join('\r\n');
fs.writeFileSync(path.join(outDir, 'import-audit-no-name-or-tag.csv'), noNameOrTagCsv);
const noNameOrTagPreview = UniversalPedigreeImporter.parse(
  [{ fileName: 'import-audit-no-name-or-tag.csv', bytes: encoder.encode(noNameOrTagCsv) }],
  makeEmptySnapshot(),
  { fallbackSpeciesName: 'Rabbit' }
);
console.log(
  `SHELF import-audit-no-name-or-tag.csv — ${noNameOrTagPreview.animals.length} animal(s), ` +
    `warnings ${JSON.stringify(noNameOrTagPreview.warnings)}`
);

// ---- T5: a photo inside the CSV's ZIP ----------------------------------------------------------
const JPEG_BYTES = Uint8Array.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01,
  0x00, 0x01, 0x00, 0x00, 0xff, 0xd9,
]);
const photoZip = zipSync({
  'herd.csv': strToU8(['Name,Tattoo', 'Comet,C-9'].join('\r\n')),
  'photos/IMG_2043_C-9.jpg': JPEG_BYTES,
});
fs.writeFileSync(path.join(outDir, 'import-audit-csv-with-photo.zip'), photoZip);
const photoPreview = UniversalPedigreeImporter.parse(
  [{ fileName: 'import-audit-csv-with-photo.zip', bytes: photoZip }],
  makeEmptySnapshot(),
  { fallbackSpeciesName: 'Rabbit' }
);
console.log(
  `SHELF import-audit-csv-with-photo.zip — ${photoPreview.animals.length} animal(s), ` +
    `${photoPreview.stagedPhotos.length} staged photo(s), ${photoPreview.deferredMediaCount} deferred, ` +
    `warnings ${JSON.stringify(photoPreview.warnings)}`
);
