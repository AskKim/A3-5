/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readPhotoFocalPoint, writePhotoFocalPoint } from '../animalPhotoGallery/photoDisplayPrefs';

describe('stored focal point', () => {
  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('round-trips the focal point per animal ID', () => {
    expect(readPhotoFocalPoint('a1')).toBe('center');
    writePhotoFocalPoint('a1', 'top');
    expect(readPhotoFocalPoint('a1')).toBe('top');
    expect(readPhotoFocalPoint('a2')).toBe('center');
    localStorage.setItem('pedigree-focal:a3', 'sideways');
    expect(readPhotoFocalPoint('a3')).toBe('center');
  });

  it('survives blocked storage without throwing', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full');
    });
    expect(() => writePhotoFocalPoint('a1', 'left')).not.toThrow();
    expect(readPhotoFocalPoint('a1')).toBe('center');
  });
});
