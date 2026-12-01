/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { describe, expect, it } from 'vitest';
import { inspectParsedArchiveBeforeRestorePure } from '../archiveInspector';
import { CURRENT_BACKUP_SCHEMA_VERSION } from '../models';
import { makeEmptySnapshot } from './testFixtures';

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
});
