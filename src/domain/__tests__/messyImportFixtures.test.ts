/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One table over the eight messy fixture files checks that every import door
 * reads a bad weight, a blank name, a duplicate row, a human-style JSON key and a US calendar date
 * the same honest way, with plain warnings a keeper can act on.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Guards MESSY-IMPORT-1 (rows M1 to M6) from `docs/agent/findings/MESSY_IMPORTS_2026-12-21.md`.
 * Every row calls the real reader named in the findings page with `makeEmptySnapshot()` and
 * `fallbackSpeciesName: 'Rabbit'`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { UniversalPedigreeImporter } from '../importers/universalPedigreeImporter';
import { HerdBossImporter } from '../importers/herdBossImporter';
import { parseWorkspaceBackupJsonWithStamp } from '../syncAndExports';
import { parseBackupArchiveInput } from '../backupArchive';
import { parseIcsEntries } from '@features/ics-calendar/icsReader';
import {
  CALENDAR_IMPORT_UNREADABLE_DATE_REASON,
  matchCalendarEvents,
} from '../calendarImportMatching';
import { resolveCalendarImportPlan } from '../calendarImportApply';
import { makeEmptySnapshot, makeSettings } from './testFixtures';

const dir = path.join(process.cwd(), 'docs/agent/findings/messy-imports-2026-12-21/inputs');
const bytes = (name: string) => new Uint8Array(fs.readFileSync(path.join(dir, name)));
const text = (name: string) => fs.readFileSync(path.join(dir, name), 'utf8');
const universal = (name: string) =>
  UniversalPedigreeImporter.parse([{ fileName: name, bytes: bytes(name) }], makeEmptySnapshot(), {
    fallbackSpeciesName: 'Rabbit',
  });
const brief = (animals: Array<{ name: string; tattoo: string; birthDateIso: string; weightGrams: number }>) =>
  animals.map((a) => ({
    name: a.name,
    tattoo: a.tattoo,
    birthDateIso: a.birthDateIso,
    weightGrams: a.weightGrams,
  }));
const WEIGHT_SENTENCE = '2 weight value(s) were not numbers and were set to 0.';
const DUPLICATE_SENTENCE = '1 duplicate row was dropped for ear tag BR-1.';
const BACKUP_WARNINGS = [
  '1 record id(s) appeared more than once in the file; the last copy of each was kept. Check them after restore.',
  '2 birth date(s) could not be read and were left blank. Fill them in later.',
  '2 weight(s) were not numbers and were set to 0. Type them again later.',
];

