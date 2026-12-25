/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Batch 11 performance: behaviour pins for the faster paths. Each faster path must
 * answer exactly what the slow path answered; these tests name the equivalences.
 */
import { describe, expect, it } from 'vitest';
import initSqlJs from 'sql.js';
import { makeAnimal, makeEmptySnapshot } from './testFixtures';
import { areDatabaseBytesEqual } from '../../storage/databaseStore';
import { findPreexistingAnimalMatch } from '../importers/conflictResolver';
import {
  countHerdVisibleFacets,
  filterAndSortHerdAnimals,
  buildVisibleCoiByAnimalId,
} from '../../components/herd/herdSelectors';
import { queryObjectsFromDb } from '../../storage/sqliteSnapshotReaders';
import { capSnapshotThumbnails } from '../../storage/photoHydration';
import { generateSpeciesBinderHtml } from '../binder';
import { buildCompleteBackupZipFiles, backupZipOversizeWarning } from '../backupArchive';
import { runSqliteTransaction } from '../../storage/sqliteMutationHelpers';

describe('batch 11 — byte compare stays exact', () => {
  it('matches equal, differs at word edges and unaligned views', () => {
    const a = new Uint8Array(103).map((_, i) => i % 251);
    expect(areDatabaseBytesEqual(a, new Uint8Array(a))).toBe(true);
    for (const at of [0, 3, 4, 5, 99, 102]) {
      const b = new Uint8Array(a);
      b[at] ^= 0xff;
      expect(areDatabaseBytesEqual(a, b)).toBe(false);
    }
    const buf = new Uint8Array(110);
    buf.set(a, 3);
    expect(areDatabaseBytesEqual(a, buf.subarray(3, 106))).toBe(true);
    expect(areDatabaseBytesEqual(a, a.subarray(0, 102))).toBe(false);
    expect(areDatabaseBytesEqual(null, a)).toBe(false);
    expect(areDatabaseBytesEqual(a, undefined)).toBe(false);
  });
});

describe('batch 11 — CSV matching index answers like the rescan', () => {
  const herd = [
    makeAnimal('id-1', { name: 'Willow', tattoo: 'W1', registrationNumber: 'R1', birthDateIso: '2024-01-01' }),
    makeAnimal('id-2', { name: 'Cedar', tattoo: 'C2', registrationNumber: 'R1', birthDateIso: '2024-02-01' }),
    makeAnimal('seed-x', { name: 'Sample', tattoo: 'S1', birthDateIso: '2024-03-01' }),
    makeAnimal('id-3', { name: 'Willow', tattoo: 'W3', birthDateIso: '2024-04-01' }),
  ];
  const match = (params: Omit<Parameters<typeof findPreexistingAnimalMatch>[1], 'species'>) =>
    findPreexistingAnimalMatch(herd, { species: herd[0].species, ...params });
  it('keeps priority and ambiguity rules', () => {
    expect(match({ candidateDeterministicId: 'id-2' })?.matchedBy).toBe('ID');
    // Shared registration, name singles one out.
    expect(match({ candidateDeterministicId: 'new', registrationNumber: 'r1', name: 'Cedar' })?.animal.id).toBe('id-2');
    // Shared registration, no name: ambiguous, no match.
    expect(match({ candidateDeterministicId: 'new', registrationNumber: 'R1' })).toBeNull();
    expect(match({ candidateDeterministicId: 'new', tattoo: 'w3' })?.matchedBy).toBe('Tag / Tattoo');
    expect(match({ candidateDeterministicId: 'new', name: 'Willow', birthDateIso: '2024-04-01' })?.animal.id).toBe('id-3');
    // Sample rows never match by name.
    expect(match({ candidateDeterministicId: 'new', name: 'Sample', birthDateIso: '2024-03-01' })).toBeNull();
    // Two Willows, no dob: ambiguous name, no match.
    expect(match({ candidateDeterministicId: 'new', name: 'Willow' })).toBeNull();
  });
  it('sees animals appended after the first lookup', () => {
    const growing = [...herd];
    expect(findPreexistingAnimalMatch(growing, { species: herd[0].species, candidateDeterministicId: 'new', tattoo: 'ZZ' })).toBeNull();
    growing.push(makeAnimal('id-9', { name: 'Zed', tattoo: 'ZZ' }));
    expect(findPreexistingAnimalMatch(growing, { species: herd[0].species, candidateDeterministicId: 'new', tattoo: 'ZZ' })?.animal.id).toBe('id-9');
  });
});

