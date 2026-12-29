/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Focused checks for the show transfer file and the show/care-log restore fields.
 */
import { describe, expect, it } from 'vitest';
import {
  buildEmptyFallbackSettings,
  type Animal,
  type CareLog,
  type ShowEvent,
} from '../models';
import {
  buildShowsTransferFileName,
  exportShowsTransferJson,
  planShowsTransferImport,
} from '../showsTransfer';
import { parseWorkspaceBackupJson } from '../syncAndExports';

const animal: Animal = {
  id: 'a1',
  tattoo: 'A1',
  name: 'Ada',
  species: 'Rabbit',
  breed: 'Mini Rex',
  variety: 'Blue',
  sex: 'Female',
  status: 'Active',
  birthDateIso: '2025-01-01',
  weightGrams: 2000,
  genotype: [],
  genotypeRaw: '',
  registrationNumber: '',
  grandChampionNumber: '',
  legsCount: 0,
  cageLocation: '',
  breederName: '',
  ownerName: '',
  sireId: '',
  damId: '',
  notes: '',
  createdAt: '2025-01-01T00:00:00.000Z',
  updatedAt: '2025-01-01T00:00:00.000Z',
};

const show: ShowEvent = {
  id: 'show-1',
  species: 'Rabbit',
  name: 'County Fair',
  location: 'Hall',
  sanctioningBody: 'ARBA',
  eventDateIso: '2026-07-01',
  entryDeadlineIso: '2026-06-01',
  enteredAnimalIds: ['a1'],
  results: [
    {
      animalId: 'a1',
      classPlacement: '1st',
      awards: ['BOB'],
      judgeName: 'Morgan',
      judgeNotes: 'Nice type',
      legsEarned: 1,
      pointsEarned: 2.5,
      legCertificateNumber: 'LEG-1',
      importShowName: 'Chart Show',
      importShowAward: 'Best Opposite',
      awardNotes: 'Best Opposite',
      eLegAttachments: [],
    },
  ],
  notes: 'Show notes',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
};

describe('show transfer file', () => {
  it('names its kind and version and round-trips every show field', () => {
    const filename = buildShowsTransferFileName('Willow Bend', 'Rabbit', '2026-12-28');
    expect(filename).toBe('willow-bend-rabbit-shows-v1-2026-12-28.json');
    const raw = exportShowsTransferJson([show], {
      speciesName: 'Rabbit',
      exportedAtIso: '2026-12-28T00:00:00.000Z',
    });
    const envelope = JSON.parse(raw) as { kind: string; version: number; shows: ShowEvent[] };
    expect(envelope.kind).toBe('shows');
    expect(envelope.version).toBe(1);
    expect(envelope.shows[0]?.results?.[0]).toMatchObject({
      classPlacement: '1st',
      judgeName: 'Morgan',
      importShowName: 'Chart Show',
      importShowAward: 'Best Opposite',
    });
    const plan = planShowsTransferImport(raw, [], [animal], {
      nowIso: '2026-12-28T00:00:00.000Z',
    });
    expect(plan.rowsRead).toBe(1);
    expect(plan.rowsAdded).toBe(1);
    expect(plan.shows[0]).toEqual(show);
    const again = planShowsTransferImport(raw, plan.shows, [animal]);
    expect(again.rowsRead).toBe(1);
    expect(again.rowsAdded).toBe(0);
  });

  it('refuses another kind or version', () => {
    expect(() =>
      planShowsTransferImport(JSON.stringify({ kind: 'animals', version: 1, shows: [] }), [], [])
    ).toThrow(/not a Shows export/);
    expect(() =>
      planShowsTransferImport(JSON.stringify({ kind: 'shows', version: 2, shows: [] }), [], [])
    ).toThrow(/version 2 is not supported/);
  });
});

describe('full backup restore fields', () => {
  it('keeps show result import/details fields and a recorded care-log date-time', () => {
    const careLog: CareLog = {
      id: 'care-1',
      species: 'Rabbit',
      animalId: 'a1',
      dateIso: '2026-06-03',
      type: 'Journal Note',
      title: 'Note',
      weightGrams: 0,
      showLegEarned: false,
      notes: 'Typed care notes',
      createdAt: '2026-06-03T14:30:00.000Z',
      updatedAt: '2026-06-03T14:30:00.000Z',
    };
    const raw = JSON.stringify({
      format: 'pedigree-backup',
      _schemaVersion: 6,
      settings: buildEmptyFallbackSettings(),
      animals: [animal],
      shows: [show],
      careLogs: [{ ...careLog, dateIso: '2026-06-03T14:30:00.000Z' }],
    });
    const restored = parseWorkspaceBackupJson(raw, buildEmptyFallbackSettings());
    expect(restored.shows[0]).toEqual(show);
    expect(restored.careLogs[0]).toMatchObject({
      notes: 'Typed care notes',
      type: 'Journal Note',
      dateIso: '2026-06-03',
    });
  });
});
