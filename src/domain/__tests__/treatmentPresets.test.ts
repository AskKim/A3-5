// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import {
  TREATMENT_PRESET_CAP,
  TREATMENT_PRESET_STORAGE_KEY_PREFIX,
  deleteTreatmentPreset,
  loadTreatmentPresets,
  saveTreatmentPreset,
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
});