describe('batch 11 — facet counts in one pass agree with per-choice filtering', () => {
  const animals = Array.from({ length: 60 }, (_, i) =>
    makeAnimal(`f-${i}`, {
      name: `Facet ${i}`, sex: i % 2 ? 'Male' : 'Female',
      status: (i % 7 === 0 ? 'Archived' : i % 5 === 0 ? 'Cull' : 'Active') as never,
      breed: i % 3 ? 'New Zealand' : '', birthDateIso: i % 4 ? '2020-01-01' : '2026-11-01',
      forSale: i % 6 === 0, needsFixLater: i % 8 === 0, needsAttention: i % 9 === 0,
    })
  );
  const base = {
    animals, query: 'facet', statusFilter: 'Active', filterKey: 'All', sortBy: 'default',
    hasCarrierFilter: false, carrierFilterMode: 'any', carrierTraitQuery: '',
    fullCarrierAnalysisById: new Map(), conflictsByAnimalId: new Map(), withdrawalByAnimalId: new Map(),
  } as never;
  it('matches brute force for several active filter mixes', () => {
    for (const overrides of [{}, { filterKey: 'ForSale' }, { sexFilter: 'Male' }, { ageFilter: 'Kit' }, { statusFilter: 'Archived', filterKey: 'Female' }]) {
      const inputs = { ...(base as object), ...overrides } as never;
      const facets = countHerdVisibleFacets(inputs);
      const brute = (o: object) => filterAndSortHerdAnimals({ ...(inputs as object), sortBy: 'default', ...o } as never).length;
      expect(facets.activeCount).toBe(brute({ statusFilter: 'Active' }));
      expect(facets.cullCount).toBe(brute({ statusFilter: 'Cull' }));
      expect(facets.archivedCount).toBe(brute({ statusFilter: 'Archived' }));
      expect(facets.maleCount).toBe(brute({ sexFilter: 'Male' }));
      expect(facets.femaleCount).toBe(brute({ sexFilter: 'Female' }));
      expect(facets.allAgesCount).toBe(brute({ ageFilter: 'all' }));
      expect(facets.kitCount).toBe(brute({ ageFilter: 'Kit' }));
      expect(facets.forSaleCount).toBe(brute({ filterKey: 'ForSale' }));
      expect(facets.needsFixCount).toBe(brute({ filterKey: 'NeedsFix' }));
      expect(facets.conflictsCount).toBe(brute({ filterKey: 'Conflicts' }));
    }
  });
});

describe('batch 11 — COI evaluator cache', () => {
  it('reuses one evaluator per herd map across windows', () => {
    const sire = makeAnimal('s', { sex: 'Male' });
    const dam = makeAnimal('d', { sex: 'Female' });
    const kit = makeAnimal('k', { sireId: 's', damId: 'd' });
    const herdById = new Map([sire, dam, kit].map((a) => [a.id, a]));
    const first = buildVisibleCoiByAnimalId(null, [kit], new Map(), herdById);
    const second = buildVisibleCoiByAnimalId(null, [kit], new Map(), herdById);
    // Same cached analysis object: the evaluator (and its kinship cache) survived the window change.
    expect(second.get('k')).toBe(first.get('k'));
    const otherHerd = new Map(herdById);
    const third = buildVisibleCoiByAnimalId(null, [kit], new Map(), otherHerd);
    expect(third.get('k')).not.toBe(first.get('k'));
    expect(third.get('k')?.coiPercent).toBe(first.get('k')?.coiPercent);
  });
});

