// @vitest-environment node
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const TSX = path.join(ROOT, 'node_modules', '.bin', process.platform === 'win32' ? 'tsx.cmd' : 'tsx');
const SILENT = path.join(ROOT, 'scripts', 'verify-silent-catches.ts');
const BASELINE = path.join(ROOT, 'scripts', 'silent-catch-baseline.json');

describe('baseline write gate', () => {
  it('fails when --write-baseline is passed without A35_BASELINE_WRITE', () => {
    const r = spawnSync(TSX, [SILENT, '--write-baseline'], { cwd: ROOT, encoding: 'utf8' });
    expect(r.status).toBe(1);
    expect(`${r.stdout}\n${r.stderr}`).toContain('baseline was not rewritten');
  });

  it('writes when A35_BASELINE_WRITE=1 is set', () => {
    const before = fs.readFileSync(BASELINE, 'utf8');
    const r = spawnSync(TSX, [SILENT, '--write-baseline'], {
      cwd: ROOT,
      encoding: 'utf8',
      env: { ...process.env, A35_BASELINE_WRITE: '1' },
    });
    expect(r.status).toBe(0);
    // restore the baseline so the tree is unchanged
    fs.writeFileSync(BASELINE, before, 'utf8');
  });

  it('gate command (no flag) never reaches the writing path', () => {
    const r = spawnSync(TSX, [SILENT], { cwd: ROOT, encoding: 'utf8' });
    // check mode: exits 0 (baseline matches) and does not print "baseline written"
    expect(r.status).toBe(0);
    expect(`${r.stdout}\n${r.stderr}`).not.toContain('baseline written');
  });
});
