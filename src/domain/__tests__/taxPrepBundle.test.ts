/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { describe, expect, it } from 'vitest';
import { buildTaxPrepBundle, taxPrepBundleLines } from '../taxPrepBundle';
import type { LedgerEntry } from '../models';

const TS = '2026-10-01T12:00:00.000Z';

function entry(overrides: Partial<LedgerEntry> = {}): LedgerEntry {
  return {
    id: 'le-1',
    species: 'Rabbit',
    dateIso: '2026-06-15',
    entryType: 'expense',
    category: 'feed',
    amountCents: 1000,
    title: 'Feed',
    vendorOrParty: 'Co-op',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

describe('taxPrepBundle', () => {
  it('a normal year', () => {
    const records = [
      entry({ id: 'a', dateIso: '2026-03-01', entryType: 'income', category: 'animal_sale', amountCents: 50000 }),
      entry({ id: 'b', dateIso: '2026-04-01', entryType: 'expense', category: 'feed', amountCents: 12000 }),
      entry({ id: 'c', dateIso: '2026-05-01', entryType: 'expense', category: 'vet', amountCents: 3000 }),
      entry({ id: 'd', dateIso: '2026-06-01', entryType: 'expense', category: 'show_entry', amountCents: 1500 }),
      entry({ id: 'e', dateIso: '2026-07-01', entryType: 'expense', category: 'equipment', amountCents: 8000 }),
      entry({ id: 'f', dateIso: '2026-08-01', entryType: 'expense', category: 'supplies', amountCents: 900 }),
    ];
    const bundle = buildTaxPrepBundle(2026, records);
    expect(bundle.year).toBe(2026);
    expect(bundle.salesIncomeCents).toBe(50000);
    expect(bundle.feedAndHayCents).toBe(12000);
    expect(bundle.veterinaryAndHealthCents).toBe(3000);
    expect(bundle.showsAndEntryFeesCents).toBe(1500);
    expect(bundle.equipmentCents).toBe(8000);
    expect(bundle.otherExpensesCents).toBe(900);
    expect(bundle.totalIncomeCents).toBe(50000);
    expect(bundle.totalExpensesCents).toBe(25400);
    expect(bundle.netCents).toBe(24600);
  });

  it('a year with only expenses', () => {
    const records = [
      entry({ id: 'a', dateIso: '2026-03-01', entryType: 'expense', category: 'feed', amountCents: 4000 }),
    ];
    const bundle = buildTaxPrepBundle(2026, records);
    expect(bundle.totalIncomeCents).toBe(0);
    expect(bundle.totalExpensesCents).toBe(4000);
    expect(bundle.netCents).toBe(-4000);
  });

  it('a loss', () => {
    const records = [
      entry({ id: 'a', dateIso: '2026-03-01', entryType: 'income', category: 'animal_sale', amountCents: 1000 }),
      entry({ id: 'b', dateIso: '2026-04-01', entryType: 'expense', category: 'feed', amountCents: 42100 }),
    ];
    const bundle = buildTaxPrepBundle(2026, records);
    expect(bundle.netCents).toBe(-41100);
    const lines = taxPrepBundleLines(bundle);
    expect(lines).toContain('Net: -$411.00');
  });

  it('an empty list', () => {
    const bundle = buildTaxPrepBundle(2026, []);
    expect(bundle.totalIncomeCents).toBe(0);
    expect(bundle.totalExpensesCents).toBe(0);
    expect(bundle.netCents).toBe(0);
  });

  it('a bad amount row is skipped', () => {
    const records = [
      entry({ id: 'a', dateIso: '2026-03-01', entryType: 'expense', category: 'feed', amountCents: Number.NaN as any }),
      entry({ id: 'b', dateIso: '2026-04-01', entryType: 'expense', category: 'feed', amountCents: 2000 }),
    ];
    const bundle = buildTaxPrepBundle(2026, records);
    expect(bundle.feedAndHayCents).toBe(2000);
  });

  it('a record from another year is left out', () => {
    const records = [
      entry({ id: 'a', dateIso: '2025-03-01', entryType: 'income', category: 'animal_sale', amountCents: 99999 }),
      entry({ id: 'b', dateIso: '2026-04-01', entryType: 'expense', category: 'feed', amountCents: 1000 }),
    ];
    const bundle = buildTaxPrepBundle(2026, records);
    expect(bundle.salesIncomeCents).toBe(0);
    expect(bundle.feedAndHayCents).toBe(1000);
  });

  it('a missing year is safe', () => {
    const records = [entry({ id: 'a', dateIso: '2026-03-01', amountCents: 1000 })];
    expect(() => buildTaxPrepBundle(undefined as any, records)).not.toThrow();
    const bundle = buildTaxPrepBundle(undefined as any, records);
    expect(bundle.totalIncomeCents + bundle.totalExpensesCents).toBe(0);
  });

  it('lines shape', () => {
    const records = [
      entry({ id: 'a', dateIso: '2026-03-01', entryType: 'expense', category: 'feed', amountCents: 123456 }),
    ];
    const bundle = buildTaxPrepBundle(2026, records);
    const lines = taxPrepBundleLines(bundle);
    expect(lines[1]).toBe('Feed and hay: $1,234.56');
  });
});
