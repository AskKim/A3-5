/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tests for `npm run start:here`, the command a new teammate runs first. They
 * check that it reads the repo's own files, that a missing source throws instead of printing a zero,
 * and that a quiet plan claim is counted as quiet rather than live.
 *
 * PART 2 — FOR AI / DEVELOPERS: Tests `scripts/lib/start-here.ts` only — no file system, no git.
 */
import { describe, expect, it } from 'vitest';
import {
  parseCoverageFloors,
  parseGates,
  parseInstall,
  parseReadingOrder,
  planFacts,
  renderStartHere,
  sumOwnerRows,
  sumPlans,
  type StartHereState,
} from '../../../scripts/lib/start-here';

const MAP = [
  '## 1. Read these three, in this order',
  '',
  '1. `AGENTS.md` — canonical rules.',
  '2. `prompts/master_system_prompt.md` — binding on every platform.',
  '3. `GEMINI.md` — the delta.',
  '',
  '## 2. Next section',
  '1. `not-this.md`',
].join('\n');

const CLAIM = (plan: string, heartbeatAt: string) => ({
  plan,
  label: 'c5ccea3',
  claimedAt: heartbeatAt,
  heartbeatAt,
  branch: 'freebuff/5ccea35795139fcb3f32a441',
});

describe('start:here reading order', () => {
  it('reads the three files in the map order and stops at the next section', () => {
    expect(parseReadingOrder(MAP)).toEqual([
      'AGENTS.md',
      'prompts/master_system_prompt.md',
      'GEMINI.md',
    ]);
  });

  it('throws when the section names no file', () => {
    expect(() => parseReadingOrder('## 1. Read these\n\nnothing here\n\n## 2. Next')).toThrow(/names no numbered file/);
  });
});

describe('start:here plan counts', () => {
  it('counts open steps and the claim marker of one plan', () => {
    expect(planFacts('- [TODO] a\n- [WIP] b\n- [DONE] c\nclaimed_by: c5ccea3')).toEqual({
      openSteps: 2,
      claimedBy: 'c5ccea3',
    });
  });

  it('counts a claim past the quiet window as quiet, not claimed', () => {
    const now = Date.parse('2026-12-13T12:00:00Z');
    const state = sumPlans(
      [{ openSteps: 2 }, { openSteps: 1 }, { openSteps: 0 }],
      [
        { plan: 'handoff-x', raw: CLAIM('handoff-x', '2026-12-13T11:30:00Z') },
        { plan: 'handoff-y', raw: CLAIM('handoff-y', '2026-12-13T02:00:00Z') },
      ],
      now
    );
    expect(state).toEqual({ open: 2, openSteps: 3, claimed: 1, quiet: 1, free: 0 });
  });
});

describe('start:here sources fail loudly', () => {
  it('refuses an empty gate list', () => {
    expect(() => parseGates([])).toThrow(/no gate entries/);
    expect(() => parseGates(['lint', ''])).toThrow(/non-string or empty/);
  });

  it('refuses a budget without the install numbers', () => {
    expect(() => parseInstall({ precacheKiB: 1 })).toThrow(/precacheEntries/);
  });

  it('refuses a config with no coverage floor', () => {
    expect(() => parseCoverageFloors('export default {}')).toThrow(/no per-area coverage floor/);
  });
});

describe('start:here report', () => {
  it('prints the numbers it was given, and calls a dirty tree dirty', () => {
    const state: StartHereState = {
      reading: ['AGENTS.md', 'prompts/master_system_prompt.md', 'GEMINI.md'],
      repo: { branch: 'freebuff/abc', head: 'abc1234', mainTip: 'def5678', dirty: 2 },
      plans: { open: 3, openSteps: 5, claimed: 1, quiet: 0, free: 2 },
      owner: sumOwnerRows([{ tier: 'hard' }, { tier: 'soft' }, { tier: 'soft' }]),
      gates: { count: 41, outcome: 'PASS', detail: '' },
      coverage: { areas: parseCoverageFloors("'src/app/**': { statements: 89, lines: 89 }"), lastRun: null },
      install: {
        keeperPrecacheKiB: 4488,
        keeperEntries: 133,
        keeperBootKiB: 1213,
        keeperBootChunks: 29,
        devPrecacheKiB: 4439,
        devEntries: 134,
        build: 'missing',
      },
    };
    const text = renderStartHere(state);
    expect(text).toContain('2 changed path(s) — not clean');
    expect(text).toContain('3 plan file(s), 5 open step(s): 1 claimed, 0 quiet, 2 free');
    expect(text).toContain('3: 1 hard, 2 soft');
    expect(text).toContain('41');
    expect(text).toContain('lowest lines floor 89% on src/app');
    expect(text).toContain('4439 KiB precache / 134 entries');
    expect(text).toContain('missing — run `npm run build`');
  });
});
