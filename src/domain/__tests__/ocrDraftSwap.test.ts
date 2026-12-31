import { describe, expect, it } from 'vitest';
import { createEmptyPedigreeOcrSlots } from '../importers/pedigreeOcrParser';
import { emptyOrSuspiciousSlots, swapSireDam } from '../ocrDraftSwap';

function makeDraft() {
  const slots = createEmptyPedigreeOcrSlots('Holland Lop');
  const sire = slots.find((s) => s.slotKey === 'sire')!;
  sire.name = 'Sire Name';
  sire.included = true;
  const dam = slots.find((s) => s.slotKey === 'dam')!;
  dam.name = 'Dam Name';
  dam.included = true;
  const pgs = slots.find((s) => s.slotKey === 'pgs')!;
  pgs.name = 'PGS';
  pgs.included = true;
  return slots;
}

describe('ocrDraftSwap (WO-101)', () => {
  it('swapSireDam moves the sire and dam branches', () => {
    const next = swapSireDam(makeDraft());
    expect(next.find((s) => s.slotKey === 'sire')?.name).toBe('Dam Name');
    expect(next.find((s) => s.slotKey === 'dam')?.name).toBe('Sire Name');
  });

  it('swapSireDam moves deeper generations too', () => {
    const slots = makeDraft();
    const mgs = slots.find((s) => s.slotKey === 'mgs')!;
    mgs.name = 'MGS';
    mgs.included = true;
    const next = swapSireDam(slots);
    expect(next.find((s) => s.slotKey === 'pgs')?.name).toBe('MGS');
    expect(next.find((s) => s.slotKey === 'mgs')?.name).toBe('PGS');
  });

  it('swapSireDam does not change the original draft', () => {
    const slots = makeDraft();
    swapSireDam(slots);
    expect(slots.find((s) => s.slotKey === 'sire')?.name).toBe('Sire Name');
  });

  it('swapSireDam is safe for an empty draft', () => {
    expect(swapSireDam([])).toEqual([]);
  });

  it('swapSireDam is safe for a sparse draft', () => {
    const partial = [createEmptyPedigreeOcrSlots('')[0]];
    expect(() => swapSireDam(partial)).not.toThrow();
    expect(Array.isArray(swapSireDam(partial))).toBe(true);
  });

  it('swapSireDam is safe for bad input', () => {
    expect(swapSireDam(null)).toEqual([]);
    expect(swapSireDam(undefined)).toEqual([]);
    expect(swapSireDam('nope')).toEqual([]);
  });

  it('emptyOrSuspiciousSlots flags empty and suspicious slots', () => {
    const slots = createEmptyPedigreeOcrSlots('');
    const sire = slots.find((s) => s.slotKey === 'sire')!;
    sire.included = true;
    sire.sex = 'Female';
    const result = emptyOrSuspiciousSlots(slots);
    expect(result).toContain(slots.indexOf(sire) + 1);
  });

  it('emptyOrSuspiciousSlots is safe for empty or bad input', () => {
    expect(emptyOrSuspiciousSlots([])).toEqual([]);
    expect(emptyOrSuspiciousSlots(null)).toEqual([]);
    expect(emptyOrSuspiciousSlots(undefined)).toEqual([]);
    expect(emptyOrSuspiciousSlots('nope')).toEqual([]);
  });
});
