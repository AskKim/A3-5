/**
 * @license
 * SPDX-FileCopyrightText: 2024-2026 AskKim
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * BCS-OLD-SCORES-1: a new 1–9 score keeps its scale tag through backup JSON, and an old
 * untagged 1–5 score keeps its stored number and no tag.
 */
import { describe, expect, it } from 'vitest';
import type { CareLog } from '../models';
import { exportWorkspaceBackupJson, parseWorkspaceBackupJson } from '../syncAndExports';
import { makeAnimal, makeEmptySnapshot, makeSettings } from './testFixtures';

const TS = '2026-12-15T12:00:00.000Z';

function bcsLog(overrides: Partial<CareLog>): CareLog {
  return {
    id: 'log-bcs',
    species: 'Rabbit',
    animalId: 'a-1',
    dateIso: '2026-11-01',
    type: 'Health Score / BCS',
    title: 'Body Condition Score (3)',
    weightGrams: 0,
    showLegEarned: false,
    bodyConditionScore: 3,
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

describe('BCS old scores in backup JSON', () => {
  it('keeps an old untagged 3 without rewriting it and round-trips a new 7 with its 1–9 tag', () => {
    const oldLog = bcsLog({ id: 'log-old', bodyConditionScore: 3 });
    const newLog = bcsLog({
      id: 'log-new',
      bodyConditionScore: 7,
      bodyConditionScale: 9,
      title: 'Body Condition Score (7/9)',
    });
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('a-1')],
      careLogs: [oldLog, newLog],
    });

    const exportedRaw = JSON.parse(exportWorkspaceBackupJson(snapshot));
    expect(exportedRaw.careLogs[0]).toMatchObject({ id: 'log-old', bodyConditionScore: 3 });
    expect(exportedRaw.careLogs[0].bodyConditionScale).toBeUndefined();
    expect(exportedRaw.careLogs[1]).toMatchObject({
      id: 'log-new',
      bodyConditionScore: 7,
      bodyConditionScale: 9,
    });

    const restored = parseWorkspaceBackupJson(exportWorkspaceBackupJson(snapshot), makeSettings());
    const restoredOld = restored.careLogs.find((l) => l.id === 'log-old');
    const restoredNew = restored.careLogs.find((l) => l.id === 'log-new');
    expect(restoredOld?.bodyConditionScore).toBe(3);
    expect(restoredOld?.bodyConditionScale).toBeUndefined();
    expect(restoredNew?.bodyConditionScore).toBe(7);
    expect(restoredNew?.bodyConditionScale).toBe(9);
    expect(oldLog.bodyConditionScore).toBe(3);
    expect(oldLog.bodyConditionScale).toBeUndefined();
  });
});
