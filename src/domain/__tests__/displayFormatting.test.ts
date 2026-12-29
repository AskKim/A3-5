/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Grouped display formatting helpers: Grand Champion label, breed/variety dash, pairing label and
 * the shared search fold.
 */

import { describe, expect, it } from 'vitest';
import { formatBreedVariety } from '../models';
import { buildSampleDataForSpecies } from '../sampleData';
import {
  buildPdfReadyWorkspaceSnapshot,
  generateThermalCageCardHtml,
} from '../syncAndExports/thermalCageCard';
import { makeCompactSampleSnapshot } from './testFixtures';
import { buildShowHonorParts, formatGrandChampionNumber } from '../grandChampionLabel';
import { formatPairingLabel, UNKNOWN_DAM_LABEL, UNKNOWN_SIRE_LABEL } from '../pairingLabel';
import { foldSearchText } from '../inputSanitization';

describe('Grand Champion label', () => {
  it('keeps the stored Grand Champion number as its one display form', () => {
    expect(formatGrandChampionNumber('GC-4421')).toBe('GC-4421');
    expect(formatGrandChampionNumber('GC #GC-4421')).toBe('GC #GC-4421');
    expect(formatGrandChampionNumber('GCH-901')).toBe('GCH-901');
    expect(formatGrandChampionNumber('Grand Champion #901')).toBe('Grand Champion #901');
    expect(formatGrandChampionNumber('  4421 ')).toBe('4421');
    expect(formatGrandChampionNumber('GC-NZR-201')).toBe('GC-NZR-201');
    expect(formatGrandChampionNumber('')).toBe('');
    expect(formatGrandChampionNumber(undefined)).toBe('');
  });

  it('prints the stored number once and drops the separate field that would repeat it', () => {
    const honors = buildShowHonorParts({
      grandChampionNumber: 'GC-4421',
      shortLabel: 'GC #GC-4421',
    });

    expect(honors.grandChampionNumber).toBe('GC-4421');
    expect(honors.legsLabel).toBe('GC-4421');
    expect(honors.legsField).toBe('Legs / GC: GC-4421');
    expect(honors.gcField).toBe('');
    expect(honors.gcEntry).toBe('GC-4421');
    expect(honors.legsField).not.toContain('GC #');
  });

  it('uses the stored number instead of a progress label when the animal has one', () => {
    const honors = buildShowHonorParts({ grandChampionNumber: '901', shortLabel: '2/3 legs' });

    expect(honors.gcField).toBe('');
    expect(honors.legsLabel).toBe('901');
    expect(honors.legsField).toBe('Legs / GC: 901');
  });

  it('uses the stored number even when a caller passes an older GC # label', () => {
    const honors = buildShowHonorParts({ grandChampionNumber: '901', shortLabel: 'GC #901' });

    expect(honors.gcField).toBe('');
    expect(honors.legsLabel).toBe('901');
    expect(honors.gcEntry).toBe('901');
  });

  it('leaves the GCH, GC Eligible and n/3 legs arms unchanged', () => {
    expect(buildShowHonorParts({ shortLabel: 'GCH (2 legs)' }).legsField).toBe(
      'Legs / GC: GCH (2 legs)'
    );
    expect(buildShowHonorParts({ shortLabel: 'GC Eligible (3/3)' }).legsField).toBe(
      'Legs / GC: GC Eligible (3/3)'
    );
    expect(buildShowHonorParts({ shortLabel: '1/3 legs' }).legsField).toBe('Legs / GC: 1/3 legs');
    expect(buildShowHonorParts({ shortLabel: '' }).legsField).toBe('');
    expect(buildShowHonorParts({}).gcField).toBe('');
  });
});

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

describe('formatPairingLabel', () => {
  it('names both parents', () => {
    expect(formatPairingLabel('Crimson Clover', 'Firestorm')).toBe('Crimson Clover × Firestorm');
  });

  it('names a missing father instead of leaving a bare × after the dam', () => {
    expect(formatPairingLabel('Crimson Clover', '')).toBe('Crimson Clover × Unknown Sire');
    expect(formatPairingLabel('Crimson Clover', '   ')).toBe('Crimson Clover × Unknown Sire');
    expect(formatPairingLabel('Crimson Clover', null)).toBe('Crimson Clover × Unknown Sire');
  });

  it('names both halves when the record carries no names at all', () => {
    expect(formatPairingLabel('', undefined)).toBe(`${UNKNOWN_DAM_LABEL} × ${UNKNOWN_SIRE_LABEL}`);
    expect(formatPairingLabel('  ', '  ')).toBe(`${UNKNOWN_DAM_LABEL} × ${UNKNOWN_SIRE_LABEL}`);
  });
});

describe('foldSearchText', () => {
  it('lowercases and strips accent marks', () => {
    expect(foldSearchText('Élodie')).toBe('elodie');
    expect(foldSearchText('Bunny ÉLODIE')).toBe('bunny elodie');
  });

  it('turns a hyphen or underscore into a space and collapses space runs', () => {
    expect(foldSearchText('Bunny-Doe')).toBe('bunny doe');
    expect(foldSearchText('Bunny_Doe')).toBe('bunny doe');
    expect(foldSearchText('  Bunny   -__  Doe  ')).toBe('bunny doe');
  });

  it('finds the same name from either side of the fold', () => {
    const name = foldSearchText('Élodie Bunny-Doe');
    expect(name.includes(foldSearchText('elodie'))).toBe(true);
    expect(name.includes(foldSearchText('BUNNY DOE'))).toBe(true);
    expect(name.includes(foldSearchText('elodie  bunny_doe'))).toBe(true);
  });

  it('folds empty and missing text to an empty string', () => {
    expect(foldSearchText('')).toBe('');
    expect(foldSearchText(null)).toBe('');
    expect(foldSearchText(undefined)).toBe('');
  });
});
