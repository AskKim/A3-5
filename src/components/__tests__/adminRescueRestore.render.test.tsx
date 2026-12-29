// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tests that the rescue screen can restore a backup file offline with one pick.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Red-first tests for D2 (`workorder-durable-backup-now-1.yaml`):
 * - Restores a `.json` workspace backup via `store.importJsonBackup(text, 'replace')` with zero fetch calls.
 * - Restores a `.zip` backup archive via `store.importBackupArchiveBytes(bytes, name, 'replace')`.
 * - Surfaces a clear `role="alert"` error when restore fails or store restore methods are unavailable.
 */

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AdminScreen } from '../AdminScreen';
import { buildAdminSubViewPluginProps } from '../../app/adminViewHost';
import { MAX_JSON_BACKUP_BYTES, MAX_ZIP_ARCHIVE_BYTES } from '../../domain/inputSanitization';

function makeBaseProps(storeOverrides: Record<string, unknown> = {}) {
  return {
    onBackToSettings: vi.fn(),
    onOpenPrompts: vi.fn(),
    onOpenSuggestions: vi.fn(),
    onOpenModules: vi.fn(),
    onOpenWorkflows: vi.fn(),
    projectRulesMarkdown: '',
    agentExpectationsMarkdown: '',
    preReleaseVerificationMarkdown: '',
    humanRegisterOpenItems: [],
    saveBackupNow: async () => ({
      filename: 'pedigree-full-backup-test.json',
      animals: 0,
      photos: 0,
      unreadableColdCount: 0,
    }),
    ...buildAdminSubViewPluginProps(),
    store: {
      importJsonBackup: vi.fn(async () => ['Restored 3 animals']),
      importBackupArchiveBytes: vi.fn(async () => ['Restored archive']),
      ...storeOverrides,
    } as never,
  };
}

describe('AdminScreen rescue restore (D2)', () => {
  it('restores a picked .json backup file offline using importJsonBackup(..., "replace")', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const props = makeBaseProps();
    render(<AdminScreen {...props} />);

    expect(
      screen.getByLabelText('Restore backup file').getAttribute('accept')
    ).toBe('.json,.zip,.pedigree,application/json,application/zip');
    const input = screen.getByLabelText(/restore backup file/i) as HTMLInputElement;
    const jsonText = JSON.stringify({ animals: [], version: 6 });
    const file = new File([jsonText], 'pedigree-full-backup.json', { type: 'application/json' });

    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => {
      expect((props.store as { importJsonBackup: ReturnType<typeof vi.fn> }).importJsonBackup).toHaveBeenCalledWith(
        jsonText,
        'replace'
      );
    });
    const status = await screen.findByRole('status');
    expect(status.textContent).toMatch(/pedigree-full-backup\.json/i);
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it('restores a picked .zip backup archive via importBackupArchiveBytes(..., "replace")', async () => {
    const props = makeBaseProps();
    render(<AdminScreen {...props} />);

    const input = screen.getByLabelText(/restore backup file/i) as HTMLInputElement;
    const zipBytes = new Uint8Array([0x50, 0x4b, 0x03, 0x04]);
    const file = new File([zipBytes], 'pedigree-backup.zip', { type: 'application/zip' });

    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => {
      expect(
        (props.store as { importBackupArchiveBytes: ReturnType<typeof vi.fn> }).importBackupArchiveBytes
      ).toHaveBeenCalledWith(zipBytes, 'pedigree-backup.zip', 'replace');
    });
    const status = await screen.findByRole('status');
    expect(status.textContent).toMatch(/pedigree-backup\.zip/i);
  });

  it('shows a clear alert error when restore throws', async () => {
    const props = makeBaseProps({
      importJsonBackup: vi.fn(async () => {
        throw new Error('Corrupt backup JSON');
      }),
    });
    render(<AdminScreen {...props} />);

    const input = screen.getByLabelText(/restore backup file/i) as HTMLInputElement;
    const file = new File(['{"bad":true}'], 'broken.json', { type: 'application/json' });

    fireEvent.change(input, { target: { files: [file] } });

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toMatch(/Corrupt backup JSON/i);
  });

  it('refuses a wrong-type rescue file before the store and sanitizes its name', async () => {
    const props = makeBaseProps();
    render(<AdminScreen {...props} />);

    const input = screen.getByLabelText(/restore backup file/i) as HTMLInputElement;
    const file = new File(['not a zip'], 'C:\\temp/bad\u0007.zip', { type: 'application/zip' });
    fireEvent.change(input, { target: { files: [file] } });

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('C:tempbad.zip');
    expect(alert.textContent).not.toContain('C:\\');
    expect(alert.textContent).toMatch(/not a valid ZIP backup archive/i);
    expect(
      (props.store as { importBackupArchiveBytes: ReturnType<typeof vi.fn> }).importBackupArchiveBytes
    ).not.toHaveBeenCalled();
    expect(
      (props.store as { importJsonBackup: ReturnType<typeof vi.fn> }).importJsonBackup
    ).not.toHaveBeenCalled();
  });

  const oversizedCases: Array<[string, string, number, RegExp]> = [
    ['huge.json', 'application/json', MAX_JSON_BACKUP_BYTES + 5 * 1024 * 1024, /over the 150 MB limit for a JSON\./],
    ['huge.zip', 'application/zip', MAX_ZIP_ARCHIVE_BYTES + 5 * 1024 * 1024, /over the 250 MB limit for a ZIP\./],
  ];

  it.each(oversizedCases)(
    'refuses an oversized rescue pick before calling the store (%s)',
    async (name, type, size, message) => {
      const props = makeBaseProps();
      render(<AdminScreen {...props} />);

      const input = screen.getByLabelText(/restore backup file/i) as HTMLInputElement;
      const file = new File([new Uint8Array([0x7b, 0x7d])], name, { type });
      Object.defineProperty(file, 'size', { value: size });

      fireEvent.change(input, { target: { files: [file] } });

      const alert = await screen.findByRole('alert');
      expect(alert.textContent).toMatch(message);
      expect(alert.textContent).toContain('Nothing in your records was changed.');
      expect((props.store as { importJsonBackup: ReturnType<typeof vi.fn> }).importJsonBackup).not.toHaveBeenCalled();
      expect(
        (props.store as { importBackupArchiveBytes: ReturnType<typeof vi.fn> }).importBackupArchiveBytes
      ).not.toHaveBeenCalled();
    }
  );
});
