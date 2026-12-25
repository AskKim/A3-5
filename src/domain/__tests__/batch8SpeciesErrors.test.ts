// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * Batch 8 species/errors: Helium 9.5, 9.7-9.12, 10.9 (app side).
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { migrateAnimalsToSpecies } from '../speciesMigration';
import {
  applyImportConflictAttentionFlags,
  findLitterOffspringTattooConflicts,
  listBreedingLitterKits,
  listBreedingStillbornRecords,
} from '../animalConflicts';
import { countAnimalUsage } from '../animalUsage';
import { buildAnimalProfileDeepLink, normalizeAppBaseUrl, parseAppDeepLinkParams, renderQrSvg } from '../qrCode';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from './testFixtures';
import {
  makeAllocation,
  makeBreeding,
  makeCage,
  makeFeedBatch,
  makeJournal,
  makeLedgerEntry,
  makeReservation,
  makeYouthBook,
} from '../../storage/__tests__/support/collectionFixtures';
import {
  getSandboxModuleOverrides,
  hiddenBuildStubs,
  ownerChainOf,
  resetSandboxModuleOverridesCache,
  SANDBOX_MODULE_OVERRIDES_STORAGE_KEY,
} from '../../app/moduleHiderIds';
import { deleteEntityRecord, saveEntityRecord, type EntityCrudPorts } from '../../hooks/workspaceStore/entityCrudController';
import { createLocateConflictsInHerd } from '../../hooks/workspaceStore/storeNoticeActions';
import {
  beginPendingKeeperAction,
  clearPendingKeeperAction,
  PENDING_KEEPER_ACTION_STORAGE_KEY,
  readInterruptedActionNotice,
} from '../../hooks/workspaceStore/pendingKeeperAction';

const cage = (id: string, species: string, label: string) => ({ ...makeCage(id), species, label });

describe('9.5 species migration split links', () => {
  it('primary animal link decides ledger/reservation; journal splits; youth partial stays; splits counted', () => {
    const a1 = makeAnimal('a1', { species: 'Rabbit', sex: 'Male', cageLocation: 'R-1' });
    const a2 = makeAnimal('a2', { species: 'Rabbit', sex: 'Female', cageLocation: 'R-1' });
    const a3 = makeAnimal('a3', { species: 'Rabbit', sex: 'Female' });
    const brMoved = { ...makeBreeding('br-moved'), sireId: 'a1', damId: 'a3' };
    const brSplit = { ...makeBreeding('br-split'), sireId: 'a1', damId: 'a2' };
    const snap = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit'), makeSpeciesProfile('Goat')],
      animals: [a1, a2, a3],
      cages: [cage('cage-rabbit', ' Rabbit ', 'R-1'), cage('cage-goat', 'Goat', 'r-1')],
      breedings: [brMoved, brSplit],
      ledgerEntries: [
        { ...makeLedgerEntry('le-stay'), linkedAnimalId: 'a2', linkedBreedingId: 'br-moved' },
        { ...makeLedgerEntry('le-move'), linkedAnimalId: 'a1', linkedBreedingId: 'br-split' },
      ],
      animalReservations: [{ ...makeReservation('res-stay'), animalId: 'a2', breedingId: 'br-moved' }],
      journalEntries: [{ ...makeJournal('j1'), linkedAnimalIds: ['a1', 'a2'] }],
      youthProjectBooks: [
        { ...makeYouthBook('y-partial'), linkedAnimalIds: ['a1', 'a2'] },
        { ...makeYouthBook('y-all'), linkedAnimalIds: ['a1'], linkedBreedingIds: ['br-moved'] },
      ],
      feedBatches: [makeFeedBatch('batch-1')],
      feedAllocations: [
        { ...makeAllocation('fa-animal'), targetType: 'animal' as const, targetId: 'a1' },
        { ...makeAllocation('fa-cage'), targetType: 'cage' as const, targetId: 'cage-rabbit' },
      ],
    });
    const r = migrateAnimalsToSpecies(snap, ['a1', 'a3'], 'Goat');
    const byId = <T extends { id: string }>(rows: T[] | undefined, id: string) => rows?.find((x) => x.id === id);
    expect(byId(r.snapshot.ledgerEntries, 'le-stay')?.species).toBe('Rabbit');
    expect(byId(r.snapshot.ledgerEntries, 'le-move')?.species).toBe('Goat');
    expect(byId(r.snapshot.animalReservations, 'res-stay')?.species).toBe('Rabbit');
    const journals = r.snapshot.journalEntries ?? [];
    expect(journals).toHaveLength(2);
    expect(journals.find((j) => j.species === 'Goat')?.linkedAnimalIds).toEqual(['a1']);
    expect(journals.find((j) => j.species === 'Rabbit')?.linkedAnimalIds).toEqual(['a2']);
    expect(byId(r.snapshot.youthProjectBooks, 'y-partial')?.species).toBe('Rabbit');
    expect(byId(r.snapshot.youthProjectBooks, 'y-all')?.species).toBe('Goat');
    expect(byId(r.snapshot.feedAllocations, 'fa-animal')?.species).toBe('Goat');
    expect(r.splitLinkedRecordsCount).toBeGreaterThan(0);
  });

  it('full migration remaps cage allocations to the surviving target cage; third-species parent breeding stays', () => {
    const a1 = makeAnimal('a1', { species: 'Rabbit', sex: 'Male', cageLocation: 'R-1' });
    const sheep = makeAnimal('s1', { species: 'Sheep', sex: 'Female' });
    const snap = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit'), makeSpeciesProfile('Goat'), makeSpeciesProfile('Sheep')],
      animals: [a1, sheep],
      cages: [cage('cage-rabbit', 'Rabbit', 'R-1'), cage('cage-goat', 'Goat', 'r-1')],
      breedings: [{ ...makeBreeding('br-third'), sireId: 'a1', damId: 's1' }],
      feedBatches: [makeFeedBatch('batch-1')],
      feedAllocations: [{ ...makeAllocation('fa-cage'), targetType: 'cage' as const, targetId: 'cage-rabbit' }],
    });
    const r = migrateAnimalsToSpecies(snap, [], 'Goat', { migrateEntireSpecies: true, sourceSpeciesName: 'Rabbit' });
    expect(r.snapshot.cages.map((c) => c.id)).toEqual(['cage-goat']);
    const fa = r.snapshot.feedAllocations?.[0];
    expect(fa?.targetId).toBe('cage-goat');
    expect(fa?.species).toBe('Goat');
    expect(r.snapshot.breedings[0].species).toBe('Rabbit');
    expect(r.splitBreedingsCount).toBe(1);
  });
});

