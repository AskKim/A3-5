/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One rule now decides whether a file came from a newer build: read the stamp
 * the file declares, and refuse it by name while it is still intact. These tests pin that rule on
 * every surface it reaches — JSON backups, vault envelopes, archive ZIP bundles and the pre-restore
 * screen — including the cases that must stay accepted.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Depth tests for `readDeclaredSchemaVersion` / `assertSchemaNotFromFuture` and for the paths that
 * delegate to them. `backupVault.test.ts` covers the end-to-end restore flows; this file is the
 * boundary matrix (string stamps, `version` vs `_schemaVersion`, legacy bundles, custom ceilings) that
 * decides whether a file is refused at all.
 */

import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import {
  buildColdStoreBundle,
  CURRENT_BACKUP_SCHEMA_VERSION,
  extractColdIndexMetadataOnly,
  migrateAndValidateBackupEnvelope,
  serializeVaultBackupEnvelope,
  sha256HexPure,
  unpackColdStoreBundle,
} from '../backupVault';
import { inspectParsedArchiveBeforeRestorePure } from '../archiveInspector';
import {
  assertSchemaNotFromFuture,
  readDeclaredSchemaVersion,
} from '../models';
import { buildFullPredefinedSampleSnapshot } from '../sampleData';
import {
  parseWorkspaceBackupJson,
  parseWorkspaceBackupJsonWithStamp,
} from '../syncAndExports';
import { makeEmptySnapshot, makeSettings } from './testFixtures';

const NEWER = CURRENT_BACKUP_SCHEMA_VERSION + 1;

function makeBackupBody(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    format: 'pedigree-backup',
    version: 5,
    _schemaVersion: CURRENT_BACKUP_SCHEMA_VERSION,
    animals: [],
    speciesProfiles: [],
    settings: makeSettings(),
    ...overrides,
  };
}

describe('readDeclaredSchemaVersion', () => {
  it('reads a numeric or string stamp and ignores everything else', () => {
    expect(readDeclaredSchemaVersion({ _schemaVersion: 6 })).toBe(6);
    expect(readDeclaredSchemaVersion({ _schemaVersion: '7' })).toBe(7);
    expect(readDeclaredSchemaVersion({ _schemaVersion: 6.4 })).toBe(6);
    expect(readDeclaredSchemaVersion({})).toBeNull();
    expect(readDeclaredSchemaVersion({ _schemaVersion: null })).toBeNull();
    expect(readDeclaredSchemaVersion({ _schemaVersion: '' })).toBeNull();
    expect(readDeclaredSchemaVersion({ _schemaVersion: 'six' })).toBeNull();
    expect(readDeclaredSchemaVersion({ _schemaVersion: 0 })).toBeNull();
    expect(readDeclaredSchemaVersion({ _schemaVersion: -3 })).toBeNull();
    expect(readDeclaredSchemaVersion(null)).toBeNull();
    expect(readDeclaredSchemaVersion(7)).toBeNull();
    expect(readDeclaredSchemaVersion([6])).toBeNull();
  });

  it('reads `version` only when the caller says the file is legacy', () => {
    expect(readDeclaredSchemaVersion({ version: 7 })).toBeNull();
    expect(readDeclaredSchemaVersion({ version: 7 }, { legacyVersionField: true })).toBe(7);
    // A real stamp always wins over the legacy field.
    expect(
      readDeclaredSchemaVersion({ _schemaVersion: 6, version: 99 }, { legacyVersionField: true })
    ).toBe(6);
  });
});

describe('assertSchemaNotFromFuture', () => {
  it('accepts a missing stamp and anything at or below the ceiling', () => {
    expect(() => assertSchemaNotFromFuture(null, 'backup file')).not.toThrow();
    expect(() =>
      assertSchemaNotFromFuture(CURRENT_BACKUP_SCHEMA_VERSION, 'backup file')
    ).not.toThrow();
  });

  it('names the surface and both versions when it refuses', () => {
    expect(() => assertSchemaNotFromFuture(NEWER, 'cold-store bundle')).toThrow(
      `This cold-store bundle was written by a newer version of the app (schema v${NEWER}; this build reads up to v${CURRENT_BACKUP_SCHEMA_VERSION})`
    );
  });

  it('honours a surface with its own, higher ceiling', () => {
    // The SQLite database numbers its schema separately, so v7 is old news to it while v11 is not.
    expect(() => assertSchemaNotFromFuture(7, 'database', 10)).not.toThrow();
    expect(() => assertSchemaNotFromFuture(10, 'database', 10)).not.toThrow();
    expect(() => assertSchemaNotFromFuture(11, 'database', 10)).toThrow(
      /schema v11; this build reads up to v10/
    );
  });
});

