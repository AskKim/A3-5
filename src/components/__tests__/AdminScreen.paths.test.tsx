// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Remaining Admin routes and restore paths: the lazy Storage Stress route and
 * Lost & Found route with back/open-route wiring, the owner-rows and doc
 * backdrop close, backup-in-flight restore guards, the file-picker click, and
 * every restore refusal branch.
 */

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../StorageStressPage', () => ({
  StorageStressPage: ({ onBackToAdmin }: { onBackToAdmin: () => void }) => (
    <div>
      <h1>Storage Stress Mock</h1>
      <button type="button" onClick={onBackToAdmin}>
        Back to Admin
      </button>
    </div>
  ),
}));

vi.mock('../LostAndFoundPage', () => ({
  LostAndFoundPage: ({
    onBackToAdmin,
    onOpenRoute,
  }: {
    onBackToAdmin: () => void;
    onOpenRoute: (route: string) => void;
  }) => (
    <div>
      <h1>Lost and Found Mock</h1>
      <button type="button" onClick={() => onOpenRoute('herd')}>
        Open herd route
      </button>
      <button type="button" onClick={onBackToAdmin}>
        Back to Admin
      </button>
    </div>
  ),
}));

import { AdminScreen } from '../AdminScreen';
import { buildAdminSubViewPluginProps } from '../../app/adminViewHost';
import { HUMAN_REGISTER_OPEN_ITEMS } from '../../app/adminData';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';

function makeBaseProps(overrides: Record<string, unknown> = {}) {
  return {
    onBackToSettings: vi.fn(),
    onOpenPrompts: vi.fn(),
    onOpenSuggestions: vi.fn(),
    onOpenModules: vi.fn(),
    onOpenWorkflows: vi.fn(),
    onOpenRoute: vi.fn(),
    snapshot: makeEmptySnapshot(),
    projectRulesMarkdown: '',
    agentExpectationsMarkdown: '',
    preReleaseVerificationMarkdown: '## Verify\n- Step one',
    humanRegisterOpenItems: HUMAN_REGISTER_OPEN_ITEMS,
    saveBackupNow: vi.fn(async () => ({
      filename: 'pedigree-full-backup-test.json',
      animals: 1,
      photos: 1,
      unreadableColdCount: 0,
    })),
    ...buildAdminSubViewPluginProps(),
    store: {
      importJsonBackup: vi.fn(async () => ['Restored JSON']),
      importBackupArchiveBytes: vi.fn(async () => ['Restored archive']),
    },
    ...overrides,
  };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('AdminScreen remaining paths', () => {
  it('opens Storage Stress and Lost & Found in place, returns, and forwards route links', async () => {
    const props = makeBaseProps();
    render(<AdminScreen {...(props as unknown as Parameters<typeof AdminScreen>[0])} />);

    fireEvent.click(screen.getByRole('button', { name: /Storage Stress/i }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Storage Stress Mock' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Back to Admin' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Admin' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Lost & Found/i }));
    expect(screen.getByRole('heading', { level: 1, name: 'Lost and Found Mock' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Open herd route' }));
    expect(props.onOpenRoute).toHaveBeenCalledWith('herd');
    fireEvent.click(screen.getByRole('button', { name: 'Back to Admin' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Admin' })).toBeTruthy();
  });

  it('opens the register from All owner rows and closes a doc dialog by backdrop click', () => {
    const props = makeBaseProps();
    render(<AdminScreen {...(props as unknown as Parameters<typeof AdminScreen>[0])} />);

    fireEvent.click(screen.getByRole('button', { name: 'All owner rows' }));
    expect(screen.getByRole('heading', { level: 1, name: /Human attention/i })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Back to Admin/i }));

    fireEvent.click(screen.getByRole('button', { name: /Pre-release verification/i }));
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeTruthy();
    fireEvent.click(dialog);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('ignores empty picks and picks while a backup is in flight, then opens the file picker', async () => {
    let resolveBackup!: (value: {
      filename: string;
      animals: number;
      photos: number;
      unreadableColdCount: number;
    }) => void;
    const pending = new Promise<{
      filename: string;
      animals: number;
      photos: number;
      unreadableColdCount: number;
    }>((resolve) => {
      resolveBackup = resolve;
    });
    const saveBackupNow = vi.fn(() => pending);
    const props = makeBaseProps({ saveBackupNow });
    render(<AdminScreen {...(props as unknown as Parameters<typeof AdminScreen>[0])} />);

    const input = screen.getByLabelText('Restore backup file') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [] } });
    expect(props.store.importJsonBackup).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /Back Up Now/i }));
    expect(screen.getByText('Backing Up…')).toBeTruthy();

    const jsonFile = new File(['{}'], 'while-busy.json', { type: 'application/json' });
    fireEvent.change(input, { target: { files: [jsonFile] } });
    expect(props.store.importJsonBackup).not.toHaveBeenCalled();

    await act(async () => {
      resolveBackup({
        filename: 'pedigree-full-backup-test.json',
        animals: 1,
        photos: 1,
        unreadableColdCount: 0,
      });
      await pending;
    });
    await waitFor(() => expect(screen.getByText(/Saved pedigree-full-backup-test\.json/)).toBeTruthy());

    const clickSpy = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => {});
    fireEvent.click(screen.getByRole('button', { name: /Restore Backup/i }));
    expect(clickSpy).toHaveBeenCalled();
  });

  it('refuses a wrong extension and a bad JSON body with sanitary wording', async () => {
    const props = makeBaseProps();
    render(<AdminScreen {...(props as unknown as Parameters<typeof AdminScreen>[0])} />);
    const input = screen.getByLabelText('Restore backup file') as HTMLInputElement;

    fireEvent.change(input, {
      target: { files: [new File(['text'], 'notes.txt', { type: 'text/plain' })] },
    });
    expect((await screen.findByRole('alert')).textContent).toMatch(
      /is not a \.JSON or \.ZIP backup file/
    );

    fireEvent.change(input, {
      target: { files: [new File(['not json'], 'bad.json', { type: 'application/json' })] },
    });
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toMatch(/not a valid JSON backup file/)
    );
  });

  it('reports a missing store importer for a JSON and a ZIP backup', async () => {
    const props = makeBaseProps({
      store: { importJsonBackup: undefined, importBackupArchiveBytes: undefined },
    });
    render(<AdminScreen {...(props as unknown as Parameters<typeof AdminScreen>[0])} />);
    const input = screen.getByLabelText('Restore backup file') as HTMLInputElement;

    fireEvent.change(input, {
      target: { files: [new File(['{}'], 'backup.json', { type: 'application/json' })] },
    });
    expect((await screen.findByRole('alert')).textContent).toMatch(
      /not ready to restore a backup yet/
    );

    fireEvent.change(input, {
      target: {
        files: [
          new File([new Uint8Array([0x50, 0x4b, 0x03, 0x04])], 'backup.zip', {
            type: 'application/zip',
          }),
        ],
      },
    });
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toMatch(
        /not ready to restore a backup yet/
      )
    );
  });
});
