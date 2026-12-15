/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The tests behind the wire rule that a number must say where it came from. An
 * entry that quotes a size names the build it was measured on (its base) and which build direction it
 * is (keeper, dev preview, all modules). An entry written before the rule is listed, not failed.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Ledger row C1: "a wire number names its base and direction or it is not a number". The rule lives in
 * `sizeClaimReport` in `scripts/lib/teamWire.ts` and `scripts/verify-wire.ts` prints its two lists —
 * failures for an entry written from 2026-12-15 on, and a LEGACY line for the entries already on the
 * wire when the rule landed, so the older history is visible and stays green.
 *
 * Each case builds real entry text and parses it with `parseEntries`, so the fixture goes through the
 * same reader the gate uses; a hand-built entry object would prove nothing about the parser.
 */
import { describe, expect, it } from 'vitest';
import { parseEntries, sizeClaimReport } from '../../../scripts/lib/teamWire';

const FILE = 'docs/agent/team/wire/bo.md';

/** One entry, dated, in the shape the wire writes it. */
function entry(clock: string, did: string, waits = 'nothing waits'): string {
  return [
    `### ${clock} — bo`,
    '',
    `- Did: ${did}`,
    '- Ref: commit aaaa1111',
    `- Do not repeat: ${waits}`,
    '',
  ].join('\n');
}

const report = (text: string) => sizeClaimReport(parseEntries(text, FILE));

describe('a wire entry that quotes a size names its base and its direction', () => {
  it('reports an entry written under the rule with neither, and names the entry', () => {
    const result = report(entry('2026-12-15 09:00 CST', 'the entry chunk is 372 KiB now'));
    expect(result.problems).toEqual([
      `${FILE}:1 entry "2026-12-15 09:00 CST — bo" quotes "372 KiB" with no base and no direction — name the build (base \`/\` or \`/A3-5/\`) and the direction (keeper, dev preview, all modules)`,
    ]);
    expect(result.legacy).toEqual([]);
  });

  it('accepts a size with both, in any order', () => {
    expect(
      report(
        entry(
          '2026-12-15 09:10 CST',
          'the entry chunk is 372 KiB: keeper build, base `/`, read by `npm run verify:chunks`'
        )
      ).problems
    ).toEqual([]);
    expect(
      report(
        entry(
          '2026-12-15 09:11 CST',
          'at base `/A3-5/` the dev preview measures 4,439 KiB of precache'
        )
      ).problems
    ).toEqual([]);
  });

  it('reports a size with a base but no direction, and a size with a direction but no base', () => {
    const baseOnly = report(entry('2026-12-15 09:20 CST', 'the precache is 4,377 KiB at base `/`'));
    expect(baseOnly.problems).toHaveLength(1);
    expect(baseOnly.problems[0]).toContain('no direction');

    const directionOnly = report(
      entry('2026-12-15 09:21 CST', 'the keeper entry chunk is 382,028 B')
    );
    expect(directionOnly.problems).toHaveLength(1);
    expect(directionOnly.problems[0]).toContain('no base');
  });

  it('leaves an entry with no size alone', () => {
    expect(
      report(entry('2026-12-15 09:30 CST', 'hid the calendar module and looked at Settings')).problems
    ).toEqual([]);
  });

  it('lists an entry written before the rule instead of failing it', () => {
    const result = report(entry('2026-12-14 18:58 CST', 'the entry chunk is 372 KiB now'));
    expect(result.problems).toEqual([]);
    expect(result.legacy).toEqual([
      `${FILE}:1 entry "2026-12-14 18:58 CST — bo" predates the base-and-direction rule (from 2026-12-15) and quotes "372 KiB"`,
    ]);
  });

  it('judges only the entry it read: one legacy and one new entry in the same file', () => {
    const text =
      entry('2026-12-14 18:58 CST', 'the entry chunk is 372 KiB now') +
      entry('2026-12-15 09:40 CST', 'the boot set is 1,190 KiB now');
    const result = report(text);
    expect(result.problems).toHaveLength(1);
    expect(result.problems[0]).toContain(':6 entry "2026-12-15 09:40 CST — bo"');
    expect(result.problems[0]).toContain('quotes "1,190 KiB"');
    expect(result.legacy).toHaveLength(1);
    expect(result.legacy[0]).toContain('372 KiB');
  });
});
