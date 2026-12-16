// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: T7. A keeper who picks the wrong file at the wiped-storage recovery screen
 * saw the parser's own words — `Unexpected token '<', "<!DOCTYPE "... is not valid JSON` — instead of
 * a sentence that says what happened. This checks every door on that screen, and the spreadsheet
 * reader's unreadable-file sentence, for parser text.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * One plain sentence per failure, built by the app: `describeUnreadableBackup` for a file that cannot
 * be read as a backup, and a sibling for a restore that was refused after reading. No `Error.message`,
 * no stack and no code reaches a keeper. Run with
 * `npx vitest run src/components/__tests__/importRestorePlainSentences.test.tsx`.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { UniversalPedigreeImporter } from '../../domain/importers/universalPedigreeImporter';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { assertSchemaNotFromFuture } from '../../domain/models/helpers';
import { parseWorkspaceBackupHeader } from '../../domain/workspaceBackupParsing';
import { safeUnzipArchive } from '../../engine/primitives/sanitization';
import { WipedStorageRecoveryModal } from '../WipedStorageRecoveryModal';
import { describeUnreadableBackup } from '../hub/useHubBackupActions';
import {
  inspectBackupArchiveOffThread,
  resetArchiveWorkerForTests,
} from '../../storage/offThreadWorkerClient';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const CONTEXT = {
  detected: true,
  reason: 'sentinel' as const,
  sentinel: null,
  latestOpfsBackup: null,
  opfsBackupsCount: 0,
  opfsColdCount: 0,
  rollingBackupsCount: 0,
};

const handlers = () => ({
  onRestoreLatestOpfs: vi.fn(async () => undefined),
  onImportJsonReplace: vi.fn(async () => undefined),
  onImportArchiveReplace: vi.fn(async () => undefined),
  onImportSqlite: vi.fn(async () => undefined),
  onReloadSampleData: vi.fn(async () => undefined),
  onStartOverEmpty: vi.fn(async () => undefined),
});

const LOGIN_PAGE = '<!DOCTYPE html><html><body>Sign in</body></html>';

/** The parser's own words, as the audit sheet recorded them. */
const PARSER_TEXT = `Unexpected token '<', "<!DOCTYPE "... is not valid JSON`;

function alertText(): string {
  return screen.getByRole('alert').textContent ?? '';
}

describe('the import and restore doors never print parser text', () => {
  it('replaces the parser sentence for a login page chosen as a .json backup', async () => {
    const onImportJsonReplace = vi.fn(async () => {
      throw new Error(PARSER_TEXT);
    });
    render(
      <WipedStorageRecoveryModal
        context={CONTEXT}
        {...handlers()}
        onImportJsonReplace={onImportJsonReplace}
      />
    );

    const file = new File([LOGIN_PAGE], 'login.html.json', { type: 'application/json' });
    fireEvent.change(screen.getByLabelText('Choose a backup file to recover from'), {
      target: { files: [file] },
    });

    await waitFor(() => expect(alertText()).not.toBe(''));
    expect(alertText()).toBe(describeUnreadableBackup('login.html.json', LOGIN_PAGE));
    expect(alertText()).not.toContain('Unexpected token');
    expect(alertText()).not.toContain('DOCTYPE');
  });

  it('replaces a refused vault restore with one plain sentence', async () => {
    const onRestoreLatestOpfs = vi.fn(async () => {
      throw new Error('Checksum mismatch on vault envelope');
    });
    render(
      <WipedStorageRecoveryModal
        context={{
          ...CONTEXT,
          latestOpfsBackup: {
            key: 'backup-1',
            fileName: 'vault.zip',
            kind: 'manual',
            schemaVersion: 3,
            createdAtIso: '2026-12-01T10:00:00.000Z',
            createdByAppVersion: '0.1.0',
            workspaceName: 'Meadowbrook',
            animalCount: 12,
            photoCount: 0,
            speciesCount: 1,
            byteSize: 1024,
            checksumSha256: 'abc',
            source: 'opfs',
          },
        }}
        {...handlers()}
        onRestoreLatestOpfs={onRestoreLatestOpfs}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Restore Latest Local Backup/i }));
    await waitFor(() => expect(alertText()).not.toBe(''));
    expect(alertText()).toContain('could not be restored');
    expect(alertText()).not.toContain('Checksum mismatch');
  });

  it('replaces a refused rebuild with one plain sentence', async () => {
    const onStartOverEmpty = vi.fn(async () => {
      throw new Error('Could not clear the prior-use flag');
    });
    render(
      <WipedStorageRecoveryModal
        context={CONTEXT}
        {...handlers()}
        onStartOverEmpty={onStartOverEmpty}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Start Over with an Empty App/i }));
    fireEvent.click(screen.getByRole('button', { name: /Confirm Start Over Empty/i }));
    await waitFor(() => expect(alertText()).not.toBe(''));
    expect(alertText()).not.toContain('prior-use flag');
  });

  it('keeps the spreadsheet reader’s unreadable-JSON sentence plain', () => {
    const preview = UniversalPedigreeImporter.parse(
      [{ fileName: 'herd.json', bytes: new TextEncoder().encode('<!DOCTYPE html><p>Sign in</p>') }],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );

    expect(preview.warnings).toHaveLength(1);
    expect(preview.warnings[0]).not.toContain('Unexpected token');
    expect(preview.warnings[0]).not.toMatch(/DOCTYPE|SyntaxError|at Object/);
  });
});

