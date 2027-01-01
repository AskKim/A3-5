/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Batch 5 (sync/cloud/P2P): Helium 6.1, 6.6, 6.8, 6.10 (fingerprint), 6.11 and
 * snapshot-merge convergence. Red-first pins for each fix.
 */
import { describe, expect, it } from 'vitest';
import { makeAnimal, makeEmptySnapshot, makeSettings, makeSpeciesProfile } from './testFixtures';
import { diffSnapshotsToSyncOperations } from '../syncOutbox';
import { mergeDeltaOperations } from '../syncOutbox/merge';
import type { SyncOperation } from '../inputSanitization';
import { exportWorkspaceBackupJson, mergeWorkspaceSnapshots, parseWorkspaceBackupJsonWithStamp } from '../syncAndExports';
import { planSyncOperationRetention } from '../syncRetention';
import { extractSdpDtlsFingerprint } from '../p2pSyncProtocol';
import { PHOTOS_OMITTED_WARNING } from '../syncAndExports/parseBackup';
import { stripPhotoDataUrlsFromSnapshot } from '../../storage/photoHydration';

const op = (over: Partial<SyncOperation>): SyncOperation => ({
  op_id: `op-${over.op_id ?? '1'}`,
  entity_type: 'animal',
  entity_uuid: 'a1',
  device_id: 'dev-a',
  timestamp: '2026-06-01T10:00:00.000Z',
  logical_counter: 1,
  field_name: 'weightGrams',
  new_value: 4600,
  ...over,
});

const snap = (animals = [makeAnimal('a1', { name: 'Clover' })]) =>
  makeEmptySnapshot({ settings: makeSettings(), speciesProfiles: [makeSpeciesProfile('Rabbit')], animals });

