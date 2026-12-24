/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { describe, expect, it } from 'vitest';
import {
  formatPedigreeWeight,
  formatWeightArbaLbsOzDot,
} from '../models';
import {
  buildBlankPedigreePdfBytes,
  buildBreedingCertificatePdfBytes,
  buildHtmlDocumentPdfBytes,
  buildPedigreePdfBytes,
  buildPetBirthCertificatePdfBytes,
  PdfDocumentError,
  fitPedigreeCellLines,
  layoutPedigreeCellBlock,
  pedigreeCellNameLineLimit,
  type PedigreeCellLine,
} from '../pdfExporter';
import {
  exportWorkspaceBackupJson,
  generateFormalPedigreeHtml,
  parseWorkspaceBackupJson,
} from '../syncAndExports';
import { makeAnimal, makeEmptySnapshot, makeSettings, makeSpeciesProfile } from './testFixtures';

function bytesToLatin1(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    out += String.fromCharCode(bytes[i]);
  }
  return out;
}

describe('ARBA lbs.oz dot notation, pedigree orientation/logo, and offline PDF export', () => {
  it('formats weights in ARBA lbs.oz dot notation (e.g., 10.04) and handles ounce rollover', () => {
    // 10 lb 4 oz = 164 oz = 4649.32 g
    expect(formatWeightArbaLbsOzDot(Math.round(164 * 28.349523125))).toBe('10.04');
    // 4 lb 12 oz = 76 oz
    expect(formatWeightArbaLbsOzDot(Math.round(76 * 28.349523125))).toBe('4.12');
    // 0 lb 8 oz = 8 oz
    expect(formatWeightArbaLbsOzDot(Math.round(8 * 28.349523125))).toBe('0.08');
    // Rollover edge: 5 lb 15.9 oz -> rounds to 6.00
    expect(formatWeightArbaLbsOzDot(Math.round((5 * 16 + 15.9) * 28.349523125))).toBe('6.00');
    expect(formatWeightArbaLbsOzDot(0)).toBe('Unweighed');

    expect(formatPedigreeWeight(Math.round(164 * 28.349523125), 'lbs_oz', false)).toBe('10 lb 4 oz');
    expect(formatPedigreeWeight(Math.round(164 * 28.349523125), 'kg', true)).toBe('10.04');
  });

  it('supports Landscape/Portrait orientation, breeder logo, and lbs.oz notation in generateFormalPedigreeHtml', () => {
    const profiles = [makeSpeciesProfile('Rabbit')];
    const sire = makeAnimal('s1', {
      name: 'Copper King',
      tattoo: 'CK1',
      sex: 'Male',
      weightGrams: Math.round(164 * 28.349523125), // 10.04
    });
    const dam = makeAnimal('d1', {
      name: 'Ruby Queen',
      tattoo: 'RQ2',
      sex: 'Female',
      weightGrams: Math.round(172 * 28.349523125), // 10.12
    });
    const kit = makeAnimal('k1', {
      name: 'Clover',
      tattoo: 'CL9',
      sex: 'Female',
      sireId: 's1',
      damId: 'd1',
      weightGrams: Math.round(76 * 28.349523125), // 4.12
    });
    const logoUrl = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
    const settings = makeSettings({ breederLogoDataUrl: logoUrl });

    const portraitHtml = generateFormalPedigreeHtml(
      kit,
      [kit, sire, dam],
      profiles,
      settings,
      4,
      undefined,
      {
        orientation: 'portrait',
        showWeights: true,
        arbaLbsOzDotNotation: true,
        showBreederLogo: true,
      }
    );

    expect(portraitHtml).toContain('@page { size: letter portrait;');
    expect(portraitHtml).toContain('max-width: 8.5in;');
    expect(portraitHtml).toContain(`class="workspace-logo" src="${logoUrl}"`);
    expect(portraitHtml).toContain('4.12');
    expect(portraitHtml).toContain('10.04');
    expect(portraitHtml).toContain('10.12');

    // Can disable logo & use SVG-rejected safety
    const hiddenLogoHtml = generateFormalPedigreeHtml(
      kit,
      [kit, sire, dam],
      profiles,
      settings,
      3,
      undefined,
      {
        orientation: 'landscape',
        showBreederLogo: false,
        breederLogoDataUrl: 'data:image/svg+xml,<svg/>',
      }
    );
    expect(hiddenLogoHtml).toContain('@page { size: letter landscape;');
    expect(hiddenLogoHtml).not.toContain('class="workspace-logo"');
  });

  it('builds a valid offline PDF 1.4 binary with exact xref offsets, Portrait/Landscape MediaBox, and JPEG XObjects', () => {
    const profiles = [makeSpeciesProfile('Rabbit')];
    const sire = makeAnimal('s1', {
      name: 'Copper King',
      tattoo: 'CK1',
      sex: 'Male',
      weightGrams: Math.round(164 * 28.349523125),
      registrationNumber: 'ARBA-1234',
    });
    const dam = makeAnimal('d1', {
      name: 'Ruby Queen',
      tattoo: 'RQ2',
      sex: 'Female',
      weightGrams: Math.round(172 * 28.349523125),
    });
    const kit = makeAnimal('k1', {
      name: 'Clover (Special)',
      tattoo: 'CL\\9',
      sex: 'Female',
      sireId: 's1',
      damId: 'd1',
      weightGrams: Math.round(76 * 28.349523125),
      genotypeRaw: 'A_ B_ C_ D_ ee',
    });
    const settings = makeSettings();
    const fakeJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0xff, 0xd9]);

    const landscapePdf = buildPedigreePdfBytes({
      subject: kit,
      allAnimals: [kit, sire, dam],
      speciesProfiles: profiles,
      settings,
      generations: 3,
      printOptions: {
        orientation: 'landscape',
        showWeights: true,
        arbaLbsOzDotNotation: true,
        showGenotypes: true,
        showBreederFooter: true,
        breederContactLine: 'https://meadowbrook.example',
        showBreederLogo: true,
      },
      breederLogoJpeg: { bytes: fakeJpeg, width: 120, height: 60 },
      subjectPhotoJpeg: { bytes: fakeJpeg, width: 200, height: 200 },
    });

    const landscapeText = bytesToLatin1(landscapePdf);
    expect(landscapeText.startsWith('%PDF-1.4')).toBe(true);
    expect(landscapeText.trimEnd().endsWith('%%EOF')).toBe(true);
    expect(landscapeText).toContain('/MediaBox [0 0 792 612]');
    expect(landscapeText).toContain('/ImLogo');
    expect(landscapeText).toContain('/ImPhoto');
    expect(landscapeText).toContain('/Filter /DCTDecode');
    expect(landscapeText).toContain('Clover \\(Special\\)');
    expect(landscapeText).toContain('CL\\\\9');
    expect(landscapeText).toContain('4.12');
    expect(landscapeText).toContain('10.04');
    expect(landscapeText).toContain('https://meadowbrook.example');

    // Verify startxref offset points directly to 'xref'
    const startXrefMatch = landscapeText.match(/startxref\n(\d+)\n%%EOF/);
    expect(startXrefMatch).toBeTruthy();
    const xrefPos = Number(startXrefMatch![1]);
    expect(landscapeText.slice(xrefPos, xrefPos + 4)).toBe('xref');

    // Verify every xref object offset points to `<id> 0 obj`
    const xrefBody = landscapeText.slice(xrefPos).split('trailer')[0];
    const entryMatches = Array.from(xrefBody.matchAll(/(\d{10}) 00000 n /g));
    expect(entryMatches.length).toBeGreaterThanOrEqual(7);
    entryMatches.forEach((m, idx) => {
      const objOffset = Number(m[1]);
      expect(landscapeText.slice(objOffset, objOffset + 12)).toMatch(
        new RegExp(`^${idx + 1} 0 obj\\n`)
      );
    });

    // Portrait 6-generation check
    const portraitPdf = buildPedigreePdfBytes({
      subject: kit,
      allAnimals: [kit, sire, dam],
      speciesProfiles: profiles,
      settings,
      generations: 6,
      printOptions: {
        orientation: 'portrait',
        showWeights: false,
        showGenotypes: false,
        showBreederFooter: false,
      },
    });
    const portraitText = bytesToLatin1(portraitPdf);
    expect(portraitText).toContain('/MediaBox [0 0 612 792]');
    expect(portraitText).not.toContain('Breeder Signature:');
  });

  it('round-trips WorkspaceSettings.breederLogoDataUrl safely through JSON backup export & parse', () => {
    const logoUrl = 'data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=';
    const snap = makeEmptySnapshot({
      settings: makeSettings({ breederLogoDataUrl: logoUrl }),
    });
    const json = exportWorkspaceBackupJson(snap);
    const parsed = parseWorkspaceBackupJson(json, makeSettings());
    expect(parsed.settings.breederLogoDataUrl).toBe(logoUrl);

    // Rejects unsafe SVG data URLs during backup parse
    const tampered = JSON.parse(json);
    tampered.settings.breederLogoDataUrl = 'data:image/svg+xml,<svg onload=alert(1)/>';
    // Drop the seal so this behaves like an older, unsealed file: parsing still
    // proceeds (with one plain warning) and sanitizes the unsafe value.
    delete tampered._backupByteLength;
    delete tampered._backupSha256;
    const parsedTampered = parseWorkspaceBackupJson(JSON.stringify(tampered), makeSettings());
    expect(parsedTampered.settings.breederLogoDataUrl).toBeUndefined();
  });

  it('builds valid multi-page PDF 1.4 binaries for 7-gen (2 pages) and 8-gen (4 pages) pedigrees with custom print presets', () => {
    const profiles = [makeSpeciesProfile('Rabbit')];
    const settings = makeSettings({ workspaceName: 'Multi-Sheet Rabbitry' });

    const g8 = makeAnimal('g8-pdf', { sex: 'Male', name: 'G8 Patriarch', tattoo: 'P8' });
    const g7 = makeAnimal('g7-pdf', { sex: 'Male', name: 'G7 Sire', sireId: 'g8-pdf' });
    const g6 = makeAnimal('g6-pdf', { sex: 'Male', name: 'G6 Sire', sireId: 'g7-pdf' });
    const g5 = makeAnimal('g5-pdf', { sex: 'Male', name: 'G5 Sire', sireId: 'g6-pdf' });
    const g4 = makeAnimal('g4-pdf', { sex: 'Male', name: 'G4 Sire', sireId: 'g5-pdf' });
    const g3 = makeAnimal('g3-pdf', { sex: 'Male', name: 'G3 Sire', sireId: 'g4-pdf' });
    const g2 = makeAnimal('g2-pdf', { sex: 'Male', name: 'G2 Grandsire', sireId: 'g3-pdf' });
    const g1 = makeAnimal('g1-pdf', { sex: 'Male', name: 'G1 Sire', sireId: 'g2-pdf' });
    const subject = makeAnimal('subj-pdf8', {
      sex: 'Female',
      name: 'Sheeted Prospect',
      tattoo: 'SP8',
      sireId: 'g1-pdf',
    });
    const allAnimals = [g8, g7, g6, g5, g4, g3, g2, g1, subject];

    const verifyValidPdfXref = (pdfText: string, expectedPages: number) => {
      expect(pdfText.startsWith('%PDF-1.4')).toBe(true);
      expect(pdfText.trimEnd().endsWith('%%EOF')).toBe(true);
      expect(pdfText).toContain(`/Count ${expectedPages}`);
      const startXrefMatch = pdfText.match(/startxref\n(\d+)\n%%EOF/);
      expect(startXrefMatch).toBeTruthy();
      const xrefPos = Number(startXrefMatch![1]);
      expect(pdfText.slice(xrefPos, xrefPos + 4)).toBe('xref');
      const xrefBody = pdfText.slice(xrefPos).split('trailer')[0];
      const entryMatches = Array.from(xrefBody.matchAll(/(\d{10}) 00000 n /g));
      entryMatches.forEach((m, idx) => {
        const objOffset = Number(m[1]);
        expect(pdfText.slice(objOffset, objOffset + 12)).toMatch(
          new RegExp(`^${idx + 1} 0 obj\\n`)
        );
      });
    };

    const pdf7 = buildPedigreePdfBytes({
      subject,
      allAnimals,
      speciesProfiles: profiles,
      settings,
      generations: 7,
      printOptions: {
        orientation: 'landscape',
        colorPreset: 'royal_navy',
        borderStyle: 'double_frame',
        layoutPreset: 'show_certificate',
      },
    });
    const pdf7Text = bytesToLatin1(pdf7);
    verifyValidPdfXref(pdf7Text, 2);
    expect(pdf7Text).toContain('Sheet 1 of 2');
    expect(pdf7Text).toContain('Sheet 2 of 2');
    expect(pdf7Text).toContain('Page 1/2');
    expect(pdf7Text).toContain('Page 2/2');

    const pdf8 = buildPedigreePdfBytes({
      subject,
      allAnimals,
      speciesProfiles: profiles,
      settings,
      generations: 8,
      printOptions: {
        orientation: 'landscape',
        colorPreset: 'monochrome_ink',
        borderStyle: 'minimal_lines',
        layoutPreset: 'compact_ledger',
      },
    });
    const pdf8Text = bytesToLatin1(pdf8);
    verifyValidPdfXref(pdf8Text, 4);
    expect(pdf8Text).toContain('Sheet 1 of 4');
    expect(pdf8Text).toContain('Sheet 4 of 4');
    expect(pdf8Text).toContain('G8 Patriarch');
  });

  it('keeps the deepest ancestor cell inside its border and prints Reg, GC and Legs once', () => {
    const profiles = [makeSpeciesProfile('Rabbit')];
    const settings = makeSettings();
    const gs1 = makeAnimal('lng-g1', { name: 'Ironwood Champion', sex: 'Male', tattoo: 'IC-1' });
    const gd1 = makeAnimal('lng-g2', { name: 'Cloverdale Duchess', sex: 'Female', tattoo: 'CD-2' });
    const gs2 = makeAnimal('lng-g3', { name: 'Timberline Sterling', sex: 'Male', tattoo: 'TS-3' });
    // The bottom-right Gen-3 slot: the longest name and the full meta chain on a 3-generation sheet.
    const gd2 = makeAnimal('lng-g4', {
      name: 'Briarwood Meadowlark Sovereign of Willow Creek Rabbitry',
      sex: 'Female',
      tattoo: 'BMS-7788',
      variety: 'Chestnut Agouti',
      registrationNumber: 'ARBA-GC-7788',
      grandChampionNumber: 'GC-901',
      legsCount: 3,
      weightGrams: Math.round(10 * 16 * 28.349523125),
    });
    const sire = makeAnimal('lng-s', { name: 'Atlas', sex: 'Male', sireId: gs1.id, damId: gd1.id });
    const dam = makeAnimal('lng-d', { name: 'Fern', sex: 'Female', sireId: gs2.id, damId: gd2.id });
    const kit = makeAnimal('lng-k', { name: 'Juniper', sex: 'Female', sireId: sire.id, damId: dam.id });

    const pdfText = bytesToLatin1(
      buildPedigreePdfBytes({
        subject: kit,
        allAnimals: [kit, sire, dam, gs1, gd1, gs2, gd2],
        speciesProfiles: profiles,
        settings,
        generations: 3,
        printOptions: { orientation: 'landscape' },
      })
    );

    expect(pdfText).toContain('Reg: ARBA-GC-7788');
    expect(pdfText).toContain('GC-901');
    expect(pdfText).not.toContain('GC #GC-');
    expect(pdfText).toContain('3 legs');
  });

  it('drops the lowest-priority ancestor fact first and never lets the block cross the border', () => {
    const line = (text: string): PedigreeCellLine => ({
      text,
      font: 'F1',
      size: 6,
      rgb: [0, 0, 0],
    });
    const groups = [
      [line('NAME')],
      [line('ID')],
      [line('DOB')],
      [line('REG')],
      [line('WOOL')],
      [line('GENO')],
      [line('CARRIER')],
    ];

    // 30 pt holds four lines: Reg # survives, and only the tail below it is dropped.
    expect(fitPedigreeCellLines(groups, 30, 7).map((entry) => entry.text)).toEqual([
      'NAME',
      'ID',
      'DOB',
      'REG',
    ]);

    for (const cellH of [6, 9, 14.5, 21, 28, 36, 44, 50, 80]) {
      const block = layoutPedigreeCellBlock(groups, cellH, 8.5, 7, 100);
      expect(block.startY).toBeGreaterThanOrEqual(100);
      expect(block.lastBaselineY).toBeGreaterThanOrEqual(block.startY);
      expect(block.lastBaselineY).toBeLessThanOrEqual(100 + cellH - 1 + 1e-9);
    }

    // A short cell keeps one name line; a tall one may wrap to two.
    expect(pedigreeCellNameLineLimit(20, 7)).toBe(1);
    expect(pedigreeCellNameLineLimit(38, 7)).toBe(2);
    expect(pedigreeCellNameLineLimit(38, 14)).toBe(1);
  });

  it('prints a stored Grand Champion number once on the HTML sheet and the PDF subject box', () => {
    const profiles = [makeSpeciesProfile('Rabbit')];
    const settings = makeSettings();
    const subject = makeAnimal('gc-once', {
      name: 'Amber',
      sex: 'Female',
      tattoo: 'AM1',
      grandChampionNumber: 'GC-4421',
      legsCount: 2,
    });

    const html = generateFormalPedigreeHtml(subject, [subject], profiles, settings, 3);
    expect(html).not.toContain('GC #GC-');
    expect(html).not.toContain('GC #:</strong> GC-');
    expect(html).toContain('GC-4421');
    expect(html).not.toContain('GC #4421');

    const pdfText = bytesToLatin1(
      buildPedigreePdfBytes({
        subject,
        allAnimals: [subject],
        speciesProfiles: profiles,
        settings,
        generations: 3,
      })
    );
    expect(pdfText).not.toContain('GC #: GC-');
    expect(pdfText).toContain('GC-4421');
    expect(pdfText).not.toContain('GC #4421');
  });

  it('prints an HTML document as selectable vector text and paginates a long one', () => {
    const html = `<html><head><style>body { color: red; }</style></head><body>
      <div class="frame"><h1>Official Breeding Certificate</h1>
      <div><strong>Reg # / GC #:</strong> REG-778 &middot; GC-12</div>
      <div>Breeder Signature: ____________</div></div></body></html>`;
    const pdfText = bytesToLatin1(
      buildHtmlDocumentPdfBytes({
        htmlContent: html,
        pageOrientation: 'portrait',
        title: 'Breeding Certificate — Aster × Briar',
      })
    );

    expect(pdfText.startsWith('%PDF-1.4')).toBe(true);
    expect(pdfText).toContain('/MediaBox [0 0 612 792]');
    expect(pdfText).toContain('Official Breeding Certificate');
    // &middot; prints as · (WinAnsi 0xB7, octal 267) instead of the old "|" stand-in.
    expect(pdfText).toContain('Reg # / GC #: REG-778 \\267 GC-12');
    expect(pdfText).toContain('Breeder Signature: ____________');
    // The em dash (0x97, octal 227) and the multiplication sign (0xD7, octal 327) print as themselves.
    expect(pdfText).toContain('Breeding Certificate \\227 Aster \\327 Briar');
    expect(pdfText).not.toContain('color: red');
    expect(pdfText).toContain('/Count 1');

    const longHtml = `<html><body>${Array.from(
      { length: 160 },
      (_, i) =>
        `<p>Line ${i + 1}: the quick brown fox jumps over the lazy dog and keeps running to the next page.</p>`
    ).join('')}</body></html>`;
    const longText = bytesToLatin1(buildHtmlDocumentPdfBytes({ htmlContent: longHtml }));
    const pageCount = Number((longText.match(/\/Count (\d+)/) || [])[1]);
    expect(pageCount).toBeGreaterThan(1);
    expect(longText).toContain(`Page 1 of ${pageCount}`);
    expect(longText).toContain(`Page ${pageCount} of ${pageCount}`);
  });

  it('throws a typed error for empty or textless HTML instead of writing an empty file', () => {
    expect(() => buildHtmlDocumentPdfBytes({ htmlContent: '   ' })).toThrow(PdfDocumentError);

    let thrown: unknown;
    try {
      buildHtmlDocumentPdfBytes({ htmlContent: '<html><head><style>a { color: red; }</style></head></html>' });
    } catch (error) {
      thrown = error;
    }
    expect(thrown instanceof PdfDocumentError).toBe(true);
    expect((thrown as PdfDocumentError).code).toBe('no-readable-text');
  });

  it('prints a six-generation tree on two sheets so no ancestor name is cut', () => {
    const profiles = [makeSpeciesProfile('Rabbit')];
    const settings = makeSettings({ workspaceName: 'Six Gen', defaultGenerations: 6 });
    const animals: ReturnType<typeof makeAnimal>[] = [];
    const nameFor = (gen: number, idx: number) =>
      gen === 6 && idx === 0
        ? 'Whispering Pines Meadowlark Grandsire of the Seventh Hour'
        : `Gen ${gen} Animal ${idx + 1}`;
    const build = (gen: number, idx: number): string => {
      const id = gen === 0 ? 'six-subject' : `six-g${gen}-${idx + 1}`;
      const animal = makeAnimal(id, {
        name: nameFor(gen, idx),
        sex: idx % 2 === 0 ? 'Male' : 'Female',
        sireId: gen < 6 ? `six-g${gen + 1}-${idx * 2 + 1}` : '',
        damId: gen < 6 ? `six-g${gen + 1}-${idx * 2 + 2}` : '',
      });
      animals.push(animal);
      if (gen < 6) {
        build(gen + 1, idx * 2);
        build(gen + 1, idx * 2 + 1);
      }
      return id;
    };
    build(0, 0);
    const subject = animals[0];

    const pdfText = bytesToLatin1(
      buildPedigreePdfBytes({
        subject,
        allAnimals: animals,
        speciesProfiles: profiles,
        settings,
        generations: 6,
        printOptions: { orientation: 'landscape', showBreederFooter: true },
      })
    );

    expect(pdfText).toContain('/Count 2');
    expect(pdfText).toContain('Sheet 1 of 2');
    expect(pdfText).toContain('Sheet 2 of 2');
    // PRINT-SHEET-HEADER-1: both sheets carry the same full subject header block.
    expect(pdfText.match(/Name: Gen 0 Animal 1/g)).toHaveLength(2);
    expect(pdfText.match(/ID: SIX-SUBJECT/g)).toHaveLength(2);
    expect(pdfText).not.toContain('Tattoo/ID');
    expect(pdfText.match(/Breed & Variety:/g)).toHaveLength(2);
    expect(pdfText.match(/DOB:/g)).toHaveLength(2);
    expect(pdfText.match(/Weight:/g)).toHaveLength(2);
    // The two-page warning sits in the header, before the sheet label.
    expect(pdfText).toContain('This pedigree is 2 pages. You need both pages.');
    expect(pdfText).toContain('the other half of this pedigree.');
    expect(pdfText.indexOf('This pedigree is 2 pages. You need both pages.')).toBeLessThan(
      pdfText.indexOf('Sheet 1 of 2')
    );
    expect(pdfText).not.toContain('...');
    // The long name wraps onto a second line, so every word is present rather than one string.
    for (const word of 'Whispering Pines Meadowlark Grandsire of the Seventh Hour'.split(' ')) {
      expect(pdfText).toContain(word);
    }
    expect(pdfText).toContain('Breeder Signature:');
    // 126 ancestors, each printed once across the two sheets.
    const ancestorNames = animals.slice(1).map((a) => a.name);
    expect(ancestorNames).toHaveLength(126);
    expect(
      ancestorNames.every(
        (name) =>
          pdfText.includes(name) ||
          name.split(' ').every((word) => pdfText.includes(word))
      )
    ).toBe(true);
  });

  it('keeps a one-sheet pedigree free of any two-page warning', () => {
    const profiles = [makeSpeciesProfile('Rabbit')];
    const settings = makeSettings({ workspaceName: 'Three Gen', defaultGenerations: 3 });
    const sire = makeAnimal('three-sire', { name: 'Three Sire', sex: 'Male' });
    const dam = makeAnimal('three-dam', { name: 'Three Dam', sex: 'Female' });
    const subject = makeAnimal('three-subject', {
      name: 'Three Subject',
      sex: 'Female',
      sireId: sire.id,
      damId: dam.id,
    });
    const pdfText = bytesToLatin1(
      buildPedigreePdfBytes({
        subject,
        allAnimals: [subject, sire, dam],
        speciesProfiles: profiles,
        settings,
        generations: 3,
        printOptions: { orientation: 'landscape' },
      })
    );
    expect(pdfText).toContain('/Count 1');
    expect(pdfText).not.toContain('This pedigree is');
    expect(pdfText).not.toContain('You need both pages');
    expect(pdfText).not.toContain('the other half of this pedigree');
    expect(pdfText).not.toContain('Page 1/1');
    expect(pdfText.match(/Name: Three Subject/g)).toHaveLength(1);
  });

  it('prints the breeding certificate as the two-box certificate, not a flat list of labels', () => {
    const profiles = [makeSpeciesProfile('Rabbit')];
    const settings = makeSettings({ workspaceName: 'Edge Accents', breederName: 'Les Trois Collines' });
    const sire = makeAnimal('cert-sire', {
      name: 'Sébastien O’Cuivré du Clos',
      tattoo: 'ACC-S1',
      sex: 'Male',
      registrationNumber: 'LTC-2024-11',
      breederName: 'Les Trois Collines',
      ownerName: 'Les Trois Collines',
    });
    const dam = makeAnimal('cert-dam', {
      name: 'Élodie d’Orléans',
      tattoo: 'ACC-D1',
      sex: 'Female',
      registrationNumber: 'LTC-2024-12',
      breederName: 'Les Trois Collines',
      ownerName: 'Les Trois Collines',
    });
    const breeding = {
      id: 'cert-breeding',
      species: 'Rabbit',
      sireId: sire.id,
      damId: dam.id,
      sireName: sire.name,
      damName: dam.name,
      bredDateIso: '2026-09-01',
      expectedDueDateIso: '2026-10-02',
      actualBirthDateIso: '2026-10-01',
      projectedCoiPercent: 0,
      liveCount: 2,
      stillbornCount: 0,
      fosteredCount: 0,
      weanedCount: 0,
      offspringCreated: true,
      status: 'Born' as const,
      notes: '',
      createdAt: '2026-09-01T00:00:00.000Z',
      updatedAt: '2026-10-01T00:00:00.000Z',
    };

    const pdfText = bytesToLatin1(
      buildBreedingCertificatePdfBytes({
        breeding,
        sire,
        dam,
        speciesProfile: profiles[0],
        settings,
      })
    );

    expect(pdfText.startsWith('%PDF-1.4')).toBe(true);
    expect(pdfText).toContain('/MediaBox [0 0 612 792]');
    expect(pdfText).toContain('/Count 1');
    expect(pdfText).toContain('Breeding Certificate');
    expect(pdfText).not.toContain('Official Breeding Certificate');
    expect(pdfText).toContain('EXPECTED KINDLING');
    expect(pdfText).not.toContain('EXPECTED DUE DATE');
    expect(pdfText).toContain('SIRE');
    expect(pdfText).toContain('BUCK');
    expect(pdfText).toContain('DAM');
    expect(pdfText).toContain('DOE');
    // WinAnsi bytes as octal escapes: é = \351, É = \311, ’ = \222. The accents survive to the page.
    expect(pdfText).toContain('S\\351bastien O\\222Cuivr\\351 du Clos');
    expect(pdfText).toContain('\\311lodie d\\222Orl\\351ans');
    expect(pdfText).toContain('/Encoding /WinAnsiEncoding');
    expect(pdfText).toContain('SERVICE / BRED DATE');
    expect(pdfText).toContain('WEAN TARGET');
    expect(pdfText).toContain('None / On-Site Pairing');
    expect(pdfText).toContain('I hereby certify');
    expect(pdfText).toContain('Stud Owner Signature');
    expect(pdfText).toContain('Issued ');
    // The old HTML reflow printed one label per line; the card keeps the role and the name apart.
    expect(pdfText).not.toContain('Sire (Buck)\n');
    // Nine facts in a three-by-three grid: no value is cut, even the widest outcome line.
    expect(pdfText).not.toContain('...');
    expect(pdfText).toContain('2 Live');
    expect(pdfText).toContain('Weaned');
    expect(pdfText).toContain('Kindled');

    // A 68-character registered name prints in full inside the dam box, not as an ellipsis.
    const longDam = { ...dam, name: 'Bramblewood’s Étoile de la Nuit du Grand Chêne aux Trois Collines' };
    const longText = bytesToLatin1(
      buildBreedingCertificatePdfBytes({
        breeding: { ...breeding, damName: longDam.name },
        sire,
        dam: longDam,
        speciesProfile: profiles[0],
        settings,
      })
    );
    expect(longText).not.toContain('...');
    for (const word of 'Bramblewood\\222s \\311toile de la Nuit du Grand Ch\\352ne aux Trois Collines'.split(' ')) {
      expect(longText).toContain(word);
    }
  });

  it('prints the pet Birth Certificate as the two-box keepsake, not a flat list of labels', () => {
    const profiles = [makeSpeciesProfile('Rabbit')];
    const settings = makeSettings({ workspaceName: 'Edge Accents', breederName: 'Les Trois Collines' });
    const sire = makeAnimal('birth-sire', { name: 'Sébastien O’Cuivré du Clos', sex: 'Male' });
    const dam = makeAnimal('birth-dam', { name: 'Élodie d’Orléans', sex: 'Female' });
    const kit = makeAnimal('birth-kit', {
      name: 'Łukasz Żółć',
      sex: 'Female',
      breed: 'Mini Rex',
      variety: 'Broken Castor',
      tattoo: 'ACC-K1',
      sireId: sire.id,
      damId: dam.id,
      birthDateIso: '2026-10-01',
      weightGrams: 1500,
      buyerName: 'Kim & Iwona',
    });

    const pdfText = bytesToLatin1(
      buildPetBirthCertificatePdfBytes({
        animal: kit,
        allAnimals: [kit, sire, dam],
        speciesProfiles: profiles,
        settings,
        options: {
          companionFamilyName: 'Iwona Nowak',
          keepsakeMessage: 'A very good year — enjoy it.',
        },
      })
    );

    expect(pdfText.startsWith('%PDF-1.4')).toBe(true);
    // A landscape Letter keepsake sheet, one page, like the preview.
    expect(pdfText).toContain('/MediaBox [0 0 792 612]');
    expect(pdfText).toContain('/Count 1');
    expect(pdfText).toContain('Certificate of Birth');
    expect(pdfText).toContain('COMPANION LIVESTOCK KEEPSAKE');
    // PDF literals escape the brackets: `FATHER \(BUCK\)`.
    expect(pdfText).toContain('FATHER \\(BUCK\\)');
    expect(pdfText).toContain('MOTHER \\(DOE\\)');
    expect(pdfText).toContain('Companion Birth Record Issued');
    expect(pdfText).toContain('BIRTH DATE');
    expect(pdfText).toContain('RECORDED WEIGHT');
    expect(pdfText).toContain('/Encoding /WinAnsiEncoding');
    // Accents print true; the folded Polish letters print as the plain letter with no mark.
    expect(pdfText).toContain('S\\351bastien O\\222Cuivr\\351 du Clos');
    expect(pdfText).toContain('\\311lodie d\\222Orl\\351ans');
    // `Ł`, `ż` and `ć` fold to a plain letter while `ó` keeps its accent: Z\363lc. The name wraps,
    // so each part is checked separately.
    expect(pdfText).toContain('Lukasz');
    expect(pdfText).toContain('Z\\363lc');
    expect(pdfText).not.toContain('?');
    expect(pdfText).toContain('Welcomed Home By: Iwona Nowak');
  });

  it('builds a valid offline PDF 1.4 binary for blank write-in pedigree templates', () => {
    const settings = makeSettings({
      workspaceName: 'Meadowbrook Rabbitry',
      breederName: 'Kim Breeder',
      breederAddress: '100 Workspace Ln',
      breederLocation: 'Anytown, ST',
      breederZip: '00000',
    });
    const rabbitProfile = makeSpeciesProfile('Rabbit');

    const pdfWithHeader = buildBlankPedigreePdfBytes({
      settings,
      speciesProfile: rabbitProfile,
      options: {
        generations: 5,
        includeFarmHeader: true,
        orientation: 'landscape',
      },
    });
    const textWithHeader = bytesToLatin1(pdfWithHeader);
    expect(textWithHeader.startsWith('%PDF-1.4')).toBe(true);
    expect(textWithHeader.trimEnd().endsWith('%%EOF')).toBe(true);
    expect(textWithHeader).toContain('Meadowbrook Rabbitry');
    expect(textWithHeader).toContain('5th Gen');
    expect(textWithHeader).toContain('100 Workspace Ln');

    const pdfWithoutHeader = buildBlankPedigreePdfBytes({
      settings,
      speciesProfile: rabbitProfile,
      options: {
        generations: 3,
        includeFarmHeader: false,
        orientation: 'portrait',
      },
    });
    const textWithoutHeader = bytesToLatin1(pdfWithoutHeader);
    expect(textWithoutHeader.startsWith('%PDF-1.4')).toBe(true);
    expect(textWithoutHeader).toContain('/MediaBox [0 0 612 792]');
    expect(textWithoutHeader).toContain('3-Generation Blank Pedigree Form');
    expect(textWithoutHeader).not.toContain('Meadowbrook Rabbitry');
  });
});

