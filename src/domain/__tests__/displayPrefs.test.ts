// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  applyPrivacyBlurToDocument,
  DEFAULT_DISPLAY_PREFS,
  DISPLAY_PREFS_STORAGE_KEY,
  loadDisplayPrefs,
  maskIfPrivate,
  normalizeDisplayPrefs,
  saveDisplayPrefs,
} from '../displayPrefs';

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.removeAttribute('data-privacy-blur');
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('displayPrefs privacy blur', () => {
  it('defaults to off and rejects malformed stored values', () => {
    expect(DEFAULT_DISPLAY_PREFS).toEqual({ privacyBlur: false });
    expect(loadDisplayPrefs()).toEqual({ privacyBlur: false });
    expect(normalizeDisplayPrefs(null)).toEqual({ privacyBlur: false });
    expect(normalizeDisplayPrefs({ privacyBlur: 'yes' })).toEqual({ privacyBlur: false });
    window.localStorage.setItem(DISPLAY_PREFS_STORAGE_KEY, '{not json');
    expect(loadDisplayPrefs()).toEqual({ privacyBlur: false });
  });

  it('saves and loads the boolean value through safe localStorage', () => {
    expect(saveDisplayPrefs({ privacyBlur: true })).toEqual({ privacyBlur: true });
    expect(window.localStorage.getItem(DISPLAY_PREFS_STORAGE_KEY)).toBe(
      JSON.stringify({ privacyBlur: true })
    );
    expect(loadDisplayPrefs()).toEqual({ privacyBlur: true });
  });

  it('survives blocked localStorage reads and writes', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(loadDisplayPrefs()).toEqual({ privacyBlur: false });
    expect(saveDisplayPrefs({ privacyBlur: true })).toEqual({ privacyBlur: true });
  });

  it('sets and removes the root attribute', () => {
    applyPrivacyBlurToDocument(true);
    expect(document.documentElement.getAttribute('data-privacy-blur')).toBe('true');
    applyPrivacyBlurToDocument(false);
    expect(document.documentElement.hasAttribute('data-privacy-blur')).toBe(false);
  });

  it('masks plain text only while enabled', () => {
    expect(maskIfPrivate('Ada Lane', false)).toBe('Ada Lane');
    expect(maskIfPrivate('Ada Lane', true)).toBe('••••');
    expect(maskIfPrivate('', true)).toBe('');
  });
});
