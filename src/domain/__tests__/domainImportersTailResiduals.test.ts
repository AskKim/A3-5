/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Domain importer tail residuals — the scanned-pedigree reader's fallback ladder.
 *
 * `parsePedigreeOcrResult` has three ways to fill its fifteen slots: the 2D word-box tree, the line
 * heuristic, and the empty manual sheet. The tree needs at least four words and three fragments, and
 * only wins when it does at least as well as the heuristic; a thin or blank scan must therefore fall
 * back, not fail. The confidence figure a scan reports is clamped, and a non-finite one falls back to
 * the 75 the review queue trusts. `buildPlatformImportPreviewFromOcrDrafts` then has to turn those
 * drafts into a real preview, including a species the workspace has never seen.
 *
 * The 2D leg runs on a three-column chart fixture built here in the test: one banner line above the
 * tree, then three columns of ancestor boxes whose x positions are the pedigree generations. It is
 * the shape a scanned printed chart produces, and it is what the word-box reader exists for — a plain
 * line reading of the same page only finds the banner.
 */

import { describe, expect, it } from 'vitest';
import {
  buildPlatformImportPreviewFromOcrDrafts,
  parsePedigreeOcrResult,
} from '../importers/pedigreeOcrLayoutAndPreview';
import { UniversalPedigreeImporter } from '../importers/csvPedigreeImporter';
import { EvansPedigreeImporter } from '../importers/evansPedigreeImporter';
import { HerdBossImporter } from '../importers/herdBossImporter';
import { makeAnimal, makeEmptySnapshot } from './testFixtures';
import { buildFullPredefinedSampleSnapshot } from '../sampleData';

const scan = (rawText: string, extra: Record<string, unknown> = {}) =>
  parsePedigreeOcrResult({ sourceFileName: 'bella-pedigree-scan.jpg', rawText, ...extra });

describe('parsePedigreeOcrResult fallback ladder', () => {
  it('opens an empty manual sheet when the scan holds no text', () => {
    const result = scan('   \n  ');

    expect(result.layoutMode).toBe('manual_empty');
    expect(result.populatedSlotCount).toBe(0);
    expect(result.slots).toHaveLength(15);
    expect(result.slots.every((slot) => slot.name === '')).toBe(true);
    expect(result.warnings).toHaveLength(1);
    expect(result.warnings[0]).toContain('No pedigree entries could be parsed automatically');
  });

  it('reads a thin scan with the line heuristic and warns that it is partial', () => {
    const result = scan('Name: Bella\nBreed: New Zealand Red');

    expect(result.layoutMode).toBe('line_heuristic');
    expect(result.populatedSlotCount).toBe(1);
    expect(result.warnings[0]).toContain('Only partial pedigree text was recognized');
    expect(result.detectedBreed).toBe('New Zealand Red');
    // The breed a scan names once is carried down to every other included slot.
    for (const slot of result.slots) {
      if (slot.included && slot.name) expect(slot.breed).toBe('New Zealand Red');
    }
  });

  it('keeps the line heuristic when the word boxes are too few for the 2D tree', () => {
    const result = scan('Name: Bella', {
      words: [
        { text: 'Bella', x0: 10, y0: 10, x1: 90, y1: 30 },
        { text: 'Cedar', x0: 10, y0: 40, x1: 90, y1: 60 },
        { text: 'Willow', x0: 10, y0: 70, x1: 90, y1: 90 },
      ],
    });

    expect(result.layoutMode).toBe('line_heuristic');
    expect(result.populatedSlotCount).toBe(1);
    expect(result.slots.find((slot) => slot.slotKey === 'subject')?.name).toBe('Bella');
  });

  it('clamps the reported scan confidence and falls back to 75 when it is not a number', () => {
    const subjectConfidence = (confidence?: number) =>
      scan('Name: Bella', confidence === undefined ? {} : { confidence }).slots.find(
        (slot) => slot.slotKey === 'subject'
      )?.confidence;

    expect(subjectConfidence()).toBe(75);
    expect(subjectConfidence(-10)).toBe(0);
    expect(subjectConfidence(250)).toBe(100);
    expect(subjectConfidence(Number.NaN)).toBe(75);
    expect(subjectConfidence(63.7)).toBe(64);
  });
});

