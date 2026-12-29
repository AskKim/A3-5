/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { describe, expect, it } from 'vitest';
import {
  buildSaleSheetFileName,
  buildSaleSheetResult,
  formatSaleSheetAge,
  generateSaleSheetHtml,
  SALE_SHEET_MAX_ANIMALS,
  SALE_SHEET_MIN_ANIMALS,
} from '../saleSheetExport';
import type { AnimalPhoto, CareLog } from '../models';
import { makeAnimal, makeEmptySnapshot, makeSettings } from './testFixtures';

const THUMB_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
const FULL_URL =
  'data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=';

function photo(animalId: string, overrides: Partial<AnimalPhoto> = {}): AnimalPhoto {
  return {
    id: `photo-${animalId}`,
    species: 'Rabbit',
    animalId,
    isPrimary: true,
    sortOrder: 0,
    caption: '',
    originalFileName: '',
    mimeType: 'image/png',
    width: 1,
    height: 1,
    originalBytes: 3,
    storedBytes: 3,
    thumbnailDataUrl: THUMB_URL,
    dataUrl: FULL_URL,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

const sire = makeAnimal('sire-1', {
  name: 'Oak Ridge Monarch',
  tattoo: 'ORM1',
  sex: 'Male',
  variety: 'Chestnut',
});
const dam = makeAnimal('dam-1', {
  name: 'Cedar Mist Daisy',
  tattoo: 'CMD2',
  sex: 'Female',
  variety: 'Broken Chestnut',
});
const buck = makeAnimal('buck-1', {
  name: 'Briar Patch Comet',
  tattoo: 'BPC3',
  sex: 'Male',
  breed: 'New Zealand',
  variety: 'Chestnut',
  birthDateIso: '2025-01-01',
  askingPriceCents: 15_000,
  sireId: sire.id,
  damId: dam.id,
  notes: 'PRIVATE BARN NOTE: keeps chewing the hutch.',
  saleNotes: 'SALE NOTE: not for public sheet.',
});
const doe = makeAnimal('doe-1', {
  name: 'Briar Patch Blossom',
  tattoo: 'BPB4',
  sex: 'Female',
  breed: 'New Zealand',
  variety: 'Red',
  birthDateIso: '2025-06-01',
  askingPriceCents: 12_000,
  sireId: sire.id,
  damId: dam.id,
});
const third = makeAnimal('third-1', {
  name: 'Briar Patch Acorn',
  tattoo: 'BPA5',
  sex: 'Male',
  variety: 'Black',
  birthDateIso: '2024-03-15',
});

function buildSnapshot(overrides: Record<string, unknown> = {}) {
  return makeEmptySnapshot({
    settings: makeSettings({
      workspaceName: 'Briar Patch Homestead',
      breederName: 'Kim',
      breederEmail: 'kim@example.org',
      breederPhone: '(555) 234-5678',
      currencyCode: 'USD',
    }),
    animals: [sire, dam, buck, doe, third],
    animalPhotos: [photo('buck-1'), photo('doe-1')],
    ...overrides,
  });
}

describe('saleSheetExport', () => {
  it('builds one standalone page with a real title, lang, alt text and no external assets', () => {
    const result = buildSaleSheetResult(buildSnapshot(), {
      selectedAnimalIds: ['buck-1', 'doe-1'],
      todayIso: '2026-12-28',
    });

    expect(result.html).toContain('<!DOCTYPE html>');
    expect(result.html).toContain('<html lang="en">');
    expect(result.html).toContain('<title>Briar Patch Homestead — Available Animals</title>');
    expect(result.html).toContain('alt="Photo of Briar Patch Comet, Chestnut"');
    expect(result.html).toContain('alt="Photo of Briar Patch Blossom, Red"');
    expect(result.html).toContain('viewport');
    expect(result.html).not.toMatch(/<script/i);
    expect(result.html).not.toMatch(/https?:\/\/[^"'\s]*(?:\.js|\.css|fonts\.)/i);
    expect(result.html).not.toContain('http://');
    expect(result.html).not.toContain('https://');
    expect(result.animalCount).toBe(2);
    expect(result.filename).toBe('briar-patch-homestead-available-animals-2026-12-28.html');
  });

  it('shows date of birth, age, sex, variety and drops notes and care logs', () => {
    const careLog: CareLog = {
      id: 'log-1',
      species: 'Rabbit',
      animalId: 'buck-1',
      dateIso: '2026-12-01',
      type: 'Weight Check',
      title: 'PRIVATE MEDICATION: Ivermectin',
      weightGrams: 0,
      showLegEarned: false,
      medicationName: 'Ivermectin SECRET',
      dosage: '1 ml',
      withdrawalDays: 14,
      withdrawalClearDateIso: '2026-12-20',
      notes: 'PRIVATE MEDICAL NOTE: ear mites.',
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    };
    const result = buildSaleSheetResult(buildSnapshot({ careLogs: [careLog] }), {
      selectedAnimalIds: ['buck-1', 'doe-1'],
      todayIso: '2026-12-28',
    });

    expect(result.html).toContain('Briar Patch Comet');
    expect(result.html).toContain('Born Jan 1, 2025 · 23 mo old');
    expect(result.html).toContain('Born Jun 1, 2025 · 18 mo old');
    expect(result.html).toContain('Chestnut');
    expect(result.html).toContain('Buck');
    expect(result.html).toContain('Doe');
    expect(result.html).not.toContain('PRIVATE BARN NOTE');
    expect(result.html).not.toContain('SALE NOTE');
    expect(result.html).not.toContain('PRIVATE MEDICATION');
    expect(result.html).not.toContain('PRIVATE MEDICAL NOTE');
    expect(result.html).not.toContain('Ivermectin');
    expect(formatSaleSheetAge('2025-01-01', '2026-12-28')).toBe('23 mo');
    expect(formatSaleSheetAge('2024-03-15', '2026-12-28')).toBe('2 yr 9 mo');
    expect(formatSaleSheetAge('', '2026-12-28')).toBe('');
    expect(buildSaleSheetFileName('Briar Patch', 'bad-date')).toMatch(
      /^briar-patch-available-animals-\d{4}-\d{2}-\d{2}\.html$/
    );
  });

  it('escapes every field strictly', () => {
    const hostile = makeAnimal('evil-1', {
      name: '<script>alert("x")</script>',
      tattoo: '"><img src=x onerror=alert(1)>',
      breed: "Breed & 'Co'",
      variety: '<b>Red</b>',
      notes: 'hidden',
    });
    const hostile2 = makeAnimal('evil-2', {
      name: 'Normal "Name"',
      variety: '<svg onload=alert(1)>',
    });
    const snapshot = makeEmptySnapshot({
      settings: makeSettings({ workspaceName: '<b>Bad</b> Workspace' }),
      animals: [hostile, hostile2],
    });
    const html = generateSaleSheetHtml(snapshot, {
      selectedAnimalIds: ['evil-1', 'evil-2'],
      contactLine: '<script>alert("contact")</script> & "quoted"',
      todayIso: '2026-12-28',
    });

    expect(html).not.toContain('<script>alert');
    expect(html).not.toContain('<img src=x onerror');
    expect(html).not.toContain('<svg onload');
    expect(html).not.toContain('<b>Red</b>');
    expect(html).toContain('&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;');
    expect(html).toContain('&lt;b&gt;Bad&lt;/b&gt; Workspace');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(html).toContain('Breed &amp; &#39;Co&#39;');
    expect(html).toContain('&lt;script&gt;alert(&quot;contact&quot;)&lt;/script&gt; &amp; &quot;quoted&quot;');
  });

  it('enforces the 2 to 8 selection limit', () => {
    expect(SALE_SHEET_MIN_ANIMALS).toBe(2);
    expect(SALE_SHEET_MAX_ANIMALS).toBe(8);

    const snapshot = buildSnapshot();
    expect(() =>
      buildSaleSheetResult(snapshot, { selectedAnimalIds: ['buck-1'] })
    ).toThrow(RangeError);
    expect(() =>
      buildSaleSheetResult(snapshot, { selectedAnimalIds: ['buck-1', 'missing-id'] })
    ).toThrow(RangeError);

    const many = Array.from({ length: 10 }, (_, i) =>
      makeAnimal(`extra-${i}`, { name: `Extra ${i}` })
    );
    const tenSnapshot = makeEmptySnapshot({
      settings: makeSettings({ workspaceName: 'Ten Animals' }),
      animals: many,
    });
    const result = buildSaleSheetResult(tenSnapshot, {
      selectedAnimalIds: many.map((a) => a.id),
      todayIso: '2026-12-28',
    });
    expect(result.animalCount).toBe(8);
    expect(result.clampedToMax).toBe(true);
    expect(result.html.match(/<article class="card">/g)?.length).toBe(8);
    expect(result.html).not.toContain('Extra 8');
    expect(result.html).not.toContain('Extra 9');
  });

  it('respects each toggle', () => {
    const snapshot = buildSnapshot();
    const selectedAnimalIds = ['buck-1', 'doe-1'];

    const full = buildSaleSheetResult(snapshot, {
      selectedAnimalIds,
      includePrice: true,
      includeCoi: true,
      include3GenPedigree: true,
      contactLine: 'Kim · (555) 234-5678',
      todayIso: '2026-12-28',
    });
    expect(full.html).toContain('$150.00');
    expect(full.html).toContain('COI ');
    expect(full.html).toContain('Three-generation pedigree');
    expect(full.html).toContain('Oak Ridge Monarch');
    expect(full.html).toContain('Cedar Mist Daisy');
    expect(full.html).toContain('Kim · (555) 234-5678');

    const lean = buildSaleSheetResult(snapshot, {
      selectedAnimalIds,
      includePrice: false,
      includeCoi: false,
      include3GenPedigree: false,
      contactLine: '',
      todayIso: '2026-12-28',
    });
    expect(lean.html).not.toContain('$150.00');
    expect(lean.html).not.toContain('Price');
    expect(lean.html).not.toContain('COI ');
    expect(lean.html).not.toContain('Three-generation pedigree');
    expect(lean.html).not.toContain('Oak Ridge Monarch');
    expect(lean.html).not.toContain('<p class="contact-line">');
    expect(lean.html).not.toContain('(555) 234-5678');
  });

  it('uses thumbnails by default and can embed full photos on request', () => {
    const snapshot = buildSnapshot();
    const thumb = buildSaleSheetResult(snapshot, {
      selectedAnimalIds: ['buck-1', 'doe-1'],
      todayIso: '2026-12-28',
    });
    expect(thumb.hasPhotosEmbedded).toBe(true);
    expect(thumb.html).toContain(THUMB_URL);
    expect(thumb.html).not.toContain(FULL_URL);

    const full = buildSaleSheetResult(snapshot, {
      selectedAnimalIds: ['buck-1', 'doe-1'],
      includeThumbnails: false,
      todayIso: '2026-12-28',
    });
    expect(full.html).toContain(FULL_URL);
  });

  it('warns clearly when a selected animal is a sample record', () => {
    const sample = makeAnimal('seed-rabbit-1', { name: 'Sample Comet' });
    const real = makeAnimal('real-1', { name: 'Real Blossom' });
    const result = buildSaleSheetResult(
      makeEmptySnapshot({
        settings: makeSettings({ workspaceName: 'Homestead' }),
        animals: [sample, real],
      }),
      { selectedAnimalIds: [sample.id, real.id], todayIso: '2026-12-28' }
    );
    expect(result.sampleAnimalNames).toEqual(['Sample Comet']);
    expect(result.html).toContain('Sample records included:');
    expect(result.html).toContain('not real stock for sale');
    expect(result.html).toContain('role="note"');

    const clean = buildSaleSheetResult(buildSnapshot(), {
      selectedAnimalIds: ['buck-1', 'doe-1'],
      todayIso: '2026-12-28',
    });
    expect(clean.sampleAnimalNames).toEqual([]);
    expect(clean.html).not.toContain('Sample records included');
  });
});
