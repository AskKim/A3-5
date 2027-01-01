// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Back Up Now has to work from the always-cached rescue screen after an
 * offline start or a failed update refresh. This test keeps the button reachable offline and
 * checks the saved file is a valid full workspace backup from a non-empty herd, with no network.
 * PART 2 — FOR AI / DEVELOPERS: Renders the real AdminScreen with a non-empty snapshot and the
 * local download path mocked; the saved JSON is parsed with the existing backup reader.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminScreen } from '../AdminScreen';
import { saveBackupNowAction } from '../../app/backupNowAction';
import { buildAdminSubViewPluginProps } from '../../app/adminViewHost';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { parseWorkspaceBackupJson } from '../../domain/syncAndExports';

const mocks = vi.hoisted(() => ({
  downloadTextChunks: vi.fn(),
  loadColdStoreBundles: vi.fn(),
}));

vi.mock('@utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/webFileActions')>();
  return {
    ...actual,
    downloadTextChunks: (...args: Parameters<typeof actual.downloadTextChunks>) =>
      mocks.downloadTextChunks(...args),
  };
});

vi.mock('../../storage/opfsStorage', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/opfsStorage')>();
  return {
    ...actual,
    loadOpfsColdBundlesForExport: (
      ...args: Parameters<typeof actual.loadOpfsColdBundlesForExport>
    ) => mocks.loadColdStoreBundles(...args),
  };
});

let savedText = '';

beforeEach(() => {
  savedText = '';
  mocks.downloadTextChunks.mockReset();
  mocks.loadColdStoreBundles.mockReset();
  mocks.loadColdStoreBundles.mockResolvedValue({ bundles: [], unreadableCount: 0 });
  mocks.downloadTextChunks.mockImplementation(async (_filename: string, chunks: Iterable<string>) => {
    const parts: string[] = [];
    for (const chunk of chunks) {
      if (typeof chunk === 'string') parts.push(chunk);
    }
    savedText = parts.join('');
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function renderRescueAdmin() {
  const snapshot = {
    ...makeEmptySnapshot(),
    animals: [makeAnimal('rescue-1', { name: 'Rescue Rabbit' })],
  };
  const hydrateSnapshotForExport = vi.fn(async () => snapshot);
  const recordBackupExport = vi.fn(async () => {});
  const props = {
    onBackToSettings: vi.fn(),
    onOpenPrompts: vi.fn(),
    onOpenSuggestions: vi.fn(),
    onOpenModules: vi.fn(),
    onOpenWorkflows: vi.fn(),
    snapshot,
    store: { snapshot, hydrateSnapshotForExport, recordBackupExport },
    projectRulesMarkdown: '',
    agentExpectationsMarkdown: '',
    preReleaseVerificationMarkdown: '',
    humanRegisterOpenItems: [],
    saveBackupNow: saveBackupNowAction,
    ...buildAdminSubViewPluginProps(),
  };
  render(<AdminScreen {...props} />);
  return { snapshot, props, hydrateSnapshotForExport, recordBackupExport };
}

describe('Back Up Now on the Admin rescue screen', () => {
  it('stays reachable offline after a failed refresh and saves a valid backup from a non-empty herd', async () => {
    const fetchSpy = vi.fn(() => {
      throw new Error('offline: no network is available');
    });
    vi.stubGlobal('fetch', fetchSpy);
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: false });
    Object.defineProperty(window.navigator, 'onLine', { configurable: true, value: false });

    const { snapshot, recordBackupExport } = renderRescueAdmin();

    const button = screen.getByRole('button', { name: /^Back Up Now$/i });
    expect((button as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(button);

    await waitFor(() => expect(mocks.downloadTextChunks).toHaveBeenCalledTimes(1));

    const [filename, chunks, mimeType] = mocks.downloadTextChunks.mock.calls[0] as [
      string,
      Iterable<string>,
      string,
    ];
    expect(filename).toMatch(/^pedigree-full-backup-\d{4}-\d{2}-\d{2}-\d{6}Z-[0-9a-z]{4}\.json$/);
    expect(mimeType).toBe('application/json');
    expect(chunks).toBeTruthy();
    expect(savedText.length).toBeGreaterThan(0);

    const parsed = parseWorkspaceBackupJson(savedText, snapshot.settings);
    expect(parsed.animals).toHaveLength(1);
    expect(parsed.animals[0]?.id).toBe('rescue-1');
    expect(parsed.animals[0]?.name).toBe('Rescue Rabbit');
    await waitFor(() => expect(recordBackupExport).toHaveBeenCalledWith('json', filename));
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(await screen.findByRole('status')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toMatch(/Saved pedigree-full-backup-/);
  });

  it('shows a plain error when the local workspace is not ready instead of saving an empty file', async () => {
    render(
      <AdminScreen
        onBackToSettings={vi.fn()}
        onOpenPrompts={vi.fn()}
        onOpenSuggestions={vi.fn()}
        onOpenModules={vi.fn()}
        onOpenWorkflows={vi.fn()}
        snapshot={undefined}
        projectRulesMarkdown=""
        agentExpectationsMarkdown=""
        preReleaseVerificationMarkdown=""
        humanRegisterOpenItems={[]}
        saveBackupNow={saveBackupNowAction}
        {...buildAdminSubViewPluginProps()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /^Back Up Now$/i }));

    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(mocks.downloadTextChunks).not.toHaveBeenCalled();
  });
});