describe('parsePedigreeOcrResult 2D word-box chart', () => {
  /** One OCR word box: `width` wide, 30 high, at (x, y). */
  const box = (text: string, x: number, y: number) => ({
    text,
    x0: x,
    y0: y,
    x1: x + 260,
    y1: y + 30,
  });

  /** A banner line, then three columns of ancestor boxes — generations one, two and three. */
  const chartBoxes = () => [
    box('Name: Bella', 60, 60),
    box('Sire: Cedar', 100, 200),
    box('Dam: Willow', 100, 600),
    box('Oak', 400, 200),
    box('Fern', 400, 340),
    box('Ash', 400, 480),
    box('Pine', 400, 620),
    box('Birch', 700, 200),
    box('Hazel', 700, 300),
    box('Rowan', 700, 400),
    box('Maple', 700, 500),
    box('Ivy', 700, 600),
    box('Juniper', 700, 700),
  ];

  const chartOptions = { words: chartBoxes(), imageWidth: 1000, imageHeight: 800 };

  it('reads a three-column chart from the boxes, not from the one line of text', () => {
    const fromLineOnly = scan('Name: Bella');
    const fromChart = scan('Name: Bella', chartOptions);

    expect(fromLineOnly.layoutMode).toBe('line_heuristic');
    expect(fromLineOnly.populatedSlotCount).toBe(1);

    expect(fromChart.layoutMode).toBe('bounding_box_tree');
    expect(fromChart.populatedSlotCount).toBeGreaterThan(fromLineOnly.populatedSlotCount);
    expect(fromChart.populatedSlotCount).toBe(9);
  });

  it('puts the banner animal in the subject slot and never in an ancestor slot', () => {
    const result = scan('Name: Bella', chartOptions);
    const included = result.slots.filter((slot) => slot.included);

    expect(included[0].slotKey).toBe('subject');
    expect(included[0].name).toBe('Bella');
    expect(included.filter((slot) => slot.slotKey !== 'subject' && slot.name === 'Bella')).toEqual(
      []
    );
    // Column one is the parents' generation, so its lower box is the dam.
    expect(included.find((slot) => slot.slotKey === 'dam')?.name).toBe('Willow');
  });

  it('leaves a single-column list of boxes to the line heuristic', () => {
    const oneColumn = scan('Name: Bella', {
      words: [
        box('Name: Bella', 60, 60),
        box('Sire: Cedar', 60, 200),
        box('Dam: Willow', 60, 330),
        box('Pgs: Oak', 60, 460),
        box('Pgd: Fern', 60, 590),
      ],
      imageWidth: 1000,
      imageHeight: 800,
    });

    // The boxes carry no column spread, so the tree reader declines and the line text decides.
    expect(oneColumn.layoutMode).toBe('line_heuristic');
    expect(oneColumn.slots.find((slot) => slot.slotKey === 'subject')?.name).toBe('Bella');
  });
});

describe('universal table importer guards', () => {
  const csv = (text: string) => ({ fileName: 'herd.csv', bytes: new TextEncoder().encode(text) });
  const importCsv = (
    text: string,
    snapshot: ReturnType<typeof makeEmptySnapshot> = makeEmptySnapshot()
  ) => UniversalPedigreeImporter.parse([csv(text)], snapshot, { fallbackSpeciesName: 'Rabbit' });
  const workspaceWithBella = () => ({
    ...makeEmptySnapshot(),
    animals: [makeAnimal('a1', { name: 'Bella', tattoo: 'B12', breed: 'New Zealand' })],
  });

  it('keeps every row of a table with no name column, under its tag', () => {
    const preview = importCsv('Tattoo,Weight\nB12,2.4\nC7,1.9\n');

    // The table is recognised and only the columns it has are claimed, so no row is dropped.
    expect(preview.diagnostics).toHaveLength(1);
    expect(preview.diagnostics[0].matchedColumns).toEqual(['Tattoo', 'Weight']);
    expect(preview.animals.map((animal) => animal.name)).toEqual(['B12', 'C7']);
    // The rows are kept, but not silently: the keeper is told the names are tags before merging.
    expect(preview.warnings).toEqual([
      'No name column was found in herd.csv. Each animal from that table is named after its tag (tattoo or registration number); check the review list before merging.',
    ]);
  });

  it('takes the name from the table when it has a name column', () => {
    const preview = importCsv('Name,Tattoo,Breed\nBella,B12,New Zealand\n');

    expect(preview.animals[0].name).toBe('Bella');
    expect(preview.warnings).toEqual([]);
  });

  it('collapses two identical rows into one animal instead of importing a duplicate', () => {
    const preview = importCsv('Name,Tattoo,Breed\nBella,B12,New Zealand\nBella,B12,New Zealand\n');

    expect(preview.animals).toHaveLength(1);
    expect(preview.animals[0].name).toBe('Bella');
  });

  it('matches a row to the workspace animal with that tag instead of adding a copy', () => {
    const preview = importCsv('Name,Tattoo,Breed\nBella,B12,New Zealand\n', workspaceWithBella());

    expect(preview.animals).toHaveLength(1);
    expect(preview.animals[0].id).toBe('a1');
    expect(preview.matchedExistingAnimalsCount).toBe(1);
    expect(preview.conflicts).toEqual([]);
  });

  it('flags a contradicting field on the matched animal instead of merging it silently', () => {
    const preview = importCsv('Name,Tattoo,Breed\nBella,B12,Holland Lop\n', workspaceWithBella());

    expect(preview.conflicts).toHaveLength(1);
    expect(preview.conflicts[0].animalId).toBe('a1');
    expect(preview.conflicts[0].contradictions.map((item) => item.field)).toEqual(['breed']);
  });
});

