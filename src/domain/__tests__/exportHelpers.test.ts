/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Grouped export helpers: handover pack, exporter labels matching files, print page box and PDF
 * document assembly.
 */

import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import type { WorkspaceSnapshot } from '../models';
import { buildHandoverPackFiles, buildHandoverPackZip, HANDOVER_README } from '../handoverPack';
import { exporterButtonText, labelProblems } from '../exporters/exporterLabels';
import { BUILTIN_NON_NATIVE_EXPORTERS, runExternalExporter } from '../exporters/registry';
import { buildFullPredefinedSampleSnapshot } from '../sampleData';
import {
  computePrintFitScale,
  computePrintPageBox,
  MIN_READABLE_BLANK_PRINT_SCALE,
} from '../printPageBox';
import { generateBlankPedigreeHtml } from '../syncExportBuilders';
import { assemblePdfDocument } from '../pdf/pdfDocument';
import { encodeAsciiBytes } from '../pdf/pdfPrimitives';
import { makeSettings, makeSpeciesProfile } from './testFixtures';

describe('handover pack', () => {
  const snapshot = {
    animals: [
      { id: 'a1', name: 'Doe', species: 'Rabbit', sex: 'Female', tattoo: 'R1' },
      { id: 'a2', name: 'Buck', species: 'Rabbit', sex: 'Male', tattoo: 'R2' },
    ],
    breedings: [
      {
        id: 'b1',
        species: 'Rabbit',
        damId: 'a1',
        sireId: 'a2',
        damName: 'Doe',
        sireName: 'Buck',
        bredDateIso: '2026-01-01',
        status: 'Born',
        liveCount: 3,
        stillbornCount: 0,
      },
    ],
    speciesProfiles: [{ name: 'Rabbit' }],
    settings: { workspaceName: 'Test Barn' },
  } as unknown as WorkspaceSnapshot;

  it('holds the herd CSV, the kindling CSV and a README in one zip', () => {
    const { bytes, animalCount, litterCount } = buildHandoverPackZip(snapshot);
    const entries = unzipSync(bytes);

    expect(Object.keys(entries).sort()).toEqual(['README.txt', 'herd.csv', 'kindling.csv']);
    expect(strFromU8(entries['herd.csv'])).toContain('Species');
    expect(strFromU8(entries['kindling.csv'])).toContain('Bred_Date');
    expect(animalCount).toBe(2);
    expect(litterCount).toBe(1);
  });

  it('names each file and its columns in the README', () => {
    const files = buildHandoverPackFiles(snapshot);

    expect(files['README.txt']).toBe(HANDOVER_README);
    expect(HANDOVER_README).toContain('herd.csv');
    expect(HANDOVER_README).toContain('kindling.csv');
    expect(HANDOVER_README).toContain('Live_Born');
    expect(HANDOVER_README).toContain('A spreadsheet is not a backup');
  });
});

