/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Pins the shared long-word check that decides when a herd row or heading shrinks.
 * PART 2 — FOR AI / DEVELOPERS: Unit coverage for `hasVeryLongWord`.
 */
import { describe, expect, it } from 'vitest';
import { hasVeryLongWord } from '../browserUiHelpers';

describe('hasVeryLongWord', () => {
  it('flags a single word of 16 or more non-space characters', () => {
    expect(hasVeryLongWord('Meadowbrook Rabbitry')).toBe(false);
    expect(hasVeryLongWord('123456789012345')).toBe(false);
    expect(hasVeryLongWord('1234567890123456')).toBe(true);
    expect(hasVeryLongWord('a verylongunbrokenword here')).toBe(true);
  });
});
