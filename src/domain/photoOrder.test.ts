/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, expect, it } from 'vitest';
import {
  applyPhotoOrder,
  FOCAL_POSITION_CLASSES,
  focalClassFor,
  isPhotoFocalPoint,
  movePhotoItem,
} from './photoOrder';

describe('movePhotoItem', () => {
  it('moves an item one step up or down without mutating the input', () => {
    const list = ['a', 'b', 'c'];
    const up = movePhotoItem(list, 2, 'up');
    expect(up).toEqual(['a', 'c', 'b']);
    expect(list).toEqual(['a', 'b', 'c']);
    const down = movePhotoItem(list, 0, 'down');
    expect(down).toEqual(['b', 'a', 'c']);
    expect(down).not.toBe(list);
  });

  it('is boundary-safe at both ends and for bad indexes', () => {
    const list = ['a', 'b', 'c'];
    expect(movePhotoItem(list, 0, 'up')).toEqual(list);
    expect(movePhotoItem(list, 2, 'down')).toEqual(list);
    expect(movePhotoItem(list, -1, 'up')).toEqual(list);
    expect(movePhotoItem(list, 3, 'down')).toEqual(list);
    expect(movePhotoItem(list, 1.5, 'up')).toEqual(list);
    expect(movePhotoItem(list, 0, 'up')).not.toBe(list);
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
    expect(focalClassFor('top')).toBe('object-top');
    expect(focalClassFor('right')).toBe('object-right');
    expect(isPhotoFocalPoint('left')).toBe(true);
    expect(isPhotoFocalPoint('bottom')).toBe(false);
    expect(isPhotoFocalPoint(undefined)).toBe(false);
  });
});

describe('applyPhotoOrder', () => {
  const photos = [{ id: 'p1' }, { id: 'p2' }, { id: 'p3' }];

  it('orders by saved IDs and keeps unknown/new photos at the end', () => {
    expect(applyPhotoOrder(photos, ['p3', 'p1', 'p2']).map((p) => p.id)).toEqual([
      'p3',
      'p1',
      'p2',
    ]);
    expect(applyPhotoOrder(photos, ['p3', 'gone']).map((p) => p.id)).toEqual([
      'p3',
      'p1',
      'p2',
    ]);
    const unchanged = applyPhotoOrder(photos, []);
    expect(unchanged.map((p) => p.id)).toEqual(['p1', 'p2', 'p3']);
    expect(unchanged).not.toBe(photos);
  });
});
