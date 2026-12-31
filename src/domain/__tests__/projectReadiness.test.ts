// @vitest-environment node
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, expect, it } from 'vitest';
import type {
  Animal,
  AnimalPhoto,
  BreedingRecord,
  CareLog,
  LedgerEntry,
  YouthProjectBook,
} from '../models';
import { makeAnimal } from './testFixtures';
import {
  evaluateProjectReadiness,
  isProjectReady,
} from '../projectReadiness';

const TS = '2026-01-15T12:00:00.000Z';

function makeProject(overrides: Partial<YouthProjectBook> = {}): YouthProjectBook {
  return {
    id: 'proj-1',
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
    ...overrides,
  };
}

function makeCareLog(animalId: string, overrides: Partial<CareLog> = {}): CareLog {
  return {
    id: 'log-1',
    species: 'Rabbit',
    animalId,
    dateIso: '2026-11-02',
    type: 'Weight Check',
    title: 'Weight Check',
    weightGrams: 4000,
    showLegEarned: false,
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function makePhoto(animalId: string): AnimalPhoto {
  return {
    id: 'photo-1',
    species: 'Rabbit',
    animalId,
    isPrimary: true,
    sortOrder: 0,
    caption: '',
    originalFileName: 'a.jpg',
    mimeType: 'image/jpeg',
    width: 100,
    height: 100,
    originalBytes: 1000,
    storedBytes: 1000,
    thumbnailDataUrl: '',
    dataUrl: '',
    createdAt: TS,
    updatedAt: TS,
  };
}

describe('WO-98 projectReadiness', () => {
  it('scores a fully ready project', () => {
    const project = makeProject({
      feedLogs: [{ id: 'fl-1', dateIso: '2026-11-02', feedType: 'Pellets', quantity: 5, unit: 'lbs', costCents: 1250 }],
      linkedBreedingIds: ['b-1'],
      status: 'Active',
    });
    const animal = makeAnimal('a-doe', { weightGrams: 4000, soldDateIso: '2026-11-20', salePriceCents: 7500 });
    const result = evaluateProjectReadiness(project, {
      animals: [animal],
      breedings: [{ id: 'b-1' } as BreedingRecord],
      ledgerEntries: [{ id: 'l-1', linkedProjectId: project.id } as LedgerEntry],
      careLogs: [makeCareLog('a-doe')],
      animalPhotos: [makePhoto('a-doe')],
      finalReportPrinted: true,
    });
    expect(result.completedCount).toBe(5);
    expect(result.totalCount).toBe(5);
    expect(result.isReady).toBe(true);
    expect(isProjectReady(result)).toBe(true);
  });

  it('is empty-state safe', () => {
    const result = evaluateProjectReadiness(null as unknown as Parameters<typeof evaluateProjectReadiness>[0]);
    expect(result.completedCount).toBe(0);
    expect(result.totalCount).toBe(5);
    expect(result.isReady).toBe(false);
    expect(result.steps.every((s) => s.statusLabel === 'Incomplete')).toBe(true);
  });

  it('marks sparse records honestly', () => {
    const project = makeProject({ feedLogs: [] });
    const animal = makeAnimal('a-doe', { weightGrams: 0 });
    const result = evaluateProjectReadiness(project, {
      animals: [animal],
      careLogs: [],
      animalPhotos: [],
    });
    expect(result.completedCount).toBe(0);
    const feed = result.steps.find((s) => s.id === 'feed-logs');
    expect(feed?.complete).toBe(false);
    expect(feed?.statusLabel).toBe('Incomplete');
  });

  it('counts weigh-ins from care logs when animal weight is zero', () => {
    const project = makeProject();
    const animal = makeAnimal('a-doe', { weightGrams: 0 });
    const result = evaluateProjectReadiness(project, {
      animals: [animal],
      careLogs: [makeCareLog('a-doe', { weightGrams: 3200 })],
    });
    const step = result.steps.find((s) => s.id === 'weigh-ins');
    expect(step?.complete).toBe(true);
  });

  it('does not count future/invaliddates as readiness', () => {
    const project = makeProject({ startDateIso: 'not-a-date', endDateIso: '2026-99-99' });
    const result = evaluateProjectReadiness(project, { animals: [] });
    expect(result.completedCount).toBe(0);
  });

  it('works from a YouthProjectSummary', () => {
    const project = makeProject({ feedLogs: [{ id: 'fl-1', dateIso: '2026-11-02', feedType: 'Pellets', quantity: 5, unit: 'lbs', costCents: 1250 }] });
    const animal = makeAnimal('a-doe', { weightGrams: 4000 });
    const summary = {
      project,
      enrolledAnimals: [animal],
      enrolledBreedings: [],
      linkedLedgerEntries: [],
      feedLogCount: 1,
      totalFeedQuantity: 5,
      totalFeedLogCostCents: 1250,
      ledgerIncomeCents: 0,
      ledgerExpenseCents: 0,
      enrolledAnimalSalesCents: 0,
      enrolledAnimalPurchaseCents: 0,
      totalIncomeCents: 0,
      totalExpenseCents: 0,
      cashNetCents: 0,
      inventoryDeltaCents: 0,
      netProjectProfitCents: 0,
    };
    const result = evaluateProjectReadiness(summary, { animalPhotos: [makePhoto('a-doe')], finalReportPrinted: true });
    expect(result.completedCount).toBe(4);
  });

  it('supports boundary: no enrolled animals means weigh-ins/photos incomplete', () => {
    const project = makeProject({ linkedAnimalIds: [] });
    const result = evaluateProjectReadiness(project, { animals: [] });
    expect(result.steps.find((s) => s.id === 'weigh-ins')?.complete).toBe(false);
    expect(result.steps.find((s) => s.id === 'show-photos')?.complete).toBe(false);
  });
});
