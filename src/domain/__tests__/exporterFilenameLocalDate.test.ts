/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A file an exporter writes carries the keeper's own calendar day, not the UTC
 * day. These tests freeze the clock at 20:00 Central — already the next day in UTC — run every
 * exporter, and require the date in each file name to be the Central day. They also show the day
 * turning at local midnight and the name keeping its shape.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Finding 6 of `docs/agent/findings/KEEPER_WALK_IMPORT_EXPORT_FLOWS_2026-12-14.md`: exporter file
 * names took their date from `nowIsoUtc().slice(0, 10)`, so a keeper exporting at 20:00 Central saw
 * tomorrow's date. The single local-date source is `todayDateIso()` in `src/domain/models/helpers.ts`
 * (skew-adjusted `nowEpochMs()` read through local getters); the exporters' shared date is
 * `getLocalDateSlug()` in `src/domain/exporters/registry.ts`, and the two other dated name builders
 * (`buildBreederShowcaseFileName`, `buildIcsCalendarForTasks`) and the feature CSV helper
 * (`buildDatedCsvFilename`) now ask the same local day.
 *
 * The clock is frozen with vitest fake timers and the process time zone is set to America/Chicago
 * (CST, UTC-6 in December), so 2026-12-15T02:00:00Z is 2026-12-14 20:00 CST.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { buildDatedCsvFilename } from '@features/csv-exporter';
import { buildBreederShowcaseFileName } from '../breederShowcase';
import { BUILTIN_NON_NATIVE_EXPORTERS, runExternalExporter } from '../exporters/registry';
import { buildFullPredefinedSampleSnapshot } from '../sampleData';

const ORIGINAL_TZ = process.env.TZ;
const CENTRAL_EVENING = '2026-12-15T02:00:00Z'; // 2026-12-14 20:00 CST
const CENTRAL_LATE = '2026-12-15T05:59:00Z'; // 2026-12-14 23:59 CST
const CENTRAL_EARLY = '2026-12-15T06:05:00Z'; // 2026-12-15 00:05 CST

const snapshot = buildFullPredefinedSampleSnapshot();
const rabbit = snapshot.animals.find((animal) => animal.species === 'Rabbit') ?? snapshot.animals[0];

function runAll(): Map<string, string> {
  const names = new Map<string, string>();
  for (const exporter of BUILTIN_NON_NATIVE_EXPORTERS) {
    const artifact = runExternalExporter(exporter.id, {
      snapshot,
      speciesName: 'Rabbit',
      animalId: rabbit.id,
      generations: 5,
      appBaseUrl: 'https://example.org/Pedigree/',
    });
    names.set(exporter.id, artifact.filename);
  }
  return names;
}

/** The `YYYY-MM-DD` in a file name, or `null` when the name carries no date. */
function dateInName(filename: string): string | null {
  const match = /-(\d{4}-\d{2}-\d{2})\.[a-z0-9]+$/.exec(filename);
  return match === null ? null : match[1];
}

beforeAll(() => {
  process.env.TZ = 'America/Chicago';
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

afterAll(() => {
  vi.useRealTimers();
  if (ORIGINAL_TZ === undefined) delete process.env.TZ;
  else process.env.TZ = ORIGINAL_TZ;
});

describe('an exporter file name carries the keeper’s local day', () => {
  it('writes 2026-12-14, not the UTC 2026-12-15, at 20:00 Central for every dated exporter', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(CENTRAL_EVENING));
    const names = runAll();

    const dated = [...names.entries()].filter(([, filename]) => dateInName(filename) !== null);
    expect(dated.length).toBeGreaterThanOrEqual(9);
    for (const [id, filename] of dated) {
      expect(dateInName(filename), `${id}: ${filename}`).toBe('2026-12-14');
    }

    // Spot-check the full names so the whole shape, not only the date, is pinned.
    expect(names.get('clean-csv')).toBe('copper-creek-rabbit-export-2026-12-14.csv');
    expect(names.get('formal-pedigree-htm')).toBe('pedigree-nzr-101-5gen-2026-12-14.htm');
    expect(names.get('calendar-ics')).toBe('rabbit-tasks-2026-12-14.ics');
    expect(names.get('breeder-showcase-html')).toBe(
      'copper-creek-rabbit-for-sale-showcase-2026-12-14.html'
    );
    // The shareable card carries no date at all, so it is not affected.
    expect(dateInName(names.get('shareable-pedigree-card') ?? '')).toBeNull();
  });

  it('turns the day at local midnight, not UTC midnight', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(CENTRAL_LATE));
    expect(runExternalExporter('clean-csv', { snapshot, speciesName: 'Rabbit' }).filename).toBe(
      'copper-creek-rabbit-export-2026-12-14.csv'
    );

    vi.setSystemTime(new Date(CENTRAL_EARLY));
    expect(runExternalExporter('clean-csv', { snapshot, speciesName: 'Rabbit' }).filename).toBe(
      'copper-creek-rabbit-export-2026-12-15.csv'
    );
  });

  it('keeps each name stable in format and identical for two runs at the same moment', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(CENTRAL_EVENING));
    const first = runAll();
    const second = runAll();
    for (const [id, filename] of first) {
      expect(filename, id).toBe(second.get(id));
      expect(filename, id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*\.(?:csv|zip|json|htm|html|ics|xml)$/);
    }
  });

  it('uses the local day in the other dated name builders', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(CENTRAL_EVENING));
    expect(buildDatedCsvFilename('inventory')).toBe('inventory-export-2026-12-14.csv');
    expect(buildBreederShowcaseFileName('Copper Creek Rabbitry', 'Rabbit')).toBe(
      'copper-creek-rabbitry-rabbit-for-sale-showcase-2026-12-14.html'
    );
  });
});
