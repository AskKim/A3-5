// @vitest-environment node
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const TSX = path.join(ROOT, 'node_modules', '.bin', process.platform === 'win32' ? 'tsx.cmd' : 'tsx');
const MAP = path.join(ROOT, 'scripts', 'SCRIPT_GATE_MAP.md');

describe('verify:gate-map', () => {
  it('passes on the committed map', () => {
    const r = spawnSync(TSX, [path.join(ROOT, 'scripts', 'verify-gate-map.ts')], { cwd: ROOT, encoding: 'utf8' });
    expect(r.status).toBe(0);
  });

  it('fails on a broken map with the right problems', () => {
    const original = fs.readFileSync(MAP, 'utf8');
    // Break: rename one gate row to a gate not in gates.json, and add a row pointing at a missing file.
    const broken = original.replace(
      'gates.json` (`verify:decisions`)',
      'gates.json` (`verify:no-such-gate`)',
    ) + '\n| `scripts/does-not-exist.ts` | `gates.json` (`verify:decisions`) | no such file |\n';
    fs.writeFileSync(MAP, broken);
    try {
      const r = spawnSync(TSX, [path.join(ROOT, 'scripts', 'verify-gate-map.ts')], { cwd: ROOT, encoding: 'utf8' });
      expect(r.status).toBe(1);
      const out = `${r.stdout}\n${r.stderr}`;
      expect(out).toContain('map names unknown gate');
      expect(out).toContain('verify:no-such-gate');
      expect(out).toContain('path does not exist');
      expect(out).toContain('scripts/does-not-exist.ts');
    } finally {
      fs.writeFileSync(MAP, original);
    }
  });
});
