/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tests the owner register digest against simulated check output: the issue
 * text lists open rows split into hard and soft with their ids and one-line asks, flags a moved
 * evidence anchor and a closed tracked plan, and still publishes a short clean result when both
 * checks pass. It never touches GitHub or edits the register.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Drives the exported parsers, `ownerRegisterDigest()`, `formatOwnerRegisterDigest()` and
 * `summariseOwnerRegisterDigest()` from `scripts/owner-register-digest.ts` with injected check
 * results and a captured publisher, following `weeklyDocSweep.test.ts`.
 */

import { describe, expect, it } from 'vitest';
import {
  ISSUE_MARKER,
  classifyRegisterProblem,
  formatOwnerRegisterDigest,
  oneLineAsk,
  parseOwnerQueue,
  parseVerifyHumanRegister,
  summariseOwnerRegisterDigest,
  ownerRegisterDigest,
  type OwnerRegisterDigestSummary,
  type RegisterCheckSpec,
} from '../../../scripts/owner-register-digest';

const VERIFY_PASS = [
  '[verify:human-register] PASS — 2 open rows across 2 sections (1 hard, 1 soft), 3 evidence anchors, 0 tracked plans, 2 workflow-read names, reviewed 2026-12-17.',
].join('\n');

const VERIFY_DRIFT = [
  '[verify:human-register] FAIL — 1 problem(s) in the owner register:',
  '  - release-human-testing: src/domain/milestones.ts no longer contains "automated-tested-modules". Update the row or the anchor.',
].join('\n');

const VERIFY_CLOSED_PLAN = [
  '[verify:human-register] FAIL — 1 problem(s) in the owner register:',
  '  - decision-licence: docs/plans/handoff-v4-engine-extraction.yaml has no open [TODO]/[WIP] step left. The row is stale — update or remove it.',
].join('\n');

const QUEUE_OUT = [
  '[owner:queue] 2 open of 2 rows — 1 hard, 1 soft, 1 hard rows in total.',
  'HARD — 1 open',
  '  release-dispatch  [Before the release]  Press the release workflow',
  'SOFT — 1 open',
  '  decision-licence  [Decisions only you can make]  Settle the framework licence before extraction',
  'This list is advisory: the release continues with these rows open. See the Admin page.',
].join('\n');

const ASKS: Record<string, string> = {
  'release-dispatch':
    'Actions → Release PWA & Android Bundle → Run workflow with the exact `release_version`. Then wait for the run.',
  'decision-licence':
    'Decide the licence the extracted engine will ship under, and record the decision with the extraction work.',
};

const NOW = Date.UTC(2026, 11, 17, 9, 27, 0);
const BASE = 'abcdef1234567890abcdef1234567890abcdef12';

function runWith(
  verify: { status: number; out: string },
  queue: { status: number; out: string }
): (spec: RegisterCheckSpec) => { status: number; out: string } {
  return (spec) =>
    spec.id === 'verify:human-register' ? verify : queue;
}

async function digestText(options: {
  verify: { status: number; out: string };
  queue: { status: number; out: string };
  dryRun?: boolean;
}): Promise<{ summary: OwnerRegisterDigestSummary; body: string; published: OwnerRegisterDigestSummary[] }> {
  const published: OwnerRegisterDigestSummary[] = [];
  const summary = await ownerRegisterDigest({
    cwd: process.cwd(),
    baseSha: BASE,
    now: NOW,
    dryRun: options.dryRun,
    runCheck: runWith(options.verify, options.queue),
    askFor: (id) => ASKS[id],
    publishReport: options.dryRun
      ? undefined
      : (value) => {
          published.push(value);
        },
  });
  return { summary, body: formatOwnerRegisterDigest(summary), published };
}

describe('owner-register-digest parsers', () => {
  it('reads the verify PASS line as clean', () => {
    const parsed = parseVerifyHumanRegister(0, VERIFY_PASS);
    expect(parsed.ok).toBe(true);
    expect(parsed.problems).toEqual([]);
    expect(parsed.toolError).toBe('');
    expect(parsed.verdict.startsWith('PASS')).toBe(true);
  });

  it('classifies moved evidence anchors and closed tracked plans', () => {
    const drifted = parseVerifyHumanRegister(1, VERIFY_DRIFT);
    expect(drifted.ok).toBe(false);
    expect(drifted.problems).toHaveLength(1);
    expect(drifted.problems[0].kind).toBe('drifted-anchor');
    expect(drifted.problems[0].rowId).toBe('release-human-testing');
    expect(drifted.problems[0].message).toContain('no longer contains');

    const closed = parseVerifyHumanRegister(1, VERIFY_CLOSED_PLAN);
    expect(closed.problems[0].kind).toBe('closed-plan');
    expect(closed.problems[0].rowId).toBe('decision-licence');

    expect(classifyRegisterProblem('x: tracked plan is gone — docs/plans/x.yaml.')).toBe(
      'closed-plan'
    );
    expect(classifyRegisterProblem('x: evidence file is gone — docs/x.md.')).toBe(
      'drifted-anchor'
    );
    expect(classifyRegisterProblem('x: duplicate row id.')).toBe('other');
  });

  it('parses owner:queue rows into hard and soft groups with ids and titles', () => {
    const parsed = parseOwnerQueue(0, QUEUE_OUT);
    expect(parsed.ok).toBe(true);
    expect(parsed.rows).toHaveLength(2);
    expect(parsed.rows.map((row) => `${row.tier}:${row.id}`)).toEqual([
      'hard:release-dispatch',
      'soft:decision-licence',
    ]);
    expect(parsed.rows[1].ask).toBe('');
    expect(parsed.rows[1].title).toBe('Settle the framework licence before extraction');
    expect(parsed.declaredHard).toBe(1);
    expect(parsed.declaredSoft).toBe(1);
  });

  it('records a tool error when verify or owner:queue prints no verdict', () => {
    const verify = parseVerifyHumanRegister(0, 'something went wrong');
    expect(verify.ok).toBe(false);
    expect(verify.toolError).toContain('printed no verdict');

    const queue = parseOwnerQueue(0, 'something went wrong');
    expect(queue.ok).toBe(false);
    expect(queue.toolError).toContain('printed no summary line');

    const mismatch = parseOwnerQueue(
      0,
      [
        '[owner:queue] 2 open of 2 rows — 1 hard, 1 soft, 1 hard rows in total.',
        'HARD — 1 open',
        '  release-dispatch  [Before the release]  Press the release workflow',
      ].join('\n')
    );
    expect(mismatch.ok).toBe(false);
    expect(mismatch.toolError).toContain('listed 1 row(s) but declared 2');
  });

  it('keeps a one-line ask short and on one line', () => {
    expect(oneLineAsk('First sentence.\nSecond sentence.')).toBe('First sentence.');
    const long = oneLineAsk(`${'word '.repeat(60)}end.`);
    expect(long.length).toBeLessThanOrEqual(180);
    expect(long.endsWith('…')).toBe(true);
    expect(long.includes('\n')).toBe(false);
  });
});

