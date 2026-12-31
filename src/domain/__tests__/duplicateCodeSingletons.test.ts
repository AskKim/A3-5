/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Keeps each of the eighteen R1 duplicate-code groups in one place, so a
 * second copy cannot quietly return in another module.
 *
 * PART 2 — FOR AI / DEVELOPERS: Source scan of production `src/domain` files for the eighteen
 * groups fixed in review R1: species record totals, missing species profiles, YMD validation, signed
 * day difference, ISO date parts/month shift, loose sex normalization, ZIP magic bytes, file/showcase
 * slugs, print ink clamp, lower-cased preset species names, HTML escaping, pedigree ancestor cells,
 * PDF base objects, PDF theme RGB, pedigree subject genetics, HTML meta tags, the YMD date regex and
 * the line-hit scanner. It asserts one declaration (or one shared imported helper), no local copies
 * or preset rebuilds, and no date math in date difference adapters.
 */
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

interface DomainSource {
  path: string;
  text: string;
}

const DOMAIN_ROOT = path.join(process.cwd(), 'src/domain');

function productionSources(): DomainSource[] {
  return readdirSync(DOMAIN_ROOT, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.tsx?$/.test(entry.name))
    .map((entry) => {
      const fullPath = path.join(entry.parentPath, entry.name);
      return {
        path: path.relative(process.cwd(), fullPath).split(path.sep).join('/'),
        text: readFileSync(fullPath, 'utf8'),
      };
    })
    .filter((file) => !file.path.includes('/__tests__/'));
}

function functionBody(source: string, name: string): string | null {
  const match = new RegExp(`\\b(?:export\\s+)?function\\s+${name}\\s*\\(`).exec(source);
  if (!match) return null;
  const brace = source.indexOf('{', match.index);
  if (brace === -1) return null;
  let depth = 0;
  for (let index = brace; index < source.length; index += 1) {
    if (source[index] === '{') depth += 1;
    else if (source[index] === '}') {
      depth -= 1;
      if (depth === 0) return source.slice(match.index, index + 1);
    }
  }
  return null;
}