describe('Evans chart refusals', () => {
  const page = (name: string, text: string) => ({
    fileName: name,
    bytes: new TextEncoder().encode(text),
  });
  const evans = (name: string, text: string) =>
    EvansPedigreeImporter.parse([page(name, text)], makeEmptySnapshot(), { fallbackSpeciesName: 'Rabbit' });

  it('refuses a login page instead of importing an animal called "Sign in"', () => {
    const preview = evans('chart.htm', '<html><body><h1>Sign in</h1><form><input name="u"></form></body></html>');

    expect(preview.animals).toEqual([]);
    expect(preview.warnings).toEqual([
      'Could not locate an animal or pedigree table inside "chart.htm". Verify it is an exported pedigree HTML page rather than a login/redirect page.',
    ]);
  });

  it('refuses an HTML page whose chart table is empty', () => {
    const preview = evans('chart.htm', '<html><body><table><tr><td></td></tr></table></body></html>');

    expect(preview.animals).toEqual([]);
    expect(preview.warnings[0]).toContain('Could not locate an animal or pedigree table inside "chart.htm"');
  });

  it('refuses a spreadsheet and names the formats it does read', () => {
    const preview = evans('herd.csv', 'Name,Tattoo\nBella,B12\n');

    expect(preview.animals).toEqual([]);
    expect(preview.warnings).toEqual([
      'Skipped "herd.csv": the Evans importer reads .HTM/.HTML pedigree charts only.',
    ]);
  });

  it('refuses an empty file without naming a page it never read', () => {
    const preview = evans('blank.htm', '   ');

    expect(preview.animals).toEqual([]);
    expect(preview.warnings).toEqual(['Skipped empty file "blank.htm".']);
  });

  it('still takes the subject from a pedigree page that lists no ancestors', () => {
    const preview = evans(
      'chart.htm',
      '<html><body><h2>Pedigree - Copper (CP-1)</h2><p>No ancestors listed.</p></body></html>'
    );

    expect(preview.animals).toHaveLength(1);
    expect(preview.animals[0].name).toBe('Pedigree - Copper');
    expect(preview.animals[0].tattoo).toBe('CP-1');
    expect(preview.warnings).toEqual([]);
  });
});

