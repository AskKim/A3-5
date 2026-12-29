/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Pins the bulk herd patch builder: one field at a time, an empty selection
 * is safe, a bad weight is refused, and sample animals stay sample.
 * PART 2 — FOR AI / DEVELOPERS: Focused unit suite over `src/domain/bulkHerdUpdates.ts`.
 */
import { describe, expect, it } from 'vitest';
import {
  buildBulkHerdUpdate,
  parseBulkCareWeight,
  resolveBulkHerdTargets,
} from '../bulkHerdUpdates';
import { isSampleTestingId } from '../models';
import type { Animal } from '../models';
import { parseWeightInputToGrams } from '../models/weightInput';
import { makeAnimal } from './testFixtures';

function animal(id: string, overrides: Partial<Animal> = {}): Animal {
  return makeAnimal(id, {
    name: id,
    species: 'Rabbit',
    status: 'Active',
    cageLocation: 'R-1',
    notes: 'keep these notes',
    forSale: false,
    ...overrides,
  });
}

describe('buildBulkHerdUpdate assignCage', () => {
  it('changes only cageLocation and leaves every other field alone', () => {
    const a = animal('a-1', { cageLocation: 'R-1', notes: 'Nestbox note', status: 'Junior' });
    const b = animal('a-2', { cageLocation: 'R-2', notes: 'Second note', status: 'Active' });

    const result = buildBulkHerdUpdate({
      action: 'assignCage',
      animals: [a, b],
      animalIds: ['a-1', 'a-2'],
      cageLocation: '  R-9  ',
    });

    expect(result.ok).toBe(true);
    if (!result.ok || result.action !== 'assignCage') return;
    expect(result.updatedCount).toBe(2);
    expect(result.patches.map((patch) => patch.animalId)).toEqual(['a-1', 'a-2']);
    expect(result.patches[0]?.changes).toEqual({ cageLocation: 'R-9' });

    const patchedA = { ...a, ...result.patches[0]!.changes };
    expect(patchedA).toEqual({ ...a, cageLocation: 'R-9' });
    expect(patchedA.notes).toBe('Nestbox note');
    expect(patchedA.status).toBe('Junior');
  });

  it('is deterministic, deduplicates ids and skips offloaded, deleted and missing rows', () => {
    const a = animal('a-1');
    const offloaded = animal('a-off', { offloadedColdKey: 'cold-1' });
    const deleted = animal('a-del', { deletedAtIso: '2026-01-01T00:00:00.000Z' });

    const first = buildBulkHerdUpdate({
      action: 'assignCage',
      animals: [a, offloaded, deleted],
      animalIds: ['a-off', 'a-1', 'a-1', 'a-del', 'missing'],
      cageLocation: 'R-4',
    });
    const second = buildBulkHerdUpdate({
      action: 'assignCage',
      animals: [a, offloaded, deleted],
      animalIds: ['a-off', 'a-1', 'a-1', 'a-del', 'missing'],
      cageLocation: 'R-4',
    });

    expect(first).toEqual(second);
    if (!first.ok || first.action !== 'assignCage') return;
    expect(first.patches.map((patch) => patch.animalId)).toEqual(['a-1']);
    expect(first.updatedCount).toBe(1);
    expect(first.skippedIds).toEqual(['a-off', 'a-del', 'missing']);
  });

  it('treats an empty selection as safe and refuses a blank cage', () => {
    const empty = buildBulkHerdUpdate({
      action: 'assignCage',
      animals: [animal('a-1')],
      animalIds: [],
      cageLocation: 'R-7',
    });
    expect(empty).toEqual({
      ok: true,
      action: 'assignCage',
      updatedCount: 0,
      patches: [],
      skippedIds: [],
    });

    const blank = buildBulkHerdUpdate({
      action: 'assignCage',
      animals: [animal('a-1')],
      animalIds: ['a-1'],
      cageLocation: '   ',
    });
    expect(blank).toEqual({ ok: false, action: 'assignCage', error: 'Enter a cage location.' });
  });
});

