/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Witness for `normalizeBcp47LanguageTag`: language tags stored by users arrive with underscores,
 * stray whitespace and loose casing, and must normalise to a stable BCP 47 tag or an empty string.
 */

import { describe, expect, it } from 'vitest';
import { normalizeBcp47LanguageTag } from '../models/primitives';

describe('normalizeBcp47LanguageTag', () => {
  it('lowercases the language subtag and uppercases a two-letter region', () => {
    expect(normalizeBcp47LanguageTag('en_us')).toBe('en-US');
    expect(normalizeBcp47LanguageTag('EN')).toBe('en');
    expect(normalizeBcp47LanguageTag('  fr_CA  ')).toBe('fr-CA');
  });

  it('title-cases a four-letter script subtag', () => {
    expect(normalizeBcp47LanguageTag('zh_hans_cn')).toBe('zh-Hans-CN');
  });

  it('keeps a three-digit region subtag lowercase', () => {
    expect(normalizeBcp47LanguageTag('en-419')).toBe('en-419');
  });

  it('returns an empty string for blank or non-string input', () => {
    expect(normalizeBcp47LanguageTag('')).toBe('');
    expect(normalizeBcp47LanguageTag('   ')).toBe('');
    expect(normalizeBcp47LanguageTag(undefined)).toBe('');
    expect(normalizeBcp47LanguageTag(null)).toBe('');
    expect(normalizeBcp47LanguageTag(42)).toBe('');
  });

  it('rejects a malformed language or subtag', () => {
    expect(normalizeBcp47LanguageTag('e')).toBe('');
    expect(normalizeBcp47LanguageTag('en-toolongsubtag')).toBe('');
    expect(normalizeBcp47LanguageTag('en-a-b-c-d')).toBe('');
  });
});
