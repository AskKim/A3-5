/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * Batch 9 storage/backup: Helium 3.4-3.9, 4.2-4.9, start-over resurrection,
 * recovery wrong-copy leftovers.
 */
import { zipSync, strToU8 } from 'fflate';
import { describe, expect, it, vi } from 'vitest';
import { inspectParsedArchiveBeforeRestorePure } from '../archiveInspector';
import { parseBackupArchiveInput, streamCompleteBackupZipArchive } from '../backupArchive';
import {
  buildColdStoreBundle,
  rebuildColdStoreBundlesFromRestoredSnapshot,
  sha256HexPure,
  unpackColdStoreBundle,
} from '../backupVaultMerge';
import { parseWorkspaceBackupJson } from '../syncAndExports';
import {
  reportNewerDatabaseInOpenTab,
  reportObservedDatabaseUserVersion,
  resetDatabaseChangeForTests,
  subscribeDatabaseReloadRequired,
} from '../../storage/databaseChange';
import { isVersionError } from '../../storage/opfsNamespaceAndCanary';
import { runDestructiveRestore } from '../../hooks/workspaceStore/restoreOrchestrator';
import { installImportedSnapshot } from '../../hooks/workspaceStore/backupImportController';
import { makeAnimal, makeEmptySnapshot, makeSettings } from './testFixtures';

const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);

describe('batch9 3.8/3.9', () => {
  it('isVersionError only matches real VersionError shapes', () => {
    expect(isVersionError({ name: 'VersionError', message: 'x' })).toBe(true);
    expect(isVersionError(new Error('requested version (3) is lower than existing version (4)'))).toBe(true);
    expect(isVersionError(new Error('newer schema version refused'))).toBe(false);
    expect(isVersionError(new Error('version mismatch'))).toBe(false);
  });
  it('reload listeners are a set and hear clear transitions', () => {
    resetDatabaseChangeForTests();
    const a: boolean[] = []; const b: boolean[] = [];
    const offA = subscribeDatabaseReloadRequired((v) => a.push(v));
    subscribeDatabaseReloadRequired((v) => b.push(v));
    reportNewerDatabaseInOpenTab(99, 1);
    reportObservedDatabaseUserVersion(1, 1);
    offA();
    reportNewerDatabaseInOpenTab(99, 1);
    expect(a).toEqual([true, false]);
    expect(b).toEqual([true, false, true]);
    resetDatabaseChangeForTests();
  });
});

describe('batch9 4.2 coldKey', () => {
  it('sanitizes cold keys everywhere and groups colliding keys', () => {
    const snap = makeEmptySnapshot({ animals: [
      makeAnimal('a1', { offloadedColdKey: '../../evil key' }),
      makeAnimal('a2', { offloadedColdKey: '..\\evil/key' }),
    ] });
    const rebuilt = rebuildColdStoreBundlesFromRestoredSnapshot(snap);
    expect(rebuilt.bundles).toHaveLength(1);
    expect(rebuilt.bundles[0].indexEntry.coldKey).not.toMatch(/[/\\.\s]/);
    expect(rebuilt.bundles[0].indexEntry.fileName).toBe(`${rebuilt.bundles[0].indexEntry.coldKey}.cold.zip`);
    expect(rebuilt.snapshot.animals.every((x) => x.offloadedColdKey === rebuilt.bundles[0].indexEntry.coldKey)).toBe(true);
    const built = buildColdStoreBundle(makeEmptySnapshot({ animals: [makeAnimal('a3')] }), ['a3'], undefined, { coldKey: '../x y' });
    expect(built.coldKey).not.toMatch(/[/\\.\s]/);
  });
  it('parsing a backup sanitizes offloadedColdKey', () => {
    const snap = parseWorkspaceBackupJson(JSON.stringify({
      format: 'pedigree-backup', _schemaVersion: 6, settings: makeSettings(), speciesProfiles: [],
      animals: [{ ...makeAnimal('a1'), offloadedColdKey: '../../evil' }],
    }), makeSettings());
    expect(snap.animals[0].offloadedColdKey).not.toMatch(/[/\\.]/);
  });
});