describe('6.1 delta merge hardening', () => {
  it('a delayed __create__ does not resurrect a record a newer __delete__ removed', () => {
    const del = op({ op_id: 'd', field_name: '__delete__', new_value: null, record_rev: 5, logical_counter: 5 });
    const create = op({
      op_id: 'c', device_id: 'dev-b', field_name: '__create__', record_rev: 2, logical_counter: 2,
      new_value: makeAnimal('a1', { name: 'Zombie' }),
    });
    const r = mergeDeltaOperations(snap([]), [del], [create], 'dev-a');
    expect(r.nextSnapshot.animals).toEqual([]);
    expect(r.appliedOpCount).toBe(0);
  });

  it('a __create__ newer than the delete legitimately recreates', () => {
    const del = op({ op_id: 'd', field_name: '__delete__', new_value: null, record_rev: 5, logical_counter: 5 });
    const create = op({
      op_id: 'c', field_name: '__create__', record_rev: 6, logical_counter: 6,
      new_value: makeAnimal('a1', { name: 'Back' }),
    });
    const r = mergeDeltaOperations(snap([]), [del], [create], 'dev-a');
    expect(r.nextSnapshot.animals.map((a) => a.name)).toEqual(['Back']);
    expect(r.appliedOpCount).toBe(1);
  });

  it('__create__ payload keys are allowlist-filtered', () => {
    const create = op({
      op_id: 'c', entity_uuid: 'a2', field_name: '__create__', record_rev: 1,
      new_value: { ...makeAnimal('a2', { name: 'Pip' }), evilField: 'x', isSampleData: true },
    });
    const r = mergeDeltaOperations(snap(), [], [create], 'dev-a');
    const pip = r.nextSnapshot.animals.find((a) => a.id === 'a2') as unknown as Record<string, unknown>;
    expect(pip.name).toBe('Pip');
    expect('evilField' in pip).toBe(false);
    expect('isSampleData' in pip).toBe(false);
  });

  it('unsanitized media fields are rejected on field update and do not poison later valid ops', () => {
    const bad = op({
      op_id: 'bad', entity_type: 'settings', entity_uuid: 'default', field_name: 'breederLogoDataUrl',
      new_value: 'javascript:alert(1)', record_rev: 9, logical_counter: 9,
    });
    const good = op({
      op_id: 'good', entity_type: 'settings', entity_uuid: 'default', field_name: 'breederLogoDataUrl',
      new_value: 'data:image/png;base64,iVBORw0KGgo=', record_rev: 3, logical_counter: 3, device_id: 'dev-b',
    });
    const r1 = mergeDeltaOperations(snap(), [], [bad], 'dev-a');
    expect(r1.nextSnapshot.settings.breederLogoDataUrl ?? '').not.toContain('javascript');
    expect(r1.appliedOpCount).toBe(0);
    // Same batch: the rejected higher-rev op must not block the valid lower-rev one.
    const r2 = mergeDeltaOperations(snap(), [], [bad, good], 'dev-a');
    expect(r2.nextSnapshot.settings.breederLogoDataUrl).toContain('data:image/png');
  });

  it('feedBatch tagPhoto and ledger receiptPhoto updates are sanitized', () => {
    const base = snap();
    base.feedBatches = [{ id: 'f1', species: 'Rabbit', productName: 'Pellets', updatedAt: '2026-06-01T00:00:00.000Z' } as never];
    base.ledgerEntries = [{ id: 'l1', species: 'Rabbit', title: 'Feed', updatedAt: '2026-06-01T00:00:00.000Z' } as never];
    const r = mergeDeltaOperations(base, [], [
      op({ op_id: 'f', entity_type: 'feedBatch', entity_uuid: 'f1', field_name: 'tagPhotoDataUrl', new_value: 'https://evil.example/x.png', record_rev: 2 }),
      op({ op_id: 'l', entity_type: 'ledgerEntry', entity_uuid: 'l1', field_name: 'receiptPhotoDataUrl', new_value: 'data:text/html;base64,PHNjcmlwdD4=', record_rev: 2, logical_counter: 2 }),
    ], 'dev-a');
    expect(r.nextSnapshot.feedBatches?.[0].tagPhotoDataUrl ?? '').toBe('');
    expect(r.nextSnapshot.ledgerEntries?.[0].receiptPhotoDataUrl ?? '').toBe('');
    expect(r.appliedOpCount).toBe(0);
  });

  it('show results delta updates are accepted (allowlisted) and normalized', () => {
    const base = snap();
    base.shows = [{ id: 's1', species: 'Rabbit', name: 'Fair', enteredAnimalIds: [], updatedAt: '2026-06-01T00:00:00.000Z' } as never];
    const r = mergeDeltaOperations(base, [], [
      op({ op_id: 's', entity_type: 'show', entity_uuid: 's1', field_name: 'results', record_rev: 2,
        new_value: [{ animalId: 'a1', placement: '1st' }] }),
    ], 'dev-a');
    expect(r.appliedOpCount).toBe(1);
    expect(JSON.stringify(r.nextSnapshot.shows[0].results)).toContain('a1');
  });

  it('invalid existing ops do not seed lastFieldOp; appliedOpCount counts only applied', () => {
    const invalid = op({ op_id: 'inv', field_name: '__proto__', new_value: 'x', record_rev: 99, logical_counter: 99 });
    const missing = op({ op_id: 'm', entity_uuid: 'ghost', new_value: 1, record_rev: 2, logical_counter: 2 });
    const real = op({ op_id: 'r', new_value: 4700, record_rev: 2, logical_counter: 3 });
    const r = mergeDeltaOperations(snap(), [invalid], [missing, real], 'dev-a');
    expect(r.nextSnapshot.animals[0].weightGrams).toBe(4700);
    expect(r.appliedOpCount).toBe(1);
  });

  it('an edit batch arriving before its create batch is replayed when the create lands', () => {
    const edit = op({ op_id: 'e', entity_uuid: 'a2', field_name: 'name', new_value: 'Edited', record_rev: 2, logical_counter: 2, device_id: 'dev-b' });
    const first = mergeDeltaOperations(snap(), [], [edit], 'dev-a');
    expect(first.nextSnapshot.animals.map((a) => a.id)).toEqual(['a1']);
    const create = op({
      op_id: 'c', entity_uuid: 'a2', field_name: '__create__', record_rev: 1, logical_counter: 1, device_id: 'dev-b',
      new_value: makeAnimal('a2', { name: 'Created' }),
    });
    const second = mergeDeltaOperations(first.nextSnapshot, first.mergedOperations, [create], 'dev-a');
    expect(second.nextSnapshot.animals.find((a) => a.id === 'a2')?.name).toBe('Edited');
  });
});

describe('6.8 conflict detection', () => {
  it('sequential rev edits months apart raise no false conflict', () => {
    const mine = op({ op_id: 'mine', record_rev: 1, logical_counter: 1, timestamp: '2026-01-01T00:00:00.000Z' });
    const theirs = op({ op_id: 'theirs', device_id: 'dev-b', new_value: 4800, record_rev: 2, logical_counter: 2, timestamp: '2026-03-03T00:00:00.000Z' });
    expect(mergeDeltaOperations(snap(), [mine], [theirs], 'dev-a').newConflicts).toEqual([]);
  });

  it('tied rev edits raise a conflict even with >7d clock skew', () => {
    const mine = op({ op_id: 'mine', record_rev: 2, logical_counter: 2, timestamp: '2026-01-01T00:00:00.000Z' });
    const theirs = op({ op_id: 'theirs', device_id: 'dev-b', new_value: 4800, record_rev: 2, logical_counter: 2, timestamp: '2026-03-01T00:00:00.000Z' });
    expect(mergeDeltaOperations(snap(), [mine], [theirs], 'dev-a').newConflicts).toHaveLength(1);
  });

  it('object values equal up to key order raise no conflict', () => {
    const mine = op({ op_id: 'mine', field_name: 'genotype', new_value: { A: 'Aa', B: 'Bb' }, record_rev: 2, logical_counter: 2 });
    const theirs = op({ op_id: 'theirs', device_id: 'dev-b', field_name: 'genotype', new_value: { B: 'Bb', A: 'Aa' }, record_rev: 2, logical_counter: 2 });
    expect(mergeDeltaOperations(snap(), [mine], [theirs], 'dev-a').newConflicts).toEqual([]);
  });
});

