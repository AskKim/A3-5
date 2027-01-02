// @vitest-environment node
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';

const ROOT = path.resolve(process.cwd());
const TSX = path.join(ROOT, 'node_modules', '.bin', process.platform === 'win32' ? 'tsx.cmd' : 'tsx');
const MAP = path.join(ROOT, 'scripts', 'SCRIPT_GATE_MAP.md');
const tempRoots: string[] = [];

afterAll(() => {
  for (const dir of tempRoots.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

function runVerifyGateMap(cwd: string): Promise<{ status: number | null; stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(TSX, [path.join(cwd, 'scripts', 'verify-gate-map.ts')], {
      cwd,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk: string) => { stdout += chunk; });
    child.stderr.setEncoding('utf8');
    child.stderr.on('data', (chunk: string) => { stderr += chunk; });
    child.on('error', reject);
    child.on('close', (status) => resolve({ status, stdout, stderr }));
  });
}

function buildBrokenRoot(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-map-broken-'));
  tempRoots.push(root);
  // Symlink every top-level entry but scripts, so the gate sees the same files and paths while
  // its map copy is private to this test and never touches the committed map.
  for (const entry of fs.readdirSync(ROOT)) {
    if (entry === 'scripts' || entry === '.git') continue;
    const from = path.join(ROOT, entry);
    const to = path.join(root, entry);
    if (fs.statSync(from).isDirectory()) {
      fs.symlinkSync(from, to, process.platform === 'win32' ? 'junction' : 'dir');
    } else {
      fs.copyFileSync(from, to);
    }
  }
  fs.cpSync(path.join(ROOT, 'scripts'), path.join(root, 'scripts'), { recursive: true });
  return root;
}

describe('verify:gate-map', () => {
  it.concurrent('passes on the committed map', async () => {
    const r = await runVerifyGateMap(ROOT);
    expect(r.status).toBe(0);
  });

  it.concurrent('fails on a broken map with the right problems', async () => {
    const original = fs.readFileSync(MAP, 'utf8');
    // Break: rename one gate row to a gate not in gates.json, and add a row pointing at a missing file.
    const broken = original.replace(
      'gates.json` (`verify:decisions`)',
      'gates.json` (`verify:no-such-gate`)',
    ) + '\n| `scripts/does-not-exist.ts` | `gates.json` (`verify:decisions`) | no such file |\n';
    const root = buildBrokenRoot();
    fs.writeFileSync(path.join(root, 'scripts', 'SCRIPT_GATE_MAP.md'), broken);
    const r = await runVerifyGateMap(root);
    expect(r.status).toBe(1);
    const out = `${r.stdout}\n${r.stderr}`;
    expect(out).toContain('map names unknown gate');
    expect(out).toContain('verify:no-such-gate');
    expect(out).toContain('path does not exist');
    expect(out).toContain('scripts/does-not-exist.ts');
  });
});
