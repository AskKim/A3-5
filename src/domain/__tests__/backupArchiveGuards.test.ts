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
import {
  BACKUP_MISMATCH_REFUSAL,
  BACKUP_UNSEALED_WARNING,
} from '../backupIntegrity';
import { safeUnzipArchiveStrict } from '../inputSanitization';
import { makeAnimal, makeEmptySnapshot, makeSettings } from './testFixtures';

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
    ).toThrow(/is empty \(0 bytes\)\. Pick another file\./);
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

describe('archive path rule', () => {
  it('rejects a zip entry that climbs out of the archive root', () => {
    const zip = zipSync({ '../escape.txt': strToU8('x') });
    expect(() => safeUnzipArchiveStrict(zip, { archiveName: 'evil.zip' })).toThrow(
      /escapes the archive root/
    );
  });

  it('rejects an absolute entry path and keeps ordinary entries', () => {
    const absolute = zipSync({ '/tmp/escape.txt': strToU8('x') });
    expect(() => safeUnzipArchiveStrict(absolute, { archiveName: 'abs.zip' })).toThrow(
      /escapes the archive root/
    );
    const normal = zipSync({ 'backup.json': strToU8('{}') });
    expect(Object.keys(safeUnzipArchiveStrict(normal))).toEqual(['backup.json']);
  });
});

describe('CORRUPT-STRING-ACCEPTED-1 — backup integrity check', () => {
  const snapshot = makeEmptySnapshot({
    animals: [makeAnimal('a-1', { name: 'Copper Creek Ruby Rose', tattoo: 'C-1' })],
  });
  const jsonText = exportWorkspaceBackupJson(snapshot);

  it('imports a sealed backup unchanged', () => {
    const parsed = parseBackupArchiveInput(
      new TextEncoder().encode(jsonText),
      'sealed-backup.json',
      makeSettings()
    );
    expect(parsed.kind).toBe('full_snapshot');
    if (parsed.kind !== 'full_snapshot') return;
    expect(parsed.snapshot.animals[0]?.name).toBe('Copper Creek Ruby Rose');
    expect(parsed.readWarnings).not.toContain(BACKUP_UNSEALED_WARNING);
  });

  it('refuses a sealed backup with one byte cut inside a string value', () => {
    const cutText = jsonText.replace('"Copper Creek Ruby Rose"', '"Copper Creek Ruby Ros"');
    expect(cutText).not.toBe(jsonText);
    expect(() =>
      parseBackupArchiveInput(
        new TextEncoder().encode(cutText),
        'cut-backup.json',
        makeSettings()
      )
    ).toThrow(BACKUP_MISMATCH_REFUSAL);
  });

  it('refuses a sealed backup with one integrity field stripped', () => {
    const halfStripped = JSON.parse(jsonText) as Record<string, unknown>;
    delete halfStripped._backupSha256;
    expect(() =>
      parseBackupArchiveInput(
        new TextEncoder().encode(JSON.stringify(halfStripped, null, 2)),
        'half-stripped-backup.json',
        makeSettings()
      )
    ).toThrow(BACKUP_MISMATCH_REFUSAL);
  });

  it('imports an older backup without the two fields and carries the unsealed warning', () => {
    const older = JSON.parse(jsonText) as Record<string, unknown>;
    delete older._backupByteLength;
    delete older._backupSha256;
    const parsed = parseBackupArchiveInput(
      new TextEncoder().encode(JSON.stringify(older, null, 2)),
      'older-backup.json',
      makeSettings()
    );
    expect(parsed.kind).toBe('full_snapshot');
    if (parsed.kind !== 'full_snapshot') return;
    expect(parsed.snapshot.animals[0]?.name).toBe('Copper Creek Ruby Rose');
    expect(parsed.readWarnings).toContain(BACKUP_UNSEALED_WARNING);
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
