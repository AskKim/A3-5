import { describe, expect, it } from 'vitest';
import {
  expandPedigreeFamilyInSpecies,
  migrateAnimalsToSpecies,
} from '../speciesMigration';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from './testFixtures';
import {
  makeAllocation,
  makeBreeding,
  makeCage,
  makeCareLog,
  makeClient,
  makeFeedBatch,
  makeJournal,
  makeJudgeAssignment,
  makeJudgeClub,
  makeJudgeExpense,
  makeLedgerEntry,
  makeMileage,
  makeProcessingLog,
  makeReservation,
  makeShow,
  makeTask,
  makeWaitlist,
  makeWool,
  makeYouthBook,
} from '../../storage/__tests__/support/collectionFixtures';

describe('speciesMigration — backlog reachable arms', () => {
  it('ignores unknown and duplicate selections and walks a shared child and a selected parent once', () => {
    const grandSire = makeAnimal('gs', { species: 'Sheep', sex: 'Male' });
    const sire = makeAnimal('s', { species: 'Sheep', sex: 'Male', sireId: 'gs' });
    const dam = makeAnimal('d', { species: 'Sheep', sex: 'Female' });
    const kid = makeAnimal('k', { species: 'Sheep', sireId: 's', damId: 'd' });

    const expansion = expandPedigreeFamilyInSpecies(
      [grandSire, sire, dam, kid],
      ['ghost', 's', 'd', 'k', 'k'],
      'Sheep'
    );

    expect(expansion.directIds).toEqual(['s', 'd', 'k']);
    expect(expansion.ancestorIds).toEqual(['gs']);
    expect(expansion.descendantIds).toEqual([]);
    expect(expansion.allExpandedIds.sort()).toEqual(['d', 'gs', 'k', 's']);
  });

  it('walks a pedigree cycle without adding a descendant as an ancestor', () => {
    const first = makeAnimal('x', { species: 'Sheep', sireId: 'y' });
    const second = makeAnimal('y', { species: 'Sheep', sireId: 'x' });

    const expansion = expandPedigreeFamilyInSpecies([first, second], ['x'], 'Sheep');

    expect(expansion.directIds).toEqual(['x']);
    expect(expansion.descendantIds).toEqual(['y']);
    expect(expansion.ancestorIds).toEqual([]);
    expect(expansion.linkedCoParentAndRelativeIds).toEqual([]);
    expect(expansion.allExpandedIds).toEqual(['x', 'y']);
  });

  it('creates a preset profile for a recognised alias that is not configured yet', () => {
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      animals: [makeAnimal('a1', { species: 'Rabbit' })],
    });

    const result = migrateAnimalsToSpecies(snapshot, ['a1'], 'pigs');

    expect(result.createdTargetProfile).toBe(true);
    expect(result.targetSpecies).toBe('Swine / Pig');
    expect(result.snapshot.speciesProfiles.some((p) => p.name === 'Swine / Pig')).toBe(true);
  });

  it('leaves unaffected rows of every collection untouched during a partial move', () => {
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [
        makeSpeciesProfile('Rabbit'),
        makeSpeciesProfile('Sheep'),
        makeSpeciesProfile('Goat'),
      ],
      animals: [
        makeAnimal('a1', { species: 'Rabbit', cageLocation: 'R-1' }),
        makeAnimal('a2', { species: 'Rabbit', cageLocation: 'R-1' }),
      ],
      cages: [
        { ...makeCage('cg-rabbit'), species: 'Rabbit', label: 'R-1' },
        { ...makeCage('cg-sheep'), species: 'Sheep', label: 'S-1' },
      ],
      breedings: [{ ...makeBreeding('br-sheep'), species: 'Sheep', sireId: '', damId: '' }],
      tasks: [{ ...makeTask('t-sheep'), species: 'Sheep' }],
      careLogs: [{ ...makeCareLog('cl-sheep'), species: 'Sheep', animalId: 'elsewhere' }],
      shows: [
        { ...makeShow('sh-goat'), species: 'Goat' },
        { ...makeShow('sh-sheep'), species: 'Sheep', enteredAnimalIds: [] },
      ],
      feedBatches: [{ ...makeFeedBatch('fb-sheep'), species: 'Sheep' }],
      feedAllocations: [{ ...makeAllocation('fa-sheep'), species: 'Sheep' }],
      ledgerEntries: [{ ...makeLedgerEntry('le-sheep'), species: 'Sheep' }],
      processingLogs: [{ ...makeProcessingLog('pl-sheep'), species: 'Sheep' }],
      youthProjectBooks: [{ ...makeYouthBook('yp-sheep'), species: 'Sheep' }],
      clientContacts: [{ ...makeClient('cc-sheep'), species: 'Sheep' }],
      waitlistEntries: [{ ...makeWaitlist('wl-sheep'), species: 'Sheep' }],
      animalReservations: [{ ...makeReservation('ar-sheep'), species: 'Sheep' }],
      woolHarvests: [{ ...makeWool('wh-sheep'), species: 'Sheep' }],
      mileageLogs: [{ ...makeMileage('ml-sheep'), species: 'Sheep' }],
      journalEntries: [{ ...makeJournal('je-sheep'), species: 'Sheep' }],
      judgeClubs: [{ ...makeJudgeClub('jc-sheep'), species: 'Sheep' }],
      judgeAssignments: [{ ...makeJudgeAssignment('ja-sheep'), species: 'Sheep' }],
      judgeExpenses: [{ ...makeJudgeExpense('jx-sheep'), species: 'Sheep' }],
    });

    const result = migrateAnimalsToSpecies(snapshot, ['a1'], 'Goat');
    const next = result.snapshot;

    expect(next.careLogs[0].species).toBe('Sheep');
    expect(next.breedings[0].species).toBe('Sheep');
    expect(next.tasks[0].species).toBe('Sheep');
    expect(next.shows.find((s) => s.id === 'sh-goat')?.species).toBe('Goat');
    expect(next.shows.find((s) => s.id === 'sh-sheep')?.species).toBe('Sheep');
    expect(next.feedBatches?.[0].species).toBe('Sheep');
    expect(next.feedAllocations?.[0].species).toBe('Sheep');
    expect(next.ledgerEntries?.[0].species).toBe('Sheep');
    expect(next.processingLogs?.[0].species).toBe('Sheep');
    expect(next.youthProjectBooks?.[0].species).toBe('Sheep');
    expect(next.clientContacts?.[0].species).toBe('Sheep');
    expect(next.waitlistEntries?.[0].species).toBe('Sheep');
    expect(next.animalReservations?.[0].species).toBe('Sheep');
    expect(next.woolHarvests?.[0].species).toBe('Sheep');
    expect(next.mileageLogs?.[0].species).toBe('Sheep');
    expect(next.journalEntries?.[0].species).toBe('Sheep');
    expect(next.judgeClubs?.[0].species).toBe('Sheep');
    expect(next.judgeAssignments?.[0].species).toBe('Sheep');
    expect(next.judgeExpenses?.[0].species).toBe('Sheep');
  });

  it('moves a cage outright when no animal stays in the source species and no target cage has that label', () => {
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit'), makeSpeciesProfile('Goat')],
      animals: [makeAnimal('a1', { species: 'Rabbit', cageLocation: 'R-1' })],
      cages: [{ ...makeCage('cg1'), species: 'Rabbit', label: 'R-1' }],
    });

    const result = migrateAnimalsToSpecies(snapshot, ['a1'], 'Goat');

    expect(result.cagesMigratedOrAdded).toBe(1);
    expect(result.snapshot.cages).toHaveLength(1);
    expect(result.snapshot.cages[0]).toMatchObject({ id: 'cg1', species: 'Goat' });
  });

  it('drops a full-species source cage when the target already has the same label', () => {
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit'), makeSpeciesProfile('Goat')],
      animals: [makeAnimal('a1', { species: 'Rabbit', cageLocation: 'R-1' })],
      cages: [
        { ...makeCage('cg-rabbit'), species: 'Rabbit', label: 'R-1' },
        { ...makeCage('cg-goat'), species: 'Goat', label: 'R-1' },
      ],
    });

    const result = migrateAnimalsToSpecies(snapshot, [], 'Goat', {
      migrateEntireSpecies: true,
      sourceSpeciesName: 'Rabbit',
    });

    expect(result.cagesMigratedOrAdded).toBe(0);
    expect(result.snapshot.cages).toHaveLength(1);
    expect(result.snapshot.cages[0].id).toBe('cg-goat');
  });

  it('keeps a shared source cage and adds no clone when the target already has the same label', () => {
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit'), makeSpeciesProfile('Goat')],
      animals: [
        makeAnimal('a1', { species: 'Rabbit', cageLocation: 'R-1' }),
        makeAnimal('a2', { species: 'Rabbit', cageLocation: 'R-1' }),
      ],
      cages: [
        { ...makeCage('cg-rabbit'), species: 'Rabbit', label: 'R-1' },
        { ...makeCage('cg-goat'), species: 'Goat', label: 'R-1' },
      ],
    });

    const result = migrateAnimalsToSpecies(snapshot, ['a1'], 'Goat');

    expect(result.cagesMigratedOrAdded).toBe(0);
    expect(result.snapshot.cages).toHaveLength(2);
    expect(result.snapshot.cages.find((c) => c.id === 'cg-rabbit')?.species).toBe('Rabbit');
  });

  it('skips cage bookkeeping for a moved animal with a blank pen label', () => {
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit'), makeSpeciesProfile('Goat')],
      animals: [makeAnimal('a1', { species: 'Rabbit', cageLocation: '' })],
      cages: [{ ...makeCage('cg1'), species: 'Rabbit', label: 'R-1' }],
    });

    const result = migrateAnimalsToSpecies(snapshot, ['a1'], 'Goat');

    expect(result.cagesMigratedOrAdded).toBe(0);
    expect(result.snapshot.cages[0].species).toBe('Rabbit');
  });

  it('migrates breedings with a blank parent, records linked only through a breeding, and litter allocations', () => {
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit'), makeSpeciesProfile('Goat')],
      animals: [
        makeAnimal('k', { species: 'Rabbit', sex: 'Male', sireId: '', damId: 'd' }),
        makeAnimal('d', { species: 'Rabbit', sex: 'Female' }),
      ],
      breedings: [
        { ...makeBreeding('br-sire-blank'), species: 'Rabbit', sireId: '', damId: 'k' },
        { ...makeBreeding('br-dam-blank'), species: 'Rabbit', sireId: 'k', damId: '' },
      ],
      tasks: [
        {
          ...makeTask('t-br'),
          species: 'Rabbit',
          linkedAnimalId: '',
          linkedBreedingId: 'br-sire-blank',
        },
      ],
      ledgerEntries: [
        {
          ...makeLedgerEntry('le-br'),
          species: 'Rabbit',
          linkedAnimalId: '',
          linkedBreedingId: 'br-sire-blank',
        },
      ],
      processingLogs: [
        {
          ...makeProcessingLog('pl-br'),
          species: 'Rabbit',
          linkedAnimalId: '',
          linkedBreedingId: 'br-sire-blank',
        },
      ],
      feedAllocations: [
        {
          ...makeAllocation('fa-br'),
          species: 'Rabbit',
          feedBatchId: '',
          targetType: 'litter',
          targetId: 'br-sire-blank',
        },
        {
          ...makeAllocation('fa-empty-litter'),
          species: 'Rabbit',
          feedBatchId: '',
          targetType: 'litter',
          targetId: '',
        },
      ],
    });

    const result = migrateAnimalsToSpecies(snapshot, ['k'], 'Goat');

    expect(result.animalsMigrated).toBe(1);
    expect(result.splitParentLinksCount).toBe(1);
    expect(result.breedingsMigrated).toBe(2);
    expect(result.tasksMigrated).toBe(1);
    expect(result.feedAllocationsMigrated).toBe(1);
    expect(result.snapshot.breedings.every((b) => b.species === 'Goat')).toBe(true);
    expect(result.snapshot.tasks[0].species).toBe('Goat');
    expect(result.snapshot.ledgerEntries?.[0].species).toBe('Goat');
    expect(result.snapshot.processingLogs?.[0].species).toBe('Goat');
    expect(result.snapshot.feedAllocations?.[0].species).toBe('Goat');
    expect(result.snapshot.feedAllocations?.[1].species).toBe('Rabbit');
  });

  it('splits a show by remaining results and by animals left in the source species', () => {
    const resultRow = (animalId: string) => ({
      animalId,
      classPlacement: '1',
      awards: [],
      judgeNotes: '',
      legsEarned: 0,
      eLegAttachments: [],
    });
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit'), makeSpeciesProfile('Goat')],
      animals: [
        makeAnimal('a1', { species: 'Rabbit' }),
        makeAnimal('a2', { species: 'Rabbit' }),
      ],
      shows: [
        {
          ...makeShow('sh-results'),
          species: 'Rabbit',
          enteredAnimalIds: ['a1'],
          results: [resultRow('a1'), resultRow('a2')],
        },
        {
          ...makeShow('sh-remaining'),
          species: 'Rabbit',
          enteredAnimalIds: ['a1'],
          results: [resultRow('a1')],
        },
      ],
    });

    const result = migrateAnimalsToSpecies(snapshot, ['a1'], 'Goat');

    expect(result.showsUpdated).toBe(2);
    expect(result.snapshot.shows).toHaveLength(4);
    expect(result.snapshot.shows.filter((s) => s.species === 'Goat')).toHaveLength(2);
    const originalResults = result.snapshot.shows.find((s) => s.id === 'sh-results');
    expect(originalResults?.enteredAnimalIds).toEqual([]);
    expect(originalResults?.results?.map((r) => r.animalId)).toEqual(['a2']);
    const originalRemaining = result.snapshot.shows.find((s) => s.id === 'sh-remaining');
    expect(originalRemaining?.enteredAnimalIds).toEqual([]);
    expect(originalRemaining?.results).toBeUndefined();
  });

  it('accepts a snapshot whose optional collections are absent', () => {
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit'), makeSpeciesProfile('Goat')],
      animals: [makeAnimal('a1', { species: 'Rabbit' })],
    });
    delete snapshot.ledgerEntries;
    delete snapshot.processingLogs;
    delete snapshot.youthProjectBooks;
    delete snapshot.clientContacts;
    delete snapshot.waitlistEntries;
    delete snapshot.animalReservations;
    delete snapshot.woolHarvests;
    delete snapshot.mileageLogs;
    delete snapshot.journalEntries;
    delete snapshot.judgeClubs;
    delete snapshot.judgeAssignments;
    delete snapshot.judgeExpenses;

    const result = migrateAnimalsToSpecies(snapshot, ['a1'], 'Goat');

    expect(result.animalsMigrated).toBe(1);
    expect(result.snapshot.ledgerEntries).toEqual([]);
    expect(result.snapshot.judgeExpenses).toEqual([]);
  });

  it('uses an empty source-species label when a moved animal has no species', () => {
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Goat')],
      animals: [makeAnimal('a1', { species: '', cageLocation: 'R-1' })],
    });

    const result = migrateAnimalsToSpecies(snapshot, ['a1'], 'Goat');

    expect(result.animalsMigrated).toBe(1);
    expect(result.sourceSpecies).toBe('');
    expect(result.snapshot.animals[0].species).toBe('Goat');
  });
});