describe('blank write-in footer spacing', () => {
  const settings = makeSettings({
    workspaceName: 'Meadowbrook Rabbitry',
    breederName: 'Kim Breeder',
    breederAddress: '100 Workspace Ln',
    breederLocation: 'Anytown, ST',
    breederZip: '00000',
    breederPhone: '555-0100',
  });
  const profile = makeSpeciesProfile('Rabbit');
  const contact = '100 Workspace Ln, Anytown, ST 00000';

  /** Reads every text baseline the builder draws, as a distance from the top of the page. */
  function textBaselines(pdf: string): { pageHeight: number; rows: Array<{ text: string; yTop: number }> } {
    const mediaBox = pdf.match(/\/MediaBox \[0 0 (\d+) (\d+)\]/);
    if (!mediaBox) throw new Error('blank PDF has no MediaBox');
    const pageHeight = Number(mediaBox[2]);
    const rows: Array<{ text: string; yTop: number }> = [];
    const draw = /1 0 0 1 ([\d.]+) ([\d.]+) Tm \(([^)\\]*)\) Tj/g;
    let match: RegExpExecArray | null;
    while ((match = draw.exec(pdf)) !== null) {
      rows.push({ text: match[3], yTop: pageHeight - Number(match[2]) });
    }
    return { pageHeight, rows };
  }

  it('keeps every blank write-in footer line 10 pt apart and inside the bottom margin at 3, 4, 5 and 6', () => {
    for (const orientation of ['portrait', 'landscape'] as const) {
      for (const generations of [3, 4, 5, 6] as const) {
        const label = `${orientation} ${generations}gen`;
        const pdf = bytesToLatin1(
          buildBlankPedigreePdfBytes({
            settings,
            speciesProfile: profile,
            options: {
              generations,
              includeFarmHeader: true,
              orientation,
              breederContactLine: contact,
            },
          })
        );
        const { pageHeight, rows } = textBaselines(pdf);
        const clauseRows = rows.filter((row) => row.text.includes('I hereby certify'));
        const signatureRows = rows.filter((row) => row.text.includes('Breeder Signature'));
        const contactRows = rows.filter((row) => row.text === contact);

        expect(clauseRows, `${label} certify sentence`).toHaveLength(1);
        expect(signatureRows, `${label} signature line`).toHaveLength(1);
        expect(contactRows.length, `${label} contact line`).toBeGreaterThan(0);

        // The contact line prints in the header too, so the footer copy is the last one drawn.
        // The signature may share the certify sentence's line, so count distinct lines only.
        const lines: number[] = [];
        for (const yTop of [
          contactRows[contactRows.length - 1].yTop,
          clauseRows[0].yTop,
          signatureRows[0].yTop,
        ].sort((a, b) => a - b)) {
          if (lines.length === 0 || yTop - lines[lines.length - 1] > 0.5) lines.push(yTop);
        }

        const baselines = lines;
        for (let i = 1; i < baselines.length; i++) {
          expect(baselines[i] - baselines[i - 1], `${label} footer gap`).toBeGreaterThanOrEqual(10);
        }

        const margin = generations >= 5 ? 24 : orientation === 'portrait' ? 28 : 30;
        for (const baseline of baselines) {
          expect(baseline, `${label} footer inside the bottom margin`).toBeLessThanOrEqual(
            pageHeight - margin
          );
        }
      }
    }
  });
});

