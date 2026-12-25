import { describe, expect, it } from 'vitest';
import { checkedBackupPayload, sealBackupPayload } from '../backupIntegrity';
import type { Animal, WorkspaceSnapshot } from '../models';
import { extractSdpDtlsFingerprint } from '../p2pSyncProtocol';
import { computeSnapshotChecksum, snapshotStatedValuesSurvived } from '../snapshotChecksum';

const animal = (id: string, over: Record<string, unknown> = {}): Animal =>
  ({ id, name: id, species: 'Sheep', _rev: 1, status: 'Active', ...over }) as Animal;
const snapshot = (animals: Animal[]): WorkspaceSnapshot =>
  ({
    settings: { defaultSpecies: 'Sheep' },
    speciesProfiles: [],
    animals,
    animalPhotos: [],
    cages: [],
    breedings: [],
    tasks: [],
    careLogs: [],
    shows: [],
    feedBatches: [],
    feedAllocations: [],
  }) as unknown as WorkspaceSnapshot;

describe('batch 13 LOW sweep', () => {
  it('2.5 seal survives key reordering by another tool', () => {
    const sealed = sealBackupPayload({ b: 1, a: { d: 4, c: 3 }, animals: [{ y: 2, x: 1 }] });
    const reordered = JSON.parse(
      JSON.stringify({
        animals: [{ x: 1, y: 2 }],
        a: { c: 3, d: 4 },
        b: 1,
        _backupSha256: sealed._backupSha256,
        _backupByteLength: sealed._backupByteLength,
      })
    ) as Record<string, unknown>;
    expect(checkedBackupPayload(reordered)).toBe('sealed');
    const tampered = { ...reordered, b: 2 };
    expect(checkedBackupPayload(tampered)).toBe('mismatch');
  });

  it('2.3 checksum order is locale-independent and duplicate ids are order-independent', () => {
    const dupA = snapshot([animal('a1', { name: 'First' }), animal('a1', { name: 'Second' }), animal('Ä2')]);
    const dupB = snapshot([animal('Ä2'), animal('a1', { name: 'Second' }), animal('a1', { name: 'First' })]);
    expect(computeSnapshotChecksum(dupA)).toBe(computeSnapshotChecksum(dupB));
  });

  it('2.3 stated 0 is not false, and duplicate rows are each checked', () => {
    const loaded = snapshot([animal('a1', { askingPriceCents: 0 })]);
    const committed = snapshot([animal('a1', { askingPriceCents: false })]);
    expect(snapshotStatedValuesSurvived(loaded, committed)).toBe(false);
    const dupLoaded = snapshot([animal('a1', { name: 'First' }), animal('a1', { name: 'Second' })]);
    const dupCommitted = snapshot([animal('a1', { name: 'Second' }), animal('a1', { name: 'Second' })]);
    expect(snapshotStatedValuesSurvived(dupLoaded, dupCommitted)).toBe(false);
    // Absent in the file, writer default in the read: still a good restore.
    expect(snapshotStatedValuesSurvived(snapshot([animal('a1')]), committed)).toBe(true);
  });

  it('6.10 a malformed fingerprint line voids the SAS instead of being ignored', () => {
    const good = `a=fingerprint:sha-256 ${Array(32).fill('A1').join(':')}`;
    expect(extractSdpDtlsFingerprint(`v=0\r\n${good}`)).toBe('a1'.repeat(32));
    expect(extractSdpDtlsFingerprint(`v=0\r\n${good}\r\na=fingerprint:sha-256 not-hex`)).toBeNull();
    expect(extractSdpDtlsFingerprint(`v=0\r\n${good} extra-token`)).toBeNull();
    expect(extractSdpDtlsFingerprint(`v=0\r\n${good}\r\na=fingerprint:sha-256`)).toBeNull();
  });
});