describe('JSON backups — the stamp the file declares', () => {
  it('refuses a newer `_schemaVersion` by naming the file', () => {
    const json = JSON.stringify(makeBackupBody({ _schemaVersion: NEWER }));
    expect(() => parseWorkspaceBackupJson(json, makeSettings())).toThrow(
      /This backup file was written by a newer version of the app/
    );
  });

  it('refuses a legacy direct payload whose `version` is the schema', () => {
    // Before the envelope, `version` held the schema number on a `pedigree-backup` payload too; that
    // is the file an old build wrote, so a newer number there is still a newer file.
    const json = JSON.stringify(makeBackupBody({ version: NEWER, _schemaVersion: undefined }));
    expect(() => parseWorkspaceBackupJson(json, makeSettings())).toThrow(
      /newer version of the app \(schema v/
    );
  });

  it('does not read an envelope container version as a schema', () => {
    const envelope = {
      format: 'pedigree-vault-backup',
      version: 99,
      _schemaVersion: CURRENT_BACKUP_SCHEMA_VERSION,
      snapshot: { animals: [], speciesProfiles: [] },
    };
    // Refused for being an envelope, not for being "newer": `version` is the container format here.
    expect(() => parseWorkspaceBackupJson(JSON.stringify(envelope), makeSettings())).toThrow(
      /vault backup envelope/
    );
  });

  it('reports the file stamp, and falls back to the legacy `version`', () => {
    expect(
      parseWorkspaceBackupJsonWithStamp(JSON.stringify(makeBackupBody()), makeSettings())
        .declaredSchemaVersion
    ).toBe(CURRENT_BACKUP_SCHEMA_VERSION);
    expect(
      parseWorkspaceBackupJsonWithStamp(
        JSON.stringify(makeBackupBody({ version: 5, _schemaVersion: undefined })),
        makeSettings()
      ).declaredSchemaVersion
    ).toBe(5);
  });

  it('accepts a BOM-prefixed file with Windows line endings', () => {
    const json = `\uFEFF${JSON.stringify(makeBackupBody()).replace(/,\s*/g, ',\r\n')}`;
    expect(parseWorkspaceBackupJson(json, makeSettings()).animals).toEqual([]);
  });
});

describe('a file from another product — its own format tag is refused, not imported', () => {
  it('refuses a foreign JSON that happens to carry animals or settings collections', () => {
    const foreign = JSON.stringify({
      format: 'other-product-export-v1',
      version: 1,
      animals: [{ id: 'cow-1', name: 'Buttercup' }],
      settings: { workspaceName: 'Another App' },
    });

    expect(() => parseWorkspaceBackupJson(foreign, makeSettings())).toThrow(
      /format this app does not read as a backup/i
    );
  });

  it('refuses a foreign-tagged backup JSON stored inside a ZIP archive', () => {
    const zipBytes = zipSync({
      'pedigree-backup.json': strToU8(
        JSON.stringify({
          format: 'other-product-export-v1',
          version: 1,
          animals: [{ id: 'cow-1', name: 'Buttercup' }],
          settings: { workspaceName: 'Another App' },
        })
      ),
    });

    expect(() => parseWorkspaceBackupJson(strFromU8(unzipSync(zipBytes)['pedigree-backup.json']), makeSettings())).toThrow(
      /format this app does not read as a backup/i
    );
  });
});

describe('vault envelopes — `version` is the container, `_schemaVersion` the schema', () => {
  it('ignores a container version far above the schema ceiling', () => {
    const { envelope } = serializeVaultBackupEnvelope(makeEmptySnapshot(), { kind: 'manual' });
    const mutated = { ...envelope, version: 999 };

    const migrated = migrateAndValidateBackupEnvelope(JSON.stringify(mutated));

    expect(migrated.schemaVersion).toBe(CURRENT_BACKUP_SCHEMA_VERSION);
    expect(migrated.migratedFromVersion).toBe(CURRENT_BACKUP_SCHEMA_VERSION);
  });

  it('still refuses a newer `_schemaVersion` in the same header', () => {
    const { envelope } = serializeVaultBackupEnvelope(makeEmptySnapshot(), { kind: 'manual' });
    expect(() =>
      migrateAndValidateBackupEnvelope(JSON.stringify({ ...envelope, _schemaVersion: NEWER }))
    ).toThrow(/This vault backup was written by a newer version of the app/);
  });

  it('reports the old schema number of a direct legacy payload', () => {
    const legacy = { ...makeBackupBody({ version: 4, _schemaVersion: undefined }) };
    const migrated = migrateAndValidateBackupEnvelope(JSON.stringify(legacy));
    expect(migrated.migratedFromVersion).toBe(4);
    expect(migrated.schemaVersion).toBe(CURRENT_BACKUP_SCHEMA_VERSION);
  });
});

describe('a backup from a much older build — no upgrade path, so it is refused', () => {
  it('refuses a v1 JSON backup in one sentence that names the reason', () => {
    const json = JSON.stringify(makeBackupBody({ _schemaVersion: 1 }));

    expect(() => parseWorkspaceBackupJson(json, makeSettings())).toThrow(
      /older version of the app \(schema v1; this build reads v3 and up\), and there is no upgrade path/
    );
  });

  it('refuses a v2 vault envelope, and still restores a v3 one', () => {
    const { envelope } = serializeVaultBackupEnvelope(makeEmptySnapshot(), { kind: 'manual' });

    expect(() =>
      migrateAndValidateBackupEnvelope(JSON.stringify({ ...envelope, _schemaVersion: 2 }))
    ).toThrow(/older version of the app \(schema v2;/);

    // v3 is the oldest shape these readers can transform, so the floor must not swallow it.
    expect(
      migrateAndValidateBackupEnvelope(JSON.stringify({ ...envelope, _schemaVersion: 3 }))
        .migratedFromVersion
    ).toBe(3);
  });
});

describe('archive ZIP bundles — the stamp survives the synthetic root', () => {
  function buildBundle() {
    const snapshot = buildFullPredefinedSampleSnapshot();
    const targetId = snapshot.animals[0]?.id;
    if (!targetId) throw new Error('sample snapshot has no animals');
    const built = buildColdStoreBundle(snapshot, [targetId]);
    const entries = unzipSync(built.zipBytes);
    const bundle = JSON.parse(strFromU8(entries['cold-store-bundle.json'])) as Record<string, unknown>;
    return { snapshot, built, entries, bundle };
  }

  function zipWithBundle(entries: Record<string, Uint8Array>, bundle: unknown): Uint8Array {
    return zipSync({ ...entries, 'cold-store-bundle.json': strToU8(JSON.stringify(bundle)) });
  }

  function resignBundle(bundle: Record<string, unknown>): Record<string, unknown> {
    const body = JSON.stringify(
      {
        format: bundle.format,
        package: bundle.package,
        _schemaVersion: bundle._schemaVersion,
        coldKey: bundle.coldKey,
        createdAtIso: bundle.createdAtIso,
        animals: bundle.animals,
        careLogs: bundle.careLogs ?? [],
        photoManifest: bundle.photoManifest ?? [],
      },
      null,
      2
    );
    return { ...bundle, checksumSha256: sha256HexPure(body) };
  }

  it('reports the current schema on both the index entry and the unpacked bundle', () => {
    const { built, snapshot } = buildBundle();

    expect(extractColdIndexMetadataOnly(built.zipBytes, built.fileName).schemaVersion).toBe(
      CURRENT_BACKUP_SCHEMA_VERSION
    );
    expect(unpackColdStoreBundle(built.zipBytes, snapshot.settings).schemaVersion).toBe(
      CURRENT_BACKUP_SCHEMA_VERSION
    );
  });

  it('refuses a tampered checksum instead of restoring unverified rows', () => {
    const { built, entries, bundle, snapshot } = buildBundle();
    const tampered = { ...bundle, checksumSha256: 'a'.repeat(64) };

    expect(() => unpackColdStoreBundle(zipWithBundle(entries, tampered), snapshot.settings)).toThrow(
      /checksum verification failed/i
    );
  });

  it('still restores a legacy bundle that carries no stamp and no checksum', () => {
    const { built, entries, bundle, snapshot } = buildBundle();
    const legacy: Record<string, unknown> = { ...bundle };
    delete legacy._schemaVersion;
    delete legacy.checksumSha256;

    const unpacked = unpackColdStoreBundle(zipWithBundle(entries, legacy), snapshot.settings);

    expect(unpacked.animals.length).toBeGreaterThan(0);
    // Without a stamp the bundle is reported as this build's schema, never as a newer one.
    expect(unpacked.schemaVersion).toBe(CURRENT_BACKUP_SCHEMA_VERSION);
  });

  it('accepts a same-schema bundle whose checksum is correct and unchanged', () => {
    const { built, entries, bundle, snapshot } = buildBundle();
    expect(() =>
      unpackColdStoreBundle(zipWithBundle(entries, resignBundle(bundle)), snapshot.settings)
    ).not.toThrow();
  });
});

describe('pre-restore inspection — the file schema is what the screen prints', () => {
  it('prefers the archive stamp over this build, and an explicit option over both', () => {
    const parsed = {
      kind: 'full_snapshot' as const,
      snapshot: makeEmptySnapshot(),
      photosReconstructed: 0,
      sourceFormat: 'json' as const,
      declaredSchemaVersion: 5,
    };

    expect(inspectParsedArchiveBeforeRestorePure(parsed, null).schemaVersion).toBe(5);
    expect(
      inspectParsedArchiveBeforeRestorePure(parsed, null, { schemaVersion: 4 }).schemaVersion
    ).toBe(4);
  });

  it('lets a photos-only archive report the caller-supplied schema', () => {
    const inspection = inspectParsedArchiveBeforeRestorePure(
      {
        kind: 'photos_only' as const,
        photos: [],
        manifestEntries: [],
        sourceFormat: 'zip' as const,
        declaredSchemaVersion: null,
      },
      null,
      { schemaVersion: CURRENT_BACKUP_SCHEMA_VERSION }
    );

    expect(inspection.schemaVersion).toBe(CURRENT_BACKUP_SCHEMA_VERSION);
  });
});
