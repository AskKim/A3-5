/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Keeps each of the ten R1 duplicate-code groups in one place, so a second copy
 * cannot quietly return in another module.
 *
 * PART 2 — FOR AI / DEVELOPERS: Source scan of production `src/domain` files for the ten groups
 * fixed in review R1: species record totals, missing species profiles, YMD validation, signed day
 * difference, ISO date parts/month shift, loose sex normalization, ZIP magic bytes, file/showcase
 * slugs, print ink clamp, and lower-cased preset species names. It asserts one declaration (or one
 * shared imported helper), no local slug copies or preset rebuilds, and no date math in date
 * difference adapters. The count core and the ISO date-part helpers live once in the startup-safe
 * `models/helpers.ts`, so the boot count helpers do not pull species-breakdown wording into the
 * startup bundle and the shared date parts add no extra chunk.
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
  it('keeps one implementation for each of the ten fixed groups', () => {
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
      expect(declaring(name), name).toEqual(['src/domain/models/helpers.ts']);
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
    expect(declaring('isValidYmdIso')).toEqual(['src/domain/models/helpers.ts']);

    const dayDiffAdapters = [
      { file: 'src/domain/alerts.ts', name: 'diffCalendarDaysIso' },
      { file: 'src/domain/woolFiber.ts', name: 'computeDaysBetweenDateIso' },
      { file: 'src/domain/growthAnalytics.ts', name: 'diffCalendarDaysSigned' },
      { file: 'src/domain/reportGenerators/reportHelpers.ts', name: 'diffDaysIso' },
    ];
    expect(declaring('diffYmdDays')).toEqual([]);
    expect(declaring('diffCalendarDaysIso')).toEqual([
      'src/domain/alerts.ts',
      'src/domain/models/helpers.ts',
    ]);
    for (const { file, name } of dayDiffAdapters) {
      const source = sources.find((candidate) => candidate.path === file);
      expect(source, file).toBeDefined();
      const body = functionBody(source!.text, name);
      expect(body, `${file}:${name}`).not.toBeNull();
      expect(body, `${file}:${name}`).not.toContain('Date.UTC');
      expect(body, `${file}:${name}`).not.toContain("split('-')");
      expect(body, `${file}:${name}`).not.toContain('parseIsoUtcMs');
      expect(body, `${file}:${name}`).toContain('diffCalendarDaysIso');
    }
    const canonicalDayDiff = functionBody(
      sources.find((file) => file.path === 'src/domain/models/helpers.ts')!.text,
      'diffCalendarDaysIso'
    );
    expect(canonicalDayDiff).toContain('parseIsoUtcMs(');

    expect(declaring('padIsoPart')).toEqual([]);
    expect(declaring('parseIsoDateParts')).toEqual(['src/domain/models/helpers.ts']);
    expect(declaring('shiftIsoDateByMonths')).toEqual(['src/domain/models/helpers.ts']);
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
      'src/domain/importers/pedigreeImportEngine.ts',
    ]);
    expect(declaring('isZipMagicBytes')).toEqual(['src/domain/inputSanitization.ts']);

    for (const name of ['sanitizeFileSlug', 'sanitizeShowcaseFileSlug', 'slugifySegment']) {
      expect(declaring(name), name).toEqual([]);
    }
    for (const { file, alias } of [
      { file: 'src/domain/exporters/registry.ts', alias: 'slugifySegment as sanitizeFileSlug' },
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
  });
});
