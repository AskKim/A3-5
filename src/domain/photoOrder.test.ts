/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, expect, it } from 'vitest';
import { FOCAL_POSITION_CLASSES, movePhotoItem } from './photoOrder';

describe('movePhotoItem', () => {
  it('moves an item one step up or down without mutating the input', () => {
    const list = ['a', 'b', 'c'];
    expect(movePhotoItem(list, 2, 'up')).toEqual(['a', 'c', 'b']);
    expect(movePhotoItem(list, 0, 'down')).toEqual(['b', 'a', 'c']);
    expect(list).toEqual(['a', 'b', 'c']);
    expect(movePhotoItem(list, 0, 'down')).not.toBe(list);
  });

  it('is boundary-safe at both ends and for bad indexes', () => {
    const list = ['a', 'b', 'c'];
    expect(movePhotoItem(list, 0, 'up')).toEqual(list);
    expect(movePhotoItem(list, 2, 'down')).toEqual(list);
    expect(movePhotoItem(list, -1, 'up')).toEqual(list);
    expect(movePhotoItem(list, 3, 'down')).toEqual(list);
    expect(movePhotoItem(list, 1.5, 'up')).toEqual(list);
    expect(movePhotoItem([], 0, 'up')).toEqual([]);
    expect(movePhotoItem(['only'], 0, 'down')).toEqual(['only']);
  });
});

describe('FOCAL_POSITION_CLASSES', () => {
  it('maps every focal point to its object-position class', () => {
    expect(FOCAL_POSITION_CLASSES).toEqual({
      top: 'object-top',
      center: 'object-center',
      left: 'object-left',
      right: 'object-right',
    });
  });
});
