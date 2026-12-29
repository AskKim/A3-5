/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Tests for the pure Rescue Bundle manifest helper (WO-57 Slice A): honest partial failures,
 * deterministic output and redaction of secret-like strings.
 */

import { describe, expect, it } from 'vitest';
import { strFromU8, unzipSync } from 'fflate';
import {
  buildRescueBundleManifest,
  buildRescueBundleZip,
  redactRescueText,
  type RescueBundleCollectedItem,
  type RescueBundleStorageSummary,
} from '../rescueBundleManifest';

const STORAGE: RescueBundleStorageSummary = {
  lane: 'opfs',
  laneLabel: 'OPFS /db',
  writeEpoch: 7,
  engineName: 'SQLite',
  appVersion: '0.1.0-alpha.4',
  schemaVersion: 6,
  persisted: true,
  usageBytes: 2048,
  quotaBytes: 4096,
  storageCheckedAtIso: '2026-12-27T12:00:00.000Z',
};

function item(overrides: Partial<RescueBundleCollectedItem> = {}): RescueBundleCollectedItem {
  return {
    id: 'database-image',
    label: 'Database image',
    archivePath: 'rescue/database-image.sqlite',
    status: 'included',
    bytes: new Uint8Array([1, 2, 3, 4]),
    ...overrides,
  };
}

