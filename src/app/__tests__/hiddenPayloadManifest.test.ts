/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The vendored payload a hidden module owns is outside npm and outside the bundle, so its manifest is
 * the only record of what actually ships. These pin the auditable part: the gate fails when a file is
 * swapped, added or removed without the manifest being regenerated.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  MANIFEST_PATH,
  auditManifest,
  buildManifest,
  collectPayloadFiles,
} from '../../../scripts/hidden-payload-manifest';

const scratchDirs: string[] = [];

function scratchTree(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'hidden-payload-'));
  scratchDirs.push(root);
  fs.mkdirSync(path.join(root, 'public/ocr'), { recursive: true });
  fs.writeFileSync(path.join(root, 'public/ocr/worker.min.js'), 'worker');
  fs.writeFileSync(path.join(root, 'public/ocr/core.wasm.js'), 'core');
  return root;
}

function writeManifest(root: string): void {
  fs.mkdirSync(path.join(root, path.dirname(MANIFEST_PATH)), { recursive: true });
  fs.writeFileSync(path.join(root, MANIFEST_PATH), `${JSON.stringify(buildManifest(root), null, 2)}\n`);
}

afterEach(() => {
  for (const dir of scratchDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

describe('hidden payload manifest', () => {
  it('covers every file under the declared payload folder', () => {
    const root = scratchTree();
    expect(collectPayloadFiles(root).map((file) => file.path)).toEqual([
      'public/ocr/core.wasm.js',
      'public/ocr/worker.min.js',
    ]);
  });

  it('passes when the hashes match, and fails when a file changes', () => {
    const root = scratchTree();
    writeManifest(root);
    expect(auditManifest(root)).toEqual([]);

    fs.writeFileSync(path.join(root, 'public/ocr/worker.min.js'), 'worker with different bytes');
    const problems = auditManifest(root);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('public/ocr/worker.min.js');
    expect(problems[0]).toContain('changed since the manifest');
  });

  it('fails a file nobody listed and an entry whose file is gone', () => {
    const root = scratchTree();
    writeManifest(root);

    fs.writeFileSync(path.join(root, 'public/ocr/extra.js'), 'extra');
    expect(auditManifest(root).join('\n')).toContain('not in ' + MANIFEST_PATH);

    fs.rmSync(path.join(root, 'public/ocr/extra.js'));
    fs.rmSync(path.join(root, 'public/ocr/core.wasm.js'));
    const problems = auditManifest(root);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('public/ocr/core.wasm.js');
    expect(problems[0]).toContain('no longer exists');
  });

  it('fails closed when the manifest is missing', () => {
    const root = scratchTree();
    const problems = auditManifest(root);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('payloads:write');
  });
});
