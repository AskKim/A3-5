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

function makeBaseProps(storeOverrides: Record<string, unknown> = {}) {
  return {
    onBackToSettings: vi.fn(),
    onOpenPrompts: vi.fn(),
    onOpenSuggestions: vi.fn(),
    onOpenModules: vi.fn(),
    onOpenWorkflows: vi.fn(),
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
    const file = new File(['bad'], 'broken.json', { type: 'application/json' });

    fireEvent.change(input, { target: { files: [file] } });

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toMatch(/Corrupt backup JSON/i);
  });
});