describe('rescueBundleManifest', () => {
  it('lists included, missing and unreadable items honestly in MANIFEST.txt and the JSON summary', () => {
    const result = buildRescueBundleManifest({
      generatedAtIso: '2026-12-27T12:00:00.000Z',
      appVersion: '0.1.0-alpha.4',
      buildCommit: 'abc1234',
      storage: STORAGE,
      items: [
        item(),
        item({
          id: 'workspace-mirror',
          label: 'JSON mirror',
          archivePath: 'rescue/workspace-mirror.json',
          status: 'included',
          bytes: new Uint8Array([123, 125]),
        }),
        item({
          id: 'rolling-copy-1',
          label: 'Rolling safety copy 1',
          archivePath: 'rescue/rolling-copies/1.json',
          status: 'unreadable',
          reason: 'The rolling copy could not be read from this browser.',
          bytes: undefined,
        }),
        item({
          id: 'rolling-copy-2',
          label: 'Rolling safety copy 2',
          archivePath: 'rescue/rolling-copies/2.json',
          status: 'missing',
          reason: 'No rolling safety copies are stored in this browser.',
          bytes: undefined,
        }),
      ],
    });

    expect(result.summary.items.map((entry) => [entry.id, entry.status])).toEqual([
      ['database-image', 'included'],
      ['rolling-copy-1', 'unreadable'],
      ['rolling-copy-2', 'missing'],
      ['workspace-mirror', 'included'],
    ]);
    expect(result.summary.items.find((entry) => entry.id === 'rolling-copy-1')?.reason).toBe(
      'The rolling copy could not be read from this browser.'
    );
    expect(result.manifestText).toContain('[Included] Database image — rescue/database-image.sqlite (4 bytes)');
    expect(result.manifestText).toContain(
      '[Unreadable] Rolling safety copy 1 — rescue/rolling-copies/1.json — The rolling copy could not be read from this browser.'
    );
    expect(result.manifestText).toContain(
      '[Missing] Rolling safety copy 2 — rescue/rolling-copies/2.json — No rolling safety copies are stored in this browser.'
    );
    expect(result.manifestText).toContain('Totals: 2 included, 1 missing, 1 unreadable.');
    expect(result.manifestText).toContain('Storage lane: OPFS /db (lane: opfs, write epoch: 7)');
    expect(result.summary.storage.engineName).toBe('SQLite');

    const parsed = JSON.parse(result.summaryJson);
    expect(parsed).toMatchObject({
      format: 'pedigree-rescue-bundle-manifest',
      version: 1,
      generatedAtIso: '2026-12-27T12:00:00.000Z',
      appVersion: '0.1.0-alpha.4',
      buildCommit: 'abc1234',
    });
    expect(parsed.items).toHaveLength(4);
  });

  it('is deterministic for the same input, even when items arrive in another order', () => {
    const base = {
      generatedAtIso: '2026-12-27T12:00:00.000Z',
      appVersion: '0.1.0-alpha.4',
      storage: STORAGE,
    };
    const first = buildRescueBundleManifest({
      ...base,
      items: [item(), item({ id: 'workspace-mirror', archivePath: 'rescue/workspace-mirror.json', bytes: new Uint8Array([125]) })],
    });
    const second = buildRescueBundleManifest({
      ...base,
      items: [
        item({ id: 'workspace-mirror', archivePath: 'rescue/workspace-mirror.json', bytes: new Uint8Array([125]) }),
        item(),
      ],
    });
    expect(second.summaryJson).toBe(first.summaryJson);
    expect(second.manifestText).toBe(first.manifestText);
  });

  it('redacts bearer tokens, JWTs and common API key shapes, and keeps reasons clean', () => {
    const raw =
      'Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.c2lnbmF0dXJlX2hlcmU ' +
      'token=super-secret-token-123 api_key="abc123" ghp_abcdefghijklmnopqrstuvwxyz0123456789 ' +
      'AIzaSyA1234567890123456789012345678901234 sk-abcdefghijklmnopqrstuvwxyz';
    const redacted = redactRescueText(raw);

    expect(redacted).not.toContain('eyJhbGciOiJIUzI1NiJ9');
    expect(redacted).not.toContain('super-secret-token-123');
    expect(redacted).not.toContain('abc123');
    expect(redacted).not.toContain('ghp_abcdefghijklmnopqrstuvwxyz0123456789');
    expect(redacted).not.toContain('AIzaSyA1234567890123456789012345678901234');
    expect(redacted).not.toContain('sk-abcdefghijklmnopqrstuvwxyz');
    expect(redacted).toContain('[secret redacted]');

    const result = buildRescueBundleManifest({
      generatedAtIso: '2026-12-27T12:00:00.000Z',
      appVersion: '0.1.0-alpha.4',
      storage: STORAGE,
      items: [
        item({
          id: 'diagnostics',
          label: 'Error log with Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.c2lnbmF0dXJlX2hlcmU',
          archivePath: 'diagnostics/error-logs.json',
          status: 'unreadable',
          reason: 'Read failed with token=super-secret-token-123',
          bytes: undefined,
        }),
      ],
    });
    expect(result.manifestText).not.toContain('eyJhbGciOiJIUzI1NiJ9');
    expect(result.manifestText).not.toContain('super-secret-token-123');
    expect(result.summaryJson).not.toContain('super-secret-token-123');
  });

  it('writes MANIFEST.txt, the JSON summary and only the included files into the zip', () => {
    const zip = buildRescueBundleZip({
      filename: 'pedigree-rescue-bundle-2026-12-27.zip',
      generatedAtIso: '2026-12-27T12:00:00.000Z',
      appVersion: '0.1.0-alpha.4',
      buildCommit: null,
      storage: STORAGE,
      items: [
        item(),
        item({
          id: 'workspace-mirror',
          label: 'JSON mirror',
          archivePath: 'rescue/workspace-mirror.json',
          status: 'included',
          bytes: new TextEncoder().encode('{"ok":true}'),
        }),
        item({
          id: 'missing-piece',
          label: 'Missing piece',
          archivePath: 'rescue/missing.json',
          status: 'missing',
          reason: 'Not found in this browser.',
          bytes: undefined,
        }),
      ],
    });

    const entries = unzipSync(zip.bytes);
    expect(Object.keys(entries).sort()).toEqual([
      'MANIFEST.txt',
      'diagnostics/rescue-summary.json',
      'rescue/database-image.sqlite',
      'rescue/workspace-mirror.json',
    ]);
    expect(strFromU8(entries['MANIFEST.txt'])).toContain('[Missing] Missing piece');
    expect(zip.includedCount).toBe(2);
    expect(zip.missingCount).toBe(1);
    expect(zip.unreadableCount).toBe(0);
    expect(zip.filename).toBe('pedigree-rescue-bundle-2026-12-27.zip');
  });
});
