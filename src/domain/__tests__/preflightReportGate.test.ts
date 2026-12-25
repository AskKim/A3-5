/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Final-report gate tests: a step that logged counts but never wrote the report its manifest
 * declares must read as unknown, not as a clean step. The gate is what the release workflow runs,
 * so it is driven through the real script against a throwaway workspace.
 */

import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const SCRIPT = join(ROOT, 'prompts/preflight/uni/scripts/preflight-final-report.mjs');
const BRANCH = 'test-branch';
const VERSION = '0.0.0-test';
const NOW = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');

/** A throwaway workspace with one completed step, its severity logged, and no report yet. */
function fixture(): string {
  const dir = mkdtempSync(join(tmpdir(), 'pf-final-report-'));
  mkdirSync(join(dir, 'prompts/preflight/uni/manifest'), { recursive: true });
  mkdirSync(join(dir, 'prompts/preflight/uni/reports'), { recursive: true });
  mkdirSync(join(dir, 'docs'), { recursive: true });
  writeFileSync(
    join(dir, 'prompts/preflight/uni/manifest/preflight.manifest.json'),
    JSON.stringify(
      {
        steps: [
          {
            id: 'demo-step',
            file: 'run/demo.md',
            instruction: 'demo step',
            report: 'reports/demo-step.md',
          },
        ],
      },
      null,
      2
    )
  );
  writeFileSync(
    join(dir, 'docs/preflight-state.json'),
    JSON.stringify(
      {
        active_branch: BRANCH,
        target_version: VERSION,
        history: [
          {
            step_id: 'demo-step',
            branch: BRANCH,
            version: VERSION,
            status: 'completed',
            completed_at: NOW,
            severity: { crit: 0, high: 0, med: 0, low: 0, info: 0 },
          },
        ],
      },
      null,
      2
    )
  );
  return dir;
}

function runGate(dir: string, extra: string[] = []) {
  return spawnSync(process.execPath, [SCRIPT, '--gate', ...extra], { cwd: dir, encoding: 'utf8' });
}

describe('preflight final report gate', () => {
  it('counts a declared report that was never written as unknown, not clean', () => {
    const dir = fixture();
    const result = runGate(dir);

    expect(result.status).toBe(2);
    expect(result.stdout).toContain('WARTS_REPORT_MISSING=1');
    expect(result.stderr).toContain('WART_GATE: UNKNOWN');
  });

  it('passes once the step wrote the report it declared', () => {
    const dir = fixture();
    writeFileSync(
      join(dir, 'prompts/preflight/uni/reports/demo-step.md'),
      '# Demo\n\n## Verdict\nPASS\n\n## Unresolved\nNone.\n\nSEVERITY: crit=0 high=0 med=0 low=0 info=0\n'
    );

    const result = runGate(dir);

    expect(result.status).toBe(0);
    expect(result.stdout).toContain('WARTS_REPORT_MISSING=0');
    expect(result.stdout).toContain('WART_GATE: PASS');
  });

  it('ignores an unrun release-only step in a sweep gate, and holds on it with --release', () => {
    const dir = fixture();
    const manifestPath = join(dir, 'prompts/preflight/uni/manifest/preflight.manifest.json');
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as { steps: Record<string, unknown>[] };
    manifest.steps.push({
      id: 'release-step',
      file: 'run/release-step.md',
      track: 'release',
      phase: 'B',
      report: 'reports/release-step.md',
    });
    writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
    writeFileSync(
      join(dir, 'prompts/preflight/uni/reports/demo-step.md'),
      '# Demo\n\n## Verdict\nPASS\n\n## Unresolved\nNone.\n\nSEVERITY: crit=0 high=0 med=0 low=0 info=0\n'
    );

    const sweepGate = runGate(dir);
    expect(sweepGate.status, sweepGate.stderr).toBe(0);
    expect(sweepGate.stdout).toContain('WARTS_NOT_RUN=1');
    expect(sweepGate.stdout).toContain('WARTS_RELEASE_NOT_RUN=1');

    const releaseGate = runGate(dir, ['--release']);
    expect(releaseGate.status).toBe(2);
    expect(releaseGate.stderr).toContain('WART_GATE: UNKNOWN');
  });
});
