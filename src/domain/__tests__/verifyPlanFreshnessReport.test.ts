/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The tests behind the plan report that prints the command each open row cites,
 * and names an open row that quotes a figure with no command beside it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Ledger row B2: the freshness gate must print the commands a plan's open rows cite, and name a row
 * that states a tree measurement with no command. The extraction is pure so it can be tested here;
 * `scripts/verify-plan-freshness.ts` prints what it returns. No case adds a hard failure: a figure the
 * gate cannot re-measure is named in the report, never failed.
 */
import { describe, expect, it } from 'vitest';
import {
  bareFigure,
  citedCommands,
  planCommandLines,
} from '../../../scripts/plan-freshness-report';

describe('the fresh-plan report names the commands and the bare figures', () => {
  it('reads every command a row cites, in the order they appear', () => {
    expect(
      citedCommands(
        'ran `npm run measure -- keeper-entry-chunk` and `npm run verify:chunks`, then `npx tsc --noEmit`'
      )
    ).toEqual(['npm run measure -- keeper-entry-chunk', 'npm run verify:chunks', 'npx tsc --noEmit']);
  });

  it('counts a command once even when a row names it twice', () => {
    expect(citedCommands('`npm run verify:chunks` after `npm run verify:chunks`')).toEqual([
      'npm run verify:chunks',
    ]);
  });

  it('names a figure with no command beside it', () => {
    expect(bareFigure('the entry chunk is 372 KiB on this tree')).toBe('372 KiB');
    expect(bareFigure('boot is 1,190 KiB and precache 4,377 KiB')).toBe('1,190 KiB');
  });

  it('leaves a figure alone once the row names the command that prints it', () => {
    expect(
      bareFigure('the entry chunk is 372 KiB, read by `npm run measure -- keeper-entry-chunk`')
    ).toBeNull();
  });

  it('ignores a row with no measurement and a row that only names a file', () => {
    expect(bareFigure('add the wire rule to `scripts/verify-wire.ts`')).toBeNull();
    expect(bareFigure('read `docs/agent/rules/MEASURING.md` first')).toBeNull();
  });

  it('prints one line per open plan: its cited commands, or none', () => {
    expect(
      planCommandLines([
        {
          file: 'docs/plans/workorder-a.yaml',
          openRows: 2,
          commands: ['npm run measure -- keeper-entry-chunk'],
        },
        { file: 'docs/plans/workorder-b.yaml', openRows: 1, commands: [] },
      ])
    ).toEqual([
      '[verify:plan-freshness] commands docs/plans/workorder-a.yaml (2 open row(s)): npm run measure -- keeper-entry-chunk',
      '[verify:plan-freshness] commands docs/plans/workorder-b.yaml (1 open row(s)): none cited by its open rows',
    ]);
  });
});