describe('HerdBoss claimed-image re-entry', () => {
  const enc = (text: string): Uint8Array => new TextEncoder().encode(text);
  /** A 1x1 PNG made in the test: nothing ships, and the reader only checks the extension. */
  const PNG = new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
    0x89, 0x00, 0x00, 0x00, 0x0a, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00,
    0x05, 0x00, 0x05, 0x0d, 0x0d, 0x2d, 0x0d, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae,
    0x42, 0x60, 0x82,
  ]);
  const HERD = 'ID,Species,Name,Tag,Sex\n1,Rabbit,Alpha Doe,PD1,Doe\n2,Rabbit,Beta Buck,TP2,Buck\n';
  const herd = (files: Array<{ fileName: string; bytes: Uint8Array }>) =>
    HerdBossImporter.parse(files, makeEmptySnapshot(), { fallbackSpeciesName: 'Rabbit' });

  it('gives a photo named twice to the first animal only, and counts it missing for the second', () => {
    const preview = herd([
      { fileName: 'animals.csv', bytes: enc(HERD) },
      { fileName: 'photos.csv', bytes: enc('AnimalID,FileName\n1,front.jpg\n2,front.jpg\n') },
      { fileName: 'export/photos/front.jpg', bytes: PNG },
    ]);
    const [alpha, beta] = preview.animals.map((animal) => animal.id);

    expect(preview.stagedPhotos).toHaveLength(1);
    expect(preview.stagedPhotos[0].animalId).toBe(alpha);
    expect(preview.stagedPhotos[0].entryPath).toBe('export/photos/front.jpg');
    // The second animal is told the file was not found rather than shown the first animal's picture.
    expect(preview.missingPhotoZipRefsCount).toBe(1);
    expect(preview.stagedPhotos.some((photo) => photo.animalId === beta)).toBe(false);
  });

  it('keeps one photo when the same file arrives twice for the same animal', () => {
    const preview = herd([
      { fileName: 'animals.csv', bytes: enc(HERD) },
      { fileName: 'photos.csv', bytes: enc('AnimalID,FileName\n1,front.jpg\n1,front.jpg\n') },
      { fileName: 'export/photos/1/front.jpg', bytes: PNG },
    ]);

    expect(preview.stagedPhotos).toHaveLength(1);
    expect(preview.missingPhotoZipRefsCount).toBe(0);
    expect(preview.animalsWithMultipleImagesCount).toBe(0);
  });

  it('keeps one photo when a manifest row and an inline column name the same file', () => {
    const preview = herd([
      {
        fileName: 'animals.csv',
        bytes: enc('ID,Species,Name,Tag,Sex,Photo\n1,Rabbit,Alpha Doe,PD1,Doe,front.jpg\n'),
      },
      { fileName: 'photos.csv', bytes: enc('AnimalID,FileName\n1,front.jpg\n') },
      { fileName: 'export/photos/1/front.jpg', bytes: PNG },
    ]);

    expect(preview.stagedPhotos).toHaveLength(1);
    expect(preview.missingPhotoZipRefsCount).toBe(0);
  });

  it('does not hand a claimed photo to the animal whose folder names it', () => {
    const preview = herd([
      { fileName: 'animals.csv', bytes: enc(HERD) },
      { fileName: 'photos.csv', bytes: enc('AnimalID,FileName\n1,exports/TP2/front.jpg\n') },
      { fileName: 'exports/TP2/front.jpg', bytes: PNG },
    ]);
    const [alpha, beta] = preview.animals.map((animal) => animal.id);

    expect(preview.stagedPhotos).toHaveLength(1);
    expect(preview.stagedPhotos[0].animalId).toBe(alpha);
    expect(preview.stagedPhotos.some((photo) => photo.animalId === beta)).toBe(false);
    // The folder scan must not turn a claimed file into a second copy or a deferred attachment.
    expect(preview.deferredMediaCount).toBe(0);
    expect(preview.missingPhotoZipRefsCount).toBe(0);
  });
});

describe('buildPlatformImportPreviewFromOcrDrafts', () => {
  const parsed = scan('Name: Bella\nBreed: New Zealand Red\nTattoo: B12');

  it('turns reviewed drafts into one preview animal with its tattoo and breed', () => {
    const preview = buildPlatformImportPreviewFromOcrDrafts({
      slots: parsed.slots,
      speciesName: 'Rabbit',
      sourceFileName: 'bella-pedigree-scan.jpg',
      existingSnapshot: buildFullPredefinedSampleSnapshot(),
    });

    expect(preview.animals).toHaveLength(1);
    expect(preview.animals[0].name).toBe('Bella');
    expect(preview.animals[0].tattoo).toBe('B12');
    expect(preview.animals[0].breed).toBe('New Zealand Red');
    expect(preview.animals[0].species).toBe('Rabbit');
    expect(preview.warnings).toEqual([]);
    expect(preview.speciesDetected).toEqual(['Rabbit']);
    expect(preview.schemaDiagnosticReport).toContain('Offline Pedigree OCR Scan');
    expect(preview.schemaDiagnosticReport).toContain('bella-pedigree-scan.jpg');
    expect(preview.newSpeciesProfiles).toEqual([]);
  });

  it('creates the species profile when the scan names a species the workspace lacks', () => {
    const preview = buildPlatformImportPreviewFromOcrDrafts({
      slots: parsed.slots,
      speciesName: 'Quokka',
      sourceFileName: 'bella-pedigree-scan.jpg',
      existingSnapshot: buildFullPredefinedSampleSnapshot(),
    });

    expect(preview.newSpeciesProfiles.map((profile) => profile.name)).toEqual(['Quokka']);
    expect(preview.animals).toHaveLength(1);
    expect(preview.animals[0].species).toBe('Quokka');
    expect(preview.speciesDetected).toContain('Quokka');
  });
});