describe('batch9 4.3/4.7 photo magic', () => {
  it('archive manifest mime claim does not turn text/mp4 into a photo', () => {
    const manifest = { photos: [
      { id: 'p1', animalId: 'a1', species: 'Rabbit', archivePath: 'photos/a1/01.webp', mimeType: 'image/webp' },
      { id: 'p2', animalId: 'a1', species: 'Rabbit', archivePath: 'photos/a1/02.png', mimeType: 'image/webp' },
    ] };
    const zip = zipSync({
      'photos/manifest.json': strToU8(JSON.stringify(manifest)),
      'photos/a1/01.webp': strToU8('not an image at all'),
      'photos/a1/02.png': png,
    });
    const parsed = parseBackupArchiveInput(zip, 'photos.zip', makeSettings());
    expect(parsed.kind).toBe('photos_only');
    if (parsed.kind === 'photos_only') {
      expect(parsed.photos).toHaveLength(1);
      expect(parsed.photos[0].mimeType).toBe('image/png');
    }
  });
  it('ftyp mp4 is not avif; avif brand is', () => {
    const mk = (brand: string) => {
      const bytes = new Uint8Array(16); bytes.set([0,0,0,24], 0);
      bytes.set(strToU8('ftyp'), 4); bytes.set(strToU8(brand), 8);
      const body = {
        format: 'pedigree-cold-store-cohort-v1', package: 'Pedigree', _schemaVersion: 6, coldKey: 'cold-1',
        createdAtIso: '2026-01-01T00:00:00.000Z', animals: [makeAnimal('a1')], careLogs: [],
        photoManifest: [{ id: 'p1', animalId: 'a1', species: 'Rabbit', archivePath: 'photos/a1/01.avif', mimeType: 'image/avif' }],
      };
      const checksumSha256 = sha256HexPure(JSON.stringify(body, null, 2));
      return zipSync({
        'cold-store-bundle.json': strToU8(JSON.stringify({ ...body, checksumSha256 })),
        'photos/a1/01.avif': bytes,
      });
    };
    expect(unpackColdStoreBundle(mk('mp42'), makeSettings()).animalPhotos).toHaveLength(0);
    expect(unpackColdStoreBundle(mk('avif'), makeSettings()).animalPhotos).toHaveLength(1);
  });
});

describe('batch9 4.6 nested validation', () => {
  it('bounds hub order, genotype and photo ids', () => {
    const snap = parseWorkspaceBackupJson(JSON.stringify({
      format: 'pedigree-backup', _schemaVersion: 6, speciesProfiles: [],
      settings: { ...makeSettings(), speciesHubBlockOrder: { Rabbit: ['feed', 42, null, 'b'.repeat(500), ...Array.from({length: 200}, () => 'tasks')] } },
      animals: [{ ...makeAnimal('a1'), genotype: [
        { locus: 'E', allele1: 'e', allele2: 'e' }, { locus: 9, allele1: {}, allele2: null },
        'junk', { locus: 'A'.repeat(500), allele1: 'A', allele2: '_' },
      ] }],
      animalPhotos: [
        { id: '../evil', animalId: 'a1', species: 'Rabbit', dataUrl: 'data:image/png;base64,iVBORw0KGgo=' },
        { id: 'p2', animalId: '../../evil', species: 'Rabbit', dataUrl: 'data:image/png;base64,iVBORw0KGgo=' },
      ],
    }), makeSettings());
    const order = snap.settings.speciesHubBlockOrder?.Rabbit ?? [];
    expect(order.every((x) => typeof x === 'string' && x.length <= 120)).toBe(true);
    expect(order.length).toBeLessThanOrEqual(64);
    expect(snap.animals[0].genotype).toEqual([{ locus: 'E', allele1: 'e', allele2: 'e' }]);
    expect(snap.animalPhotos).toHaveLength(1);
    expect(snap.animalPhotos[0].id).not.toMatch(/[/\\.]/);
  });
});

describe('batch9 4.8 photos-only preview honesty', () => {
  it('matches by tattoo/name like the merge, not only id', () => {
    const current = makeEmptySnapshot({ animals: [makeAnimal('local1', { name: 'Doe', tattoo: 'D1' })] });
    const photo = { id: 'p1', animalId: 'foreign', species: 'Rabbit', storedBytes: 10 } as never;
    const inspection = inspectParsedArchiveBeforeRestorePure({
      kind: 'photos_only', photos: [photo], sourceFormat: 'zip', declaredSchemaVersion: null,
      manifestEntries: [{ id: 'p1', animalId: 'foreign', animalTattoo: 'd1', animalName: '', species: 'Rabbit' }],
    } as never, current);
    expect(inspection.animalCount).toBe(1);
    expect((inspection.fileWarnings ?? []).join(' ')).not.toMatch(/match no animal/);
    expect(inspection.mergeImpact?.newPhotosToAdd).toBe(1);
  });
});