describe('populated pedigree footer spacing', () => {
  const settings = makeSettings({
    workspaceName: 'Meadowbrook Rabbitry',
    breederName: 'Kim Breeder',
    breederAddress: '100 Workspace Ln',
    breederLocation: 'Anytown, ST',
    breederZip: '00000',
    breederPhone: '555-0100',
  });
  const profiles = [makeSpeciesProfile('Rabbit')];
  const contact = '100 Workspace Ln, Anytown, ST 00000';
  const sire = makeAnimal('s1', { name: 'Copper King', sex: 'Male', genotypeRaw: 'A_ B_ C_' });
  const dam = makeAnimal('d1', { name: 'Ruby Queen', sex: 'Female', genotypeRaw: 'A_ b_ C_' });
  const kit = makeAnimal('k1', {
    name: 'Clover',
    sex: 'Female',
    sireId: 's1',
    damId: 'd1',
    genotypeRaw: 'A_ B_ C_ D_ E_',
  });

  it('keeps every populated pedigree footer line 10 pt apart and inside the bottom margin at 3, 4, 5 and 6', () => {
    for (const orientation of ['portrait', 'landscape'] as const) {
      for (const generations of [3, 4, 5, 6] as const) {
        const label = `${orientation} ${generations}gen`;
        const pdf = bytesToLatin1(
          buildPedigreePdfBytes({
            subject: kit,
            allAnimals: [kit, sire, dam],
            speciesProfiles: profiles,
            settings,
            generations,
            printOptions: {
              orientation,
              showGenotypes: true,
              showBreederFooter: true,
              breederContactLine: contact,
            },
          })
        );
        const mediaBox = pdf.match(/\/MediaBox \[0 0 (\d+) (\d+)\]/);
        if (!mediaBox) throw new Error('pedigree PDF has no MediaBox');
        const pageHeight = Number(mediaBox[2]);
        const rows: Array<{ text: string; yTop: number }> = [];
        const draw = /1 0 0 1 ([\d.]+) ([\d.]+) Tm \(([^)\\]*)\) Tj/g;
        let match: RegExpExecArray | null;
        while ((match = draw.exec(pdf)) !== null) {
          rows.push({ text: match[3], yTop: pageHeight - Number(match[2]) });
        }

        const clauseIndex = rows.findIndex((row) => row.text.includes('I hereby certify'));
        const clauseRow = rows[clauseIndex];
        const signatureRow = rows.find((row) => row.text.includes('Breeder Signature'));
        const contactRow = rows
          .slice(0, clauseIndex)
          .reverse()
          .find((row) => row.text === contact);

        expect(clauseRow, `${label} certify sentence`).toBeTruthy();
        expect(signatureRow, `${label} signature line`).toBeTruthy();
        expect(contactRow, `${label} contact line`).toBeTruthy();

        // The signature may share the certify sentence's line, so count distinct lines only.
        const baselines: number[] = [];
        for (const yTop of [contactRow!.yTop, clauseRow.yTop, signatureRow!.yTop].sort(
          (a, b) => a - b
        )) {
          if (baselines.length === 0 || yTop - baselines[baselines.length - 1] > 0.5) {
            baselines.push(yTop);
          }
        }

        for (let i = 1; i < baselines.length; i++) {
          expect(baselines[i] - baselines[i - 1], `${label} footer gap`).toBeGreaterThanOrEqual(10);
        }

        const margin = generations >= 5 ? 24 : orientation === 'portrait' ? 28 : 32;
        for (const baseline of baselines) {
          expect(baseline, `${label} footer inside the bottom margin`).toBeLessThanOrEqual(
            pageHeight - margin
          );
        }
      }
    }
  });
});