/** The error the app really throws, caught so the sentence can be read back. */
function caught(run: () => void): unknown {
  try {
    run();
  } catch (err) {
    return err;
  }
  throw new Error('the app did not refuse that file');
}

describe('every refused backup file names its own reason', () => {
  it('names a file written by a newer version, and sends the keeper to the update', () => {
    const cause = caught(() => assertSchemaNotFromFuture(99, 'backup file'));
    const text = describeUnreadableBackup('newer.json', '{}', cause);

    expect(text).toContain('was written by a newer version of the app');
    expect(text).toContain('Update the app');
    // The file is whole; telling a keeper to try it again or pick another is the wrong next step.
    expect(text).not.toContain('Try that file again');
  });

  it('names a file that is not a backup from this app', () => {
    const cause = caught(() => parseWorkspaceBackupHeader('{"hello":"world"}'));
    const text = describeUnreadableBackup('notes.json', '{"hello":"world"}', cause);

    expect(text).toContain('is not a backup file from this app');
    expect(text).toContain('Choose a .JSON, .ZIP or .SQLITE backup');
  });

  it('names an archive that could not be opened', () => {
    const cause = caught(() =>
      safeUnzipArchive(new Uint8Array([1, 2, 3, 4, 5]), { archiveName: 'broken.zip' })
    );
    const text = describeUnreadableBackup('broken.zip', null, cause);

    expect(text).toContain('could not be opened as a backup archive');
    expect(text).toContain('complete .ZIP backup');
  });

  it('names a vault backup and sends the keeper to the vault', () => {
    const envelope = JSON.stringify({ format: 'pedigree-vault-backup', snapshot: {} });
    const cause = caught(() => parseWorkspaceBackupHeader(envelope));
    const text = describeUnreadableBackup('vault.zip', envelope, cause);

    expect(text).toContain('is a local backup');
    expect(text).toContain('Restore it from Local Backups');
  });

  it('keeps the honest general sentence when the code cannot tell the cause apart', () => {
    const text = describeUnreadableBackup('mystery.json', null, new Error('something else'));

    expect(text).toContain('could not be read as a backup');
    expect(text).toContain('Nothing in your records was changed');
  });

  it('keeps a cut-short backup that failed in the worker a SyntaxError, so the keeper reads the half-a-backup sentence', async () => {
    class CutShortInspectWorker {
      onmessage: ((event: MessageEvent) => void) | null = null;
      onerror: ((event: ErrorEvent) => void) | null = null;
      postMessage(request: { id: string }): void {
        queueMicrotask(() => {
          this.onmessage?.({
            data: {
              id: request.id,
              ok: false,
              error: 'Unexpected end of JSON input',
              errorName: 'SyntaxError',
            },
          } as MessageEvent);
        });
      }
      terminate(): void {}
    }
    vi.stubGlobal('Worker', CutShortInspectWorker);
    resetArchiveWorkerForTests();
    try {
      const text = '{"animals":[{"id":"a1"';
      const error = await inspectBackupArchiveOffThread(
        new TextEncoder().encode(text),
        'cut-short.json',
        makeEmptySnapshot()
      ).then(
        () => {
          throw new Error('expected the worker to refuse the cut-short file');
        },
        (err: unknown) => err
      );

      expect(error).toBeInstanceOf(SyntaxError);
      const sentence = describeUnreadableBackup('cut-short.json', text, error);
      expect(sentence).toContain('"cut-short.json" is only half a backup');
      expect(sentence).toContain('starts like one and stops partway');
    } finally {
      vi.unstubAllGlobals();
      resetArchiveWorkerForTests();
    }
  });
});
