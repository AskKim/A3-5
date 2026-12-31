import { describe, expect, it } from 'vitest';
import { createEmptyPedigreeOcrSlots } from '../importers/pedigreeOcrParser';
import {
  swapOcrDraftSireDam,
  isSuspiciousOcrSlot,
  clampOcrPreviewZoom,
  isValidOcrDateIso,
  addDaysOcrUtcIso,
} from '../ocrDraftSwap';

function makeSlots(): ReturnType<typeof createEmptyPedigreeOcrSlots> {
  const slots = createEmptyPedigreeOcrSlots('Holland Lop');
  const sire = slots.find((s) => s.slotKey === 'sire')!;
  sire.name = 'Sire Name';
  sire.included = true;
  const dam = slots.find((s) => s.slotKey === 'dam')!;
  dam.name = 'Dam Name';
  dam.included = true;
  return slots;
}

describe('ocrDraftSwap (WO-101)', () => {
  it('swaps sire and dam branches without losing edited slots', () => {
    const slots = makeSlots();
    const next = swapOcrDraftSireDam(slots);
    expect(next.find((s) => s.slotKey === 'sire')?.name).toBe('Dam Name');
    expect(next.find((s) => s.slotKey === 'dam')?.name).toBe('Sire Name');
    expect(slots.find((s) => s.slotKey === 'sire')?.name).toBe('Sire Name');
  });

  it('swaps deeper generations symmetrically', () => {
    const slots = createEmptyPedigreeOcrSlots('');
    const pgs = slots.find((s) => s.slotKey === 'pgs')!;
    pgs.name = 'PGS';
    pgs.included = true;
    const mgs = slots.find((s) => s.slotKey === 'mgs')!;
    mgs.name = 'MGS';
    mgs.included = true;
    const next = swapOcrDraftSireDam(slots);
    expect(next.find((s) => s.slotKey === 'pgs')?.name).toBe('MGS');
    expect(next.find((s) => s.slotKey === 'mgs')?.name).toBe('PGS');
  });

  it('is empty-safe', () => {
    expect(swapOcrDraftSireDam(null as any)).toEqual([]);
    expect(swapOcrDraftSireDam([])).toEqual([]);
    expect(swapOcrDraftSireDam(undefined as any)).toEqual([]);
  });

  it('handles sparse arrays', () => {
    const partial = [createEmptyPedigreeOcrSlots('')[0]];
    const next = swapOcrDraftSireDam(partial);
    expect(Array.isArray(next)).toBe(true);
  });

  it('flags suspicious slots', () => {
    const slots = createEmptyPedigreeOcrSlots('');
    const sire = slots.find((s) => s.slotKey === 'sire')!;
    sire.included = true;
    sire.sex = 'Female';
    expect(isSuspiciousOcrSlot(sire)).toBe(true);
  });

  it('clamps zoom', () => {
    expect(clampOcrPreviewZoom(10)).toBe(4);
    expect(clampOcrPreviewZoom(0)).toBe(1);
    expect(clampOcrPreviewZoom(NaN)).toBe(1);
  });

  it('validates dates', () => {
    expect(isValidOcrDateIso('2025-01-01')).toBe(true);
    expect(isValidOcrDateIso('2025-13-01')).toBe(false);
    expect(isValidOcrDateIso('nope')).toBe(false);
    expect(addDaysOcrUtcIso('2025-01-01', 1)).toBe('2025-01-02');
  });
});