describe('batch9 4.4 restore order', () => {
  const snapOf = (n: number) => ({ animals: Array.from({length: n}, (_, i) => ({ id: `a${i}` })),
    animalPhotos: [], settings: { defaultSpecies: 'Rabbit' } }) as never;
  it('verification failure does not clear sync/wiped and rolls back once', async () => {
    const calls: string[] = [];
    const deps = {
      snapshotRef: { current: snapOf(2) }, wipedRecoveryDetected: false,
      saveSafetyRollingBackup: vi.fn(async () => { calls.push('safety'); }),
      clearPhotoCache: vi.fn(), replaceSnapshot: vi.fn(async (s: { animals: unknown[] }) => { calls.push(`replace:${s.animals.length}`); }),
      clearLocalSyncAndBackupReminderState: vi.fn(async () => { calls.push('sync'); }),
      clearWipedRecoveryContext: vi.fn(() => calls.push('wiped')),
      getActiveSpeciesName: () => 'Rabbit',
      setActiveSpeciesName: vi.fn(),
      reloadFromAdapter: vi.fn(async () => { calls.push('reload'); }),
      readCommittedSnapshot: vi.fn(async () => snapOf(1)),
      notify: vi.fn(), reportPersistenceFailure: vi.fn(),
    };
    await expect(runDestructiveRestore(deps as never, {
      action: 'x', missingMessage: 'm', safetyNote: 's', verifyRowCounts: true,
      successMessage: () => 'ok',
    }, async () => ({ snapshot: snapOf(3) }))).rejects.toThrow(/put back/);
    expect(calls).toEqual(['safety', 'replace:3', 'replace:2', 'reload']);
  });
  it('import replace: rollback failure preserves original, clears only after reload', async () => {
    const calls: string[] = [];
    let replaces = 0;
    const ports = {
      snapshotRef: { current: makeEmptySnapshot({ animals: [makeAnimal('old')] }) },
      saveSafetyRollingBackup: vi.fn(async () => {}), clearPhotoCache: vi.fn(),
      replaceSnapshot: vi.fn(async () => { replaces++; calls.push(`replace${replaces}`);
        if (replaces === 2) throw new Error('rollback exploded'); }),
      clearLocalSyncAndBackupReminderState: vi.fn(async () => { calls.push('sync'); }),
      clearWipedRecoveryContext: vi.fn(() => calls.push('wiped')),
      reloadFromAdapter: vi.fn(async () => { calls.push('reload'); throw new Error('reload put back failed'); }),
      setImportConflictAlert: vi.fn(), logDiagnosticEvent: vi.fn(),
    };
    await expect(installImportedSnapshot(ports as never, {
      mode: 'replace', incoming: makeEmptySnapshot({ animals: [makeAnimal('new')] }), safetyNote: 's',
    })).rejects.toThrow(/reload put back failed/);
    expect(calls).not.toContain('sync');
    expect(calls).not.toContain('wiped');
  });
});

describe('batch9 4.9 streaming zip', () => {
  it('streamed archive round-trips through the parser', async () => {
    const chunks: Uint8Array[] = [];
    const snap = makeEmptySnapshot({ animals: [makeAnimal('a1', { notes: 'x'.repeat(200000) })] });
    await streamCompleteBackupZipArchive(snap, async (c) => { chunks.push(c); });
    const total = chunks.reduce((n, c) => n + c.byteLength, 0);
    const bytes = new Uint8Array(total); let at = 0;
    for (const c of chunks) { bytes.set(c, at); at += c.byteLength; }
    const parsed = parseBackupArchiveInput(bytes, 'backup.zip', makeSettings());
    expect(parsed.kind).toBe('full_snapshot');
    if (parsed.kind === 'full_snapshot') expect(parsed.snapshot.animals[0].notes).toHaveLength(20000);
  });
});
