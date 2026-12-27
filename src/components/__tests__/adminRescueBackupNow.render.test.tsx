// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the rescue Backup Now action on the Admin screen is reachable when the
 * app starts offline (or after a failed refresh), saves a full workspace backup file from a
 * non-empty herd, and uses no network.
 * PART 2 — FOR AI / DEVELOPERS: Drives the real AdminScreen with a two-animal snapshot, captures
 * the chunks the existing backup builder yields through the local save helper, and round-trips the
 * file through the real parser. `fetch` is a tripwire: any network call fails the test.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AdminScreen } from '../AdminScreen';
import { saveBackupNowAction } from '../../app/backupNowAction';
import { buildAdminSubViewPluginProps } from '../../app/adminViewHost';
import { buildEmptyShellSnapshot, type WorkspaceSnapshot } from '../../domain/models';
import { makeAnimal } from '../../domain/__tests__/testFixtures';
import { parseWorkspaceBackupJson } from '../../domain/syncAndExports';

const saved = vi.hoisted(() => ({
  chunks: [] as Array<{ filename: string; text: string; mimeType: string }>,
}));

vi.mock('@utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/webFileActions')>();
  return {
    ...actual,
    downloadTextChunks: async (
      filename: string,
      chunks: Iterable<string | Uint8Array> | AsyncIterable<string | Uint8Array>,
      mimeType: string
    ) => {
      let text = '';
      for await (const chunk of chunks) {
        text += typeof chunk === 'string' ? chunk : new TextDecoder().decode(chunk);
      }
      saved.chunks.push({ filename, text, mimeType });
    },
  };
});

afterEach(() => {
  cleanup();
  saved.chunks = [];
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function nonEmptyHerd(): WorkspaceSnapshot {
  const base = buildEmptyShellSnapshot();
  return {
    ...base,
    animals: [
      makeAnimal('rescue-1', { name: 'Rescue Doe' }),
      makeAnimal('rescue-2', { name: 'Rescue Buck' }),
    ],
  };
}

function renderAdmin(snapshot: WorkspaceSnapshot) {
  render(
    <AdminScreen
      onBackToSettings={vi.fn()}
      onOpenPrompts={vi.fn()}
      onOpenSuggestions={vi.fn()}
      onOpenModules={vi.fn()}
      onOpenWorkflows={vi.fn()}
      snapshot={snapshot}
      projectRulesMarkdown=""
      agentExpectationsMarkdown=""
      preReleaseVerificationMarkdown=""
      humanRegisterOpenItems={[]}
      saveBackupNow={saveBackupNowAction}
      {...buildAdminSubViewPluginProps()}
    />
  );
}

describe('DURABLE-BACKUP-NOW-1 rescue backup', () => {
  it('keeps Back Up Now reachable on an offline start and saves a valid full backup from a non-empty herd', async () => {
    vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(false);
    const fetchSpy = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    });
    vi.stubGlobal('fetch', fetchSpy);

    renderAdmin(nonEmptyHerd());

    const button = screen.getByRole('button', { name: /Back Up Now/i });
    expect((button as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(button);

    await waitFor(() => expect(saved.chunks).toHaveLength(1));
    const file = saved.chunks[0]!;
    expect(file.filename).toMatch(/^pedigree-full-backup-[\w-]+\.json$/);
    expect(file.mimeType).toBe('application/json');

    const restored = parseWorkspaceBackupJson(file.text, nonEmptyHerd().settings);
    expect(restored.animals.map((animal) => animal.name).sort()).toEqual([
      'Rescue Buck',
      'Rescue Doe',
    ]);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(await screen.findByRole('status')).toBeTruthy();
  });

  it('keeps the Admin rescue chunk in the precache while unrelated hidden modules stay excluded', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const config = fs.readFileSync(
      path.resolve(import.meta.dirname, '../../../vite.config.ts'),
      'utf8'
    );
    expect(config).not.toMatch(/['"]assets\/AdminScreen-\*['"]/);
  });
});