describe('MESSY-IMPORT-1 — eight fixture files through the real readers', () => {
  it.each([
    [
      'external-spreadsheet-messy.csv',
      () => {
        const preview = universal('external-spreadsheet-messy.csv');
        expect(preview.animals).toHaveLength(8);
        expect(preview.animals.filter((a) => a.tattoo === 'BR-1')).toHaveLength(1);
        expect(preview.animals.find((a) => a.name === 'BLANK-1')?.tattoo).toBe('BLANK-1');
        expect(preview.animals.find((a) => a.tattoo === 'H-5')?.weightGrams).toBe(0);
        expect(preview.animals.find((a) => a.tattoo === 'F-4')?.weightGrams).toBe(0);
        expect(preview.animals.some((a) => a.weightGrams === 907185)).toBe(false);
        expect(preview.warnings).toContain(WEIGHT_SENTENCE);
        expect(preview.warnings).toContain(DUPLICATE_SENTENCE);
        expect(preview.warnings.some((w) => w.includes('both were kept'))).toBe(false);
        expect(
          preview.warnings.filter((w) => /The file had no name for 1 animal\(s\), so the ear tag was used/.test(w))
        ).toHaveLength(1);
        expect(preview.diagnostics[0]).toMatchObject({ rowCount: 9, animalsRead: 8 });
      },
    ],
    [
      'own-herd-roster-messy.csv',
      () => {
        const preview = universal('own-herd-roster-messy.csv');
        expect(preview.animals).toHaveLength(7);
        expect(preview.animals.filter((a) => a.tattoo === 'BR-1')).toHaveLength(1);
        expect(preview.animals.some((a) => a.weightGrams === 907185)).toBe(false);
        expect(preview.warnings).toContain(WEIGHT_SENTENCE);
        expect(preview.warnings).toContain(DUPLICATE_SENTENCE);
        expect(preview.warnings.some((w) => w.includes('both were kept'))).toBe(false);
        expect(
          preview.warnings.filter((w) => /The file had no name for 1 animal\(s\), so the ear tag was used/.test(w))
        ).toHaveLength(1);
        expect(preview.diagnostics[0]).toMatchObject({ rowCount: 8, animalsRead: 7 });
      },
    ],
    [
      'external-animals-messy.json',
      () => {
        const preview = universal('external-animals-messy.json');
        expect(preview.animals).toHaveLength(7);
        expect(preview.animals.some((a) => a.weightGrams === 907185)).toBe(false);
        expect(preview.animals.find((a) => a.tattoo === 'F-4')?.weightGrams).toBe(0);
        expect(preview.warnings).toContain(WEIGHT_SENTENCE);
        expect(preview.warnings).toContain(DUPLICATE_SENTENCE);
        expect(
          preview.warnings.filter((w) => /The file had no name for 1 animal\(s\), so the ear tag was used/.test(w))
        ).toHaveLength(1);
      },
    ],
    [
      'external-animals-titlecase-keys.json',
      () => {
        const titlecase = universal('external-animals-titlecase-keys.json');
        const lowercase = universal('external-animals-messy.json');
        expect(titlecase.animals).toHaveLength(7);
        expect(brief(titlecase.animals)).toEqual(brief(lowercase.animals));
        expect(titlecase.warnings).toEqual(lowercase.warnings);
      },
    ],
    [
      'herdboss-messy.csv',
      () => {
        const preview = HerdBossImporter.parse(
          [{ fileName: 'herdboss-messy.csv', bytes: bytes('herdboss-messy.csv') }],
          makeEmptySnapshot(),
          { fallbackSpeciesName: 'Rabbit' }
        );
        expect(preview.animals).toHaveLength(6);
        expect(preview.animals.some((a) => a.weightGrams === 907185)).toBe(false);
        expect(preview.animals.find((a) => a.tattoo === 'F-4')?.weightGrams).toBe(0);
        expect(preview.animals.find((a) => a.name === 'BLANK-1')?.tattoo).toBe('BLANK-1');
        expect(preview.warnings).toContain(WEIGHT_SENTENCE);
        expect(preview.warnings).toContain(DUPLICATE_SENTENCE);
        expect(preview.warnings).toContain(
          'In "herdboss-messy.csv", 1 birth date could not be read and was left blank, and 1 more could be day or month first and was read month first. Check the birth dates in Edit.'
        );
        expect(
          preview.warnings.filter((w) => /The file had no name for 1 animal\(s\), so the ear tag was used/.test(w))
        ).toHaveLength(1);
      },
    ],
    [
      'workspace-backup-messy.json',
      () => {
        const { snapshot, readWarnings } = parseWorkspaceBackupJsonWithStamp(
          text('workspace-backup-messy.json'),
          makeSettings()
        );
        expect(snapshot.animals).toHaveLength(9);
        expect(snapshot.animals.some((a) => a.weightGrams === 907185)).toBe(false);
        expect(snapshot.animals.find((a) => a.tattoo === 'BLANK-1')?.name).toBe('');
        expect(readWarnings).toEqual([
          'This backup was made before the app could check that a backup is complete, so it cannot tell whether this file was cut short. Check what it brings back before you rely on it.',
          ...BACKUP_WARNINGS,
        ]);
      },
    ],
    [
      'backup-archive-messy.zip',
      () => {
        const parsed = parseBackupArchiveInput(
          bytes('backup-archive-messy.zip'),
          'backup-archive-messy.zip',
          makeSettings()
        );
        expect(parsed.kind).toBe('full_snapshot');
        if (parsed.kind !== 'full_snapshot') return;
        expect(parsed.snapshot.animals).toHaveLength(9);
        expect(parsed.snapshot.animals.some((a) => a.weightGrams === 907185)).toBe(false);
        expect(parsed.readWarnings).toEqual([
          'This backup was made before the app could check that a backup is complete, so it cannot tell whether this file was cut short. Check what it brings back before you rely on it.',
          ...BACKUP_WARNINGS,
        ]);
        expect(parsed.sourceFormat).toBe('zip');
      },
    ],
    [
      'calendar-messy.ics',
      () => {
        const entries = parseIcsEntries(text('calendar-messy.ics'));
        const events = entries.map((e, i) => ({
          eventId: e.uid || `event-${i}`,
          summary: e.kind === 'event' ? e.summary : '',
          dateIso: e.startIso,
          allDay: e.allDay,
        }));
        const snapshot = makeEmptySnapshot();
        const rows = matchCalendarEvents({
          events,
          speciesProfiles: snapshot.speciesProfiles,
          animals: snapshot.animals,
          settings: {
            speciesCodes: {},
            identifierField: 'name',
            pairOrder: 'either',
            titlesHaveNoSpeciesCode: false,
            defaultSpeciesName: '',
          },
        });
        const byId = (id: string) => rows.find((r) => r.eventId === id);
        expect(rows.filter((r) => r.eventId === 'dup-1')).toHaveLength(2);
        expect(byId('us-date-1')?.skipKind).toBe('unreadable-date');
        expect(byId('us-date-1')?.note).toBe(CALENDAR_IMPORT_UNREADABLE_DATE_REASON);
        expect(byId('bad-date-1')?.skipKind).toBe('unreadable-date');
        expect(byId('untitled-1')?.skipKind).toBe('not-a-pairing');
        expect(byId('no-date-1')?.skipKind).toBe('code-unassigned');
        const plan = resolveCalendarImportPlan({
          rows,
          animals: snapshot.animals,
          speciesProfiles: snapshot.speciesProfiles,
        });
        expect(plan.skipped.find((s) => s.eventId === 'us-date-1')?.reason).toBe(
          CALENDAR_IMPORT_UNREADABLE_DATE_REASON
        );
      },
    ],
  ])('%s', (_name, check) => {
    check();
  });
});
