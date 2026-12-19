import { describe, expect, it } from 'vitest';
import { formatBreedVariety } from '../models';
import { buildSampleDataForSpecies } from '../sampleData';
import {
  buildPdfReadyWorkspaceSnapshot,
  generateThermalCageCardHtml,
} from '../syncAndExports/thermalCageCard';
import { makeCompactSampleSnapshot } from './testFixtures';

describe('BREED-VARIETY-DASH-1 shared formatter', () => {
  it('joins breed and variety with one dash, not a space', () => {
    expect(formatBreedVariety('Californian', 'Red')).toBe('Californian — Red');
    expect(formatBreedVariety('  New Zealand ', ' Broken Red ')).toBe('New Zealand — Broken Red');
    expect(formatBreedVariety('Californian', 'Red')).not.toContain('Californian Red');
  });

  it('drops the separator when breed or variety is empty', () => {
    expect(formatBreedVariety('', 'Red')).toBe('Red');
    expect(formatBreedVariety('New Zealand', '')).toBe('New Zealand');
    expect(formatBreedVariety('', '')).toBe('');
    expect(formatBreedVariety('  ', '  ')).toBe('');
  });

  it('uses the same label on the thermal cage card and its PDF-ready record', () => {
    const snapshot = makeCompactSampleSnapshot();
    const animal = { ...snapshot.animals[0], breed: 'Californian', variety: 'Red' };
    const html = generateThermalCageCardHtml(
      animal,
      snapshot.animals,
      snapshot.speciesProfiles,
      snapshot.settings,
      { includeQrCode: false }
    );
    expect(html).toContain('Californian — Red');
    expect(html).not.toContain('Californian Red');

    const ready = buildPdfReadyWorkspaceSnapshot({
      ...snapshot,
      animals: [animal],
    });
    expect(ready.animals[0]?.breedAndVariety).toBe('Californian — Red');
  });

  it('uses the shared dash for the sample crossbreed labels', () => {
    const bundle = buildSampleDataForSpecies('Rabbit');
    const crossFemale = bundle!.animals.find((a) => a.id === 'seed-rabbit-cross-female')!;
    const crossMale = bundle!.animals.find((a) => a.id === 'seed-rabbit-cross-male')!;
    expect(formatBreedVariety(crossFemale.breed, crossFemale.variety)).toBe(
      'New Zealand × Californian — Red'
    );
    expect(formatBreedVariety(crossMale.breed, crossMale.variety)).toBe(
      'Californian × (New Zealand × Californian) — Standard'
    );
  });
});
