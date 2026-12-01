/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the chunk-cycle ratchet cannot be talked out of a new import cycle by
 * hiding a module, while a hidden build is still allowed to report a frozen cycle in a shorter form.
 * PART 2 — FOR AI / DEVELOPERS: Tests `scripts/chunk-cycle-rules.ts`, the pure half of
 * `npm run verify:chunks`. The gate itself needs a `dist/` build; this does not.
 */
import { describe, expect, it } from 'vitest';
import {
  classifyCycles,
  cycleMembers,
  shortenedCycleWarning,
  shrunkIntoFrozen,
  staleEntryWarning,
} from '../../../scripts/chunk-cycle-rules';

const FROZEN_LONG =
  'domain-foundations <-> index <-> judgeNotebook <-> offThreadWorkerClient <-> storage-sqlite';
const FROZEN_SHORT = 'domain-foundations <-> index <-> mileageTaxLog';

describe('classifyCycles — all-active build (nothing hidden)', () => {
  it('fails every newly reported cycle', () => {
    const outcome = classifyCycles({
      fresh: ['a <-> b'],
      stale: [],
      allowlist: [FROZEN_LONG],
      hiddenModuleIds: [],
    });

    expect(outcome.failures).toEqual(['a <-> b']);
    expect(outcome.shortened).toEqual([]);
    expect(outcome.failureCount).toBe(1);
  });

  it('fails an allowlisted cycle that no longer occurs, until it is removed', () => {
    const outcome = classifyCycles({
      fresh: [],
      stale: [FROZEN_SHORT],
      allowlist: [FROZEN_SHORT],
      hiddenModuleIds: [],
    });

    expect(outcome.staleFailures).toEqual([FROZEN_SHORT]);
    expect(outcome.staleAllowed).toEqual([]);
    expect(outcome.failureCount).toBe(1);
  });

  it('counts new cycles and stale entries together', () => {
    const outcome = classifyCycles({
      fresh: ['a <-> b'],
      stale: [FROZEN_SHORT],
      allowlist: [FROZEN_SHORT],
      hiddenModuleIds: [],
    });

    expect(outcome.failureCount).toBe(2);
  });

  it('fails everything when the allowlist is empty', () => {
    const outcome = classifyCycles({
      fresh: ['a <-> b'],
      stale: [],
      allowlist: [],
      hiddenModuleIds: [],
    });

    expect(outcome.failures).toEqual(['a <-> b']);
  });
});

describe('classifyCycles — hidden build', () => {
  const hidden = ['journal', 'judge'];

  it('allows a frozen cycle to collapse into a subset of itself', () => {
    const outcome = classifyCycles({
      fresh: ['domain-foundations <-> judgeNotebook'],
      stale: [FROZEN_LONG],
      allowlist: [FROZEN_LONG],
      hiddenModuleIds: hidden,
    });

    expect(outcome.failures).toEqual([]);
    expect(outcome.shortened).toEqual(['domain-foundations <-> judgeNotebook']);
    expect(outcome.staleAllowed).toEqual([FROZEN_LONG]);
    expect(outcome.failureCount).toBe(0);
  });

  it('still fails a cycle that brings a chunk no frozen entry holds together', () => {
    const outcome = classifyCycles({
      fresh: ['domain-foundations <-> brandNewChunk'],
      stale: [],
      allowlist: [FROZEN_LONG, FROZEN_SHORT],
      hiddenModuleIds: hidden,
    });

    expect(outcome.failures).toEqual(['domain-foundations <-> brandNewChunk']);
    expect(outcome.shortened).toEqual([]);
    expect(outcome.failureCount).toBe(1);
  });

  it('fails a cycle whose members are split across two frozen entries', () => {
    const outcome = classifyCycles({
      fresh: ['judgeNotebook <-> mileageTaxLog'],
      stale: [],
      allowlist: [FROZEN_LONG, FROZEN_SHORT],
      hiddenModuleIds: hidden,
    });

    expect(outcome.failures).toEqual(['judgeNotebook <-> mileageTaxLog']);
    expect(outcome.failureCount).toBe(1);
  });

  it('fails a cycle that only partly overlaps a frozen entry', () => {
    const outcome = classifyCycles({
      fresh: ['domain-foundations <-> judgeNotebook <-> stranger'],
      stale: [],
      allowlist: [FROZEN_LONG],
      hiddenModuleIds: hidden,
    });

    expect(outcome.failures).toEqual(['domain-foundations <-> judgeNotebook <-> stranger']);
  });

  it('warns rather than fails for an allowlisted cycle that stopped occurring', () => {
    const outcome = classifyCycles({
      fresh: [],
      stale: [FROZEN_LONG],
      allowlist: [FROZEN_LONG],
      hiddenModuleIds: hidden,
    });

    expect(outcome.staleAllowed).toEqual([FROZEN_LONG]);
    expect(outcome.staleFailures).toEqual([]);
    expect(outcome.failureCount).toBe(0);
  });
});

describe('shrunkIntoFrozen', () => {
  it('ignores member order and duplicates', () => {
    expect(shrunkIntoFrozen('judgeNotebook <-> domain-foundations', [FROZEN_LONG])).toBe(true);
    expect(
      shrunkIntoFrozen('domain-foundations <-> domain-foundations <-> index', [FROZEN_LONG])
    ).toBe(true);
  });

  it('needs one entry to hold every member', () => {
    expect(shrunkIntoFrozen('judgeNotebook <-> mileageTaxLog', [FROZEN_LONG, FROZEN_SHORT])).toBe(
      false
    );
  });

  it('rejects an empty allowlist', () => {
    expect(shrunkIntoFrozen('a <-> b', [])).toBe(false);
  });
});

describe('cycleMembers and the printed warnings', () => {
  it('splits a key back into its chunk names', () => {
    expect(cycleMembers('a <-> b <-> c')).toEqual(['a', 'b', 'c']);
  });

  it('names the cycle and the hidden set, so the warning is actionable', () => {
    expect(shortenedCycleWarning('domain-foundations <-> judgeNotebook', ['judge'])).toContain(
      'domain-foundations <-> judgeNotebook'
    );
    expect(shortenedCycleWarning('domain-foundations <-> judgeNotebook', ['judge'])).toContain(
      '1 module(s) are hidden (judge)'
    );
    expect(staleEntryWarning(FROZEN_LONG, ['judge', 'journal'])).toContain(
      '2 module(s) are hidden (judge, journal)'
    );
    expect(staleEntryWarning(FROZEN_LONG, ['judge', 'journal'])).toContain('--write-allowlist');
  });
});
