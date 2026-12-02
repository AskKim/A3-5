/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The vendored payload a hidden module owns is outside npm and outside the bundle, so its manifest is
 * the only record of what actually ships. These pin the auditable part: the gate fails when a file is
 * swapped, added or removed without the manifest being regenerated, and when its recorded upstream
 * package/version is missing, stale or absent from the licence notices.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  MANIFEST_PATH,
  NOTICES_PATH,
  auditManifest,
  auditProvenanceNotices,
  buildManifest,
  collectPayloadFiles,
  type PayloadUpstream,
} from '../../../scripts/hidden-payload-manifest';

const scratchDirs: string[] = [];

const UPSTREAM: Readonly<Record<string, PayloadUpstream>> = {
  'public/ocr/worker.min.js': { package: 'tesseract.js', version: '7.0.0' },
  'public/ocr/core.wasm.js': { package: 'tesseract.js-core', version: '7.0.0' },
};

const NOTICES = [
  '# Third-Party Notices',
  '',
  '## Vendored Runtime Assets',
  '',
  '- **`public/ocr/worker.min.js`** — tesseract.js 7.0.0 worker, Apache-2.0.',
  '- **`public/ocr/core.wasm.js`** — tesseract.js-core 7.0.0 (LSTM SIMD build), Apache-2.0.',
  '',
].join('\n');

function scratchTree(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'hidden-payload-'));
  scratchDirs.push(root);
  fs.mkdirSync(path.join(root, 'public/ocr'), { recursive: true });
  fs.writeFileSync(path.join(root, 'public/ocr/worker.min.js'), 'worker');
  fs.writeFileSync(path.join(root, 'public/ocr/core.wasm.js'), 'core');
  return root;
}

function writeManifest(root: string, upstream: Readonly<Record<string, PayloadUpstream>> = UPSTREAM): void {
  fs.mkdirSync(path.join(root, path.dirname(MANIFEST_PATH)), { recursive: true });
  fs.writeFileSync(
    path.join(root, MANIFEST_PATH),
    `${JSON.stringify(buildManifest(root, upstream), null, 2)}\n`
  );
}

function writeNotices(root: string, body = NOTICES): void {
  fs.writeFileSync(path.join(root, NOTICES_PATH), body);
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

  it('records the upstream package and version beside each hash', () => {
    const root = scratchTree();
    const manifest = buildManifest(root, UPSTREAM);
    expect(manifest.files['public/ocr/worker.min.js']).toMatchObject({
      module: 'ocr-parser',
      package: 'tesseract.js',
      version: '7.0.0',
      bytes: 6,
    });
    expect(manifest.files['public/ocr/core.wasm.js']).toMatchObject({
      package: 'tesseract.js-core',
      version: '7.0.0',
    });
  });

  it('passes when the hashes match, and fails when a file changes', () => {
    const root = scratchTree();
    writeManifest(root);
    expect(auditManifest(root, UPSTREAM)).toEqual([]);

    fs.writeFileSync(path.join(root, 'public/ocr/worker.min.js'), 'worker with different bytes');
    const problems = auditManifest(root, UPSTREAM);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('public/ocr/worker.min.js');
    expect(problems[0]).toContain('changed since the manifest');
  });

  it('refuses to write a file with no upstream row', () => {
    const root = scratchTree();
    expect(() =>
      buildManifest(root, { 'public/ocr/worker.min.js': { package: 'tesseract.js', version: '7.0.0' } })
    ).toThrow(/public\/ocr\/core\.wasm\.js.*PAYLOAD_UPSTREAM/);
  });

  it('fails a file with no upstream row in the table', () => {
    const root = scratchTree();
    writeManifest(root);
    const problems = auditManifest(root, {
      'public/ocr/worker.min.js': { package: 'tesseract.js', version: '7.0.0' },
    });
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('public/ocr/core.wasm.js');
    expect(problems[0]).toContain('no upstream package/version');
  });

  it('fails when the manifest and the table disagree about the upstream', () => {
    const root = scratchTree();
    writeManifest(root);
    const problems = auditManifest(root, {
      ...UPSTREAM,
      'public/ocr/worker.min.js': { package: 'tesseract.js', version: '6.0.0' },
    });
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('tesseract.js 7.0.0');
    expect(problems[0]).toContain('tesseract.js 6.0.0');
  });

  it('fails an upstream row that no declared payload covers', () => {
    const root = scratchTree();
    writeManifest(root);
    const problems = auditManifest(root, {
      ...UPSTREAM,
      'public/ocr-legacy/deleted.wasm.js': { package: 'tesseract.js-core', version: '7.0.0' },
    });
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('public/ocr-legacy/deleted.wasm.js');
    expect(problems[0]).toContain('delete the row');
  });

  it('fails a file nobody listed and an entry whose file is gone', () => {
    const root = scratchTree();
    writeManifest(root);

    fs.writeFileSync(path.join(root, 'public/ocr/extra.js'), 'extra');
    expect(auditManifest(root, UPSTREAM).join('\n')).toContain('not in ' + MANIFEST_PATH);

    fs.rmSync(path.join(root, 'public/ocr/extra.js'));
    fs.rmSync(path.join(root, 'public/ocr/core.wasm.js'));
    const problems = auditManifest(root, UPSTREAM);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('public/ocr/core.wasm.js');
    expect(problems[0]).toContain('no longer exists');
  });

  it('fails closed when the manifest is missing', () => {
    const root = scratchTree();
    const problems = auditManifest(root, UPSTREAM);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('payloads:write');
  });
});

describe('hidden payload provenance notices', () => {
  it('passes when the notices name the same package and version', () => {
    const root = scratchTree();
    writeManifest(root);
    writeNotices(root);
    expect(auditProvenanceNotices(root)).toEqual([]);
  });

  it('fails when the notices state a different version', () => {
    const root = scratchTree();
    writeManifest(root);
    writeNotices(root, NOTICES.replace('tesseract.js 7.0.0', 'tesseract.js 6.0.0'));
    const problems = auditProvenanceNotices(root);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('public/ocr/worker.min.js');
    expect(problems[0]).toContain('tesseract.js 7.0.0');
  });

  it('fails when the notices have no row for a shipped file', () => {
    const root = scratchTree();
    writeManifest(root);
    writeNotices(root, NOTICES.replace(/^- \*\*`public\/ocr\/core\.wasm\.js`\*\*.*\n/m, ''));
    const problems = auditProvenanceNotices(root);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('public/ocr/core.wasm.js');
    expect(problems[0]).toContain('no row');
  });

  it('fails closed when the notices file is missing', () => {
    const root = scratchTree();
    writeManifest(root);
    expect(auditProvenanceNotices(root)).toHaveLength(1);
    expect(auditProvenanceNotices(root)[0]).toContain(NOTICES_PATH);
  });
});
