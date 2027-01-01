// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * T3-02d: "Test This Backup Safely" reads a chosen backup file in memory, shows a pass or fail
 * receipt with the record counts, and makes 0 database writes during the drill.
 */
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import { exportWorkspaceBackupJson } from '../../domain/syncAndExports';
import { renderHub } from './support/hubFixture';

const drillInput = () =>
  screen.getByLabelText('Choose a backup file to test') as HTMLInputElement;

const drillButton = () =>
  screen.getByRole('button', { name: 'Test This Backup Safely' });


describe('T3-02d Test This Backup Safely drill', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('passes a sealed backup in memory and makes 0 DB writes; a tampered copy fails with 0 writes', async () => {
    const snapshot = makeCompactSampleSnapshot();
    const onImportJson = vi.fn(async () => undefined);
    const onImportBackupArchive = vi.fn(async () => undefined);
    const onImportSqliteBytes = vi.fn(async () => undefined);
    const onInspectSqliteRestoreBytes = vi.fn();
    const recordBackupExport = vi.fn();

    renderHub({
      section: 'backup',
      props: {
        snapshot,
        onImportJson,
        onImportBackupArchive,
        onImportSqliteBytes,
        onInspectSqliteRestoreBytes,
        recordBackupExport,
      },
    });

    const button = await screen.findByRole('button', { name: 'Test This Backup Safely' });
    expect(button.className).toContain('min-h-[44px]');

    const idbOpen = vi.spyOn(indexedDB, 'open');
    const idbPut = vi.spyOn(IDBObjectStore.prototype, 'put');
    const idbAdd = vi.spyOn(IDBObjectStore.prototype, 'add');
    const idbDelete = vi.spyOn(IDBObjectStore.prototype, 'delete');
    const idbClear = vi.spyOn(IDBObjectStore.prototype, 'clear');
    const lsSet = vi.spyOn(Storage.prototype, 'setItem');
    const lsRemove = vi.spyOn(Storage.prototype, 'removeItem');

    const sealedJson = exportWorkspaceBackupJson(snapshot);
    const goodFile = new File([sealedJson], 'my-herd-backup.json', { type: 'application/json' });
    fireEvent.change(drillInput(), { target: { files: [goodFile] } });

    const passReceipt = await screen.findByText('Backup test passed');
    expect(passReceipt.closest('[role="status"]')?.textContent).toContain(
      'my-herd-backup.json'
    );
    expect(passReceipt.closest('[role="status"]')?.textContent).toContain(
      `${snapshot.animals.length.toLocaleString()} animals`
    );
    expect(passReceipt.closest('[role="status"]')?.textContent).toContain(
      'its damage check passed'
    );
    expect(passReceipt.closest('[role="status"]')?.textContent).toContain(
      'Nothing in your records was changed.'
    );

    expect(idbOpen).not.toHaveBeenCalled();
    expect(idbPut).not.toHaveBeenCalled();
    expect(idbAdd).not.toHaveBeenCalled();
    expect(idbDelete).not.toHaveBeenCalled();
    expect(idbClear).not.toHaveBeenCalled();
    expect(lsSet).not.toHaveBeenCalled();
    expect(lsRemove).not.toHaveBeenCalled();
    expect(onImportJson).not.toHaveBeenCalled();
    expect(onImportBackupArchive).not.toHaveBeenCalled();
    expect(onImportSqliteBytes).not.toHaveBeenCalled();
    expect(onInspectSqliteRestoreBytes).not.toHaveBeenCalled();
    expect(recordBackupExport).not.toHaveBeenCalled();

    const tampered = JSON.parse(sealedJson) as { animals: Array<{ name?: string }> };
    tampered.animals[0] = { ...tampered.animals[0], name: 'Changed After Saving' };
    const badFile = new File([JSON.stringify(tampered)], 'damaged-backup.json', {
      type: 'application/json',
    });
    fireEvent.change(drillInput(), { target: { files: [badFile] } });

    await waitFor(() =>
      expect(screen.getByText('Backup test failed — pick another file')).toBeTruthy()
    );
    const failReceipt = screen.getByText('Backup test failed — pick another file').closest('[role="alert"]');
    expect(failReceipt?.textContent).toContain('damaged-backup.json');
    expect(failReceipt?.textContent).toContain('Nothing in your records was changed.');
    expect(idbOpen).not.toHaveBeenCalled();
    expect(idbPut).not.toHaveBeenCalled();
    expect(idbAdd).not.toHaveBeenCalled();
    expect(idbDelete).not.toHaveBeenCalled();
    expect(idbClear).not.toHaveBeenCalled();
    expect(lsSet).not.toHaveBeenCalled();
    expect(lsRemove).not.toHaveBeenCalled();
    expect(onImportJson).not.toHaveBeenCalled();
    expect(onImportBackupArchive).not.toHaveBeenCalled();
    expect(onImportSqliteBytes).not.toHaveBeenCalled();
  });
});
