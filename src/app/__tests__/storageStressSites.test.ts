/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The outside-tools content file the Storage Stress page links to: each row is a real link and a
 * full sentence, so the section reads the same on a phone as the rest of the app.
 */

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

interface OutsideToolRow {
  id: string;
  name: string;
  url: string;
  does: string;
  tidiesUp: string;
}

const source = JSON.parse(
  readFileSync(new URL('../adminDocs/storageStressSites.json', import.meta.url), 'utf8')
) as { notice: string; sites: OutsideToolRow[] };

const sentence = (value: string) => value.trim().endsWith('.');

describe('storage stress outside tools', () => {
  it('lists at least one tool, each with a plain name and an https link', () => {
    expect(source.sites.length).toBeGreaterThan(0);
    for (const site of source.sites) {
      expect(site.id).not.toBe('');
      expect(site.name.trim()).not.toBe('');
      expect(site.url.startsWith('https://')).toBe(true);
    }
  });

  it('writes full sentences, each starting with a capital, so the joined line reads as prose', () => {
    for (const site of source.sites) {
      expect(site.does.trim()).toMatch(/^[A-Z]/);
      expect(sentence(site.does)).toBe(true);
      // The page prints `does` then `tidiesUp`, so a lowercase start reads as a broken sentence.
      expect(site.tidiesUp.trim()).toMatch(/^[A-Z]/);
      expect(sentence(site.tidiesUp)).toBe(true);
    }
  });

  it('keeps the hand-back warning, which is the one line the owner must not lose', () => {
    expect(source.notice.trim()).toMatch(/^[A-Z]/);
    expect(source.notice.toLowerCase()).toContain('device');
  });
});