describe('buildBulkHerdUpdate setStatus', () => {
  it('changes only status and never wipes cage, notes or other fields', () => {
    const a = animal('a-1', {
      status: 'Active',
      cageLocation: 'Hutch B-2',
      notes: 'Keep for breeding',
      forSale: true,
      weightGrams: 2100,
    });

    const result = buildBulkHerdUpdate({
      action: 'setStatus',
      animals: [a],
      animalIds: ['a-1'],
      status: 'Retired',
    });

    expect(result.ok).toBe(true);
    if (!result.ok || result.action !== 'setStatus') return;
    expect(result.patches[0]?.changes).toEqual({ status: 'Retired' });
    const patched = { ...a, ...result.patches[0]!.changes };
    expect(patched).toEqual({ ...a, status: 'Retired' });
    expect(patched.cageLocation).toBe('Hutch B-2');
    expect(patched.notes).toBe('Keep for breeding');
    expect(patched.forSale).toBe(true);
    expect(patched.weightGrams).toBe(2100);
  });

  it('changes For Sale only when the keeper chose it, and is safe on an empty selection', () => {
    const a = animal('a-1', { status: 'Active', forSale: false });
    const marked = buildBulkHerdUpdate({
      action: 'setStatus',
      animals: [a],
      animalIds: ['a-1'],
      status: 'Active',
      forSale: true,
    });
    expect(marked.ok).toBe(true);
    if (!marked.ok || marked.action !== 'setStatus') return;
    expect(marked.patches[0]?.changes).toEqual({ status: 'Active', forSale: true });

    const unchanged = buildBulkHerdUpdate({
      action: 'setStatus',
      animals: [a],
      animalIds: ['a-1'],
      status: 'Junior',
    });
    expect(unchanged.ok).toBe(true);
    if (!unchanged.ok || unchanged.action !== 'setStatus') return;
    expect(unchanged.patches[0]?.changes).toEqual({ status: 'Junior' });

    const empty = buildBulkHerdUpdate({
      action: 'setStatus',
      animals: [a],
      animalIds: [],
      status: 'Retired',
    });
    expect(empty).toEqual({
      ok: true,
      action: 'setStatus',
      updatedCount: 0,
      patches: [],
      skippedIds: [],
    });
  });

  it('refuses a status that is not one of the herd statuses', () => {
    const result = buildBulkHerdUpdate({
      action: 'setStatus',
      animals: [animal('a-1')],
      animalIds: ['a-1'],
      status: 'For Sale' as never,
    });
    expect(result.ok).toBe(false);
  });
});

describe('buildBulkHerdUpdate logGroupWeightOrCare', () => {
  it('accepts a decimal weight and a # lb/oz weight through the shared parser', () => {
    const a = animal('a-1');
    const b = animal('a-2');

    const decimal = buildBulkHerdUpdate({
      action: 'logGroupWeightOrCare',
      animals: [a, b],
      animalIds: ['a-1', 'a-2'],
      species: 'Rabbit',
      type: 'Weight Check',
      dateIso: '2026-12-28',
      weightInput: '9.5',
      weightUnit: 'lbs_oz',
      notes: '  Litter weigh-in  ',
    });
    expect(decimal.ok).toBe(true);
    if (!decimal.ok || decimal.action !== 'logGroupWeightOrCare') return;
    expect(decimal.updatedCount).toBe(2);
    expect(decimal.careLogs[0]?.draft.weightGrams).toBe(parseWeightInputToGrams('9.5', 'lbs_oz'));
    expect(decimal.careLogs[0]?.draft.weightGrams).toBeGreaterThan(0);
    expect(decimal.careLogs[0]?.draft.notes).toBe('Litter weigh-in');
    expect(decimal.careLogs[0]?.draft.title).toBe('Weight Check');
    expect(decimal.careLogs[0]?.draft.showLegEarned).toBe(false);
    expect(decimal.careLogs.map((entry) => entry.animalId)).toEqual(['a-1', 'a-2']);

    const hash = buildBulkHerdUpdate({
      action: 'logGroupWeightOrCare',
      animals: [a],
      animalIds: ['a-1'],
      species: 'Rabbit',
      type: 'Weight Check',
      dateIso: '2026-12-28',
      weightInput: '9#5',
      weightUnit: 'lbs_oz_hash',
    });
    expect(hash.ok).toBe(true);
    if (!hash.ok || hash.action !== 'logGroupWeightOrCare') return;
    expect(hash.careLogs[0]?.draft.weightGrams).toBe(parseWeightInputToGrams('9#5', 'lbs_oz_hash'));
    expect(hash.careLogs[0]?.draft.weightGrams).not.toBe(
      parseWeightInputToGrams('9.5', 'lbs_oz_hash')
    );
  });

  it('rejects a bad weight and never saves it as unweighed', () => {
    const base = {
      action: 'logGroupWeightOrCare' as const,
      animals: [animal('a-1')],
      animalIds: ['a-1'],
      species: 'Rabbit',
      type: 'Weight Check' as const,
      dateIso: '2026-12-28',
      weightUnit: 'lbs_oz_hash' as const,
    };

    for (const bad of ['abc', '9#16', '0', '-4', '1e400']) {
      const result = buildBulkHerdUpdate({ ...base, weightInput: bad });
      expect(result.ok).toBe(false);
    }
    const blankWeightCheck = buildBulkHerdUpdate({ ...base, weightInput: '  ' });
    expect(blankWeightCheck).toEqual({
      ok: false,
      action: 'logGroupWeightOrCare',
      error: 'Type a weight for a Weight Check.',
    });

    expect(parseBulkCareWeight('9#16', 'lbs_oz', 'Weight Check').ok).toBe(false);
    expect(parseBulkCareWeight('9.5', 'kg', 'Weight Check')).toEqual({
      ok: true,
      weightGrams: parseWeightInputToGrams('9.5', 'kg'),
    });
  });

  it('allows a care log without a weight, validates the date and is safe on an empty selection', () => {
    const care = buildBulkHerdUpdate({
      action: 'logGroupWeightOrCare',
      animals: [animal('a-1')],
      animalIds: ['a-1'],
      species: 'Rabbit',
      type: 'Grooming & Hoof',
      dateIso: '2026-12-28',
      weightInput: '',
      weightUnit: 'grams',
    });
    expect(care.ok).toBe(true);
    if (!care.ok || care.action !== 'logGroupWeightOrCare') return;
    expect(care.careLogs[0]?.draft.weightGrams).toBe(0);
    expect(care.careLogs[0]?.draft.type).toBe('Grooming & Hoof');

    const badDate = buildBulkHerdUpdate({
      action: 'logGroupWeightOrCare',
      animals: [animal('a-1')],
      animalIds: ['a-1'],
      species: 'Rabbit',
      type: 'Grooming & Hoof',
      dateIso: '28/12/2026',
      weightInput: '',
      weightUnit: 'grams',
    });
    expect(badDate).toEqual({
      ok: false,
      action: 'logGroupWeightOrCare',
      error: 'Choose a valid entry date.',
    });

    const empty = buildBulkHerdUpdate({
      action: 'logGroupWeightOrCare',
      animals: [animal('a-1')],
      animalIds: [],
      species: 'Rabbit',
      type: 'Weight Check',
      dateIso: '2026-12-28',
      weightInput: 'not a weight',
      weightUnit: 'grams',
    });
    expect(empty).toEqual({
      ok: true,
      action: 'logGroupWeightOrCare',
      updatedCount: 0,
      careLogs: [],
      skippedIds: [],
    });
  });
});

