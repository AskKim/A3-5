// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * T5-04b Morning Barn Briefing: readable text renders with speech switched off, and a missing
 * withdrawal clear date shows the shared HOLD warning.
 */
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MorningBarnBriefingCard } from '../MorningBarnBriefingCard';
import { makeAnimal, makeEmptySnapshot, makeSettings, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import type { CareLog, WorkspaceTask } from '../../domain/models';

const TODAY = '2027-01-01';
const TS = '2026-12-01T00:00:00.000Z';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Morning Barn Briefing', () => {
  it('renders the readable briefing with speech off and names a missing clear date', async () => {
    vi.stubGlobal('SpeechSynthesisUtterance', undefined);
    Object.defineProperty(window, 'speechSynthesis', {
      value: undefined,
      configurable: true,
      writable: true,
    });

    const species = makeSpeciesProfile('Rabbit');
    const animal = makeAnimal('a1', { name: 'Hazel', species: 'Rabbit' });
    const task: WorkspaceTask = {
      id: 't1',
      species: 'Rabbit',
      title: 'Feed the rabbits',
      category: 'Care',
      priority: 'High',
      dueDateIso: TODAY,
      linkedAnimalId: '',
      linkedAnimalName: '',
      linkedBreedingId: '',
      completed: false,
      createdAt: TS,
      updatedAt: TS,
    };
    const log: CareLog = {
      id: 'l1',
      species: 'Rabbit',
      animalId: animal.id,
      dateIso: '',
      type: 'Health / Vet',
      title: 'Health / Vet',
      weightGrams: 0,
      showLegEarned: false,
      medicationName: 'Oxytetracycline',
      withdrawalDays: 10,
      withdrawalClearDateIso: '',
      notes: '',
      createdAt: TS,
      updatedAt: TS,
    };
    const snapshot = makeEmptySnapshot({
      settings: makeSettings({
        lastBackupMeta: { exportedAtIso: '2026-12-30T12:00:00.000Z', format: 'zip' },
      }),
      animals: [animal],
      tasks: [task],
      careLogs: [log],
    });

    render(
      <MorningBarnBriefingCard
        todayIso={TODAY}
        nowMs={Date.parse('2027-01-01T15:00:00.000Z')}
        speciesProfile={species}
        animals={[animal]}
        tasks={[task]}
        breedings={[]}
        careLogs={[log]}
        snapshot={snapshot}
      />
    );

    await act(async () => {
      await Promise.resolve();
    });

    expect(screen.getByRole('heading', { name: 'Morning Barn Briefing' })).toBeTruthy();
    expect(screen.getByText('Feed the rabbits — due today.')).toBeTruthy();
    expect(screen.getByText(/Missing clear date — HOLD/)).toBeTruthy();
    expect(screen.getByText(/^Last backup: /)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Play' })).toBeNull();
  });
});