describe('6.6 retention protects unexported local ops', () => {
  const now = '2026-06-01T00:00:00.000Z';
  it('rewound-clock unexported op survives age expiry; exported one expires', () => {
    const unexported = op({ op_id: 'u', logical_counter: 50, timestamp: '2020-01-01T00:00:00.000Z' });
    const exported = op({ op_id: 'e', logical_counter: 10, timestamp: '2020-01-01T00:00:00.000Z' });
    const plan = planSyncOperationRetention([unexported, exported], { maxOperations: 20000, retentionDays: 120 }, now,
      { localDeviceId: 'dev-a', exportedUpTo: 10 });
    expect(plan.retained.map((o) => o.op_id)).toEqual(['u']);
    expect(plan.dropped.map((o) => o.op_id)).toEqual(['e']);
  });

  it('cap overflow never drops unexported local ops, even past the cap', () => {
    const ops = [1, 2, 3].map((n) => op({ op_id: `o${n}`, logical_counter: n, timestamp: `2026-05-0${n}T00:00:00.000Z` }));
    const plan = planSyncOperationRetention(ops, { maxOperations: 1, retentionDays: 3650 }, now,
      { localDeviceId: 'dev-a', exportedUpTo: 0 });
    expect(plan.retained).toHaveLength(3);
    expect(plan.dropped).toEqual([]);
  });
});

describe('6.11 diffing', () => {
  it('feedBatch tag photos never enter sync ops, and changed fields bump past prev rev', () => {
    const prev = snap();
    prev.feedBatches = [{ id: 'f1', species: 'Rabbit', productName: 'Pellets', tagPhotoDataUrl: '', _rev: 4, updatedAt: '2026-06-01T00:00:00.000Z' } as never];
    const next = snap();
    next.feedBatches = [{ id: 'f1', species: 'Rabbit', productName: 'Pellets XL', tagPhotoDataUrl: 'data:image/png;base64,AAAA', _rev: 4, updatedAt: '2026-06-02T00:00:00.000Z' } as never];
    next.animals = [makeAnimal('a1', { name: 'Clover', _rev: 7 })];
    prev.animals = [makeAnimal('a1', { name: 'Clover', _rev: 7 })];
    let n = 0;
    const ops = diffSnapshotsToSyncOperations({ previous: prev, next, deviceId: 'dev-a', nextCounter: () => ++n, timestamp: '2026-06-02T00:00:00.000Z' });
    expect(ops.some((o) => o.field_name.startsWith('tagPhoto'))).toBe(false);
    expect(JSON.stringify(ops)).not.toContain('base64,AAAA');
    const nameOp = ops.find((o) => o.field_name === 'productName');
    expect(nameOp?.record_rev).toBeGreaterThan(4);
  });

  it('a newly created feedBatch create-op strips tag photo blobs', () => {
    const prev = snap();
    const next = snap();
    next.feedBatches = [{ id: 'f9', species: 'Rabbit', productName: 'New', tagPhotoDataUrl: 'data:image/png;base64,BBBB', tagPhotoThumbnailDataUrl: 'data:image/png;base64,CCCC', updatedAt: '2026-06-02T00:00:00.000Z' } as never];
    let n = 0;
    const ops = diffSnapshotsToSyncOperations({ previous: prev, next, deviceId: 'dev-a', nextCounter: () => ++n, timestamp: '2026-06-02T00:00:00.000Z' });
    expect(JSON.stringify(ops)).not.toContain('BBBB');
    expect(JSON.stringify(ops)).not.toContain('CCCC');
  });
});

describe('6.10 fingerprint extraction', () => {
  const fp = (b: string) => Array.from({ length: 32 }, () => b).join(':').toUpperCase();
  it('rejects SDP with a second distinct fingerprint line', () => {
    const sdp = `a=fingerprint:sha-256 ${fp('a1')}\r\na=fingerprint:sha-256 ${fp('b2')}`;
    expect(extractSdpDtlsFingerprint(sdp)).toBeNull();
  });
  it('rejects SDP carrying a non-sha-256 fingerprint line', () => {
    const sdp = `a=fingerprint:sha-256 ${fp('a1')}\r\na=fingerprint:sha-512 ${fp('a1')}`;
    expect(extractSdpDtlsFingerprint(sdp)).toBeNull();
  });
  it('accepts repeated identical sha-256 lines (session + media level)', () => {
    const sdp = `a=fingerprint:sha-256 ${fp('a1')}\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\na=fingerprint:sha-256 ${fp('a1')}`;
    expect(extractSdpDtlsFingerprint(sdp)).toBe('a1'.repeat(32));
  });
});