describe('an exporter card names the file its exporter makes, once', () => {
  const snapshot = buildFullPredefinedSampleSnapshot();
  const rabbit = snapshot.animals.find((animal) => animal.species === 'Rabbit') ?? snapshot.animals[0];

  /** The file each exporter made on the sample herd, by exporter id. */
  const produced = new Map<string, string>();
  for (const exporter of BUILTIN_NON_NATIVE_EXPORTERS) {
    const artifact = runExternalExporter(exporter.id, {
      snapshot,
      speciesName: 'Rabbit',
      animalId: rabbit.id,
      generations: 5,
      appBaseUrl: 'https://example.org/Pedigree/',
    });
    produced.set(exporter.id, artifact.filename);
  }

  it('runs every exporter and records the file it made', () => {
    expect(produced.size).toBe(BUILTIN_NON_NATIVE_EXPORTERS.length);
    for (const filename of produced.values()) {
      expect(filename.length).toBeGreaterThan(0);
    }
  });

  it('keeps every card heading, badge and button in step with that file', () => {
    const problems: string[] = [];
    for (const exporter of BUILTIN_NON_NATIVE_EXPORTERS) {
      const filename = produced.get(exporter.id) ?? '';
      for (const problem of labelProblems(exporter.name, exporter.formatExtension, filename)) {
        problems.push(`${exporter.id}: ${problem}`);
      }
    }
    expect(problems).toEqual([]);
  });

  it('renders one extension in the button, and it is the file’s own', () => {
    for (const exporter of BUILTIN_NON_NATIVE_EXPORTERS) {
      const filename = produced.get(exporter.id) ?? '';
      const button = exporterButtonText(exporter.name, exporter.formatExtension, 'Rabbit ');
      const shown = button.match(/\.[A-Za-z0-9]+\b/g) ?? [];
      expect(shown).toEqual([exporter.formatExtension]);
      expect(filename.toLowerCase().endsWith(exporter.formatExtension.toLowerCase())).toBe(true);
    }
  });

  it('names no format the exporter cannot make', () => {
    const formal = BUILTIN_NON_NATIVE_EXPORTERS.find((exporter) => exporter.id === 'formal-pedigree-htm');
    expect(formal).toBeDefined();
    const problems = labelProblems(
      formal!.name,
      formal!.formatExtension,
      produced.get('formal-pedigree-htm') ?? ''
    );
    expect(problems.join(' ')).not.toMatch(/PDF/);
  });
});

describe('print page box in CSS pixels', () => {
  it('matches the page and margin the blank stylesheet prints', () => {
    // Letter landscape, 12mm margin: 1056x816 px page minus 45.35 px a side.
    const landscape = computePrintPageBox('landscape', 12);
    expect(landscape.widthPx).toBeCloseTo(965.29, 2);
    expect(landscape.heightPx).toBeCloseTo(725.29, 2);
    // Letter portrait, 10mm margin.
    const portrait = computePrintPageBox('portrait', 10);
    expect(portrait.widthPx).toBeCloseTo(740.41, 2);
    expect(portrait.heightPx).toBeCloseTo(980.41, 2);
    // Compact depths use 8mm.
    expect(computePrintPageBox('landscape', 8).widthPx).toBeCloseTo(995.53, 1);
  });

  it('fits on the tighter of the two axes and never enlarges a small sheet', () => {
    const box = computePrintPageBox('landscape', 12);
    const tall = computePrintFitScale(1080, 1212, box);
    expect(tall).toBeLessThan(0.6);
    expect(tall).toBeGreaterThan(0.55);
    expect(computePrintFitScale(500, 300, box)).toBeLessThanOrEqual(1);
    expect(computePrintFitScale(500, 300, box)).toBeGreaterThan(0.95);
  });

  it('leaves a small safety gap so Chrome rounding cannot spill the sheet', () => {
    const box = { widthPx: 1000, heightPx: 1000 };
    expect(computePrintFitScale(1000, 1000, box)).toBeLessThan(1);
    expect(computePrintFitScale(1000, 1000, box)).toBeGreaterThan(0.95);
  });

  it('leaves a wider gap for a sheet taller than the box, where many rows round up', () => {
    const box = { widthPx: 800, heightPx: 1000 };
    const tall = computePrintFitScale(800, 2000, box);
    expect(tall).toBeLessThan(0.47);
    expect(tall).toBeGreaterThan(0.44);
    // A sheet only just over the box still gets the larger row-safe gap.
    expect(computePrintFitScale(800, 1100, box)).toBeLessThan(0.85);
  });
});