describe('9.7/9.11 module hider', () => {
  afterEach(() => { localStorage.clear(); resetSandboxModuleOverridesCache(); });
  it('evans keeps shared importer/exporter panels', () => {
    const stubs = hiddenBuildStubs(['csv-importer', 'herdboss', 'csv-exporter', 'pedigree-print', 'pedigree-cards', 'binder-export', 'report-dto']);
    expect(stubs.some((s) => s.exportName === 'ExternalImporterPanel')).toBe(false);
    expect(stubs.some((s) => s.exportName === 'ExportersSection')).toBe(false);
    const all = hiddenBuildStubs(['csv-importer', 'herdboss', 'evans', 'csv-exporter', 'pedigree-print', 'pedigree-cards', 'binder-export', 'report-dto']);
    expect(all.some((s) => s.exportName === 'ExternalImporterPanel')).toBe(true);
    expect(all.some((s) => s.exportName === 'ExportersSection')).toBe(true);
  });
  it('owner chain is transitive-safe and storage events refresh overrides', () => {
    expect(ownerChainOf('prompts')).toEqual(['admin']);
    expect(ownerChainOf('growth')).toEqual(['breeding']);
    expect(ownerChainOf('admin')).toEqual([]);
    expect(getSandboxModuleOverrides()).toEqual({});
    localStorage.setItem(SANDBOX_MODULE_OVERRIDES_STORAGE_KEY, JSON.stringify({ evans: 'active' }));
    window.dispatchEvent(new StorageEvent('storage', { key: SANDBOX_MODULE_OVERRIDES_STORAGE_KEY }));
    expect(getSandboxModuleOverrides()).toEqual({ evans: 'active' });
  });
});

