/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  PHOTO_FOCAL_CHANGE_EVENT,
  readPhotoFocalPoint,
  readPhotoOrder,
  writePhotoFocalPoint,
  writePhotoOrder,
} from '../animalPhotoGallery/photoDisplayPrefs';

describe('stored focal point and order', () => {
  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('round-trips focal point and order per animal ID', () => {
    expect(readPhotoFocalPoint('a1')).toBe('center');
    expect(writePhotoFocalPoint('a1', 'top')).toBe(true);
    expect(readPhotoFocalPoint('a1')).toBe('top');
    expect(readPhotoFocalPoint('a2')).toBe('center');
    expect(writePhotoOrder('a1', ['p2', 'p1'])).toBe(true);
    expect(readPhotoOrder('a1')).toEqual(['p2', 'p1']);
    expect(readPhotoOrder('a2')).toEqual([]);
  });

  it('notifies the same tab when a focal point is saved', () => {
    const listener = vi.fn();
    window.addEventListener(PHOTO_FOCAL_CHANGE_EVENT, listener);
    writePhotoFocalPoint('a1', 'left');
    window.removeEventListener(PHOTO_FOCAL_CHANGE_EVENT, listener);
    expect(listener).toHaveBeenCalledTimes(1);
    const event = listener.mock.calls[0][0] as CustomEvent<{ animalId: string; point: string }>;
    expect(event.detail).toEqual({ animalId: 'a1', point: 'left' });
  });

  it('survives corrupt or blocked storage without throwing', () => {
    localStorage.setItem('pedigree-photo-focal-v1', '{not json');
    localStorage.setItem('pedigree-photo-order-v1', '{"a1":"nope"}');
    expect(readPhotoFocalPoint('a1')).toBe('center');
    expect(readPhotoOrder('a1')).toEqual([]);

    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full');
    });
    expect(readPhotoFocalPoint('a1')).toBe('center');
    expect(readPhotoOrder('a1')).toEqual([]);
    expect(writePhotoOrder('a1', ['p1'])).toBe(false);
    expect(writePhotoFocalPoint('a1', 'left')).toBe(false);
  });
});