describe('ownerRegisterDigest', () => {
  it('shows the issue text for a simulated drifted evidence anchor', async () => {
    const { summary, body, published } = await digestText({
      verify: { status: 1, out: VERIFY_DRIFT },
      queue: { status: 0, out: QUEUE_OUT },
    });

    expect(published).toHaveLength(1);
    expect(summary.clean).toBe(false);
    expect(summary.drifted).toHaveLength(1);
    expect(summary.closed).toHaveLength(0);

    expect(body.startsWith(ISSUE_MARKER)).toBe(true);
    expect(body).toContain('# Owner register liveness digest — 2026-12-17');
    expect(body).toContain(`\`${BASE}\``);
    expect(body).toContain('Needs a look: 1 flagged row(s) — 1 moved evidence anchor(s), 0 closed tracked plan(s).');
    expect(body).toContain('### Evidence anchors that moved (1)');
    expect(body).toContain('release-human-testing: src/domain/milestones.ts no longer contains');
    expect(body).toContain('## Open rows waiting on Kim (2)');
    expect(body).toContain('### Hard (1)');
    expect(body).toContain('- `release-dispatch`: Actions → Release PWA & Android Bundle');
    expect(body).toContain('### Soft (1)');
    expect(body).toContain('- `decision-licence`: Decide the licence the extracted engine will ship under');
    expect(body).toContain('| `verify:human-register` | `npm run verify:human-register` | FAIL |');
    expect(body).toContain('| `owner:queue` | `npm run owner:queue` | PASS |');
    expect(summariseOwnerRegisterDigest(summary).join('\n')).toContain(
      'drifted-anchor: release-human-testing'
    );
  });

  it('shows the issue text for a simulated closed-plan row', async () => {
    const { summary, body } = await digestText({
      verify: { status: 1, out: VERIFY_CLOSED_PLAN },
      queue: { status: 0, out: QUEUE_OUT },
    });

    expect(summary.clean).toBe(false);
    expect(summary.closed).toHaveLength(1);
    expect(body).toContain('Needs a look: 1 flagged row(s) — 0 moved evidence anchor(s), 1 closed tracked plan(s).');
    expect(body).toContain('### Tracked plans that closed (1)');
    expect(body).toContain('decision-licence: docs/plans/handoff-v4-engine-extraction.yaml has no open [TODO]/[WIP] step left.');
    expect(body).not.toContain('### Evidence anchors that moved');
  });

  it('shows the issue text for a clean case and still publishes the open rows', async () => {
    const { summary, body, published } = await digestText({
      verify: { status: 0, out: VERIFY_PASS },
      queue: { status: 0, out: QUEUE_OUT },
    });

    expect(published).toHaveLength(1);
    expect(summary.clean).toBe(true);
    expect(body.startsWith(ISSUE_MARKER)).toBe(true);
    expect(body).toContain('Clean result: both checks passed');
    expect(body).toContain('## Flagged rows');
    expect(body).toContain('_None._');
    expect(body).not.toContain('Needs a look');
    expect(body).toContain('## Open rows waiting on Kim (2)');
    expect(body).toContain('### Hard (1)');
    expect(body).toContain('- `release-dispatch`');
    expect(body).toContain('### Soft (1)');
    expect(body).toContain('- `decision-licence`');
    expect(body).toContain('| `verify:human-register` | `npm run verify:human-register` | PASS |');
    expect(body).toContain('| `owner:queue` | `npm run owner:queue` | PASS |');
    expect(summariseOwnerRegisterDigest(summary)[0]).toContain('Clean');
  });

  it('never publishes in a dry run and marks the report as a dry run', async () => {
    const { summary, body, published } = await digestText({
      verify: { status: 0, out: VERIFY_PASS },
      queue: { status: 0, out: QUEUE_OUT },
      dryRun: true,
    });
    expect(published).toHaveLength(0);
    expect(summary.dryRun).toBe(true);
    expect(body).toContain('Dry run: the rolling issue was not changed.');
  });

  it('reports a tool error as a finding and keeps the run non-clean', async () => {
    const { summary, body } = await digestText({
      verify: { status: 0, out: VERIFY_PASS },
      queue: { status: 0, out: 'garbage output' },
    });
    expect(summary.clean).toBe(false);
    expect(body).toContain('### Other register problems (1)');
    expect(body).toContain('- Tool error:');
    expect(body).toContain('owner:queue printed no summary line');
  });
});