describe('batch 11 — snapshot array reads', () => {
  it('builds the same row objects, duplicate columns last-wins', async () => {
    const SQL = await initSqlJs();
    const db = new SQL.Database();
    db.run("CREATE TABLE t (id TEXT, n INTEGER, x REAL, b BLOB, z TEXT)");
    db.run("INSERT INTO t VALUES ('a', 1, 2.5, x'0102', NULL), ('b', 2, 3.5, NULL, 'hi')");
    const rows = queryObjectsFromDb(db as never, 'SELECT id, n, n AS n, x, b, z FROM t ORDER BY id');
    expect(rows[0].id).toBe('a');
    expect(rows[0].n).toBe(1);
    expect(rows[0].x).toBe(2.5);
    expect(rows[0].z).toBeNull();
    expect(rows[1].z).toBe('hi');
    db.close();
  });
  it('nested transactions roll back only the inner work', async () => {
    const SQL = await initSqlJs();
    const db = new SQL.Database();
    db.run('CREATE TABLE t (id TEXT)');
    runSqliteTransaction(db as never, (tx) => {
      tx.run("INSERT INTO t VALUES ('outer')");
      expect(() =>
        runSqliteTransaction(tx as never, (inner) => {
          inner.run("INSERT INTO t VALUES ('inner')");
          throw new Error('nope');
        })
      ).toThrow('nope');
      tx.run("INSERT INTO t VALUES ('after')");
    });
    const ids = db.exec('SELECT id FROM t ORDER BY id')[0].values.flat();
    expect(ids).toEqual(['after', 'outer']);
    db.close();
  });
});

describe('batch 11 — thumbnail budget keeps the visible previews', () => {
  it('primary photos and recent updates survive before older stored order', () => {
    const thumb = 'data:image/webp;base64,' + 'A'.repeat(100);
    const photo = (id: string, isPrimary: boolean, updatedAt: string) => ({
      id, species: 'Rabbit', animalId: id, isPrimary, sortOrder: 0, caption: '',
      originalFileName: '', mimeType: 'image/webp', width: 1, height: 1,
      originalBytes: 1, storedBytes: 1, thumbnailDataUrl: thumb, dataUrl: '',
      createdAt: updatedAt, updatedAt,
    });
    const snap = makeEmptySnapshot({
      animalPhotos: [
        photo('old-gallery', false, '2024-01-01T00:00:00.000Z'),
        photo('recent-primary', true, '2026-01-01T00:00:00.000Z'),
        photo('mid-gallery', false, '2025-01-01T00:00:00.000Z'),
      ] as never,
    });
    // Budget fits exactly one preview.
    const capped = capSnapshotThumbnails(snap, thumb.length);
    const kept = (capped.animalPhotos ?? []).filter((p) => p.thumbnailDataUrl).map((p) => p.id);
    expect(kept).toEqual(['recent-primary']);
    // Stored order of the list itself is unchanged.
    expect((capped.animalPhotos ?? []).map((p) => p.id)).toEqual(['old-gallery', 'recent-primary', 'mid-gallery']);
  });
});

describe('batch 11 — binder thumbnails and ZIP cap warning', () => {
  const full = 'data:image/png;base64,' + 'B'.repeat(4000);
  const thumb = 'data:image/png;base64,' + 'C'.repeat(200);
  const animal = makeAnimal('bp-1', { name: 'Binder Doe' });
  const snap = makeEmptySnapshot({
    animals: [animal],
    animalPhotos: [{
      id: 'ph-1', species: animal.species, animalId: animal.id, isPrimary: true, sortOrder: 0,
      caption: '', originalFileName: 'x.png', mimeType: 'image/png', width: 10, height: 10,
      originalBytes: 3000, storedBytes: 3000, thumbnailDataUrl: thumb, dataUrl: full,
      createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z',
    }] as never,
  });
  it('backup binder embeds thumbnails, standalone keeps full photos', () => {
    const light = generateSpeciesBinderHtml(snap, animal.species, { colorMode: 'color', preferThumbnails: true } as never);
    expect(light).toContain(thumb.slice(0, 60));
    expect(light).not.toContain('B'.repeat(500));
    const fullHtml = generateSpeciesBinderHtml(snap, animal.species, { colorMode: 'color' } as never);
    expect(fullHtml).toContain('B'.repeat(500));
  });
  it('warns when the archive would exceed the import cap', () => {
    expect(backupZipOversizeWarning(251 * 1024 * 1024)).toMatch(/too large to restore|over/i);
    expect(backupZipOversizeWarning(1024)).toBeNull();
    const built = buildCompleteBackupZipFiles(snap);
    expect(built.oversizeWarning).toBeNull();
    expect(built.binderCount).toBeGreaterThan(0);
  });
});
