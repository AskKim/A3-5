/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * One deterministic check for BACKUP-COPY-RESTORE-1's device-file path: a whole downloaded
 * `.vault.zip` is accepted and stored under its own name, and a copy with one byte changed in the
 * hashed payload is refused with one plain sentence and writes nothing.
 */
import { describe, expect, it, vi } from 'vitest';
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import {
  serializeCompressedVaultBackupZip,
  verifyDownloadedVaultBackupZip,
  type VaultBackupMetadata,
} from '../../domain/backupVault';
import { MAX_ZIP_ARCHIVE_BYTES } from '../../domain/inputSanitization';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { importDownloadedOpfsVaultBackupAction } from '../workspaceStore/importDownloadedBackupCopy';

describe('BACKUP-COPY-RESTORE-1 downloaded Backup Copy check', () => {
  it('accepts a whole downloaded .vault.zip and refuses a one-byte-changed copy without writing', async () => {
    const base = makeEmptySnapshot();
    const snapshot = makeEmptySnapshot({
      settings: { ...base.settings, workspaceName: 'Backup Copy Check' },
      animals: [makeAnimal('animal-atlas', { name: 'Atlas' })],
    });
    const fileName = 'manual-vault-202612231348460-f95095.vault.zip';
    const { envelope, zipBytes } = serializeCompressedVaultBackupZip(snapshot, {
      kind: 'manual',
      createdAtIso: '2026-12-23T13:48:46.067Z',
      createdByAppVersion: '0.1.0-alpha.4',
      note: 'Manual Backup Copy saved',
    });

    const writes: Array<{ bytes: Uint8Array; meta: VaultBackupMetadata }> = [];
    const importSpy = vi.fn(async (bytes: Uint8Array, meta: VaultBackupMetadata) => {
      writes.push({ bytes: new Uint8Array(bytes), meta });
      return meta;
    });

    const meta = await importDownloadedOpfsVaultBackupAction(zipBytes, fileName, {
      importBackup: importSpy,
    });
    expect(meta).toMatchObject({
      key: fileName,
      fileName,
      kind: 'manual',
      animalCount: 1,
      byteSize: zipBytes.byteLength,
      checksumSha256: envelope.checksumSha256,
      compressed: true,
    });
    expect(importSpy).toHaveBeenCalledTimes(1);
    expect(writes).toHaveLength(1);
    expect(writes[0]!.bytes).toEqual(zipBytes);

    const inner = unzipSync(zipBytes)['vault-backup.json'];
    const originalText = strFromU8(inner!);
    const originalName = '"name":"Atlas"';
    expect(originalText).toContain(originalName);
    const changedText = originalText.replace(originalName, '"name":"Btlas"');
    expect(changedText.length).toBe(originalText.length);
    const changedBytes = zipSync({
      'vault-backup.json': [strToU8(changedText), { level: 6 }],
    });

    let refusal = '';
    try {
      await importDownloadedOpfsVaultBackupAction(changedBytes, fileName, {
        importBackup: importSpy,
      });
    } catch (err: unknown) {
      refusal = err instanceof Error ? err.message : String(err);
    }
    expect(refusal).toBe(
      'This Backup Copy was changed after it was saved, so it no longer matches its saved check value. Nothing in your records was changed.'
    );
    expect(importSpy).toHaveBeenCalledTimes(1);
    expect(writes).toHaveLength(1);
  });

  it('refuses an over-limit downloaded Backup Copy with the stated cap and changes nothing', () => {
    const fileName = 'huge.vault.zip';
    const oversize = {
      byteLength: MAX_ZIP_ARCHIVE_BYTES + 5 * 1024 * 1024,
      0: 0x50,
      1: 0x4b,
      2: 0x03,
      3: 0x04,
    } as unknown as Uint8Array;

    expect(() => verifyDownloadedVaultBackupZip(oversize, fileName)).toThrow(
      `File "${fileName}" is 255 MB, which is over the 250 MB limit for a compressed vault backup. Check that you selected the intended file. Nothing in your records was changed.`
    );
  });
});
