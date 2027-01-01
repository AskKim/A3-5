// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import 'fake-indexeddb/auto';
import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import {
  buildCompleteBackupZipToOpfsTmpOffThread,
  downloaded,
  flushOptionalAlert,
  flushUi,
  renderHub,
  setupHubTestHooks,
} from './importExportHubBackupRestore.helper';

setupHubTestHooks();

describe('backup downloads', () => {
  it('writes the timestamped full JSON backup and records the export', async () => {
    const recordBackupExport = vi.fn();
    renderHub({ recordBackupExport });

    fireEvent.click(screen.getByRole('button', { name: /Timestamped Full Backup \(\.JSON\)/i }));

    await flushUi(() => expect(downloaded.textChunks).toHaveLength(1));
    const [fileName, chunks, mimeType] = downloaded.textChunks[0] as [
      string,
      AsyncIterable<string>,
      string
    ];
    expect(fileName).toMatch(/^pedigree-full-backup-[\dA-Za-z-]+\.json$/);
    expect(chunks).toBeTruthy();
    expect(mimeType).toBe('application/json');
    await flushUi(() => expect(recordBackupExport).toHaveBeenCalledWith('json', fileName));
    expect((await flushUi(() => screen.getByRole('status'))).textContent).toMatch(
      /Saved pedigree-full-backup.*to your browser's Downloads folder/
    );
  });

  it('puts the saved confirmation beside the backup buttons and brings it into view', async () => {
    const scrolled: HTMLElement[] = [];
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function (this: HTMLElement) {
      scrolled.push(this);
    } as typeof Element.prototype.scrollIntoView;
    try {
      renderHub();
      fireEvent.click(screen.getByRole('button', { name: /Timestamped Full Backup \(\.JSON\)/i }));

      const status = await flushUi(() => screen.getByRole('status'));
      const csvButton = screen.getByRole('button', { name: /Herd \(\.CSV\)/i });
      expect(
        csvButton.compareDocumentPosition(status) & Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy();
      await flushUi(() => expect(scrolled.some((el) => el === status)).toBe(true));
    } finally {
      Element.prototype.scrollIntoView = original;
    }
  });

  it('downloads the records-only JSON without photos from the hub backup section', async () => {
    renderHub();

    fireEvent.click(screen.getByRole('button', { name: /Database Only \(\.JSON, Skip Photos\)/i }));

    await flushUi(() => expect(downloaded.textChunks).toHaveLength(1));
    const [fileName] = downloaded.textChunks[0] as [string];
    expect(fileName).toMatch(/^pedigree-records-only-[\dA-Za-z-]+\.json$/);
    expect((await flushUi(() => screen.getByRole('status'))).textContent).toMatch(/records-only JSON/);
  });

  it('builds the complete archive off-thread and hands it to the temp-OPFS downloader', async () => {
    const recordBackupExport = vi.fn();
    renderHub({ recordBackupExport });

    fireEvent.click(screen.getByRole('button', { name: /Complete Backup \+ Binders \(\.ZIP\)/i }));

    // jsdom advertises a low-memory device, so the heavy-archive caution gate runs first.
    const caution = await flushOptionalAlert();
    if (caution && /older or low-memory|Try \.ZIP Export Anyway/i.test(caution.textContent ?? '')) {
      fireEvent.click(within(caution).getByRole('button', { name: /Try \.ZIP Export Anyway/i }));
    }

    await flushUi(() => expect(downloaded.temp).toHaveLength(1));
    expect(vi.mocked(buildCompleteBackupZipToOpfsTmpOffThread)).toHaveBeenCalledTimes(1);
    const [fileName, archive, mimeType] = downloaded.temp[0] as [string, { byteSize: number }, string];
    expect(fileName).toMatch(/^pedigree-archive-[\dA-Za-z-]+\.zip$/);
    expect(archive.byteSize).toBe(3);
    expect(mimeType).toBe('application/zip');
    await flushUi(() => expect(recordBackupExport).toHaveBeenCalledWith('zip', fileName));
    expect((await flushUi(() => screen.getByRole('status'))).textContent).toMatch(/Saved pedigree-archive-/);
  });

  it('refuses an encrypted export until the passphrase is long enough', async () => {
    renderHub();

    fireEvent.click(screen.getByRole('checkbox', { name: /Protect exported backups with a passphrase/i }));
    fireEvent.click(screen.getByRole('button', { name: /Timestamped Full Backup \(\.JSON\)/i }));

    expect((await flushUi(() => screen.getByRole('alert'))).textContent).toMatch(
      /Enter an encryption passphrase of at least 8 characters/i
    );
    expect(downloaded.textChunks).toHaveLength(0);
  });

  it('reports the raw SQLite export as unavailable when the engine cannot render bytes', async () => {
    renderHub({ onExportSqliteBytes: vi.fn(async () => null) });

    fireEvent.click(screen.getByRole('button', { name: /Download Database/i }));

    expect((await flushUi(() => screen.getByRole('alert'))).textContent).toBe(
      'Could not export the database file here. Use Timestamped Backup (.JSON) instead.'
    );
    expect(downloaded.binary).toHaveLength(0);
  });

  it('downloads the raw SQLite bytes when the engine can produce them', async () => {
    renderHub({ onExportSqliteBytes: vi.fn(async () => new Uint8Array([9, 9, 9])) });

    fireEvent.click(screen.getByRole('button', { name: /Download Database/i }));

    await flushUi(() => expect(downloaded.binary).toHaveLength(1));
    const [fileName, bytes, mimeType] = downloaded.binary[0] as [string, Uint8Array, string];
    expect(fileName).toMatch(/^pedigree-[\dA-Za-z-]+\.sqlite$/);
    expect(Array.from(bytes)).toEqual([9, 9, 9]);
    expect(mimeType).toBe('application/x-sqlite3');
  });
});
