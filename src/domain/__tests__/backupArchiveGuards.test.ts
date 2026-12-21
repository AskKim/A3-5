/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A backup file that reports a size far past what the app will read is refused
 * with a plain reason, and a streamed export whose write fails stops with the error instead of
 * finishing as a truncated archive.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `src/domain/__tests__/backupArchiveGuards.test.ts` (IMP-601)
 *
 * The size refusals are reached with a `Uint8Array` whose reported `byteLength` is large — no 150 MB
 * buffer is allocated — and the writer fault through the public `onChunk` callback the streaming
 * builders already take. Neither the module nor its size check is stubbed.
 */

import { describe, expect, it } from 'vitest';
import { strToU8, zipSync } from 'fflate';
import {
  parseBackupArchiveInput,
  streamCompleteBackupZipArchive,
  streamPhotosOnlyZipArchive,
} from '../backupArchive';
import { exportWorkspaceBackupJson } from '../syncAndExports';
import { makeEmptySnapshot, makeSettings } from './testFixtures';

/** A four-byte buffer that reports an impossible size, without allocating one. */
class OversizedBytes extends Uint8Array {
  constructor(reportedByteLength: number) {
    super(4);
    Object.defineProperty(this, 'byteLength', { value: reportedByteLength });
  }
}

describe('backup archive size refusals', () => {
  it('refuses a .zip whose size is past the archive ceiling and names the limit', () => {
    const oversized = new OversizedBytes(300 * 1024 * 1024);

    expect(() => parseBackupArchiveInput(oversized, 'huge-backup.zip', makeSettings())).toThrow(
      /which is over the 250 MB limit for a backup \.ZIP archive/
    );
  });

  it('refuses a .json past the JSON ceiling with its own wording', () => {
    const oversized = new OversizedBytes(300 * 1024 * 1024);

    expect(() => parseBackupArchiveInput(oversized, 'huge-backup.json', makeSettings())).toThrow(
      /which is over the 150 MB limit for a JSON backup file/
    );
  });

  it('refuses an empty selection before it is read as a backup', () => {
    expect(() =>
      parseBackupArchiveInput(new Uint8Array(0), 'empty-backup.json', makeSettings())
    ).toThrow(/is empty \(0 bytes\) and cannot be imported/);
  });
});

describe('OLD-FILE-7 — a backup is read by its contents, not its file extension', () => {
  const snapshot = makeEmptySnapshot({
    settings: {
      ...makeEmptySnapshot().settings,
      workspaceName: 'Renamed Barn',
    },
  });
  const jsonText = exportWorkspaceBackupJson(snapshot);
  const jsonBytes = strToU8(jsonText);
  const zipBytes = zipSync({ 'pedigree-backup.json': strToU8(jsonText) });

  it('accepts a JSON backup renamed to .zip as a JSON backup', () => {
    const parsed = parseBackupArchiveInput(jsonBytes, 'renamed-backup.zip', makeSettings());
    expect(parsed.kind).toBe('full_snapshot');
    expect(parsed.kind === 'full_snapshot' && parsed.snapshot.settings.workspaceName).toBe(
      'Renamed Barn'
    );
  });

  it('accepts a ZIP backup renamed to .json as a ZIP backup', () => {
    const parsed = parseBackupArchiveInput(zipBytes, 'renamed-backup.json', makeSettings());
    expect(parsed.kind).toBe('full_snapshot');
    expect(parsed.kind === 'full_snapshot' && parsed.sourceFormat).toBe('zip');
    expect(parsed.kind === 'full_snapshot' && parsed.snapshot.settings.workspaceName).toBe(
      'Renamed Barn'
    );
  });

  it('accepts a JSON backup renamed to .sqlite as a JSON backup', () => {
    const parsed = parseBackupArchiveInput(jsonBytes, 'renamed-backup.sqlite', makeSettings());
    expect(parsed.kind).toBe('full_snapshot');
    expect(parsed.kind === 'full_snapshot' && parsed.sourceFormat).toBe('json');
  });
});

describe('streamed archive writer faults', () => {
  it('rejects a photos-only stream when the writer fails, instead of reporting a finished archive', async () => {
    const failure = () => {
      throw new Error('disk full');
    };

    await expect(
      streamPhotosOnlyZipArchive(makeEmptySnapshot(), failure)
    ).rejects.toThrow('disk full');
  });

  it('rejects a complete-workspace stream when the writer fails', async () => {
    let firstChunkSeen = false;
    const failingWriter = () => {
      firstChunkSeen = true;
      throw new Error('opfs write failed');
    };

    await expect(
      streamCompleteBackupZipArchive(makeEmptySnapshot(), failingWriter)
    ).rejects.toThrow('opfs write failed');
    // The failure happened while writing, not before the archive started.
    expect(firstChunkSeen).toBe(true);
  });
});
