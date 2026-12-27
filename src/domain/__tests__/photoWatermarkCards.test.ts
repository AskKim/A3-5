/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, expect, it } from 'vitest';
import { buildCardWatermarkHtml } from '../photoWatermark';
import { buildBreederShowcaseResult, generateBreederShowcaseHtml } from '../breederShowcase';
import { generateShareablePedigreeCardHtml } from '../shareablePedigreeCard';
import { makeAnimal, makeEmptySnapshot, makeSettings, makeSpeciesProfile } from './testFixtures';

const VALID_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

describe('photo watermark card overlays', () => {
  it('builds an aria-hidden overlay only when enabled and leaves stored photo bytes alone', () => {
    expect(buildCardWatermarkHtml({ enabled: false, customText: '', includeYear: true, position: 'bottom-right' }, 'Oak Farm')).toBe('');
    const overlay = buildCardWatermarkHtml(
      { enabled: true, customText: 'Clover', includeYear: false, position: 'bottom-left' },
      'Oak Farm'
    );
    expect(overlay).toContain('class="photo-watermark"');
    expect(overlay).toContain('aria-hidden="true"');
    expect(overlay).toContain('Clover');
  });

  it('adds the watermark overlay to breeder showcase cards without changing the photo data URL', () => {
    const animal = makeAnimal('sale-watermark', {
      name: 'Briar Patch Comet',
      forSale: true,
      askingPriceCents: 15_000,
    });
    const snapshot = makeEmptySnapshot({
      settings: makeSettings({ workspaceName: 'Briar Patch Homestead' }),
      animals: [animal],
      animalPhotos: [
        {
          id: 'ph-watermark',
          species: 'Rabbit',
          animalId: animal.id,
          isPrimary: true,
          sortOrder: 0,
          caption: '',
          originalFileName: 'comet.png',
          mimeType: 'image/png',
          width: 1,
          height: 1,
          originalBytes: VALID_PNG_DATA_URL.length,
          storedBytes: VALID_PNG_DATA_URL.length,
          thumbnailDataUrl: VALID_PNG_DATA_URL,
          dataUrl: VALID_PNG_DATA_URL,
          createdAt: '2026-11-01T12:00:00Z',
          updatedAt: '2026-11-01T12:00:00Z',
        },
      ],
    });
    const watermarkHtml = buildCardWatermarkHtml(
      { enabled: true, customText: '', includeYear: false, position: 'bottom-right' },
      'Briar Patch Homestead'
    );

    const html = generateBreederShowcaseHtml(snapshot, { todayIso: '2026-11-23', watermarkHtml });
    expect(html).toContain('class="photo-watermark"');
    expect(html).toContain('Briar Patch Homestead');
    expect(html).toContain(VALID_PNG_DATA_URL);
    expect(snapshot.animalPhotos[0]?.dataUrl).toBe(VALID_PNG_DATA_URL);

    const offHtml = generateBreederShowcaseHtml(snapshot, { todayIso: '2026-11-23' });
    expect(offHtml).not.toContain('photo-watermark');
  });

  it('adds the watermark overlay beside the shareable pedigree portrait without changing the photo data URL', () => {
    const subject = makeAnimal('sub-watermark', {
      name: 'Willow',
      sex: 'Female',
      tattoo: 'WLW-1',
    });
    const watermarkHtml = buildCardWatermarkHtml(
      { enabled: true, customText: 'Clover', includeYear: false, position: 'bottom-right' },
      'Meadowbrook Rabbitry'
    );

    const html = generateShareablePedigreeCardHtml(
      subject,
      [subject],
      [makeSpeciesProfile('Rabbit')],
      makeSettings({ workspaceName: 'Meadowbrook Rabbitry' }),
      3,
      VALID_PNG_DATA_URL,
      { watermarkHtml }
    );
    expect(html).toContain('class="photo-watermark"');
    expect(html).toContain('Clover');
    expect(html).toContain(VALID_PNG_DATA_URL);

    const offHtml = generateShareablePedigreeCardHtml(
      subject,
      [subject],
      [makeSpeciesProfile('Rabbit')],
      makeSettings({ workspaceName: 'Meadowbrook Rabbitry' }),
      3,
      VALID_PNG_DATA_URL,
      {}
    );
    expect(offHtml).not.toContain('photo-watermark');
  });
});
