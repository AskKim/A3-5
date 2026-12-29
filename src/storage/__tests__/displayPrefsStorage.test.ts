/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * @vitest-environment jsdom
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_DISPLAY_PREFS } from '../../domain/displayPrefs';
import {
  applyDisplayPrefsToDocument,
  bindDisplayPrefsToDocument,
  getScopedDisplayPrefsStorageKey,
  readDisplayPrefs,
  updateDisplayPrefs,
  writeDisplayPrefs,
} from '../displayPrefsStorage';

describe('displayPrefsStorage', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.style.removeProperty('--app-text-scale');
    delete document.documentElement.dataset.contrast;
    delete document.documentElement.dataset.calm;
    document.documentElement.removeAttribute('data-privacy-blur');
    document.head.innerHTML = '<meta name="theme-color" content="#f2e9da">';
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('persists and reloads valid prefs, and falls back silently on garbage JSON', () => {
    expect(readDisplayPrefs()).toEqual(DEFAULT_DISPLAY_PREFS);
    writeDisplayPrefs({ textScale: '125', barnSunlight: true, calmInterface: true });
    expect(readDisplayPrefs()).toEqual({ textScale: '125', barnSunlight: true, calmInterface: true, privacyBlur: false });

    window.localStorage.setItem(getScopedDisplayPrefsStorageKey(), '{not-json');
    expect(readDisplayPrefs()).toEqual(DEFAULT_DISPLAY_PREFS);
  });

  it('never crashes when localStorage throws and still updates live DOM dataset.calm', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });

    expect(readDisplayPrefs()).toEqual(DEFAULT_DISPLAY_PREFS);
    expect(writeDisplayPrefs({ textScale: '140', barnSunlight: true, calmInterface: true })).toEqual({
      textScale: '140',
      barnSunlight: true,
      calmInterface: true,
      privacyBlur: false,
    });
    expect(updateDisplayPrefs({ calmInterface: true })).toEqual({
      textScale: '100',
      barnSunlight: false,
      calmInterface: true,
      privacyBlur: false,
    });
    expect(document.documentElement.dataset.calm).toBe('on');
  });

  it('merges partial updates against latest stored value and stacks sunlight + calm DOM attributes', () => {
    writeDisplayPrefs({ textScale: '112', barnSunlight: false, calmInterface: false });
    // Simulate another tab turning on Barn Sunlight and Calm Interface before this tab updates text size.
    window.localStorage.setItem(
      getScopedDisplayPrefsStorageKey(),
      JSON.stringify({ textScale: '112', barnSunlight: true, calmInterface: true })
    );

    const updated = updateDisplayPrefs({ textScale: '140' });
    expect(updated).toEqual({ textScale: '140', barnSunlight: true, calmInterface: true, privacyBlur: false });
    expect(document.documentElement.style.getPropertyValue('--app-text-scale')).toBe('1.4');
    expect(document.documentElement.dataset.contrast).toBe('sunlight');
    expect(document.documentElement.dataset.calm).toBe('on');
    expect(document.head.querySelector('meta[name="theme-color"]')?.getAttribute('content')).toBe(
      '#FFFFFF'
    );
  });

  it('applies default multiplier, contrast, and calm dataset when turned off', () => {
    applyDisplayPrefsToDocument({ textScale: '100', barnSunlight: false, calmInterface: false }, document);
    expect(document.documentElement.style.getPropertyValue('--app-text-scale')).toBe('1');
    expect(document.documentElement.dataset.contrast).toBe('default');
    expect(document.documentElement.dataset.calm).toBe('off');
  });

  it('keeps Privacy Blur saved through other preference updates and applies it on reload', () => {
    writeDisplayPrefs({
      textScale: '100',
      barnSunlight: false,
      calmInterface: false,
      privacyBlur: true,
    });
    const updated = updateDisplayPrefs({ textScale: '125' });
    expect(updated.privacyBlur).toBe(true);
    expect(readDisplayPrefs().privacyBlur).toBe(true);
    expect(document.documentElement.getAttribute('data-privacy-blur')).toBe('true');

    document.documentElement.removeAttribute('data-privacy-blur');
    const cleanup = bindDisplayPrefsToDocument(document.documentElement, 'light', () => {});
    expect(document.documentElement.getAttribute('data-privacy-blur')).toBe('true');
    updateDisplayPrefs({ privacyBlur: false });
    expect(document.documentElement.hasAttribute('data-privacy-blur')).toBe(false);
    cleanup();
  });
});