describe('blank template print fit markers', () => {
  const settings = makeSettings({ workspaceName: 'Meadowbrook Rabbitry' });
  const profile = makeSpeciesProfile('Rabbit');

  function metaContent(html: string, name: string): string {
    return html.match(new RegExp(`<meta name="${name}" content="([^"]*)"`))?.[1] ?? '';
  }

  it('marks the sheet one page and prints the measured box and sheet width in px', () => {
    for (const orientation of ['portrait', 'landscape'] as const) {
      for (const generations of [3, 4, 5, 6] as const) {
        const html = generateBlankPedigreeHtml(settings, { generations, orientation }, profile);
        expect(metaContent(html, 'workspace-print-fit'), `${orientation} ${generations}gen`).toBe(
          `one-page:${generations}`
        );

        const expectedBox = computePrintPageBox(
          orientation,
          generations >= 5 ? 8 : orientation === 'portrait' ? 10 : 12
        );
        expect(metaContent(html, 'workspace-print-box')).toBe(
          `${Math.floor(expectedBox.widthPx)}x${Math.floor(expectedBox.heightPx)}`
        );
        expect(metaContent(html, 'workspace-print-sheet')).toBe(orientation === 'portrait' ? '820' : '1080');
        expect(html).toContain(`@page { size: letter ${orientation}; margin: ${
          generations >= 5 ? 8 : orientation === 'portrait' ? 10 : 12
        }mm; }`);
      }
    }
  });

  it('keeps the readability floor above the default three-generation zoom', () => {
    const portraitBox = computePrintPageBox('portrait', 10);
    const threeGen = computePrintFitScale(820, 721, portraitBox);
    expect(threeGen).toBeGreaterThan(MIN_READABLE_BLANK_PRINT_SCALE);
  });
});

describe('assemblePdfDocument', () => {
  function latin1(bytes: Uint8Array): string {
    let out = '';
    for (let i = 0; i < bytes.byteLength; i++) out += String.fromCharCode(bytes[i]);
    return out;
  }

  const objects = [
    { id: 1, bytes: encodeAsciiBytes('<< /Type /Catalog /Pages 2 0 R >>') },
    { id: 2, bytes: encodeAsciiBytes('<< /Type /Pages /Kids [3 0 R] /Count 1 >>') },
    { id: 3, bytes: encodeAsciiBytes('<< /Length 8 >>\nstream\n0 0 m 1 1 l\nendstream') },
  ];

  it('writes the header, the objects in order and the trailer', () => {
    const text = latin1(assemblePdfDocument(objects));
    expect(text.startsWith('%PDF-1.4\n')).toBe(true);
    expect(text.indexOf('1 0 obj')).toBeLessThan(text.indexOf('2 0 obj'));
    expect(text.indexOf('2 0 obj')).toBeLessThan(text.indexOf('3 0 obj'));
    expect(text).toContain('trailer\n<< /Size 4 /Root 1 0 R >>');
    expect(text.endsWith('%%EOF\n')).toBe(true);
  });

  it('points every xref offset at its object and startxref at the xref table', () => {
    const text = latin1(assemblePdfDocument(objects));
    const xrefAt = text.lastIndexOf('\nxref\n') + 1;
    const startxref = Number(text.slice(text.lastIndexOf('startxref') + 'startxref\n'.length).split('\n')[0]);
    expect(startxref).toBe(xrefAt);

    const entries = text.slice(xrefAt).split('\n').slice(3, 3 + objects.length);
    entries.forEach((entry, index) => {
      const offset = Number(entry.slice(0, 10));
      expect(text.slice(offset, offset + `${index + 1} 0 obj`.length)).toBe(`${index + 1} 0 obj`);
      expect(entry.slice(11, 16)).toBe('00000');
      expect(entry.slice(17)).toBe('n ');
    });
  });

  it('keeps binary payload bytes untouched and length-accurate', () => {
    const payload = new Uint8Array([0xff, 0xd8, 0x00, 0x80, 0xff, 0xd9]);
    const streamHead = encodeAsciiBytes(`<< /Length ${payload.byteLength} >>\nstream\n`);
    const streamObj = new Uint8Array(streamHead.byteLength + payload.byteLength);
    streamObj.set(streamHead, 0);
    streamObj.set(payload, streamHead.byteLength);
    const bytes = assemblePdfDocument([
      { id: 1, bytes: encodeAsciiBytes('<< /Type /Catalog >>') },
      { id: 2, bytes: streamObj },
    ]);
    expect(latin1(bytes)).toContain('<< /Length 6 >>');
    const at = latin1(bytes).indexOf('stream\n') + 'stream\n'.length;
    expect(Array.from(bytes.slice(at, at + payload.byteLength))).toEqual(Array.from(payload));
  });
});
