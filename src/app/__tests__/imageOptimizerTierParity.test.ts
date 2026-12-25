/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Keeps the photo-port device tier the same as the image optimizer's tier.
 * PART 2 — FOR AI / DEVELOPERS: Pins the one-name/one-behaviour contract for
 * `detectCurrentDeviceTier`: the app port wrapper delegates to the storage optimizer, so both
 * read the same detected tier.
 */
import { describe, expect, it } from 'vitest';
import { detectCurrentDeviceTier as detectFromOptimizer } from '../../storage/webImageOptimizer';
import { detectCurrentDeviceTier as detectFromPort } from '../ports/imageOptimizer';

describe('image optimizer device tier parity', () => {
  it('returns the same tier through the app port and the storage optimizer', () => {
    expect(detectFromPort()).toBe(detectFromOptimizer());
  });
});
