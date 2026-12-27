/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, expect, it } from 'vitest';
import {
  PHOTO_WATERMARK_MAX_CHARS,
  buildPhotoWatermarkOverlayHtml,
  buildWatermarkLabel,
  sanitizeWatermarkText,
} from '../photoWatermark';

describe('sanitizeWatermarkText', () => {
  it('trims, collapses whitespace and strips HTML tag syntax', () => {
    expect(sanitizeWatermarkText('  <b>Oak</b>   Farm  ')).toBe('Oak Farm');
    expect(sanitizeWatermarkText('<img src=x onerror=alert(1)>Oak')).toBe('Oak');
    expect(sanitizeWatermarkText('Oak < Farm')).toBe('Oak Farm');
  });

  it('caps text at 48 characters', () => {
    const result = sanitizeWatermarkText('A'.repeat(80));
    expect(result).toHaveLength(PHOTO_WATERMARK_MAX_CHARS);
  });
});

describe('buildWatermarkLabel', () => {
  it('uses a blank-text fallback', () => {
    expect(buildWatermarkLabel({ farmName: '   ', customText: '', includeYear: false })).toBe(
      'Pedigree'
    );
    expect(
      buildWatermarkLabel({ farmName: '', customText: '  <b>  ', includeYear: false })
    ).toBe('Pedigree');
  });

  it('prefers the custom override, then the farm name, and appends the year', () => {
    expect(
      buildWatermarkLabel({ farmName: 'Oak Farm', customText: 'Clover', includeYear: true, year: 2026 })
    ).toBe('Clover 2026');
    expect(
      buildWatermarkLabel({ farmName: 'Oak Farm', customText: ' ', includeYear: true, year: 2026 })
    ).toBe('Oak Farm 2026');
    expect(
      buildWatermarkLabel({ farmName: 'Oak Farm', customText: '', includeYear: false, year: 2026 })
    ).toBe('Oak Farm');
  });

  it('keeps the label and year inside the 48-character cap', () => {
    const label = buildWatermarkLabel({
      farmName: 'Long Farm Name '.repeat(5),
      includeYear: true,
      year: 2026,
    });
    expect(label.length).toBeLessThanOrEqual(48);
    expect(label.endsWith(' 2026')).toBe(true);
  });
});

describe('buildPhotoWatermarkOverlayHtml', () => {
  it('returns a decorative, HTML-safe overlay and no markup when empty', () => {
    const overlay = buildPhotoWatermarkOverlayHtml('Oak & <Farm>', 'bottom-left');
    expect(overlay).toContain('aria-hidden="true"');
    expect(overlay).toContain('left:6px;bottom:6px');
    expect(overlay).toContain('>Oak &amp;</span>');
    expect(overlay).not.toContain('<Farm>');
    expect(buildPhotoWatermarkOverlayHtml('  ')).toBe('');
  });

  it('supports all three positions', () => {
    expect(buildPhotoWatermarkOverlayHtml('Oak', 'bottom-right')).toContain('right:6px;bottom:6px');
    expect(buildPhotoWatermarkOverlayHtml('Oak', 'bottom-left')).toContain('left:6px;bottom:6px');
    expect(buildPhotoWatermarkOverlayHtml('Oak', 'diagonal-subtle')).toContain('rotate(-22deg)');
  });
});