describe('9.8/9.12 entity partial commit', () => {
  function ports(over: Partial<EntityCrudPorts> = {}): EntityCrudPorts {
    return {
      snapshotRef: { current: null },
      fallbackSnapshot: () => makeEmptySnapshot({ cages: [cage('c1', 'Rabbit', 'R-1')] }),
      enqueueStoreMutation: (t) => t(),
      nextEntityRev: (_id, rev) => (rev ?? 0) + 1,
      recordOutboxOps: vi.fn(async () => undefined),
      reloadFromAdapter: vi.fn(async () => undefined),
      notify: vi.fn(),
      reportPersistenceFailure: vi.fn(),
      deviceId: 'dev',
      allocateNextLogicalCounter: () => 1,
      nowIsoUtc: () => '2026-01-01T00:00:00.000Z',
      generateId: () => 'new-id',
      ...over,
    };
  }
  it('cascade failure after persist reloads and reports partial', async () => {
    const p = ports();
    const row = await saveEntityRecord(p, {
      entityType: 'cage',
      readRows: (s) => s?.cages,
      build: (_d, base) => ({ ...cage(base.id, 'Rabbit', 'R-2'), _rev: base._rev, createdAt: base.createdAt, updatedAt: base.updatedAt }),
      persist: async () => undefined,
      cascade: async () => { throw new Error('cascade boom'); },
      describe: () => 'saved',
      failureLabel: () => 'save cage',
    }, {});
    expect(row).toBeNull();
    expect(p.reloadFromAdapter).toHaveBeenCalled();
    expect(p.reportPersistenceFailure).toHaveBeenCalledWith('save cage', expect.any(Error), { partial: true });
  });
  it('delete uses fallback snapshot rev and reports partial after remove', async () => {
    const p = ports({ recordOutboxOps: vi.fn(async () => { throw new Error('outbox boom'); }) });
    await deleteEntityRecord(p, {
      entityType: 'cage',
      readRows: (s) => s?.cages,
      remove: async () => undefined,
      failureLabel: 'delete cage',
    }, 'c1');
    expect(p.reloadFromAdapter).toHaveBeenCalled();
    expect(p.reportPersistenceFailure).toHaveBeenCalledWith('delete cage', expect.any(Error), { partial: true });
  });
});

describe('9.9 locate conflicts delegates to species switch', () => {
  it('uses selectSpeciesWorkspace when switching', () => {
    const selectSpeciesWorkspace = vi.fn();
    const deps = {
      setActiveSpeciesName: vi.fn(), clearSelectedAnimal: vi.fn(),
      requestHerdConflictView: vi.fn(), navigateToHerd: vi.fn(), selectSpeciesWorkspace,
    };
    createLocateConflictsInHerd(deps)('Goat');
    expect(selectSpeciesWorkspace).toHaveBeenCalledWith('Goat', 'herd');
    expect(deps.requestHerdConflictView).toHaveBeenCalled();
  });
});

describe('9.10 litter/conflict species and rev', () => {
  it('litter kits/stillborn filter by breeding species', () => {
    const breeding = { ...makeBreeding('br1'), sireId: 's', damId: 'd', sireName: 'S', damName: 'D', actualBirthDateIso: '2026-03-01', offspringCreated: true };
    const kit = (id: string, species: string, notes: string) =>
      makeAnimal(id, { species, sireId: 's', damId: 'd', birthDateIso: '2026-03-01', notes });
    const animals = [
      kit('k-rabbit', 'Rabbit', 'Auto-registered from S × D litter.'),
      kit('k-goat', 'Goat', 'Auto-registered from S × D litter.'),
      kit('sb-rabbit', 'Rabbit', 'Auto-registered stillborn from S × D litter.'),
      kit('sb-goat', 'Goat', 'Auto-registered stillborn from S × D litter.'),
    ];
    expect(listBreedingLitterKits(breeding, animals).map((a) => a.id)).toEqual(['k-rabbit']);
    expect(listBreedingStillbornRecords(breeding, animals).map((a) => a.id)).toEqual(['sb-rabbit']);
  });
  it('litter tattoo conflicts honour uniqueness level', () => {
    const existing = [makeAnimal('e1', { species: 'Rabbit', sex: 'Female', tattoo: 'K-01', breed: 'NZ' })];
    const drafts = [{ index: 0, name: 'Kit', tattoo: 'K-01', sex: 'Male' as const }];
    expect(findLitterOffspringTattooConflicts(drafts, 'Rabbit', existing, { level: 'Species' })).toHaveLength(1);
    expect(findLitterOffspringTattooConflicts(drafts, 'Rabbit', existing, { level: 'Always Allowed' })).toHaveLength(0);
    expect(findLitterOffspringTattooConflicts(drafts, 'Rabbit', existing, { level: 'Breed', breed: 'Other' })).toHaveLength(0);
    expect(findLitterOffspringTattooConflicts(drafts, 'Rabbit', existing, { level: 'Breed', breed: 'NZ' })).toHaveLength(1);
  });
  it('import attention flag bumps rev and updatedAt', () => {
    const a = makeAnimal('a1', { species: 'Rabbit', tattoo: 'T1', _rev: 3, updatedAt: '2020-01-01T00:00:00.000Z' });
    const b = makeAnimal('a2', { species: 'Rabbit', tattoo: 'T1', _rev: 1 });
    const r = applyImportConflictAttentionFlags([a, b]);
    const flagged = r.animals.find((x) => x.id === 'a1');
    expect(flagged?.needsAttention).toBe(true);
    expect(flagged?._rev).toBe(4);
    expect((flagged?.updatedAt ?? '') > '2020-01-01').toBe(true);
  });
});

