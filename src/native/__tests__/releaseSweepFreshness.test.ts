/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Native app release freshness. The release tail that produces the Android APK and bundle refuses to
 * run unless the preflight sweep is fresh for the version it is about to ship, and that version is the
 * wrapper's own `pedigree.wrapper.versionName`. The sweep itself is a launcher script
 * (`preflight-state.mjs`) and stays there; this suite owns the native app side of the check, which is
 * why it sits with the native bridge instead of with the scorecard's own tests.
 *
 * The bullet once read "Sweep freshness" while still naming `preflight-run-context.mjs`, a script that
 * reports the phase-handoff fields and says nothing about whether the sweep finished. Whoever runs the
 * release tail - human or agent - trusts the label and runs the command, so the two have to be checked
 * against each other by a gate instead of by eye. These tests pin the bullet to the script, the flag,
 * the reasons it promises and the payload a runner has to read, and they pin the wrapper version the
 * check is run for.
 */

import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const RELEASE_CHECK_REL = 'prompts/preflight/uni/run/release-check.md';
const SWEEP_SCRIPT_REL = 'prompts/preflight/uni/scripts/preflight-state.mjs';
const PHASE_SCRIPT_REL = 'prompts/preflight/uni/scripts/preflight-run-context.mjs';
const GRADLE_PROPERTIES_REL = 'android-wrapper/wrapper.properties';
const APP_GRADLE_REL = 'android-wrapper/app/build.gradle.kts';

/**
 * Budget for the spawned check. The script only reads the state file and prints JSON, so a silent run
 * takes well under a second; a full coverage run on a loaded machine once pushed the whole test past
 * the 15 s default and turned machine load into a red build. 60 s is headroom for a slow fork without
 * letting a genuinely hung child block the suite: the spawn is killed at this limit, and the test gets
 * five more seconds so the kill is reported as a spawn failure, not a test timeout.
 */
const SPAWN_TIMEOUT_MS = 60_000;

/** Reasons the bullet promises will be absent; each must exist verbatim in the script it names. */
const PROMISED_REASONS = [
  'sweep_incomplete',
  'phase_a_stale',
  'phase_a_scope_delta',
  'branch_mismatch',
  'version_mismatch',
] as const;

const doc = readFileSync(join(ROOT, RELEASE_CHECK_REL), 'utf8');
const sweepScriptSource = readFileSync(join(ROOT, SWEEP_SCRIPT_REL), 'utf8');
const wrapperProperties = readFileSync(join(ROOT, GRADLE_PROPERTIES_REL), 'utf8');
const appGradle = readFileSync(join(ROOT, APP_GRADLE_REL), 'utf8');
const packageVersion = (JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as {
  version: string;
}).version;

/** The one bullet that claims to prove the sweep is fresh, however it is worded today. */
function freshnessBullet(): string {
  const bullet = doc
    .split('\n')
    .find((line) => /^\s*-\s+\*\*Sweep freshness:\*\*/.test(line));
  expect(bullet, `${RELEASE_CHECK_REL} has no "Sweep freshness" bullet`).toBeDefined();
  return bullet as string;
}

function scriptsNamedIn(line: string): string[] {
  return [...line.matchAll(/prompts\/preflight\/uni\/scripts\/[A-Za-z0-9._-]+\.mjs/g)].map(
    (match) => match[0]
  );
}

/** The second half of the release check: the half a machine runs, which ships the native artifacts. */
function machineHalf(): string {
  const start = doc.indexOf('<!-- RELEASE_CHECK_2_START -->');
  expect(start, `${RELEASE_CHECK_REL} has no second half`).toBeGreaterThanOrEqual(0);
  return doc.slice(start);
}

describe('release runner — sweep freshness bullet', () => {
  it('names the script that answers the question the label asks', () => {
    const named = scriptsNamedIn(freshnessBullet());

    expect(named).toContain(SWEEP_SCRIPT_REL);
    // The exact drift this test exists for: a freshness claim backed by the phase-handoff report.
    expect(named).not.toContain(PHASE_SCRIPT_REL);
  });

  it('names only scripts that exist', () => {
    for (const rel of scriptsNamedIn(freshnessBullet())) {
      expect(existsSync(join(ROOT, rel)), `${rel} is named but missing`).toBe(true);
    }
  });

  it('asks for --require-sweep, without which an unfinished sweep still exits 0', () => {
    expect(freshnessBullet()).toContain('--require-sweep');
  });

  it('promises only reasons the named script really reports', () => {
    const bullet = freshnessBullet();

    for (const reason of PROMISED_REASONS) {
      expect(bullet, `bullet no longer promises ${reason}`).toContain(reason);
      expect(
        sweepScriptSource.includes(`'${reason}'`),
        `${SWEEP_SCRIPT_REL} no longer emits ${reason}`
      ).toBe(true);
    }
  });

  it(
    'names a command that really reports sweep completeness and blocked reasons',
    () => {
      const result = spawnSync(process.execPath, [join(ROOT, SWEEP_SCRIPT_REL), '--require-sweep'], {
        cwd: ROOT,
        encoding: 'utf8',
        timeout: SPAWN_TIMEOUT_MS,
      });

      if (result.error) {
        throw new Error(
          `spawnSync of ${SWEEP_SCRIPT_REL} failed (timeout ${SPAWN_TIMEOUT_MS} ms): ${result.error.message}`
        );
      }

      // Exit code is deliberately not asserted: a stale state file is a legitimate 1 here, and the
      // bullet tells the runner to read the payload rather than the status.
      const payload = JSON.parse(result.stdout) as {
        sweep?: { total: number; completed: number; missing: string[] };
        blocked_reasons?: string[];
      };

      expect(payload.sweep, 'the named command reports no sweep block').toBeDefined();
      expect(Array.isArray(payload.sweep?.missing)).toBe(true);
      expect(Array.isArray(payload.blocked_reasons)).toBe(true);
    },
    SPAWN_TIMEOUT_MS + 5_000
  );
});

describe('release runner — the native version the freshness check is run for', () => {
  it('ships the wrapper versionName that the freshness check is run against', () => {
    const versionName = wrapperProperties
      .match(/^pedigree\.wrapper\.versionName=(.+)$/m)?.[1]
      ?.trim();

    expect(
      versionName,
      `${GRADLE_PROPERTIES_REL} has no pedigree.wrapper.versionName`
    ).toBeDefined();
    expect(versionName).toBe(packageVersion);
    expect(appGradle).toContain('wrapperProp("pedigree.wrapper.versionName")');
    expect(appGradle).toMatch(/versionName\s*=\s*wrapperVersionName\b/);
  });

  it('keeps a positive versionCode, so the APK the sweep gates can ship', () => {
    const versionCode = Number(
      wrapperProperties.match(/^pedigree\.wrapper\.versionCode=(\d+)$/m)?.[1]
    );

    expect(Number.isInteger(versionCode) && versionCode > 0).toBe(true);
  });

  it('makes the machine half report the Android version block before it cuts a release', () => {
    expect(machineHalf()).toContain('versionCode');
  });
});
