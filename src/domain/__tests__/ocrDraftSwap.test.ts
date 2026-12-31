import { describe, expect, it } from 'vitest';
import { createEmptyPedigreeOcrSlots } from '../importers/pedigreeOcrParser';
import ocrDefault, {
  addDaysOcrUtcIso,
  clampOcrPreviewZoom,
  cloneOcrDraftSlots,
  countSuspiciousOcrSlots,
  daysBetweenOcrUtc,
  emptyOrSuspiciousSlots,
  getOcrSideBySideColumns,
  getOcrSlotSuspicionReasons,
  hasSuspiciousOcrSlots,
  isEmptyOcrSlot,
  isSuspiciousOcrSlot,
  isValidOcrDateIso,
  normalizeOcrDateIso,
  resetOcrPreviewZoom,
  swapOcrDraftSireDamRecord,
  swapSireDam,
  swapSireDamOcrDraft,
  utcTodayOcrIso,
  zoomInOcrPreview,
  zoomOutOcrPreview,
} from '../ocrDraftSwap';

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

  it('clones slots and swaps record-shaped drafts without touching the input', () => {
    const slots = makeDraft();
    const cloned = cloneOcrDraftSlots(slots);
    expect(cloned).not.toBe(slots);
    expect(cloned).toHaveLength(slots.length);
    expect(cloneOcrDraftSlots(null)).toEqual([]);
    expect(cloneOcrDraftSlots([null as never, ...slots.slice(0, 1)])).toHaveLength(1);
    cloned[0].name = 'Changed';
    expect(slots[0].name).not.toBe('Changed');

    const record: Record<string, any> = Object.fromEntries(
      makeDraft().map((slot) => [slot.slotKey, slot])
    );
    const next = swapOcrDraftSireDamRecord(record);
    expect(next.sire.name).toBe('Dam Name');
    expect(next.dam.name).toBe('Sire Name');
    expect(record.sire.name).toBe('Sire Name');
    expect(swapOcrDraftSireDamRecord(null)).toEqual({});
    expect(swapOcrDraftSireDamRecord({ sire: null as never })).toEqual({});
    const generic = swapSireDamOcrDraft(record);
    expect(Array.isArray(generic)).toBe(false);
    if (!Array.isArray(generic)) expect(generic.sire?.name).toBe('Dam Name');
    expect(swapSireDamOcrDraft('bad')).toEqual([]);
  });

  it('classifies empty and suspicious slots with plain reasons', () => {
    const slots = makeDraft();
    const sire = slots.find((s) => s.slotKey === 'sire')!;
    sire.confidence = 10;
    sire.weightText = '2 kg';
    sire.weightGrams = 0;
    sire.birthDateIso = '2026-13-40';
    sire.sex = 'Female';
    expect(getOcrSlotSuspicionReasons(sire)).toEqual([
      'low_confidence',
      'unparsed_weight',
      'invalid_date',
      'sex_mismatch',
    ]);

    const dam = slots.find((s) => s.slotKey === 'dam')!;
    dam.sex = 'Male';
    expect(getOcrSlotSuspicionReasons(dam)).toContain('sex_mismatch');
    expect(getOcrSlotSuspicionReasons(null)).toEqual([]);

    const emptyIncluded = slots.find((s) => s.slotKey === 'mgd')!;
    emptyIncluded.included = true;
    expect(getOcrSlotSuspicionReasons(emptyIncluded)).toEqual(['empty']);
    expect(isSuspiciousOcrSlot(emptyIncluded)).toBe(true);
    expect(isEmptyOcrSlot(emptyIncluded)).toBe(true);
    expect(isEmptyOcrSlot(null)).toBe(true);

    emptyIncluded.included = false;
    expect(isEmptyOcrSlot(emptyIncluded)).toBe(true);
    expect(isSuspiciousOcrSlot(emptyIncluded)).toBe(false);
    expect(isSuspiciousOcrSlot(null)).toBe(false);
    expect(countSuspiciousOcrSlots(slots)).toBeGreaterThan(0);
    expect(hasSuspiciousOcrSlots(slots)).toBe(true);
    expect(countSuspiciousOcrSlots(null)).toBe(0);
    expect(hasSuspiciousOcrSlots([])).toBe(false);
  });

  it('clamps zoom inside the preview bounds and handles bad steps', () => {
    expect(clampOcrPreviewZoom(2)).toBe(2);
    expect(clampOcrPreviewZoom(0)).toBe(1);
    expect(clampOcrPreviewZoom(9)).toBe(4);
    expect(clampOcrPreviewZoom(Number.NaN)).toBe(1);
    expect(clampOcrPreviewZoom(5, 2, 3)).toBe(3);
    expect(clampOcrPreviewZoom(5, 3, 2)).toBe(3);
    expect(clampOcrPreviewZoom(1.5, Number.NaN, 2)).toBe(1.5);
    expect(zoomInOcrPreview(1)).toBe(1.25);
    expect(zoomInOcrPreview(4)).toBe(4);
    expect(zoomInOcrPreview(2, Number.NaN)).toBe(2.25);
    expect(zoomOutOcrPreview(2)).toBe(1.75);
    expect(zoomOutOcrPreview(1)).toBe(1);
    expect(zoomOutOcrPreview(3, Number.NaN)).toBe(2.75);
    expect(resetOcrPreviewZoom()).toBe(1);
  });

  it('parses and adds UTC dates and lists suspicious slot positions', () => {
    expect(isValidOcrDateIso('2026-02-28')).toBe(true);
    expect(isValidOcrDateIso('2024-02-29')).toBe(true);
    expect(isValidOcrDateIso('2025-02-29')).toBe(false);
    expect(isValidOcrDateIso('bad')).toBe(false);
    expect(isValidOcrDateIso(20260228)).toBe(false);
    expect(normalizeOcrDateIso(' 2026-02-28 ')).toBe('2026-02-28');
    expect(normalizeOcrDateIso('bad')).toBe('');
    expect(addDaysOcrUtcIso('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDaysOcrUtcIso('2026-12-30', 1.9)).toBe('2026-12-31');
    expect(addDaysOcrUtcIso('2026-12-30', 'nope')).toBe('2026-12-30');
    expect(addDaysOcrUtcIso('bad', 1)).toBe('');
    expect(daysBetweenOcrUtc('2026-01-01', '2026-01-06')).toBe(5);
    expect(daysBetweenOcrUtc('bad', '2026-01-06')).toBeNull();
    expect(daysBetweenOcrUtc('2026-01-01', null)).toBeNull();
    expect(utcTodayOcrIso()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(getOcrSideBySideColumns(true)).toBe(1);
    expect(getOcrSideBySideColumns(false)).toBe(2);

    const slots = makeDraft();
    expect(emptyOrSuspiciousSlots([null, ...slots])).toContain(1);
    expect(ocrDefault.resetOcrPreviewZoom()).toBe(1);
  });
});
