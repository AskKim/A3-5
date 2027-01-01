// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import 'fake-indexeddb/auto';
import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { BackgroundPausedError } from '../../app/ports/backgroundFreezeCoordinator';
import type { SyncOperation } from '../../domain/syncOutbox';
import {
  deltaFile,
  deltaInput,
  enableSyncEncryption,
  flushUi,
  installDirectoryPickerShim,
  parseDeltaFileTextAsync,
  renderHub,
  setupHubTestHooks,
  shareOrDownloadFile,
  sized,
  syncWithPickedDirectory,
} from './importExportHubBackupRestore.helper';

setupHubTestHooks();

describe('peer delta imports and folder sync', () => {
  beforeEach(() => {
    vi.mocked(parseDeltaFileTextAsync).mockClear();
    vi.mocked(syncWithPickedDirectory).mockClear();
    vi.mocked(shareOrDownloadFile).mockClear();
  });

  it('refuses a delta batch above the file-count cap', async () => {
    renderHub({ initialSection: 'sync' });

    const files = Array.from({ length: 51 }, (_, index) => deltaFile(`delta-${index}.json`));
    fireEvent.change(deltaInput(), { target: { files } });

    expect((await flushUi(() => screen.getByRole('alert'))).textContent).toMatch(
      /upload at most 50 per batch to protect mobile memory/i
    );
    expect(parseDeltaFileTextAsync).not.toHaveBeenCalled();
  });

  it('rejects a delta file past the per-file size limit', async () => {
    renderHub({ initialSection: 'sync' });

    const huge = sized(deltaFile('huge.json'), 50 * 1024 * 1024 + 1);
    fireEvent.change(deltaInput(), { target: { files: [huge] } });

    expect((await flushUi(() => screen.getByRole('alert'))).textContent).toMatch(
      /limit for a delta sync JSON file/i
    );
    expect(parseDeltaFileTextAsync).not.toHaveBeenCalled();
  });

  it('asks for the sync passphrase an encrypted delta needs', async () => {
    renderHub({ initialSection: 'sync' });

    fireEvent.change(deltaInput(), {
      target: { files: [deltaFile('peer-encrypted.json', '{"encrypted":true}')] },
    });

    expect((await flushUi(() => screen.getByRole('alert'))).textContent).toMatch(
      /shared sync passphrase for this encrypted delta file/i
    );
  });

  it('merges a plain and an encrypted delta and reports the encrypted one', async () => {
    const onImportDeltaOperations = vi.fn(async (_ops: SyncOperation[]) => undefined);
    renderHub({ initialSection: 'sync', onImportDeltaOperations });
    await enableSyncEncryption('correct horse');

    fireEvent.change(deltaInput(), {
      target: {
        files: [deltaFile('peer-a.json'), deltaFile('peer-b-encrypted.json', '{"encrypted":true}')],
      },
    });

    await flushUi(() => expect(onImportDeltaOperations).toHaveBeenCalledTimes(1));
    const merged = vi.mocked(onImportDeltaOperations).mock.calls[0][0];
    expect(merged).toHaveLength(2);
    expect(merged[0].op_id).toBe('op-peer-1');
    expect((await flushUi(() => screen.getByRole('status'))).textContent).toMatch(
      /Processed 2 operation\(s\) across 2 delta file\(s\) \(1 encrypted\)/
    );
  });

  it('shares an encrypted delta envelope instead of the plain operations', async () => {
    renderHub({ initialSection: 'sync' });
    await enableSyncEncryption('correct horse');

    fireEvent.click(screen.getByRole('button', { name: /Share \/ Export Device Delta/i }));

    await flushUi(() => expect(shareOrDownloadFile).toHaveBeenCalledTimes(1));
    const call = vi.mocked(shareOrDownloadFile).mock.calls[0][0] as {
      filename: string;
      content: string;
    };
    expect(call.filename).toBe('delta-encrypted.json');
    expect((JSON.parse(call.content) as { payloadKind: string }).payloadKind).toBe('delta_log');
    expect((await flushUi(() => screen.getByRole('status'))).textContent).toMatch(
      /Downloaded encrypted delta-encrypted\.json/
    );
  });

  it('blocks folder sync until the encryption passphrase is long enough', async () => {
    installDirectoryPickerShim();
    renderHub({ initialSection: 'sync' });

    fireEvent.click(
      screen.getByRole('checkbox', { name: /Protect shared sync files with a passphrase/i })
    );
    fireEvent.click(screen.getByRole('button', { name: /Sync Local Shared Folder/i }));

    expect((await flushUi(() => screen.getByRole('alert'))).textContent).toMatch(
      /Enter a sync passphrase of at least 8 characters or turn off encrypted folder sync/i
    );
    expect(syncWithPickedDirectory).not.toHaveBeenCalled();
  });

  it('syncs the picked folder and imports the peer operations it read', async () => {
    installDirectoryPickerShim();
    const onImportDeltaOperations = vi.fn(async () => undefined);
    renderHub({ initialSection: 'sync', onImportDeltaOperations });

    fireEvent.click(screen.getByRole('button', { name: /Sync Local Shared Folder/i }));

    await flushUi(() => expect(onImportDeltaOperations).toHaveBeenCalledTimes(1));
    const status = await flushUi(() => screen.getByRole('status'));
    expect(status.textContent).toMatch(/Synced folder "Family Share": read 2 sync files and saved this device's own sync file/);
    expect(status.textContent).toMatch(/1 password-locked sync file from other devices was skipped/);
  });

  it('reports a background pause as a clean pause that will resume', async () => {
    installDirectoryPickerShim();
    vi.mocked(syncWithPickedDirectory).mockRejectedValueOnce(
      new BackgroundPausedError('Folder Sync')
    );
    renderHub({ initialSection: 'sync' });

    fireEvent.click(screen.getByRole('button', { name: /Sync Local Shared Folder/i }));

    expect((await flushUi(() => screen.getByRole('status'))).textContent).toMatch(
      /paused cleanly when app moved to background and will auto-resume/i
    );
  });

  it('treats a closed picker as nothing read or written', async () => {
    installDirectoryPickerShim();
    vi.mocked(syncWithPickedDirectory).mockRejectedValueOnce(
      Object.assign(new Error('The user aborted a request.'), { name: 'AbortError' })
    );
    renderHub({ initialSection: 'sync' });

    fireEvent.click(screen.getByRole('button', { name: /Sync Local Shared Folder/i }));

    expect((await flushUi(() => screen.getByRole('status'))).textContent).toMatch(
      /Folder not connected — the picker was closed without a choice/i
    );
  });

  it('surfaces a folder sync failure as an error', async () => {
    installDirectoryPickerShim();
    vi.mocked(syncWithPickedDirectory).mockRejectedValueOnce(new Error('USB drive unplugged'));
    renderHub({ initialSection: 'sync' });

    fireEvent.click(screen.getByRole('button', { name: /Sync Local Shared Folder/i }));

    expect((await flushUi(() => screen.getByRole('alert'))).textContent).toMatch(/USB drive unplugged/);
  });
});
