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
import {
  safeUnzipArchive,
  validateSqliteFileHeader,
  validateUploadFileSize,
} from '@engine/primitives/sanitization';
import { WipedStorageRecoveryModal } from '../WipedStorageRecoveryModal';
import { describeFailedRestore, describeUnreadableBackup } from '../hub/useHubBackupActions';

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

  it('names a file from another product by its foreign format tag, and says it is not a backup from this app', () => {
    const foreign = JSON.stringify({
      format: 'other-product-export-v1',
      animals: [{ id: 'cow-1', name: 'Buttercup' }],
    });
    const cause = caught(() => parseWorkspaceBackupHeader(foreign));
    const text = describeUnreadableBackup('other-product.json', foreign, cause);

    expect(text).toContain('"other-product.json" is not a backup file from this app');
    expect(text).toContain('format tag is not one this app writes');
    expect(text).toContain('Nothing in your records was changed.');
  });

  it('OLD-FILE-5: names a SQLite database from another program and says the records were not changed', () => {
    const text = describeUnreadableBackup(
      'foreign-widgets.sqlite',
      null,
      new Error('This SQLite file is not a backup from this app: it has no app tables, so it was not opened.')
    );

    expect(text).toContain('foreign-widgets.sqlite');
    expect(text).toMatch(/SQLite database from another program/i);
    expect(text).toMatch(/nothing was changed/i);
    expect(text).not.toContain('Try that file again');
  });

  it('OLD-FILE-8: names a truncated SQLite file whose header still passes as cut short or damaged', () => {
    const text = describeUnreadableBackup(
      'cut.sqlite',
      null,
      new Error('database disk image is malformed')
    );

    expect(text).toContain('cut.sqlite');
    expect(text).toMatch(/cut short or damaged/i);
    expect(text).toContain('Pick the complete backup file');
    expect(text).toMatch(/Nothing in your records was changed/);
    expect(text).not.toContain('Try that file again');
  });

  it('names an archive that could not be opened', () => {
    const cause = caught(() =>
      safeUnzipArchive(new Uint8Array([1, 2, 3, 4, 5]), { archiveName: 'broken.zip' })
    );
    const text = describeUnreadableBackup('broken.zip', null, cause);

    expect(text).toContain('could not be opened as a backup archive');
    expect(text).toContain('complete .ZIP backup');
  });

  it('names a cut-short or too-small SQLite backup instead of calling it another app’s file', () => {
    const small = validateSqliteFileHeader(new Uint8Array(60), 'truncated.sqlite');
    if (small.ok) throw new Error('the 60-byte SQLite file was accepted');
    const tooSmallText = describeUnreadableBackup('truncated.sqlite', null, new Error(small.error));
    expect(tooSmallText).toBe(
      '"truncated.sqlite" is only 60 bytes, too small to be a complete SQLite backup. Pick the complete backup file. Nothing in your records was changed.'
    );
    expect(tooSmallText).not.toContain('not a backup file from this app');

    const cutHeader = new Uint8Array(100);
    cutHeader.set(new TextEncoder().encode('SQLite format 3\0'), 0);
    cutHeader[16] = 0x10;
    cutHeader[17] = 0x00;
    cutHeader[31] = 1;
    const cut = validateSqliteFileHeader(cutHeader, 'truncated.sqlite');
    if (cut.ok) throw new Error('the cut-short SQLite file was accepted');
    const cutText = describeUnreadableBackup('truncated.sqlite', null, new Error(cut.error));
    expect(cutText).toBe(
      '"truncated.sqlite" is cut short: its header names 4096 bytes and the file holds 100. Pick the complete backup file. Nothing in your records was changed.'
    );
    expect(cutText).not.toContain('backup archive');
    expect(cutText).not.toContain('.ZIP');
  });

  it('names a vault backup and sends the keeper to the vault', () => {
    const envelope = JSON.stringify({ format: 'pedigree-vault-backup', snapshot: {} });
    const cause = caught(() => parseWorkspaceBackupHeader(envelope));
    const text = describeUnreadableBackup('vault.zip', envelope, cause);

    expect(text).toBe(
      '"vault.zip" is a local backup. Restore it from Local Backups in Import/Export by choosing Open Backup Copy from Device, not from this file picker. Nothing in your records were changed.'
    );
  });

  it('names a CSV spreadsheet and an Evans .XPEDX file, without asking to try the same file again', () => {
    const csv = describeUnreadableBackup('herd.csv', null, new SyntaxError('Unexpected token'));
    expect(csv).toContain('"herd.csv" is a spreadsheet, not an app backup.');
    expect(csv).toContain('section 2B below');
    expect(csv).toContain('Nothing in your records was changed.');
    expect(csv).not.toContain('Try that file again');

    const xpedx = describeUnreadableBackup(
      'evans-shaped-invented.XPEDX',
      null,
      new SyntaxError('Unexpected token')
    );
    expect(xpedx).toContain('Evans .XPEDX pedigree file, not an app backup');
    expect(xpedx).toContain('Pick an app backup instead; nothing was changed.');
    expect(xpedx).not.toContain('Try that file again');
  });

  it('names what it could not find when the code cannot tell the cause apart', () => {
    const text = describeUnreadableBackup('mystery.json', null, new Error('something else'));

    expect(text).toBe(
      '"mystery.json" could not be read as a backup: no backup header or workspace records were found. Nothing in your records was changed. Try that file again, or pick another backup.'
    );
  });

  it('keeps the size limit and next step for an over-cap ZIP or JSON backup', () => {
    const zipText = describeUnreadableBackup(
      'big.zip',
      null,
      new Error(
        'ZIP archive "big.zip" contains more than 10,000 entries and was rejected to prevent resource exhaustion.'
      )
    );
    expect(zipText).toContain('contains more than 10,000 entries');
    expect(zipText).toContain('Nothing in your records was changed.');
    expect(zipText).not.toContain('no backup header');

    const tooBig = validateUploadFileSize(
      'huge.json',
      155 * 1024 * 1024,
      150 * 1024 * 1024,
      'a JSON backup file'
    );
    if (tooBig.ok) throw new Error('the oversized JSON was accepted');
    const jsonText = describeUnreadableBackup(
      'huge.json',
      '{"animals":[]}',
      new Error(tooBig.error)
    );
    expect(jsonText).toContain('over the 150 MB limit for a JSON backup file');
    expect(jsonText).toContain('Nothing in your records was changed.');
    expect(jsonText).not.toContain('no backup header');
  });

  it('names a failed restore instead of calling the read file unreadable', () => {
    const text = describeUnreadableBackup(
      'backup.json',
      '{"animals":[]}',
      new Error('Restore verification failed; your previous workspace was put back')
    );
    expect(text).toContain('could not be restored');
    expect(text).toContain('Your previous workspace was put back.');
    expect(text).not.toContain('no backup header');
  });

  it('shows a failed restore sentence on the recovery screen after a read backup fails to restore', async () => {
    const onImportJsonReplace = vi.fn(async () => {
      throw new Error('Restore verification failed; your previous workspace was put back');
    });
    render(
      <WipedStorageRecoveryModal
        context={CONTEXT}
        {...handlers()}
        onImportJsonReplace={onImportJsonReplace}
      />
    );

    const file = new File(['{"speciesProfiles":[]}'], 'backup.html.json', { type: 'application/json' });
    fireEvent.change(screen.getByLabelText('Choose a backup file to recover from'), {
      target: { files: [file] },
    });
    await screen.findByRole('status');
    fireEvent.click(screen.getByRole('button', { name: /Restore from backup file/i }));

    await waitFor(() => expect(alertText()).not.toBe(''));
    expect(alertText()).toContain('could not be restored');
    expect(alertText()).toContain('Your previous workspace was put back.');
    expect(alertText()).not.toContain('no backup header');
  });

  it('names the Merge door for a photos-only ZIP at restore', () => {
    const text = describeFailedRestore(
      'photos-only.zip',
      new Error(
        'This ZIP contains only animal photos (photos/manifest.json without herd tables). Use "Merge (.JSON / .ZIP)" to restore photos without wiping your records.'
      )
    );

    expect(text).toBe(
      '"photos-only.zip" holds only animal photos, so it cannot replace your records. Use Merge (.JSON / .ZIP) to add its photos. Nothing in your records was changed.'
    );
    expect(text).not.toContain('Try that file again');
  });
});