describe('bulk herd updates keep sample animals sample', () => {
  const TS = '2026-01-01T00:00:00.000Z';
  const sample = animal('seed-rabbit-1', {
    name: 'Sample Willow',
    createdAt: TS,
    updatedAt: TS,
    sireId: 'seed-rabbit-sire',
    damId: 'seed-rabbit-dam',
  });

  it('never changes identity, parent links or timestamps on a sample animal', () => {
    expect(isSampleTestingId(sample.id)).toBe(true);

    const cage = buildBulkHerdUpdate({
      action: 'assignCage',
      animals: [sample],
      animalIds: [sample.id],
      cageLocation: 'R-4',
    });
    expect(cage.ok).toBe(true);
    if (!cage.ok || cage.action !== 'assignCage') return;
    const afterCage = { ...sample, ...cage.patches[0]!.changes };
    expect(afterCage).toEqual({ ...sample, cageLocation: 'R-4' });
    expect(isSampleTestingId(afterCage.id)).toBe(true);
    expect(afterCage.id).toBe(sample.id);
    expect(afterCage.sireId).toBe(sample.sireId);
    expect(afterCage.damId).toBe(sample.damId);
    expect(afterCage.createdAt).toBe(sample.createdAt);

    const status = buildBulkHerdUpdate({
      action: 'setStatus',
      animals: [sample],
      animalIds: [sample.id],
      status: 'Archived',
    });
    expect(status.ok).toBe(true);
    if (!status.ok || status.action !== 'setStatus') return;
    const afterStatus = { ...sample, ...status.patches[0]!.changes };
    expect(afterStatus).toEqual({ ...sample, status: 'Archived' });
    expect(isSampleTestingId(afterStatus.id)).toBe(true);
    expect(afterStatus.createdAt).toBe(sample.createdAt);
  });

  it('writes the caretaker care entry against the sample animal id unchanged', () => {
    const care = buildBulkHerdUpdate({
      action: 'logGroupWeightOrCare',
      animals: [sample],
      animalIds: [sample.id],
      species: 'Rabbit',
      type: 'Weight Check',
      dateIso: '2026-12-28',
      weightInput: '2#4',
      weightUnit: 'lbs_oz_hash',
    });
    expect(care.ok).toBe(true);
    if (!care.ok || care.action !== 'logGroupWeightOrCare') return;
    expect(care.careLogs[0]?.draft.animalId).toBe('seed-rabbit-1');
    expect(isSampleTestingId(care.careLogs[0]?.draft.animalId)).toBe(true);
  });

  it('lists resolvable targets in selection order', () => {
    const own = animal('own-1');
    const listed = resolveBulkHerdTargets([sample, own], ['own-1', 'missing', 'own-1', sample.id]);
    expect(listed.targets.map((entry) => entry.id)).toEqual(['own-1', 'seed-rabbit-1']);
    expect(listed.skippedIds).toEqual(['missing']);
  });
});
