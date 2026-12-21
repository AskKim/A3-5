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
});
