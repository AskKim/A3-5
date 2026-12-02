/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, expect, it } from 'vitest';
import { KEYBOARD_INSET_FLOOR_PX, keyboardInsetFor } from '../useKeyboardInset';

describe('keyboardInsetFor', () => {
  it('reports the height the keyboard covers', () => {
    expect(keyboardInsetFor({ layoutHeight: 844, viewportHeight: 544 })).toBe(300);
  });

  it('accounts for the visible area being scrolled down the layout viewport', () => {
    // iOS reports offsetTop when it scrolls the page to reveal a focused field.
    expect(keyboardInsetFor({ layoutHeight: 844, viewportHeight: 544, viewportOffsetTop: 40 })).toBe(
      260
    );
  });

  it('stays at zero when nothing overlays the page', () => {
    expect(keyboardInsetFor({ layoutHeight: 844, viewportHeight: 844 })).toBe(0);
    expect(keyboardInsetFor({ layoutHeight: 844, viewportHeight: 880 })).toBe(0);
  });

  it('ignores toolbar jitter below the floor so sheets do not resize on a scroll', () => {
    expect(keyboardInsetFor({ layoutHeight: 844, viewportHeight: 844 - 30 })).toBe(30);
    expect(keyboardInsetFor({ layoutHeight: 844, viewportHeight: 844 - (KEYBOARD_INSET_FLOOR_PX - 1) })).toBe(0);
  });

  it('never publishes a number a max-height cannot use', () => {
    expect(keyboardInsetFor({ layoutHeight: Number.NaN, viewportHeight: 500 })).toBe(0);
    expect(keyboardInsetFor({ layoutHeight: 800, viewportHeight: Number.POSITIVE_INFINITY })).toBe(0);
  });
});