describe('R1 duplicate code singletons', () => {
  it('keeps one implementation for each of the eighteen fixed groups', () => {
    const sources = productionSources();
    const declaring = (name: string): string[] =>
      sources
        .filter((file) => new RegExp(`\\b(?:export\\s+)?function\\s+${name}\\s*\\(`).test(file.text))
        .map((file) => file.path)
        .sort();
    const declaringConst = (name: string): string[] =>
      sources
        .filter((file) => new RegExp(`\\b(?:export\\s+)?const\\s+${name}\\b`).test(file.text))
        .map((file) => file.path)
        .sort();

    for (const name of [
      'countSpeciesTestingRecords',
      'countSpeciesTestingAnimals',
      'countAllSpeciesRecords',
      'countSpeciesNonTestingRecords',
      'countSpeciesRecordBreakdown',
    ]) {
      expect(declaring(name), name).toEqual(['src/domain/models/helpers/speciesRecordCounts.ts']);
    }
    const speciesRecordBreakdown = sources.find(
      (file) => file.path === 'src/domain/speciesRecordBreakdown.ts'
    )!;
    expect(speciesRecordBreakdown.text).not.toContain('function countSpeciesTestingRecords');
    expect(speciesRecordBreakdown.text).not.toContain('function countAllSpeciesRecords');
    expect(declaring('formatSpeciesRecordBreakdown')).toEqual([
      'src/domain/speciesRecordBreakdown.ts',
    ]);

    expect(declaring('createMissingSpeciesProfile')).toEqual([
      'src/domain/importers/herdBossNormalization.ts',
    ]);
    expect(declaring('isValidYmdIso')).toEqual(['src/domain/models/helpers/dates.ts']);

    const readDomainOrPlugin = (file: string): DomainSource | undefined => {
      const local = sources.find((candidate) => candidate.path === file);
      if (local) return local;
      const fullPath = path.join(process.cwd(), file);
      try {
        return { path: file, text: readFileSync(fullPath, 'utf8') };
      } catch {
        return undefined;
      }
    };

    const dayDiffAdapters = [
      { file: 'src/domain/alerts.ts', name: 'calendarDaysBetweenOrNaN' },
      { file: 'node_modules/@askkim/wool/src/woolFiber.ts', name: 'computeDaysBetweenDateIso' },
      { file: 'node_modules/@askkim/pedigree-growth/src/growthAnalytics/dayMath.ts', name: 'diffCalendarDaysSigned' },
      { file: 'node_modules/@askkim/pedigree-reports/src/reportHelpers.ts', name: 'diffDaysIso' },
    ];
    expect(declaring('diffYmdDays')).toEqual([]);
    expect(declaring('diffCalendarDaysIso')).toEqual(['src/domain/models/helpers/dates.ts']);
    expect(declaring('calendarDaysBetweenOrNaN')).toEqual(['src/domain/alerts.ts']);
    for (const { file, name } of dayDiffAdapters) {
      const source = readDomainOrPlugin(file);
      expect(source, file).toBeDefined();
      const body = functionBody(source!.text, name);
      expect(body, `${file}:${name}`).not.toBeNull();
      expect(body, `${file}:${name}`).not.toContain('Date.UTC');
      expect(body, `${file}:${name}`).not.toContain("split('-')");
      expect(body, `${file}:${name}`).not.toContain('parseIsoUtcMs');
      expect(body, `${file}:${name}`).toContain('diffCalendarDaysIso');
    }
    const canonicalDayDiff = functionBody(
      sources.find((file) => file.path === 'src/domain/models/helpers/dates.ts')!.text,
      'diffCalendarDaysIso'
    );
    expect(canonicalDayDiff).toContain('parseIsoUtcMs(');

    expect(declaring('padIsoPart')).toEqual([]);
    expect(declaring('parseIsoDateParts')).toEqual(['src/domain/models/helpers/dates.ts']);
    expect(declaring('shiftIsoDateByMonths')).toEqual(['src/domain/models/helpers/dates.ts']);
    expect(declaring('shiftCsvDateByMonths')).toEqual([]);
    const calendarImportMatching = sources.find(
      (file) => file.path === 'src/domain/calendarImportMatching.ts'
    )!;
    expect(calendarImportMatching.text).not.toContain('function padIsoPart');
    expect(calendarImportMatching.text).not.toContain('function parseIsoDateParts');
    expect(calendarImportMatching.text).not.toContain('function shiftIsoDateByMonths');
    const csvDateWindow = sources.find(
      (file) => file.path === 'src/domain/importers/csvDateWindow.ts'
    )!;
    expect(csvDateWindow.text).not.toContain('Date.UTC');
    expect(csvDateWindow.text).not.toContain('function parseIsoDateParts');
    expect(csvDateWindow.text).not.toContain('function shiftCsvDateByMonths');
    expect(calendarImportMatching.text).not.toContain('Date.UTC');
    expect(calendarImportMatching.text).not.toContain('function parseIsoDateParts');
    expect(calendarImportMatching.text).not.toContain('padIsoPart');

    expect(declaring('normalizeSexLoose')).toEqual([
      'src/domain/importers/pedigreeImportEngine/textParsing.ts',
    ]);
    expect(declaring('isZipMagicBytes')).toEqual(['src/domain/inputSanitization.ts']);

    for (const name of ['sanitizeFileSlug', 'sanitizeShowcaseFileSlug', 'slugifySegment']) {
      expect(declaring(name), name).toEqual([]);
    }
    for (const { file, alias } of [
      { file: 'src/domain/exporters/registry/builtinExporters.ts', alias: 'slugifySegment as sanitizeFileSlug' },
      { file: 'src/domain/breederShowcase.ts', alias: 'slugifySegment as sanitizeShowcaseFileSlug' },
    ]) {
      const source = sources.find((candidate) => candidate.path === file);
      expect(source, file).toBeDefined();
      expect(source!.text, file).toContain(alias);
    }

    expect(declaring('ensurePrintSafeInkHex')).toEqual([]);
    expect(declaring('ensurePrintInkHex')).toEqual(['src/domain/pedigreePrintStyles.ts']);

    expect(declaringConst('PREDEFINED_SPECIES_LOWER')).toEqual([
      'src/domain/models/speciesPresets.ts',
    ]);
    const presetsSource = sources.find(
      (candidate) => candidate.path === 'src/domain/models/speciesPresets.ts'
    );
    expect(presetsSource?.text).toContain('export const PREDEFINED_SPECIES_LOWER');
    for (const file of ['src/domain/onboarding.ts', 'src/domain/backupStatus.ts']) {
      const source = sources.find((candidate) => candidate.path === file);
      expect(source, file).toBeDefined();
      expect(source!.text, file).toContain('PREDEFINED_SPECIES_LOWER');
      expect(source!.text, file).not.toContain('PREDEFINED_SPECIES_PRESETS');
    }

    // Group 11: one shared HTML escaper, no local escapeHtml wrappers.
    expect(declaring('escapeHtml')).toEqual([]);
    for (const file of [
      'src/domain/syncExportBuilders.ts',
      'src/domain/binderSections/shared.ts',
      'src/domain/batchPrint/documents.ts',
      'node_modules/@askkim/qr-codes/src/thermalCageCard.ts',
    ]) {
      const source = readDomainOrPlugin(file);
      expect(source, file).toBeDefined();
      expect(source!.text, file).toContain('escapeSafeHtml as escapeHtml');
    }
    expect(
      sources.find((candidate) => candidate.path === 'src/domain/binderSections/shared.ts')?.text
    ).toContain('export { escapeHtml }');

    // Group 12: one shared pedigree ancestor-cell renderer.
    expect(declaring('renderPedigreeAncestorCell')).toEqual(['src/domain/pedigreeAncestorCell.ts']);
    for (const file of [
      'src/domain/syncExportBuilders.ts',
      'src/domain/binderSections/shared.ts',
      'src/domain/batchPrint/documents.ts',
    ]) {
      const source = sources.find((candidate) => candidate.path === file);
      expect(source, file).toBeDefined();
      expect(source!.text, file).not.toContain('const renderAncestorCell =');
      expect(source!.text, file).toContain('renderPedigreeAncestorCell(');
    }

    // Group 13: one shared PDF base-object table.
    expect(declaring('buildPdfBaseObjects')).toEqual(['src/domain/pdf/pdfPrimitives.ts']);
    for (const file of [
      'src/domain/pdf/htmlDocumentPdf.ts',
      'src/domain/pdf/blankPedigreePdf.ts',
      'src/domain/pdf/petBirthCertificatePdf.ts',
      'src/domain/pdf/breedingCertificatePdf.ts',
      'src/domain/pdf/pedigreePdf/pdfObjects.ts',
    ]) {
      const source = sources.find((candidate) => candidate.path === file);
      expect(source, file).toBeDefined();
      expect(source!.text, file).toContain('buildPdfBaseObjects(');
      expect(source!.text, file).not.toContain('<< /Type /Catalog /Pages 2 0 R >>');
    }

    // Group 14: one PDF theme RGB conversion helper.
    expect(declaring('pdfThemeColors')).toEqual(['src/domain/pedigreePrintStyles.ts']);
    expect(declaring('hexToPdfRgb')).toEqual(['src/domain/pedigreePrintStyles.ts']);
    for (const file of [
      'src/domain/pdf/blankPedigreePdf.ts',
      'src/domain/pdf/petBirthCertificatePdf.ts',
      'src/domain/pdf/breedingCertificatePdf.ts',
      'src/domain/pdf/pedigreePdf/bytesWriter.ts',
    ]) {
      const source = sources.find((candidate) => candidate.path === file);
      expect(source, file).toBeDefined();
      expect(source!.text, file).toContain('pdfThemeColors(theme)');
      expect(source!.text, file).not.toContain('hexToPdfRgb(');
    }

    // Group 15: one shared pedigree subject-genetics block.
    expect(declaring('buildPedigreeSubjectGenetics')).toEqual(['src/domain/carrierGenetics/pedigreeSubjectGenetics.ts']);
    for (const file of [
      'src/domain/syncExportBuilders.ts',
      'src/domain/binderSections/shared.ts',
      'src/domain/batchPrint/documents.ts',
      'src/domain/shareablePedigreeCard.ts',
      'src/domain/pdf/pedigreePdf/bytesWriter.ts',
    ]) {
      const source = sources.find((candidate) => candidate.path === file);
      expect(source, file).toBeDefined();
      expect(source!.text, file).toContain('buildPedigreeSubjectGenetics(');
      expect(source!.text, file).not.toContain('const subjectCarriers = formatCompactCarrierDisclosure(');
    }

    // Group 16: one default HTML meta-tag helper beside renderHtmlDocument.
    const htmlDocumentPath = 'packages/engine/src/engine/render/htmlDocument.ts';
    const htmlDocumentSource = {
      path: htmlDocumentPath,
      text: readFileSync(path.join(process.cwd(), htmlDocumentPath), 'utf8'),
    };
    expect(htmlDocumentSource.text).toContain('export function defaultHtmlMetaTags(');
    expect(declaring('defaultHtmlMetaTags')).toEqual([]);
    for (const source of sources) {
      expect(source.text, source.path).not.toMatch(/metaTags\s*:\s*\[/);
    }
    for (const file of [
      'node_modules/@askkim/qr-codes/src/thermalCageCard.ts',
      'node_modules/@askkim/pedigree-reports/src/exportFormats.ts',
      'src/domain/alternativeCertificates.ts',
      'src/domain/breedingTickSheetPrint.ts',
      'src/domain/shareablePedigreeCard.ts',
      'src/domain/stockSheetPrint.ts',
      'node_modules/@askkim/pedigree-shows/src/showDocuments.ts',
      'src/domain/breederShowcase.ts',
      'src/domain/batchPrint/documents.ts',
      'src/domain/tasksScreenPrint.ts',
      'node_modules/@askkim/pedigree-economics/src/economicsLedger/output.ts',
      'src/domain/taskListPrint.ts',
      'src/domain/binder.ts',
      'src/domain/syncExportBuilders.ts',
    ]) {
      const source = readDomainOrPlugin(file);
      expect(source, file).toBeDefined();
      expect(source!.text, file).toContain('defaultHtmlMetaTags(');
    }

    // Group 17: one YMD_DATE regex constant; the group's copies all use it.
    expect(declaringConst('YMD_DATE')).toEqual(['src/domain/models/primitives.ts']);
    expect(
      sources.find((candidate) => candidate.path === 'src/domain/models/primitives.ts')?.text
    ).toContain('export const YMD_DATE = /^\\d{4}-\\d{2}-\\d{2}$/;');
    for (const file of [
      'src/domain/alerts.ts',
      'node_modules/@askkim/pedigree-shows/src/showResults.ts',
      'node_modules/@askkim/cages/src/facilityBoard.ts',
      'src/domain/models/animalEditorGuards.ts',
      'src/domain/models/helpers/dates.ts',
      'node_modules/@askkim/pedigree-judge/src/judgeNotebook.ts',
      'src/domain/taskMaster.ts',
      'src/domain/workspaceBackupParsing/shared.ts',
    ]) {
      const source = readDomainOrPlugin(file);
      expect(source, file).toBeDefined();
      expect(source!.text, file).toContain('YMD_DATE');
      expect(source!.text, file).not.toContain('/^\\d{4}-\\d{2}-\\d{2}$/');
    }

    // Group 18: one shared line-hit scanner and preview limit.
    expect(declaringConst('findLineHits')).toEqual(['src/domain/coldStoreGlossary.ts']);
    expect(declaringConst('MAX_LINE_TEXT')).toEqual(['src/domain/coldStoreGlossary.ts']);
    const namingSource = sources.find(
      (candidate) => candidate.path === 'src/domain/namingPolicy.ts'
    );
    expect(namingSource?.text).toContain('findLineHits(');
    expect(namingSource?.text).not.toContain('MAX_LINE_TEXT');
  });
});
