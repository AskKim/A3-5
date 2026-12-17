// @vitest-environment node
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A real calendar names the same missing buck in many pairings. The writer must
 * add that animal once, then link every breeding to the same record.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Guards for `buildCalendarImportBreedingWriter`'s per-batch animal cache.
 */
import { describe, expect, it, vi } from 'vitest';
import type { Animal } from '../../domain/models';
import type { CalendarImportApplyRow } from '../CalendarImportModal';
import { buildCalendarImportBreedingWriter } from '../calendarImportWrite';

function row(overrides: Partial<CalendarImportApplyRow>): CalendarImportApplyRow {
  return {
    eventId: 'e1',
    speciesName: 'Rabbit',
    bredDateIso: '2026-09-02',
    status: 'Bred',
    sire: null,
    sireName: 'B478',
    dam: null,
    damName: 'B271',
    ...overrides,
  };
}

describe('buildCalendarImportBreedingWriter — missing animals are added once', () => {
  it('reuses one newly created sire across every pairing that names him', async () => {
    const savedNames: string[] = [];
    const saveAnimal = vi.fn(async (draft: { name: string; sex: string }) => {
      savedNames.push(`${draft.name}:${draft.sex}`);
      return `new-animal-${savedNames.length}`;
    });
    const logged: Array<{ sireId: string; damId: string }> = [];
    const logBreedingWithCascade = vi.fn(async (params: { sire: Animal; dam: Animal }) => {
      logged.push({ sireId: params.sire.id, damId: params.dam.id });
      return true;
    });
    const writer = buildCalendarImportBreedingWriter({
      saveAnimal: saveAnimal as never,
      logBreedingWithCascade: logBreedingWithCascade as never,
    })!;

    const created = await writer([
      row({ eventId: 'e1', damName: 'B271' }),
      row({ eventId: 'e2', damName: 'B272' }),
    ]);

    expect(created).toBe(2);
    expect(savedNames.filter((entry) => entry.startsWith('B478:'))).toHaveLength(1);
    expect(logged).toHaveLength(2);
    expect(logged[0].sireId).toBe(logged[1].sireId);
    expect(logged[0].damId).not.toBe(logged[1].damId);
  });
});
