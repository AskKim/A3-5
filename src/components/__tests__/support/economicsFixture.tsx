// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Shared fixture for the economics workspace's module tests: one species, one animal, a ledger with
 * an expense and a sale, a processed and a scheduled harvest, and a 4-H project with one feed log.
 * Every handler is a spy, so the module tests assert what the panel renders and what it calls.
 */
import { render } from '@testing-library/react';
import { vi } from 'vitest';
import { EconomicsLedgerScreen } from '../../EconomicsLedgerScreen';
import type { ActiveSpeciesData } from '../../../hooks/workspaceStore/storeFacades';
import type { LedgerEntry, ProcessingLog, WorkspaceSnapshot, YouthProjectBook } from '../../../domain/models';
import { addDaysIso, todayDateIso } from '../../../domain/models';
import { makeAnimal, makeEmptySnapshot, makeSettings, makeSpeciesProfile } from '../../../domain/__tests__/testFixtures';
import { activeDataFrom } from '../activeSpeciesDataFixture';
import type { WorkspaceSettings } from '../../../domain/models';

const TS = '2026-01-15T12:00:00.000Z';

export const ledgerEntry = (o: Partial<LedgerEntry> & Pick<LedgerEntry, 'id'>): LedgerEntry => ({
  species: 'Rabbit',
  dateIso: '2026-11-05',
  entryType: 'expense',
  category: 'feed',
  amountCents: 2500,
  title: 'Pine shavings',
  vendorOrParty: 'Tractor Supply',
  notes: '',
  createdAt: TS,
  updatedAt: TS,
  ...o,
});

export const processingLog = (o: Partial<ProcessingLog> & Pick<ProcessingLog, 'id'>): ProcessingLog => ({
  species: 'Rabbit',
  title: 'November Fryers',
  scheduledDateIso: '',
  harvestDateIso: '',
  status: 'Processed',
  animalCount: 4,
  liveWeightGrams: 8000,
  dressedWeightGrams: 4000,
  peltCount: 2,
  peltGrade: 'Prime',
  peltColorNotes: '',
  notes: '',
  createdAt: TS,
  updatedAt: TS,
  ...o,
});

export const projectBook = (o: Partial<YouthProjectBook> & Pick<YouthProjectBook, 'id'>): YouthProjectBook => ({
  species: 'Rabbit',
  organization: '4-H',
  projectTitle: 'Rabbit SAE',
  memberName: 'Ada',
  clubOrChapter: 'Clover Kids',
  leaderOrAdvisor: 'Ms. Reed',
  projectYear: '2026',
  startDateIso: '2026-01-10',
  endDateIso: '',
  status: 'Active',
  linkedAnimalIds: ['a-doe'],
  linkedBreedingIds: [],
  startingInventoryValueCents: 5000,
  endingInventoryValueCents: 0,
  feedLogs: [],
  goalsAndReflection: '',
  showAndCommunityNotes: '',
  notes: '',
  createdAt: TS,
  updatedAt: TS,
  ...o,
});

export function workspace(): {
  activeData: ActiveSpeciesData;
  settings: WorkspaceSettings;
  snapshot: WorkspaceSnapshot;
} {
  const settings = makeSettings({ preferredUnit: 'grams' });
  const snapshot: WorkspaceSnapshot = makeEmptySnapshot({
    settings,
    speciesProfiles: [makeSpeciesProfile('Rabbit')],
    animals: [makeAnimal('a-doe', { name: 'Willow', sex: 'Female', tattoo: 'A-9' })],
    ledgerEntries: [
      ledgerEntry({ id: 'led-1', linkedAnimalId: 'a-doe' }),
      ledgerEntry({
        id: 'led-2',
        dateIso: '2026-11-20',
        entryType: 'income',
        category: 'animal_sale',
        amountCents: 7500,
        title: 'Sale of Clover',
        vendorOrParty: 'Buyer',
        notes: 'picked up at fair',
      }),
    ],
    processingLogs: [
      processingLog({
        id: 'proc-1',
        scheduledDateIso: '2026-11-01',
        harvestDateIso: '2026-11-10',
        processingCostCents: 1500,
        meatValueCents: 9000,
        peltValueCents: 2000,
      }),
      processingLog({
        id: 'proc-2',
        title: 'December Fryers',
        status: 'Scheduled',
        scheduledDateIso: addDaysIso(todayDateIso(), -3),
        liveWeightGrams: 0,
        dressedWeightGrams: 0,
        peltCount: 0,
        peltGrade: '',
      }),
    ],
    youthProjectBooks: [
      projectBook({
        id: 'proj-1',
        feedLogs: [
          { id: 'fl-1', dateIso: '2026-11-02', feedType: 'Pellets', quantity: 5, unit: 'lbs', costCents: 1250 },
        ],
      }),
    ],
  });
  const activeData: ActiveSpeciesData = activeDataFrom(snapshot);
  return { activeData, settings, snapshot };
}

export function renderEconomics(
  overrides: { youthProjectBooks?: YouthProjectBook[]; processingLogs?: ProcessingLog[] } = {}
) {
  const base = workspace();
  const settings = base.settings;
  const activeData: ActiveSpeciesData = {
    ...base.activeData,
    ...(overrides.youthProjectBooks ? { youthProjectBooks: overrides.youthProjectBooks } : {}),
    ...(overrides.processingLogs ? { processingLogs: overrides.processingLogs } : {}),
  };
  const spies = {
    onBackToHub: vi.fn(),
    onOpenAnimal: vi.fn(),
    onSaveLedgerEntry: vi.fn(async () => true),
    onDeleteLedgerEntry: vi.fn(),
    onSaveProcessingLog: vi.fn(async () => true),
    onDeleteProcessingLog: vi.fn(),
    onSaveYouthProjectBook: vi.fn(async () => true),
    onDeleteYouthProjectBook: vi.fn(),
    onSaveMileageLog: vi.fn(async () => true),
    onDeleteMileageLog: vi.fn(),
  };
  const view = render(
    <EconomicsLedgerScreen
      activeData={activeData}
      settings={settings}
      onBackToHub={spies.onBackToHub}
      onOpenAnimal={spies.onOpenAnimal}
      onSaveLedgerEntry={spies.onSaveLedgerEntry}
      onDeleteLedgerEntry={spies.onDeleteLedgerEntry}
      onSaveProcessingLog={spies.onSaveProcessingLog}
      onDeleteProcessingLog={spies.onDeleteProcessingLog}
      onSaveYouthProjectBook={spies.onSaveYouthProjectBook}
      onDeleteYouthProjectBook={spies.onDeleteYouthProjectBook}
      onSaveMileageLog={spies.onSaveMileageLog}
      onDeleteMileageLog={spies.onDeleteMileageLog}
    />
  );
  return { ...spies, ...view };
}