describe('9.12 animal usage species scope and finite legs', () => {
  it('counts only same-species descendants/records; NaN legs ignored', () => {
    const sire = makeAnimal('s1', { species: 'Rabbit', sex: 'Male', legsCount: Number.NaN });
    const kid = makeAnimal('k1', { species: 'Rabbit', sireId: 's1' });
    const goatKid = makeAnimal('k2', { species: 'Goat', sireId: 's1' });
    const snap = makeEmptySnapshot({
      animals: [sire, kid, goatKid],
      breedings: [
        { ...makeBreeding('br-r'), sireId: 's1', damId: 'd1' },
        { ...makeBreeding('br-g'), species: 'Goat', sireId: 's1', damId: 'd2' },
      ],
      shows: [{
        id: 'show1', species: 'Rabbit', name: 'S', location: '', sanctioningBody: '', eventDateIso: '2026-01-01',
        entryDeadlineIso: '', enteredAnimalIds: ['s1'], notes: '', createdAt: '', updatedAt: '',
        results: [{ animalId: 's1', legsEarned: Number.NaN } as never, { animalId: 's1', legsEarned: 2 } as never],
      }],
    });
    const usage = countAnimalUsage(snap, 's1');
    expect(usage.breedingRecords).toBe(1);
    expect(usage.activePedigrees + usage.archivedPedigrees).toBe(1);
    expect(usage.legs).toBe(2);
  });
});

describe('9.12 pending keeper action tab scope', () => {
  afterEach(() => { localStorage.clear(); sessionStorage.clear(); });
  it('does not consume or clear a fresh other-tab mark; stale other-tab mark is consumed', () => {
    const snap = makeEmptySnapshot({ animals: [makeAnimal('a1')] });
    beginPendingKeeperAction('save', snap);
    const ownRaw = localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY);
    expect(ownRaw).toBeTruthy();
    const mark = JSON.parse(ownRaw ?? '{}');
    // Simulate another tab's fresh mark in the shared slot.
    localStorage.setItem(PENDING_KEEPER_ACTION_STORAGE_KEY, JSON.stringify({ ...mark, tabId: 'other-tab' }));
    expect(readInterruptedActionNotice(snap)).toBeNull();
    expect(localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeTruthy();
    clearPendingKeeperAction();
    expect(localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeTruthy();
    // Stale other-tab mark: consumed with notice.
    localStorage.setItem(PENDING_KEEPER_ACTION_STORAGE_KEY, JSON.stringify({
      ...mark, tabId: 'other-tab', startedAtIso: new Date(Date.now() - 60 * 60_000).toISOString(),
    }));
    expect(readInterruptedActionNotice(snap)).toContain('did not finish');
    expect(localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeNull();
  });
});

describe('10.9 QR/deep-link app-side guards', () => {
  it('rejects non-http base, bounds and strips control chars, caps params', () => {
    expect(normalizeAppBaseUrl('javascript:alert(1)')).toBe('');
    expect(normalizeAppBaseUrl('https://example.com/app?x=1')).toBe('https://example.com/app');
    expect(buildAnimalProfileDeepLink('javascript:alert(1)', { id: 'a1', species: 'Rabbit' })).toBe('');
    const long = 'x'.repeat(500);
    const parsed = parseAppDeepLinkParams(`?route=herd&animalId=${long}%00%1f&species=Rabbit%00&taskId=t1`);
    expect(parsed.animalId.length).toBeLessThanOrEqual(128);
    expect(parsed.animalId).not.toContain('\u0000');
    expect(parsed.species).toBe('Rabbit');
    const many = Array.from({ length: 60 }, (_, i) => `p${i}=v`).join('&');
    expect(parseAppDeepLinkParams(`?${many}&animalId=late`).animalId).toBe('');
    expect(renderQrSvg('https://example.com', { quietZone: Number.NaN, sizePx: Number.POSITIVE_INFINITY })).toContain('<svg');
  });
});
