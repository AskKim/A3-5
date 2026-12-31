// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import {
  TREATMENT_PRESET_CAP,
  TREATMENT_PRESET_STORAGE_KEY_PREFIX,
  clearTreatmentPresets,
  deleteTreatmentPreset,
  getTreatmentPresetStorageKey,
  loadTreatmentPreset,
  loadTreatmentPresets,
  saveTreatmentPreset,
  saveTreatmentPresets,
} from '../treatmentPresets';

function createMemoryStorage(initial: Record<string, string> = {}) {
  const data = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
    removeItem: (key: string) => {
      data.delete(key);
    },
  };
}

describe('treatmentPresets', () => {
  it('loads empty by default and species-scopes', () => {
    const store = createMemoryStorage();
    expect(loadTreatmentPresets('Rabbit', store)).toEqual([]);
    const preset = { id: 'p1', label: 'Vax', medication: 'Vax', doseGuide: '0.5 mL', route: 'SubQ', withdrawalDays: 14 };
    expect(saveTreatmentPreset('Rabbit', preset, store)).toBe(true);
    expect(loadTreatmentPresets('Rabbit', store)).toHaveLength(1);
    expect(loadTreatmentPresets('Goat', store)).toEqual([]);
  });

  it('rejects negative withdrawal days', () => {
    const store = createMemoryStorage();
    const preset = { id: 'p2', label: 'X', medication: 'X', doseGuide: '', route: 'Oral', withdrawalDays: -3 };
    expect(saveTreatmentPreset('Rabbit', preset, store)).toBe(false);
    expect(loadTreatmentPresets('Rabbit', store)).toEqual([]);
  });

  it('caps at 25 presets', () => {
    const store = createMemoryStorage();
    for (let i = 0; i < 25; i++) {
      expect(saveTreatmentPreset('Rabbit', { id: `p${i}`, label: `L${i}`, medication: `M${i}`, doseGuide: '', route: 'Oral', withdrawalDays: 0 }, store)).toBe(true);
    }
    expect(loadTreatmentPresets('Rabbit', store)).toHaveLength(25);
    expect(saveTreatmentPreset('Rabbit', { id: 'p26', label: 'L26', medication: 'M26', doseGuide: '', route: 'Oral', withdrawalDays: 0 }, store)).toBe(false);
    expect(loadTreatmentPresets('Rabbit', store)).toHaveLength(25);
  });

  it('falls back safely on corrupt storage', () => {
    const store = createMemoryStorage({
      [`${TREATMENT_PRESET_STORAGE_KEY_PREFIX}rabbit`]: '{bad',
    });
    expect(loadTreatmentPresets('Rabbit', store)).toEqual([]);
    const throwing = {
      getItem: () => { throw new Error('blocked'); },
      setItem: () => { throw new Error('quota'); },
    };
    expect(loadTreatmentPresets('Rabbit', throwing)).toEqual([]);
    expect(saveTreatmentPreset('Rabbit', { id: 'p', label: 'L', medication: 'M', doseGuide: '', route: 'Oral', withdrawalDays: 0 }, throwing)).toBe(false);
  });

  it('deletes a preset', () => {
    const store = createMemoryStorage();
    saveTreatmentPreset('Rabbit', { id: 'p1', label: 'Vax', medication: 'Vax', doseGuide: '', route: 'SubQ', withdrawalDays: 14 }, store);
    expect(deleteTreatmentPreset('Rabbit', 'p1', store)).toBe(true);
    expect(loadTreatmentPresets('Rabbit', store)).toEqual([]);
  });

  it('normalizes species keys and defaults blank or non-string species', () => {
    expect(getTreatmentPresetStorageKey('Guinea Pig')).toBe(
      `${TREATMENT_PRESET_STORAGE_KEY_PREFIX}guinea_pig`
    );
    expect(getTreatmentPresetStorageKey('  Meat   Rabbit  ')).toBe(
      `${TREATMENT_PRESET_STORAGE_KEY_PREFIX}meat_rabbit`
    );
    expect(getTreatmentPresetStorageKey('   ')).toBe(`${TREATMENT_PRESET_STORAGE_KEY_PREFIX}default`);
    expect(getTreatmentPresetStorageKey(42)).toBe(`${TREATMENT_PRESET_STORAGE_KEY_PREFIX}default`);
  });

  it('upserts by id and rejects a duplicate-free bulk save that is invalid', () => {
    const store = createMemoryStorage();
    const preset = { id: 'p1', label: 'Vax', medication: 'Vax', doseGuide: '', route: 'SubQ', withdrawalDays: 14 };
    expect(saveTreatmentPreset('Rabbit', preset, store)).toBe(true);
    expect(
      saveTreatmentPreset('Rabbit', { ...preset, label: 'Updated', withdrawalDays: '21' }, store)
    ).toBe(true);
    expect(loadTreatmentPresets('Rabbit', store)).toEqual([
      { ...preset, label: 'Updated', withdrawalDays: 21 },
    ]);

    expect(
      saveTreatmentPresets('Rabbit', [
        { id: 'a', medication: 'Med A', withdrawalDays: 0 },
        { id: 'a', medication: 'Med A again', withdrawalDays: 1 },
        { id: 'b', label: '', medication: '', doseGuide: 'x', route: 'Oral', withdrawalDays: '2.0004' },
      ], store)
    ).toBe(true);
    expect(loadTreatmentPreset('Rabbit', store)).toEqual([
      { id: 'a', label: 'Med A', medication: 'Med A', doseGuide: '', route: '', withdrawalDays: 0 },
      { id: 'b', label: 'Preset', medication: '', doseGuide: 'x', route: 'Oral', withdrawalDays: 2 },
    ]);
    expect(saveTreatmentPresets('Rabbit', [{ id: 'c', withdrawalDays: null }], store)).toBe(false);
    expect(saveTreatmentPresets('Rabbit', 'not-a-list', store)).toBe(false);
  });

  it('sanitizes loaded storage entries and generates missing ids and labels', () => {
    const store = createMemoryStorage({
      [`${TREATMENT_PRESET_STORAGE_KEY_PREFIX}rabbit`]: JSON.stringify([
        null,
        { medication: 'Dewormer', withdrawalDays: '5' },
        { id: 'dup', medication: 'A', withdrawalDays: 0 },
        { id: 'dup', medication: 'B', withdrawalDays: 0 },
        { id: 'bad-days', medication: 'C', withdrawalDays: -1 },
        { id: 'bad-type', medication: 'D', withdrawalDays: true },
      ]),
    });
    const loaded = loadTreatmentPresets('Rabbit', store);
    expect(loaded).toHaveLength(2);
    expect(loaded[0]).toMatchObject({ label: 'Dewormer', medication: 'Dewormer', withdrawalDays: 5 });
    expect(loaded[0].id).toBeTruthy();
    expect(loaded[1]).toMatchObject({ id: 'dup', medication: 'A' });

    const nonArray = createMemoryStorage({
      [`${TREATMENT_PRESET_STORAGE_KEY_PREFIX}rabbit`]: JSON.stringify({ id: 'x' }),
    });
    expect(loadTreatmentPresets('Rabbit', nonArray)).toEqual([]);
    const blank = createMemoryStorage({
      [`${TREATMENT_PRESET_STORAGE_KEY_PREFIX}rabbit`]: '   ',
    });
    expect(loadTreatmentPresets('Rabbit', blank)).toEqual([]);
  });

  it('handles storage overloads, disabled storage, clearing and failed deletes', () => {
    const store = createMemoryStorage();
    expect(saveTreatmentPreset('Rabbit', store)).toBe(false);
    expect(saveTreatmentPreset({ id: 'x', withdrawalDays: 0 }, store)).toBe(true);
    expect(loadTreatmentPresets(store)).toHaveLength(1);
    expect(deleteTreatmentPreset('x', store)).toBe(true);
    expect(loadTreatmentPresets(store)).toEqual([]);
    expect(deleteTreatmentPreset('Rabbit', 'missing', store)).toBe(true);
    expect(deleteTreatmentPreset('Rabbit', store)).toBe(true);
    expect(deleteTreatmentPreset('Rabbit', 42)).toBe(false);
    expect(deleteTreatmentPreset('Rabbit')).toBe(false);
    expect(deleteTreatmentPreset(42, 'x')).toBe(false);
    expect(deleteTreatmentPreset('Rabbit', '')).toBe(false);

    saveTreatmentPreset('Rabbit', { id: 'keep', withdrawalDays: 1 }, store);
    expect(clearTreatmentPresets('Rabbit', store)).toBe(true);
    expect(loadTreatmentPresets('Rabbit', store)).toEqual([]);
    expect(clearTreatmentPresets('Rabbit', null)).toBe(false);
    expect(loadTreatmentPresets('Rabbit', null)).toEqual([]);
    expect(saveTreatmentPreset('Rabbit', { id: 'no-store', withdrawalDays: 0 }, null)).toBe(false);
  });

  it('uses browser localStorage when no storage adapter is given', () => {
    localStorage.clear();
    expect(loadTreatmentPresets('Rabbit')).toEqual([]);
    expect(saveTreatmentPreset({ id: 'ls', medication: 'M', withdrawalDays: '3' })).toBe(true);
    expect(loadTreatmentPresets('default')).toEqual([
      { id: 'ls', label: 'M', medication: 'M', doseGuide: '', route: '', withdrawalDays: 3 },
    ]);
    expect(loadTreatmentPreset('default')).toHaveLength(1);
    localStorage.clear();
  });
});