describe('snapshot merge convergence', () => {
  const side = (name: string, breed: string, speciesId: string, rev: number) => {
    const s = snap([makeAnimal('a1', { name, breed, _rev: rev, updatedAt: '2026-06-01T10:00:00.000Z' })]);
    s.speciesProfiles = [{ ...makeSpeciesProfile('Rabbit'), id: speciesId, updatedAt: '2026-06-01T10:00:00.000Z' }];
    return s;
  };
  it('same updatedAt ties, breed spelling and species id converge both directions', () => {
    const a = side('Alpha', 'New Zealand Red', 'sp-zzz', 2);
    const b = side('Beta', 'new zealand RED', 'sp-aaa', 2);
    const ab = mergeWorkspaceSnapshots(a, b).snapshot;
    const ba = mergeWorkspaceSnapshots(b, a).snapshot;
    expect(ab.animals).toEqual(ba.animals);
    expect(ab.speciesProfiles.map((p) => p.id)).toEqual(ba.speciesProfiles.map((p) => p.id));
    expect(ab.speciesProfiles[0].id).toBe('sp-aaa');
  });
  it('higher _rev wins over a skewed newer updatedAt, both directions', () => {
    const a = snap([makeAnimal('a1', { name: 'RevWinner', _rev: 5, updatedAt: '2026-06-01T10:00:00.000Z' })]);
    const b = snap([makeAnimal('a1', { name: 'ClockWinner', _rev: 3, updatedAt: '2026-06-02T10:00:00.000Z' })]);
    expect(mergeWorkspaceSnapshots(a, b).snapshot.animals[0].name).toBe('RevWinner');
    expect(mergeWorkspaceSnapshots(b, a).snapshot.animals[0].name).toBe('RevWinner');
  });
  it('merged collection order is direction-independent', () => {
    const a = snap([makeAnimal('a2'), makeAnimal('a1')]);
    const b = snap([makeAnimal('a3'), makeAnimal('a1')]);
    expect(mergeWorkspaceSnapshots(a, b).snapshot.animals.map((x) => x.id)).toEqual(['a1', 'a2', 'a3']);
    expect(mergeWorkspaceSnapshots(b, a).snapshot.animals.map((x) => x.id)).toEqual(['a1', 'a2', 'a3']);
  });
});

describe('T2-10a records-only file says it holds no photos', () => {
  const makePhoto = (id: string) => ({
    id,
    species: 'Rabbit',
    animalId: 'a1',
    isPrimary: id === 'p1',
    sortOrder: 0,
    caption: '',
    originalFileName: `${id}.jpg`,
    mimeType: 'image/jpeg',
    width: 100,
    height: 100,
    originalBytes: 10,
    storedBytes: 10,
    createdAt: '2026-01-15T12:00:00.000Z',
    updatedAt: '2026-01-15T12:00:00.000Z',
    thumbnailDataUrl: 'data:image/jpeg;base64,QUJD',
    dataUrl: 'data:image/jpeg;base64,REVG',
  });

  it('marks the file, warns on the way in, and keeps both local photos through a merge', () => {
    const local = makeEmptySnapshot({
      animals: [makeAnimal('a1', { name: 'Clover' })],
      animalPhotos: [makePhoto('p1'), makePhoto('p2')],
    });
    const file = exportWorkspaceBackupJson(stripPhotoDataUrlsFromSnapshot(local), {
      photosOmitted: true,
    });
    expect(JSON.parse(file).photosOmitted).toBe(true);

    const arrived = parseWorkspaceBackupJsonWithStamp(file, makeSettings());
    expect(arrived.readWarnings).toContain(PHOTOS_OMITTED_WARNING);
    expect(arrived.snapshot.animalPhotos.every((p) => !p.dataUrl)).toBe(true);

    const editedElsewhere = {
      ...arrived.snapshot,
      animals: [makeAnimal('a1', { name: 'Clover Two', updatedAt: '2026-02-01T00:00:00.000Z' })],
    };
    const merged = mergeWorkspaceSnapshots(local, editedElsewhere).snapshot;
    expect(merged.animals[0].name).toBe('Clover Two');
    expect(merged.animalPhotos.map((p) => p.id).sort()).toEqual(['p1', 'p2']);
    expect(merged.animalPhotos.every((p) => p.dataUrl.startsWith('data:image/jpeg'))).toBe(true);
  });
});
