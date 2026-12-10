/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * `[OWNER]` row tests: `verify:plans` refuses work only the owner can do unless the row names the
 * `humanAttentionRegister` row that owns it, and it never counts such a row as open agent work —
 * otherwise the next agent to open the plan reads an owner item as its own TODO and either starts
 * it or re-describes it, which is how the owner queue came to exist in two places.
 *
 * The script is driven for real against a throwaway workspace, because the failure worth catching is
 * "a row that looks like agent work is the owner's" and only the gate's own verdict can show it.
 */

import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { HUMAN_REGISTER_ITEMS } from '../humanAttentionRegister';

const ROOT = process.cwd();

const TSX = join(ROOT, 'node_modules/tsx/dist/cli.mjs');
const SCRIPT = join(ROOT, 'scripts/verify-plans.ts');
const OWNED_ID = HUMAN_REGISTER_ITEMS[0].id;

const plan = (rows: string) => `goal: fixture plan
status:
${rows}
constraints:
  - none
verified: tsc=pending | test=pending | build=pending
next_action: src/a.ts
`;

/** A throwaway workspace holding one plan file with `rows`. */
function fixture(rows: string): string {
  const dir = mkdtempSync(join(tmpdir(), 'plan-owner-'));
  mkdirSync(join(dir, 'docs/plans'), { recursive: true });
  // The prefix rule needs its allowlist in full: an absent file is a gate problem, a short one breaks
  // the shrink-only limit, and an entry whose plan is gone is refused. So the workspace lists every
  // retired name the repo lists and creates each one, which keeps the owner-row verdict the only
  // variable under test. This landing removes our finished plan from the repo list and lowers the
  // gate's ceiling to match, so the copy here agrees with the repo while it lands.
  mkdirSync(join(dir, 'scripts'), { recursive: true });
  const legacyNames = JSON.parse(
    readFileSync(join(ROOT, 'scripts/legacy-plan-files.json'), 'utf8')
  ) as string[];
  writeFileSync(join(dir, 'scripts/legacy-plan-files.json'), `${JSON.stringify(legacyNames)}\n`);
  for (const name of legacyNames) {
    writeFileSync(join(dir, 'docs/plans', name), plan('  - [TODO] src/c.ts | keep the listed name alive'));
  }
  // The plan gate refuses the retired `plan-` prefix on a newly written file, so the fixture uses
  // the current `workorder-` name and the suite keeps testing the owner-row rules alone.
  writeFileSync(join(dir, 'docs/plans/workorder-fixture.yaml'), plan(rows));
  return dir;
}

const run = (dir: string) => spawnSync(process.execPath, [TSX, SCRIPT], { cwd: dir, encoding: 'utf8' });

describe('[OWNER] plan rows', () => {
  it('accepts an owner row that names a real register row', () => {
    const res = run(
      fixture(`  - [TODO] src/a.ts | do the agent half\n  - [OWNER] src/b.ts | owner: ${OWNED_ID} | the owner flips the switch`)
    );
    expect(res.status).toBe(0);
    expect(res.stdout).toContain('PLANS mine=none');
  });

  it('fails an owner row that names no register row', () => {
    const res = run(
      fixture(`  - [TODO] src/a.ts | do the agent half\n  - [OWNER] src/b.ts | owner: no-such-row | the owner flips the switch`)
    );
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('no-such-row');
    expect(res.stderr).toContain('src/domain/humanAttentionRegister.ts');
  });

  it('fails an owner row with no owner reference at all', () => {
    const res = run(
      fixture(`  - [TODO] src/a.ts | do the agent half\n  - [OWNER] src/b.ts | the owner flips the switch`)
    );
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('no owner: <register-id>');
  });

  it('treats a plan whose only rows are owner rows as finished', () => {
    const res = run(fixture(`  - [OWNER] src/b.ts | owner: ${OWNED_ID} | the owner flips the switch`));
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('has no open agent step');
    expect(res.stderr).toContain('git rm docs/plans/workorder-fixture.yaml');
  });
});
