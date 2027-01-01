// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import 'fake-indexeddb/auto';
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import {
  acceptHeavyZipCaution,
  downloaded,
  enableBackupEncryption,
  flushUi,
  renderHub,
  samplePhoto,
  setupHubTestHooks,
  sharedSnapshot,
} from './importExportHubBackupRestore.helper';

setupHubTestHooks();

describe('encrypted exports and archive guards', () => {
  it('writes the full JSON backup as an AES-GCM envelope instead of the herd', async () => {
    const recordBackupExport = vi.fn();
    renderHub({ recordBackupExport });
    await enableBackupEncryption('correct horse');

    fireEvent.click(screen.getByRole('button', { name: /Timestamped Full Backup \(\.JSON\)/i }));

    await flushUi(() => expect(downloaded.text).toHaveLength(1));
    const [fileName, content, mimeType] = downloaded.text[0] as [string, string, string];
    expect(fileName).toMatch(/^pedigree-full-backup-[\dA-Za-z-]+-encrypted\.json$/);
    expect(mimeType).toBe('application/json');
    const envelope = JSON.parse(content) as {
      format: string;
      payloadKind: string;
      ciphertextBase64: string;
      originalFileName: string;
    };
    expect(envelope.format).toBe('pedigree-encrypted-v1');
    expect(envelope.payloadKind).toBe('json_backup');
    expect(envelope.ciphertextBase64.length).toBeGreaterThan(32);
    expect(envelope.originalFileName).toBe(fileName.replace('-encrypted', ''));
    expect(content).not.toMatch(/"animals"\s*:\s*\[/);
    await flushUi(() => expect(recordBackupExport).toHaveBeenCalledWith('json', fileName));
    expect((await flushUi(() => screen.getByRole('status'))).textContent).toMatch(
      /Saved encrypted pedigree-full-backup.*to your browser's Downloads folder/
    );
    expect(downloaded.textChunks).toHaveLength(0);
  });

  it('encrypts the records-only backup as an envelope of the same payload kind', async () => {
    renderHub();
    await enableBackupEncryption('correct horse');

    fireEvent.click(screen.getByRole('button', { name: /Database Only \(\.JSON, Skip Photos\)/i }));

    await flushUi(() => expect(downloaded.text).toHaveLength(1));
    const [fileName, content] = downloaded.text[0] as [string, string];
    expect(fileName).toMatch(/^pedigree-records-only-[\dA-Za-z-]+-encrypted\.json$/);
    expect((JSON.parse(content) as { payloadKind: string }).payloadKind).toBe('json_backup');
    expect((await flushUi(() => screen.getByRole('status'))).textContent).toMatch(
      /Saved encrypted lightweight records-only JSON to your browser's Downloads folder/
    );
  });

  it('wraps the encrypted complete archive in a ZIP container and records the export', async () => {
    const recordBackupExport = vi.fn();
    renderHub({ recordBackupExport });
    await enableBackupEncryption('correct horse');

    fireEvent.click(screen.getByRole('button', { name: /Complete Backup \+ Binders \(\.ZIP\)/i }));
    await acceptHeavyZipCaution();

    await flushUi(() => expect(downloaded.binary).toHaveLength(1));
    const [fileName, bytes, mimeType] = downloaded.binary[0] as [string, Uint8Array, string];
    expect(fileName).toMatch(/^pedigree-archive-[\dA-Za-z-]+-encrypted\.zip$/);
    expect(mimeType).toBe('application/zip');
    expect(bytes.byteLength).toBeGreaterThan(4);
    await flushUi(() => expect(recordBackupExport).toHaveBeenCalledWith('zip', fileName));
    expect((await flushUi(() => screen.getByRole('status'))).textContent).toMatch(
      /Saved encrypted pedigree-archive-/
    );
  });

  it('packages the photos-only ZIP through the temp-OPFS downloader', async () => {
    const snapshot = { ...sharedSnapshot, animalPhotos: [samplePhoto()] };
    renderHub({ snapshot });

    fireEvent.click(
      screen.getByRole('button', { name: /Photos Folder Backup \(1\) \(\.ZIP\)/i })
    );
    await acceptHeavyZipCaution();

    await flushUi(() => expect(downloaded.temp).toHaveLength(1));
    const [fileName, archive, mimeType] = downloaded.temp[0] as [
      string,
      { photoCount: number },
      string
    ];
    expect(fileName).toMatch(/^pedigree-photos-[\dA-Za-z-]+\.zip$/);
    expect(archive.photoCount).toBe(1);
    expect(mimeType).toBe('application/zip');
    expect((await flushUi(() => screen.getByRole('status'))).textContent).toMatch(/Saved pedigree-photos-/);
  });

  it('encrypts the photos-only archive when a passphrase is set', async () => {
    const snapshot = { ...sharedSnapshot, animalPhotos: [samplePhoto()] };
    renderHub({ snapshot });
    await enableBackupEncryption('correct horse');

    fireEvent.click(
      screen.getByRole('button', { name: /Photos Folder Backup \(1\) \(\.ZIP\)/i })
    );
    await acceptHeavyZipCaution();

    await flushUi(() => expect(downloaded.binary).toHaveLength(1));
    const [fileName, bytes, mimeType] = downloaded.binary[0] as [string, Uint8Array, string];
    expect(fileName).toMatch(/^pedigree-photos-[\dA-Za-z-]+-encrypted\.zip$/);
    expect(bytes.byteLength).toBeGreaterThan(4);
    expect(mimeType).toBe('application/zip');
    expect((await flushUi(() => screen.getByRole('status'))).textContent).toMatch(
      /Saved encrypted pedigree-photos-/
    );
  });

  it('refuses to write a backup whose hydrated snapshot lost every animal', async () => {
    const empty = { ...sharedSnapshot, animals: [] };
    renderHub({ onHydrateSnapshotForExport: vi.fn(async () => empty) });

    fireEvent.click(screen.getByRole('button', { name: /Timestamped Full Backup \(\.JSON\)/i }));

    expect((await flushUi(() => screen.getByRole('alert'))).textContent).toBe(
      'The backup was not saved because the app could not read the herd records in memory. Wait for pending saves, or reload the page, then try again.'
    );
    expect(downloaded.text).toHaveLength(0);
    expect(downloaded.textChunks).toHaveLength(0);
  });

  it('reports a verified pre-upgrade backup with its checksum prefix', async () => {
    const verified = vi.fn(async () => ({
      verified: true,
      fileName: 'pre-upgrade-2026-12-02.json',
      checksumSha256: 'a'.repeat(64),
    }));
    renderHub({}, { onCreateVerifiedPreUpgradeBackup: verified });

    fireEvent.click(screen.getByRole('button', { name: /Verified Pre-Upgrade Backup/i }));

    expect((await flushUi(() => screen.getByRole('status'))).textContent).toMatch(
      /Verified Pre-Upgrade Backup saved \(pre-upgrade-2026-12-02\.json, SHA-256 aaaaaaaaaaaa/
    );
  });

  it('reports a failed pre-upgrade verification instead of claiming a backup', async () => {
    renderHub(
      {},
      {
        onCreateVerifiedPreUpgradeBackup: vi.fn(async () => ({
          verified: false,
          fileName: 'pre-upgrade-2026-12-02.json',
          checksumSha256: 'b'.repeat(64),
        })),
      }
    );

    fireEvent.click(screen.getByRole('button', { name: /Verified Pre-Upgrade Backup/i }));

    expect((await flushUi(() => screen.getByRole('status'))).textContent).toMatch(
      /Pre-upgrade backup verification failed/
    );
  });
});
