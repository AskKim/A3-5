/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { describe, expect, it } from 'vitest';
import { inspectParsedArchiveBeforeRestorePure } from '../archiveInspector';
import { CURRENT_BACKUP_SCHEMA_VERSION } from '../models';
import { makeAnimal, makeEmptySnapshot } from './testFixtures';

describe('archiveInspector — schema reporting', () => {
  it("reports the schema the file declared, not this build's", () => {
    const parsed = {
      kind: 'full_snapshot' as const,
      snapshot: makeEmptySnapshot(),
      photosReconstructed: 0,
      sourceFormat: 'json' as const,
      declaredSchemaVersion: CURRENT_BACKUP_SCHEMA_VERSION + 1,
    };

    const inspection = inspectParsedArchiveBeforeRestorePure(parsed, null);

    expect(inspection.schemaVersion).toBe(CURRENT_BACKUP_SCHEMA_VERSION + 1);
  });

  it('still reports this build for a file that carries no stamp', () => {
    const parsed = {
      kind: 'full_snapshot' as const,
      snapshot: makeEmptySnapshot(),
      photosReconstructed: 0,
      sourceFormat: 'json' as const,
      declaredSchemaVersion: null,
    };

    const inspection = inspectParsedArchiveBeforeRestorePure(parsed, null);

    expect(inspection.schemaVersion).toBe(CURRENT_BACKUP_SCHEMA_VERSION);
  });

  it('PRE-BIRTH-DATE-RESTORE-1 names pre-birth dates in the Pre-Restore Inspector', () => {
    const snapshot = makeEmptySnapshot({
      animals: [
        makeAnimal('early-kit', {
          name: 'Edge Early Kit',
          birthDateIso: '2026-06-01',
        }),
      ],
      careLogs: [
        {
          id: 'care-early-weight',
          species: 'Rabbit',
          animalId: 'early-kit',
          dateIso: '2026-05-01',
          type: 'Weight Check',
          title: 'Weigh-in before the animal was born',
          weightGrams: 1200,
          showLegEarned: false,
          notes: '',
          createdAt: '2026-05-01T12:00:00.000Z',
          updatedAt: '2026-05-01T12:00:00.000Z',
        } as never,
      ],
    });
    const parsed = {
      kind: 'full_snapshot' as const,
      snapshot,
      photosReconstructed: 0,
      sourceFormat: 'json' as const,
      declaredSchemaVersion: CURRENT_BACKUP_SCHEMA_VERSION,
    };

    const inspection = inspectParsedArchiveBeforeRestorePure(parsed, null);
    const joined = (inspection.preBirthDateWarnings ?? []).join(' ');

    expect(joined).toContain('2026-05-01');
    expect(joined).toContain('2026-06-01');
    expect(joined).toMatch(/Edge Early Kit/);
  });

  it('carries refused photo warnings into the pre-restore check and counts matched animals', () => {
    const current = makeEmptySnapshot({
      animals: [makeAnimal('ani-1', { tattoo: 'AB12', name: 'Clover' })],
    });
    const warning =
      '2 photo file(s) named in "photos-only.zip" were left out because they are missing or are not readable images (photos/Rabbit/AB12/02-photo-renamed-pdf.jpg, photos/Rabbit/AB12/03-photo-notes.txt). Add them again.';
    const parsed = {
      kind: 'photos_only' as const,
      photos: [
        {
          id: 'photo-1',
          species: 'Rabbit',
          animalId: 'from-another-device',
          isPrimary: false,
          sortOrder: 1,
          caption: '',
          originalFileName: 'cover.png',
          mimeType: 'image/png',
          width: 1,
          height: 1,
          originalBytes: 1,
          storedBytes: 1,
          thumbnailDataUrl: '',
          dataUrl: 'data:image/png;base64,iVBORw0KGgo=',
          createdAt: '2026-01-15T12:00:00.000Z',
          updatedAt: '2026-01-15T12:00:00.000Z',
        },
      ],
      manifestEntries: [
        {
          id: 'photo-1',
          species: 'Rabbit',
          animalId: 'from-another-device',
          animalName: 'Clover',
          animalTattoo: 'AB12',
          isPrimary: false,
          sortOrder: 1,
          caption: '',
          originalFileName: 'cover.png',
          mimeType: 'image/png',
          width: 1,
          height: 1,
          originalBytes: 1,
          storedBytes: 1,
          archivePath: 'photos/Rabbit/AB12/01-cover.png',
          thumbnailDataUrl: '',
          createdAt: '2026-01-15T12:00:00.000Z',
          updatedAt: '2026-01-15T12:00:00.000Z',
        },
      ],
      sourceFormat: 'zip' as const,
      declaredSchemaVersion: null,
      readWarnings: [warning],
    };

    const inspection = inspectParsedArchiveBeforeRestorePure(parsed, current);

    expect(inspection.fileWarnings).toContain(warning);
    expect(inspection.animalCount).toBe(1);
    expect(inspection.mergeImpact).toMatchObject({
      newAnimalsToAdd: 0,
      existingAnimalsMatched: 1,
      newPhotosToAdd: 1,
      existingPhotosMatched: 0,
    });
  });
});
