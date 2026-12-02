/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Tests for the module-hidability rule: a registered module with no screen, payload, stub or
 * declared sharing reason is a module that would ship with its switch off.
 */

import { describe, expect, it } from 'vitest';
import { moduleHidabilityGaps, type HidabilityInventory } from '../../../scripts/module-hidability.ts';

const FILES = new Set(['src/components/Hub.tsx', 'src/App.tsx']);

function inventory(overrides: Partial<HidabilityInventory> = {}): HidabilityInventory {
  return {
    ids: ['herd', 'ocr-parser', 'genetics'],
    routeIds: ['herd'],
    payloadIds: ['ocr-parser'],
    stubIds: [],
    shared: {
      genetics: {
        reason: 'The engine is mounted inside breeding, which stays.',
        keptBy: ['src/components/Hub.tsx'],
      },
    },
    fileExists: (repoPath) => FILES.has(repoPath),
    ...overrides,
  };
}

describe('moduleHidabilityGaps', () => {
  it('passes a tree where every module declares a way out', () => {
    expect(moduleHidabilityGaps(inventory())).toEqual([]);
  });

  it('fails a route-less id with no payload, stub or sharing reason', () => {
    const gaps = moduleHidabilityGaps(inventory({ payloadIds: [] }));
    expect(gaps).toHaveLength(1);
    expect(gaps[0]).toContain('`ocr-parser` has no way out of the build');
  });

  it('accepts a stub as the way out', () => {
    expect(
      moduleHidabilityGaps(inventory({ payloadIds: [], stubIds: ['ocr-parser'] }))
    ).toEqual([]);
  });

  it('fails a sharing reason that is a placeholder', () => {
    const gaps = moduleHidabilityGaps(
      inventory({
        shared: {
          genetics: { reason: 'shared', keptBy: ['src/App.tsx'] },
        },
      })
    );
    expect(gaps).toHaveLength(1);
    expect(gaps[0]).toContain('reason under');
  });

  it('fails a sharing reason that names a file which does not exist', () => {
    const gaps = moduleHidabilityGaps(
      inventory({
        shared: {
          genetics: {
            reason: 'The engine is mounted inside breeding, which stays.',
            keptBy: ['src/components/Gone.tsx'],
          },
        },
      })
    );
    expect(gaps).toHaveLength(1);
    expect(gaps[0]).toContain('no such file exists');
  });

  it('fails a sharing reason with no staying importer', () => {
    const gaps = moduleHidabilityGaps(
      inventory({
        shared: {
          genetics: {
            reason: 'The engine is mounted inside breeding, which stays.',
            keptBy: [],
          },
        },
      })
    );
    expect(gaps).toHaveLength(1);
    expect(gaps[0]).toContain('names no staying importer');
  });

  it('refuses a sharing reason on a route, whose screen already leaves', () => {
    const gaps = moduleHidabilityGaps(
      inventory({
        shared: {
          herd: {
            reason: 'This should not be here for a route id.',
            keptBy: ['src/App.tsx'],
          },
          genetics: {
            reason: 'The engine is mounted inside breeding, which stays.',
            keptBy: ['src/components/Hub.tsx'],
          },
        },
      })
    );
    expect(gaps).toHaveLength(1);
    expect(gaps[0]).toContain('but is a route');
  });

  it('refuses a sharing reason for an id the registry does not hold', () => {
    const gaps = moduleHidabilityGaps(
      inventory({
        ids: ['herd', 'ocr-parser'],
        shared: {
          ghost: {
            reason: 'No such module should be able to borrow this row.',
            keptBy: ['src/App.tsx'],
          },
        },
      })
    );
    expect(gaps).toHaveLength(1);
    expect(gaps[0]).toContain('not a registered module id');
  });
});
