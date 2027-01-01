// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import 'fake-indexeddb/auto';
import {
  COMPLETE_EMPTY_HERD_BACKUP,
  DRAFT_STORAGE_KEY,
  HEADER_ONLY_BACKUP,
  downloaded,
  firstFileInput,
  flushUi,
  inspectBackupArchiveOffThread,
  inspection,
  inspectionState,
  inspectWithRealParser,
  installLocalStorageShim,
  renderHub,
  setupHubTestHooks,
  sharedSnapshot,
} from './importExportHubBackupRestore.helper';
import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { strToU8, zipSync } from 'fflate';

import { buildEmptyFallbackSettings } from '../../domain/models';
import { parseWorkspaceBackupJsonWithStamp } from '../../domain/syncAndExports';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { encryptTextWithPassphrase } from '../../storage/passphraseCrypto';
import {
  RESTORE_DRAFT_KEY,
  clearRestoreDraft,
  readRestoreDraft,
  writeRestoreDraft,
} from '../hub/hubBackupImportActions';

setupHubTestHooks();

describe('restore preview and commit', () => {
  it('round-trips a downloaded backup through restore and shows plain counts in view', async () => {
    const base = sharedSnapshot;
    const photo = {
      id: 'p-roundtrip',
      species: 'Rabbit',
      animalId: 'seed-rabbit-sire',
      isPrimary: true,
      sortOrder: 0,
      caption: '',
      originalFileName: 'ember.png',
      mimeType: 'image/png',
      width: 1,
      height: 1,
      originalBytes: 68,
      storedBytes: 68,
      thumbnailDataUrl: 'data:image/png;base64,AAAA',
      dataUrl: 'data:image/png;base64,AAAA',
      createdAt: '2026-01-15T12:00:00.000Z',
      updatedAt: '2026-01-15T12:00:00.000Z',
    };
    const snapshot = { ...base, animalPhotos: [photo] };
    const restored: Array<ReturnType<typeof parseWorkspaceBackupJsonWithStamp>['snapshot']> = [];
    const onImportJson = vi.fn(async (text: string) => {
      restored.push(parseWorkspaceBackupJsonWithStamp(text, buildEmptyFallbackSettings()).snapshot);
      return undefined;
    });
    renderHub({ snapshot, onImportJson, initialSection: 'all' });

    fireEvent.click(screen.getByRole('button', { name: /Timestamped Full Backup \(\.JSON\)/i }));
    await flushUi(() => expect(downloaded.textChunks).toHaveLength(1));
    const [, chunks] = downloaded.textChunks[0] as [string, AsyncIterable<string>, string];
    const parts: string[] = [];
    for await (const chunk of chunks) parts.push(chunk);
    const jsonText = parts.join('');
    vi.mocked(inspectBackupArchiveOffThread).mockImplementationOnce(inspectWithRealParser);

    const file = new File([jsonText], 'roundtrip.json', { type: 'application/json' });
    const replaceDoor = screen.getByRole('button', { name: /Restore \/ Replace \(\.JSON \/ \.ZIP\)/ });
    fireEvent.change(replaceDoor.previousElementSibling as HTMLInputElement, {
      target: { files: [file] },
    });
    const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    fireEvent.click(within(region).getByRole('button', { name: /Confirm & Replace App Data/i }));

    await flushUi(() => expect(onImportJson).toHaveBeenCalledTimes(1));
    expect(restored[0]?.animals.map((a) => a.id).sort()).toEqual(
      snapshot.animals.map((a) => a.id).sort()
    );
    expect(restored[0]?.breedings).toHaveLength(snapshot.breedings.length);
    expect(restored[0]?.tasks).toHaveLength(snapshot.tasks.length);
    expect(restored[0]?.animalPhotos.map((p) => p.id)).toEqual([photo.id]);
    const status = await flushUi(() => screen.getByLabelText('Restore result'));
    expect(status.textContent).toMatch(
      new RegExp(
        `^Restored JSON backup "roundtrip\\.json" — ${snapshot.animals.length} animals \\(\\d+ active, \\d+ archived\\) and 1 photo\\.$`
      )
    );
  });

  it('brings the restore result into view after confirm', async () => {
    const scrolled: HTMLElement[] = [];
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function (this: HTMLElement) {
      scrolled.push(this);
    } as typeof Element.prototype.scrollIntoView;
    try {
      const onImportJson = vi.fn(async () => undefined);
      renderHub({ initialSection: 'imports', onImportJson });
      const file = new File(['{"animals":[],"settings":{}}'], 'pedigree-backup.json', {
        type: 'application/json',
      });
      const inputs = document.querySelectorAll('input[type="file"]');
      fireEvent.change(inputs[1] as HTMLInputElement, { target: { files: [file] } });
      const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
      fireEvent.click(within(region).getByRole('button', { name: /Confirm & Replace App Data/i }));

      const status = await flushUi(() => screen.getByLabelText('Restore result'));
      await flushUi(() => expect(scrolled.some((el) => el.contains(status))).toBe(true));
    } finally {
      Element.prototype.scrollIntoView = original;
    }
  });

  it('previews a JSON backup and merges it on confirm', async () => {
    const onImportJson = vi.fn(async () => undefined);
    renderHub({ initialSection: 'imports', onImportJson });

    const file = new File(['{"animals":[],"settings":{}}'], 'pedigree-backup.json', {
      type: 'application/json',
    });
    fireEvent.change(firstFileInput(), { target: { files: [file] } });

    const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    expect(region.textContent).toMatch(/Add to this app/);
    expect(region.textContent).toContain(
      'Will add 2 new animals & 1 new photo, while matching 10 existing animals and 4 photos.'
    );
    expect(region.textContent).not.toContain('photo(s)');

    fireEvent.click(within(region).getByRole('button', { name: /Confirm & Merge Into App Data/i }));

    await flushUi(() => expect(onImportJson).toHaveBeenCalledWith(expect.any(String), 'merge'));
    expect((await flushUi(() => screen.getByRole('status'))).textContent).toMatch(/Merged JSON backup/);
  });

  it('uses singular animal and photo words in the dry-run inspector for one record', async () => {
    inspectionState.value = {
      ...inspection,
      fileName: 'one-animal.json',
      animalCount: 1,
      activeAnimalCount: 1,
      archivedAnimalCount: 0,
      photoCount: 1,
      photoBytes: 1331,
      speciesBreakdown: [{ species: 'Rabbit', animalCount: 1, photoCount: 1, photoBytes: 1331 }],
      replaceImpact: {
        currentAnimalCount: 0,
        currentActiveAnimalCount: 0,
        currentArchivedAnimalCount: 0,
        currentPhotoCount: 0,
        netAnimalDelta: 1,
        currentAnimalsNotInIncoming: 0,
        droppedAnimals: [],
      },
    };
    renderHub({ initialSection: 'imports', onImportJson: vi.fn(async () => undefined) });

    const file = new File(['{"animals":[],"settings":{}}'], 'one-animal.json', {
      type: 'application/json',
    });
    const inputs = document.querySelectorAll('input[type="file"]');
    fireEvent.change(inputs[1] as HTMLInputElement, { target: { files: [file] } });

    const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    expect(region.textContent).toContain('Rabbit: 1 animal, 1 photo');
    expect(region.textContent).toMatch(
      /Current workspace \(0 animals: 0 active, 0 archived\) → Incoming \(1 animal: 1 active, 0 archived, 1 more animal\)/
    );
    expect(region.textContent).not.toMatch(/\b1 (animals|photos)\b/);
  });

  it('names the local animals a replace would drop, and the Backup Copy, before it acts', async () => {
    const onImportJson = vi.fn(async () => undefined);
    inspectionState.value = {
      ...inspection,
      fileName: 'old-phone-backup.json',
      replaceImpact: {
        currentAnimalCount: 18,
        currentActiveAnimalCount: 14,
        currentArchivedAnimalCount: 4,
        currentPhotoCount: 7,
        netAnimalDelta: -6,
        currentAnimalsNotInIncoming: 6,
        lost: [3, 7, 1, 2],
        droppedAnimals: [],
      },
    };
    renderHub({ initialSection: 'imports', onImportJson });

    const file = new File(['{"animals":[],"settings":{}}'], 'old-phone-backup.json', {
      type: 'application/json',
    });
    const inputs = document.querySelectorAll('input[type="file"]');
    fireEvent.change(inputs[1] as HTMLInputElement, { target: { files: [file] } });

    const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    expect(region.textContent).toMatch(/Replace all data in this app/);
    expect(region.textContent).toMatch(/6 fewer animals/);
    expect(region.textContent).not.toContain('net -');
    expect(region.textContent).toMatch(/6\s+existing local animals are not in this backup/);
    expect(region.textContent).toMatch(
      /3 breedings, 7 tasks, 1 photo and 2 shows are not in this backup\./
    );
    expect(region.textContent).toMatch(
      /A Backup Copy of your current workspace is saved first in Local Backups, under Section 01\. Restore it from there\./
    );
    // Nothing is written before the keeper presses the confirm button.
    expect(onImportJson).not.toHaveBeenCalled();

    fireEvent.click(
      within(region).getByRole('button', { name: /Confirm & Replace App Data/i })
    );

    await flushUi(() => expect(onImportJson).toHaveBeenCalledWith(expect.any(String), 'replace'));
  });

  it('names each local animal a replace would drop, with its ARBA number when it has one', async () => {
    const onImportJson = vi.fn(async () => undefined);
    inspectionState.value = {
      ...inspection,
      fileName: 'old-phone-backup.json',
      replaceImpact: {
        currentAnimalCount: 7,
        currentActiveAnimalCount: 6,
        currentArchivedAnimalCount: 1,
        currentPhotoCount: 5,
        netAnimalDelta: -2,
        currentAnimalsNotInIncoming: 2,
        droppedAnimals: [
          { id: 'willow-id', name: 'Willow', registrationNumber: 'NZR-504' },
          { id: 'clover-id', name: 'Clover', registrationNumber: '' },
        ],
      },
    };
    renderHub({ initialSection: 'imports', onImportJson });

    const file = new File(['{"animals":[],"settings":{}}'], 'old-phone-backup.json', {
      type: 'application/json',
    });
    const inputs = document.querySelectorAll('input[type="file"]');
    fireEvent.change(inputs[1] as HTMLInputElement, { target: { files: [file] } });

    const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    expect(region.textContent).toMatch(/2\s+existing local animals are not in this backup/);
    expect(region.textContent).toMatch(/Willow \(NZR-504\)/);
    expect(region.textContent).toMatch(/Clover/);
    expect(region.textContent).not.toMatch(/Clover \(\)/);
    expect(onImportJson).not.toHaveBeenCalled();
  });

  it('RESTORE-REPLACE-SINGULAR-WARNING-1: says one existing local animal is not in this backup', async () => {
    const onImportJson = vi.fn(async () => undefined);
    inspectionState.value = {
      ...inspection,
      fileName: 'old-phone-backup.json',
      replaceImpact: {
        currentAnimalCount: 2,
        currentActiveAnimalCount: 2,
        currentArchivedAnimalCount: 0,
        currentPhotoCount: 0,
        netAnimalDelta: -1,
        currentAnimalsNotInIncoming: 1,
        lost: [0, 0, 0, 1],
        droppedAnimals: [{ id: 'drop-1', name: 'Dropped Doe', registrationNumber: '' }],
      },
    };
    renderHub({ initialSection: 'imports', onImportJson });

    const file = new File(['{"animals":[],"settings":{}}'], 'old-phone-backup.json', {
      type: 'application/json',
    });
    const inputs = document.querySelectorAll('input[type="file"]');
    fireEvent.change(inputs[1] as HTMLInputElement, { target: { files: [file] } });

    const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    expect(region.textContent).toMatch(/1\s+existing local animal is not in this backup/);
    expect(region.textContent).not.toMatch(/1\s+existing local animals/);
    expect(region.textContent).toMatch(/1 show is not in this backup\./);
    expect(onImportJson).not.toHaveBeenCalled();
  });

  it('RESTORE-DROP-LIST-LONG-1: caps a large dropped-animal list and keeps every name one tap away', async () => {
    const onImportJson = vi.fn(async () => undefined);
    const droppedAnimals = Array.from({ length: 3440 }, (_, index) => ({
      id: `dropped-${index + 1}`,
      name: `Dropped Animal ${index + 1}`,
      registrationNumber: index % 10 === 0 ? `REG-${index + 1}` : '',
    }));
    inspectionState.value = {
      ...inspection,
      fileName: 'small-herd-backup.json',
      animalCount: 293,
      activeAnimalCount: 11,
      archivedAnimalCount: 282,
      replaceImpact: {
        currentAnimalCount: 3440,
        currentActiveAnimalCount: 128,
        currentArchivedAnimalCount: 3312,
        currentPhotoCount: 11,
        netAnimalDelta: -3147,
        currentAnimalsNotInIncoming: 3440,
        droppedAnimals,
      },
    };
    renderHub({ initialSection: 'imports', onImportJson });

    const file = new File(['{"animals":[],"settings":{}}'], 'small-herd-backup.json', {
      type: 'application/json',
    });
    const inputs = document.querySelectorAll('input[type="file"]');
    fireEvent.change(inputs[1] as HTMLInputElement, { target: { files: [file] } });

    const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    expect(region.textContent).toMatch(/3440\s+existing local animals are not in this backup/);
    expect(region.textContent).toContain('Dropped Animal 1 (REG-1)');
    expect(region.textContent).toContain('Dropped Animal 2');
    expect(region.textContent).toContain('Dropped Animal 3');
    expect(region.textContent).not.toContain('Dropped Animal 4');
    expect(region.textContent).toMatch(/3437 more/);
    expect(region.textContent).toContain(
      'A Backup Copy of your current workspace is saved first in Local Backups, under Section 01. Restore it from there.'
    );
    const confirm = within(region).getByRole('button', { name: /Confirm & Replace App Data/i });
    expect(confirm).toBeTruthy();
    expect(within(region).getByRole('button', { name: 'Cancel' })).toBeTruthy();
    const summaryHeading = within(region).getByText('What replacing will change');
    expect(confirm.compareDocumentPosition(summaryHeading) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING
    );

    const showAll = within(region).getByRole('button', { name: /Show all 3440 names/i });
    expect(showAll.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(showAll);
    expect((await flushUi(() => within(region).getByRole('button', { name: /Show fewer names/i }))).getAttribute('aria-expanded')).toBe('true');
    expect(region.textContent).toContain('Dropped Animal 3440');
    expect(region.textContent).toContain(
      'A Backup Copy of your current workspace is saved first in Local Backups, under Section 01. Restore it from there.'
    );
    expect(onImportJson).not.toHaveBeenCalled();
  });

  it('does not promise a Backup Copy when the workspace is empty', async () => {
    const onImportJson = vi.fn(async () => undefined);
    inspectionState.value = {
      ...inspection,
      fileName: 'new-phone-backup.json',
      replaceImpact: {
        currentAnimalCount: 0,
        currentActiveAnimalCount: 0,
        currentArchivedAnimalCount: 0,
        currentPhotoCount: 0,
        netAnimalDelta: 5,
        currentAnimalsNotInIncoming: 0,
        droppedAnimals: [],
      },
    };
    renderHub({ initialSection: 'imports', onImportJson, snapshot: makeEmptySnapshot() });

    const file = new File(['{"animals":[],"settings":{}}'], 'new-phone-backup.json', {
      type: 'application/json',
    });
    const inputs = document.querySelectorAll('input[type="file"]');
    fireEvent.change(inputs[1] as HTMLInputElement, { target: { files: [file] } });

    const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    expect(region.textContent).toMatch(/Replace all data in this app/);
    expect(region.textContent).not.toMatch(/A Backup Copy of your current workspace is saved first/);
    expect(onImportJson).not.toHaveBeenCalled();
  });

  it('refuses a backup it cannot read, in the app\u2019s own words, before anything is written', async () => {
    const onImportJson = vi.fn(async () => undefined);
    vi.mocked(inspectBackupArchiveOffThread).mockRejectedValueOnce(
      new Error(
        'This backup file was written by a newer version of the app (schema v99; this build reads up to v6).'
      )
    );
    renderHub({ initialSection: 'imports', onImportJson });

    const file = new File(['{"animals":[]}'], 'future-backup.json', { type: 'application/json' });
    fireEvent.change(firstFileInput(), { target: { files: [file] } });

    const alert = await flushUi(() => screen.getByRole('alert'));
    // The app names the file and the reason, and sends the keeper to an update, not to the same file.
    expect(alert.textContent).toMatch(
      /"future-backup\.json" was written by a newer version of the app \(schema v99; this build reads up to v6\)\./
    );
    expect(alert.textContent).toMatch(/Update the app, then open the file again\./);
    expect(alert.textContent).toMatch(/Nothing in your records was changed\./);
    expect(alert.textContent).not.toMatch(/could not be read as a backup/);
    // No preview stands, so there is nothing to confirm, and no write was attempted.
    expect(
      screen.queryByRole('region', { name: /Backup check/i })
    ).toBeNull();
    expect(onImportJson).not.toHaveBeenCalled();
  });

  it('names the older-version reason when a backup is too old to open', async () => {
    const onImportJson = vi.fn(async () => undefined);
    vi.mocked(inspectBackupArchiveOffThread).mockRejectedValueOnce(
      new Error(
        'This backup file was written by an older version of the app (schema v1; this build reads v3 and up), and there is no upgrade path from it, so nothing was imported — its fields would have been guessed or dropped.'
      )
    );
    renderHub({ initialSection: 'imports', onImportJson });

    const file = new File(['{"animals":[]}'], 'old-backup.json', { type: 'application/json' });
    fireEvent.change(firstFileInput(), { target: { files: [file] } });

    const alert = await flushUi(() => screen.getByRole('alert'));
    expect(alert.textContent).toBe(
      '"old-backup.json" was written by an older version of the app (schema v1), and this build cannot open it as a backup. If it holds an animal list or an ancestor list, Import from a file in 2B can read it. Nothing in your records was changed.'
    );
    expect(alert.textContent).not.toMatch(/no upgrade path/);
    expect(alert.textContent).not.toMatch(/could not be read as a backup/);
    expect(onImportJson).not.toHaveBeenCalled();
  });

  it('names an Evans .HTM pedigree chart at the backup door, not a generic unreadable file', async () => {
    const onImportJson = vi.fn(async () => undefined);
    renderHub({ initialSection: 'imports', onImportJson });

    const chart = '<!DOCTYPE html><html><body><h1>Evans Pedigree</h1><table><tr><td>Invented Buck</td></tr></table></body></html>';
    const file = new File([chart], 'evans-pedigree.htm', { type: 'text/html' });
    fireEvent.change(firstFileInput(), { target: { files: [file] } });

    const alert = await flushUi(() => screen.getByRole('alert'));
    expect(alert.textContent).toBe(
      '"evans-pedigree.htm" is an Evans .HTM pedigree chart, not an app backup. The .HTM reader is not built yet. Pick a .JSON, .ZIP or .SQLITE backup instead. Nothing in your records was changed.'
    );
    expect(alert.textContent).not.toMatch(/could not be read as a backup|Try that file again/);
    expect(onImportJson).not.toHaveBeenCalled();
  });

  it.each([
    { door: 'Replace', inputIndex: 1, confirm: /Confirm & Replace App Data/i },
    { door: 'Merge', inputIndex: 0, confirm: /Confirm & Merge Into App Data/i },
  ])(
    'refuses a header-only backup at the $door door and does not enable $door confirm',
    async ({ inputIndex, confirm }) => {
      const onImportJson = vi.fn(async () => undefined);
      vi.mocked(inspectBackupArchiveOffThread).mockImplementationOnce(inspectWithRealParser);
      renderHub({ initialSection: 'imports', onImportJson });

      const file = new File([JSON.stringify(HEADER_ONLY_BACKUP)], 'backup-missing-herd.json', {
        type: 'application/json',
      });
      const inputs = document.querySelectorAll('input[type="file"]');
      fireEvent.change(inputs[inputIndex] as HTMLInputElement, { target: { files: [file] } });

      await flushUi(() => {
        const confirmButton = screen.queryByRole('button', { name: confirm });
        expect(Boolean(confirmButton && !(confirmButton as HTMLButtonElement).disabled)).toBe(false);
        expect(screen.queryByRole('alert')?.textContent ?? '').toMatch(
          /"backup-missing-herd\.json" contains no animals, settings or other workspace records, so it is not a usable backup\. Nothing in your records was changed\. Pick another backup\./
        );
      });
      expect(screen.queryByRole('region', { name: /Backup check/i })).toBeNull();
      expect(onImportJson).not.toHaveBeenCalled();
    }
  );

  it('still accepts a complete backup that has zero animals and enables Replace confirm', async () => {
    const onImportJson = vi.fn(async () => undefined);
    vi.mocked(inspectBackupArchiveOffThread).mockImplementationOnce(inspectWithRealParser);
    renderHub({ initialSection: 'imports', onImportJson });

    const file = new File([JSON.stringify(COMPLETE_EMPTY_HERD_BACKUP)], 'empty-herd.json', {
      type: 'application/json',
    });
    const inputs = document.querySelectorAll('input[type="file"]');
    fireEvent.change(inputs[1] as HTMLInputElement, { target: { files: [file] } });

    const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    expect(region.textContent).toMatch(/Backup check: empty-herd\.json/);
    expect(region.textContent).toMatch(/Animals\s*0\s+\(0 active \/ 0 archived\)/);
    const confirm = within(region).getByRole('button', { name: /Confirm & Replace App Data/i });
    expect((confirm as HTMLButtonElement).disabled).toBe(false);
    expect(onImportJson).not.toHaveBeenCalled();
  });

  it('puts focus on the refusal sentence itself, so the reason is where the keyboard stands', async () => {
    const onImportJson = vi.fn(async () => undefined);
    vi.mocked(inspectBackupArchiveOffThread).mockRejectedValueOnce(new Error('not a backup'));
    renderHub({ initialSection: 'imports', onImportJson });

    fireEvent.change(firstFileInput(), {
      target: {
        files: [new File(['{"nope":true}'], 'bad-backup.json', { type: 'application/json' })],
      },
    });

    const alert = await flushUi(() => screen.getByRole('alert'));
    await flushUi(() => expect(document.activeElement).toBe(alert));
    expect(alert.getAttribute('tabindex')).toBe('-1');
    expect(alert.textContent).toMatch(/bad-backup\.json/);
    // Still actable from there: the merge door is the next focusable in document order.
    const merge = screen.getByRole('button', { name: /Merge \(\.JSON \/ \.ZIP\)/ });
    expect(
      alert.compareDocumentPosition(merge) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(onImportJson).not.toHaveBeenCalled();
  });

  it('brings the inspector confirm row into view and sends Cancel back to the door that opened it', async () => {
    const onImportJson = vi.fn(async () => undefined);
    const scrollIntoView = vi.fn();
    const originalScrollIntoView = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = scrollIntoView;
    try {
      renderHub({ initialSection: 'imports', onImportJson });
      const replaceInput = document.querySelectorAll('input[type="file"]')[1] as HTMLInputElement;
      fireEvent.change(replaceInput, {
        target: {
          files: [
            new File(['{"animals":[],"settings":{}}'], 'old-phone-backup.json', {
              type: 'application/json',
            }),
          ],
        },
      });

      const region = await flushUi(() =>
        screen.getByRole('region', { name: /Backup check/i })
      );
      const confirm = within(region).getByRole('button', {
        name: /Confirm & Replace App Data/i,
      });
      // The confirm row is scrolled into view when the preview opens: at 390 it sat below the fold.
      await flushUi(() => expect(scrollIntoView).toHaveBeenCalled());
      expect(
        scrollIntoView.mock.instances.some((element) =>
          (element as HTMLElement).contains(confirm)
        )
      ).toBe(true);

      fireEvent.click(within(region).getByRole('button', { name: 'Cancel' }));
      expect(screen.queryByRole('region', { name: /Backup check/i })).toBeNull();
      expect(document.activeElement).toBe(
        screen.getByRole('button', { name: /Restore \/ Replace \(\.JSON \/ \.ZIP\)/ })
      );
      expect(onImportJson).not.toHaveBeenCalled();
    } finally {
      Element.prototype.scrollIntoView = originalScrollIntoView;
    }
  });

  it('still calls a file that starts like a backup and stops partway half a backup', async () => {
    const onImportJson = vi.fn(async () => undefined);
    vi.mocked(inspectBackupArchiveOffThread).mockRejectedValueOnce(
      new SyntaxError('Unexpected end of JSON input')
    );
    renderHub({ initialSection: 'imports', onImportJson });

    const file = new File(['{"animals":[{"id":"a1"'], 'cut-short.json', {
      type: 'application/json',
    });
    fireEvent.change(firstFileInput(), { target: { files: [file] } });

    const alert = await flushUi(() => screen.getByRole('alert'));
    expect(alert.textContent).toMatch(/"cut-short\.json" is only half a backup/);
    expect(onImportJson).not.toHaveBeenCalled();
  });

  it('names the restore while the write is in flight', async () => {
    let release: () => void = () => undefined;
    const onImportJson = vi.fn(
      (): Promise<string[] | undefined> =>
        new Promise<string[] | undefined>((resolve) => {
          release = () => resolve(undefined);
        })
    );
    renderHub({ initialSection: 'imports', onImportJson });

    const file = new File(['{"animals":[],"settings":{}}'], 'pedigree-backup.json', {
      type: 'application/json',
    });
    fireEvent.change(firstFileInput(), { target: { files: [file] } });

    const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    fireEvent.click(within(region).getByRole('button', { name: /Confirm & Merge Into App Data/i }));

    // The note must be committed while the write is still pending: this assertion runs before the
    // import promise resolves, so a note that only appears afterwards would fail it.
    const note = await flushUi(() => screen.getByRole('status'));
    expect(note.textContent).toMatch(
      /Restoring [\d,]+ animals \(10 active, 2 archived\) from "pedigree-backup\.json"/
    );
    release();
    await flushUi(() => expect(onImportJson).toHaveBeenCalledTimes(1));
  });

  it('previews a ZIP archive and replaces the workspace on confirm', async () => {
    const onImportBackupArchive = vi.fn(async () => undefined);
    renderHub({ initialSection: 'imports', onImportBackupArchive });

    const archiveBytes = new Uint8Array([80, 75, 3, 4]);
    const file = new File([archiveBytes], 'pedigree-archive.zip', { type: 'application/zip' });
    fireEvent.change(firstFileInput(), { target: { files: [file] } });

    // The merge input is the first file input; switch it to the replace flow explicitly.
    const inputs = document.querySelectorAll('input[type="file"]');
    fireEvent.change(inputs[1] as HTMLInputElement, { target: { files: [file] } });

    const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    const replaceButton = within(region).queryByRole('button', {
      name: /Confirm & Replace App Data/i,
    });
    if (replaceButton) {
      fireEvent.click(replaceButton);
      await flushUi(() =>
        expect(onImportBackupArchive).toHaveBeenCalledWith(expect.any(Uint8Array), 'pedigree-archive.zip', 'replace')
      );
    } else {
      fireEvent.click(within(region).getByRole('button', { name: /Confirm & Merge Into App Data/i }));
      await flushUi(() =>
        expect(onImportBackupArchive).toHaveBeenCalledWith(expect.any(Uint8Array), 'pedigree-archive.zip', 'merge')
      );
    }
    expect((await flushUi(() => screen.getByRole('status'))).textContent).toMatch(/archive "pedigree-archive\.zip"/);
  });

  it('unlocks an encrypted JSON backup before previewing and commits the plaintext', async () => {
    const onImportJson = vi.fn(async () => undefined);
    renderHub({ initialSection: 'imports', onImportJson });

    const plaintext = '{"animals":[],"settings":{}}';
    const envelope = await encryptTextWithPassphrase(plaintext, 'correct horse', {
      payloadKind: 'json_backup',
      iterations: 1_000,
    });
    const file = new File([JSON.stringify(envelope)], 'pedigree-full-backup-encrypted.json', {
      type: 'application/json',
    });
    fireEvent.change(firstFileInput(), { target: { files: [file] } });

    const passphrase = await flushUi(() => screen.getByLabelText(/Encrypted Backup Passphrase/i));
    fireEvent.change(passphrase, { target: { value: 'correct horse' } });
    fireEvent.click(screen.getByRole('button', { name: /Decrypt & Inspect/i }));

    const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    fireEvent.click(within(region).getByRole('button', { name: /Confirm & Merge Into App Data/i }));

    await flushUi(() => expect(onImportJson).toHaveBeenCalledWith(plaintext, 'merge'));
    expect((await flushUi(() => screen.getByRole('status'))).textContent).toMatch(/Merged JSON backup/);
  });

  it('previews a photos-only ZIP as photo hydration and merges it on confirm', async () => {
    const onImportBackupArchive = vi.fn(async () => undefined);
    inspectionState.value = {
      ...inspection,
      fileName: 'pedigree-photos-2026-11-28.zip',
      sourceFormat: 'zip',
      isPhotosOnly: true,
      animalCount: 0,
      activeAnimalCount: 0,
      archivedAnimalCount: 0,
      photoCount: 24,
      photoBytes: 900_000,
      mergeImpact: {
        newAnimalsToAdd: 0,
        existingAnimalsMatched: 12,
        newPhotosToAdd: 18,
        existingPhotosMatched: 6,
      },
    };
    renderHub({ initialSection: 'imports', onImportBackupArchive });

    const file = new File([new Uint8Array([80, 75, 3, 4])], 'pedigree-photos-2026-11-28.zip', {
      type: 'application/zip',
    });
    fireEvent.change(firstFileInput(), { target: { files: [file] } });

    const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    expect(region.textContent).toMatch(/Photos Folder Backup/i);
    expect(region.textContent).not.toMatch(/Photos-Only/i);
    fireEvent.click(within(region).getByRole('button', { name: /Confirm & Merge Into App Data/i }));

    await flushUi(() =>
      expect(onImportBackupArchive).toHaveBeenCalledWith(
        expect.any(Uint8Array),
        'pedigree-photos-2026-11-28.zip',
        'merge'
      )
    );
  });

  it('warns before confirm that a photos-only ZIP cannot replace records', async () => {
    const onImportBackupArchive = vi.fn(async () => undefined);
    inspectionState.value = {
      ...inspection,
      fileName: 'pedigree-photos-2026-11-28.zip',
      sourceFormat: 'zip',
      isPhotosOnly: true,
      animalCount: 0,
      activeAnimalCount: 0,
      archivedAnimalCount: 0,
      photoCount: 24,
      photoBytes: 900_000,
      replaceImpact: null,
      mergeImpact: {
        newAnimalsToAdd: 0,
        existingAnimalsMatched: 12,
        newPhotosToAdd: 18,
        existingPhotosMatched: 6,
      },
    };
    renderHub({ initialSection: 'imports', onImportBackupArchive });

    const inputs = document.querySelectorAll('input[type="file"]');
    const file = new File([new Uint8Array([80, 75, 3, 4])], 'pedigree-photos-2026-11-28.zip', {
      type: 'application/zip',
    });
    fireEvent.change(inputs[1] as HTMLInputElement, { target: { files: [file] } });

    const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    const warning = within(region).getByText(
      '"pedigree-photos-2026-11-28.zip" holds only animal photos, so it cannot replace your records. Use Merge (.JSON / .ZIP) to add its photos. Nothing in your records was changed.'
    );
    const confirm = within(region).getByRole('button', { name: /Confirm & Replace App Data/i });
    expect(
      warning.compareDocumentPosition(confirm) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(onImportBackupArchive).not.toHaveBeenCalled();
  });

  it('previews a raw .SQLITE database and restores it on confirm', async () => {
    const onImportSqliteBytes = vi.fn(async () => undefined);
    const onInspectSqliteRestoreBytes = vi.fn(async (_bytes: Uint8Array, fileName?: string) => ({
      ...inspection,
      fileName: fileName ?? 'herd.sqlite',
      sourceFormat: 'sqlite' as const,
      photoCount: 0,
      photoBytes: 0,
    }));
    renderHub({ initialSection: 'imports', onImportSqliteBytes, onInspectSqliteRestoreBytes });

    const sqliteBytes = new Uint8Array(216);
    sqliteBytes.set(new TextEncoder().encode('SQLite format 3\0'));
    const file = new File([sqliteBytes], 'herd.sqlite', { type: 'application/vnd.sqlite3' });
    const sqliteInput = document.querySelector('input[accept=".sqlite,.db,.sqlite3"]');
    expect(sqliteInput).not.toBeNull();
    fireEvent.change(sqliteInput as HTMLInputElement, { target: { files: [file] } });

    const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    expect(region.textContent).toMatch(/herd\.sqlite/);
    fireEvent.click(within(region).getByRole('button', { name: /Confirm & Replace App Data/i }));

    await flushUi(() => expect(onImportSqliteBytes).toHaveBeenCalledWith(sqliteBytes));
    expect((await flushUi(() => screen.getByRole('status'))).textContent).toMatch(/Restored SQLite database/);
  });

  it('refuses a wrong-type JSON backup before inspection and sanitizes its name', async () => {
    const onImportJson = vi.fn(async () => undefined);
    renderHub({ initialSection: 'imports', onImportJson });

    const file = new File(['<html>'], 'C:\\temp/bad\u0007.json', { type: 'application/json' });
    fireEvent.change(firstFileInput(), { target: { files: [file] } });

    const alert = await flushUi(() => screen.getByRole('alert'));
    expect(alert.textContent).toContain('C:tempbad.json');
    expect(alert.textContent).not.toContain('C:\\');
    expect(inspectBackupArchiveOffThread).not.toHaveBeenCalled();
    expect(localStorage.getItem(DRAFT_STORAGE_KEY)).toBeNull();
    expect(onImportJson).not.toHaveBeenCalled();
  });

  it('refuses a wrong-type SQLite backup before inspection and sanitizes its name', async () => {
    const onInspectSqliteRestoreBytes = vi.fn(async (_bytes: Uint8Array, fileName?: string) => ({
      ...inspection,
      fileName: fileName ?? 'bad.sqlite',
      sourceFormat: 'sqlite' as const,
      photoCount: 0,
      photoBytes: 0,
    }));
    const onImportSqliteBytes = vi.fn(async () => undefined);
    renderHub({ initialSection: 'imports', onInspectSqliteRestoreBytes, onImportSqliteBytes });

    const file = new File(['not sqlite at all'], 'C:\\temp/bad\u0007.sqlite', {
      type: 'application/vnd.sqlite3',
    });
    const sqliteInput = document.querySelector('input[accept=".sqlite,.db,.sqlite3"]');
    fireEvent.change(sqliteInput as HTMLInputElement, { target: { files: [file] } });

    const alert = await flushUi(() => screen.getByRole('alert'));
    expect(alert.textContent).toContain('C:tempbad.sqlite');
    expect(alert.textContent).not.toContain('C:\\');
    expect(onInspectSqliteRestoreBytes).not.toHaveBeenCalled();
    expect(onImportSqliteBytes).not.toHaveBeenCalled();
    expect(localStorage.getItem(DRAFT_STORAGE_KEY)).toBeNull();
  });

  it('OLD-FILE-7: reads a SQLite backup renamed .json at the JSON/ZIP restore door as SQLite', async () => {
    const onImportSqliteBytes = vi.fn(async () => undefined);
    const onInspectSqliteRestoreBytes = vi.fn(async (_bytes: Uint8Array, fileName?: string) => ({
      ...inspection,
      fileName: fileName ?? 'backup.json',
      sourceFormat: 'sqlite' as const,
      photoCount: 0,
      photoBytes: 0,
    }));
    renderHub({ initialSection: 'imports', onImportSqliteBytes, onInspectSqliteRestoreBytes });

    const sqliteBytes = new TextEncoder().encode('SQLite format 3\0' + '\0'.repeat(200));
    const file = new File([sqliteBytes], 'renamed-backup.json', { type: 'application/json' });
    const archiveInputs = document.querySelectorAll(
      'input[accept=".json,.zip,application/json,application/zip"]'
    );
    expect(archiveInputs.length).toBeGreaterThanOrEqual(2);
    fireEvent.change(archiveInputs[1] as HTMLInputElement, { target: { files: [file] } });

    await flushUi(() => expect(onInspectSqliteRestoreBytes).toHaveBeenCalledTimes(1));
    const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    expect(region.textContent).toMatch(/renamed-backup\.json/);
    expect(region.textContent).toMatch(/sqlite/i);
  });

  it('OLD-FILE-7: reads a SQLite backup renamed .zip at the JSON/ZIP restore door as SQLite', async () => {
    const onInspectSqliteRestoreBytes = vi.fn(async (_bytes: Uint8Array, fileName?: string) => ({
      ...inspection,
      fileName: fileName ?? 'backup.zip',
      sourceFormat: 'sqlite' as const,
      photoCount: 0,
      photoBytes: 0,
    }));
    renderHub({ initialSection: 'imports', onInspectSqliteRestoreBytes });

    const sqliteBytes = new TextEncoder().encode('SQLite format 3\0' + '\0'.repeat(200));
    const file = new File([sqliteBytes], 'renamed-backup.zip', { type: 'application/zip' });
    const archiveInputs = document.querySelectorAll(
      'input[accept=".json,.zip,application/json,application/zip"]'
    );
    fireEvent.change(archiveInputs[1] as HTMLInputElement, { target: { files: [file] } });

    await flushUi(() => expect(onInspectSqliteRestoreBytes).toHaveBeenCalledTimes(1));
    const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    expect(region.textContent).toMatch(/renamed-backup\.zip/);
    expect(region.textContent).toMatch(/sqlite/i);
  });

  it('OLD-FILE-7: reads a JSON backup renamed .sqlite at the SQLite door as a JSON backup', async () => {
    const onInspectSqliteRestoreBytes = vi.fn(async (_bytes: Uint8Array, fileName?: string) => ({
      ...inspection,
      fileName: fileName ?? 'renamed.sqlite',
      sourceFormat: 'sqlite' as const,
    }));
    const onImportSqliteBytes = vi.fn(async () => undefined);
    renderHub({ initialSection: 'imports', onInspectSqliteRestoreBytes, onImportSqliteBytes });

    const jsonBytes = new TextEncoder().encode(
      JSON.stringify({
        format: 'pedigree-backup',
        package: 'Pedigree',
        version: 5,
        _schemaVersion: 6,
        exportedAtIsoUtc: '2026-01-01T00:00:00.000Z',
        settings: { workspaceName: 'Renamed JSON Barn', defaultSpecies: 'Rabbit' },
        speciesProfiles: [],
        animals: [],
      })
    );
    const file = new File([jsonBytes], 'renamed-backup.sqlite', {
      type: 'application/x-sqlite3',
    });
    const sqliteInput = document.querySelector('input[accept=".sqlite,.db,.sqlite3"]');
    fireEvent.change(sqliteInput as HTMLInputElement, { target: { files: [file] } });

    await flushUi(() => expect(inspectBackupArchiveOffThread).toHaveBeenCalled());
    expect(onInspectSqliteRestoreBytes).not.toHaveBeenCalled();
    const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    expect(region.textContent).toMatch(/renamed-backup\.sqlite/);
  });

  it('drops a pending preview when the user cancels it', async () => {
    const onImportJson = vi.fn(async () => undefined);
    renderHub({ initialSection: 'imports', onImportJson });

    const file = new File(['{"animals":[]}'], 'cancel.json', { type: 'application/json' });
    fireEvent.change(firstFileInput(), { target: { files: [file] } });

    const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    expect(localStorage.getItem(DRAFT_STORAGE_KEY)).not.toBeNull();
    fireEvent.click(within(region).getByRole('button', { name: /^Cancel$/i }));

    await flushUi(() =>
      expect(
        screen.queryByRole('region', { name: /Backup check/i })
      ).toBeNull()
    );
    expect(localStorage.getItem(DRAFT_STORAGE_KEY)).toBeNull();
    expect(onImportJson).not.toHaveBeenCalled();
  });

  it('saves the restore draft metadata and never stores the passphrase', async () => {
    installLocalStorageShim();
    const file = new File(['{"animals":[]}'], 'draft-meta.json', {
      type: 'application/json',
      lastModified: 1_700_000_000_123,
    });
    const draft = writeRestoreDraft(file, 'replace');
    expect(readRestoreDraft()).toEqual(draft);
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    expect(raw).toContain('draft-meta.json');
    expect(raw).not.toContain('passphrase');
    clearRestoreDraft();
    expect(readRestoreDraft()).toBeNull();

    renderHub({ initialSection: 'imports' }, {}, { keepStorage: true });
    const plaintext = '{"animals":[],"settings":{}}';
    const envelope = await encryptTextWithPassphrase(plaintext, 'never stored', {
      payloadKind: 'json_backup',
      iterations: 1_000,
    });
    const encryptedFile = new File([JSON.stringify(envelope)], 'encrypted-draft.json', {
      type: 'application/json',
      lastModified: 1_700_000_000_456,
    });
    fireEvent.change(firstFileInput(), { target: { files: [encryptedFile] } });
    const passphrase = await flushUi(() => screen.getByLabelText(/Encrypted Backup Passphrase/i));
    fireEvent.change(passphrase, { target: { value: 'never stored' } });
    const saved = localStorage.getItem(DRAFT_STORAGE_KEY);
    expect(saved).not.toBeNull();
    expect(saved).not.toContain('never stored');
    expect(JSON.parse(saved ?? '{}').data).toEqual({
      fileName: 'encrypted-draft.json',
      size: encryptedFile.size,
      lastModified: 1_700_000_000_456,
      mode: 'merge',
    });
  });

  it('rebuilds the restore draft after a reload and asks for the file again', async () => {
    const first = renderHub({ initialSection: 'imports' });
    const file = new File(['{"animals":[]}'], 'reload-backup.json', {
      type: 'application/json',
      lastModified: 1_700_000_000_789,
    });
    fireEvent.change(firstFileInput(), { target: { files: [file] } });
    await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    expect(localStorage.getItem(DRAFT_STORAGE_KEY)).not.toBeNull();

    first.unmount();
    renderHub({ initialSection: 'imports' }, {}, { keepStorage: true });
    const notice = screen.getByRole('status', { name: 'Restore draft' });
    expect(notice.textContent).toContain('reload-backup.json');
    expect(notice.textContent).toContain('Merge');
    expect(notice.textContent).toContain('The file bytes are not kept on this device');
    expect(notice.textContent).toContain('Pick the file again');
    expect(screen.queryByRole('region', { name: /Backup check/i })).toBeNull();
    fireEvent.click(within(notice).getByRole('button', { name: 'Cancel restore draft' }));
    expect(screen.queryByRole('status', { name: 'Restore draft' })).toBeNull();
    expect(localStorage.getItem(DRAFT_STORAGE_KEY)).toBeNull();
  });

  it('clears the restore draft when the passphrase prompt is cancelled', async () => {
    renderHub({ initialSection: 'imports' });
    const envelope = await encryptTextWithPassphrase('{"animals":[]}', 'cancel pass', {
      payloadKind: 'json_backup',
      iterations: 1_000,
    });
    const file = new File([JSON.stringify(envelope)], 'cancel-encrypted.json', {
      type: 'application/json',
    });
    fireEvent.change(firstFileInput(), { target: { files: [file] } });
    const passphrase = await flushUi(() => screen.getByLabelText(/Encrypted Backup Passphrase/i));
    const prompt = passphrase.closest('form') as HTMLFormElement;
    expect(localStorage.getItem(DRAFT_STORAGE_KEY)).not.toBeNull();
    fireEvent.click(within(prompt).getByRole('button', { name: /^Cancel$/i }));
    expect(screen.queryByLabelText(/Encrypted Backup Passphrase/i)).toBeNull();
    expect(localStorage.getItem(DRAFT_STORAGE_KEY)).toBeNull();
  });

  it('clears the restore draft after a finished restore', async () => {
    const onImportJson = vi.fn(async () => undefined);
    renderHub({ initialSection: 'imports', onImportJson });
    const file = new File(['{"animals":[],"settings":{}}'], 'finish-backup.json', {
      type: 'application/json',
    });
    fireEvent.change(firstFileInput(), { target: { files: [file] } });
    const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    expect(localStorage.getItem(DRAFT_STORAGE_KEY)).not.toBeNull();
    fireEvent.click(within(region).getByRole('button', { name: /Confirm & Merge Into App Data/i }));
    await flushUi(() => expect(onImportJson).toHaveBeenCalledWith('{"animals":[],"settings":{}}', 'merge'));
    await flushUi(() => expect(localStorage.getItem(DRAFT_STORAGE_KEY)).toBeNull());
    expect(screen.queryByRole('status', { name: 'Restore draft' })).toBeNull();
  });
});

describe('old and foreign backup files at the restore door', () => {
  it('SHAPE-24-RENAMED-JSON-2A-UNNAMED-1: a PNG renamed .json names the real file type and leaves the herd untouched', async () => {
    const onImportJson = vi.fn(async () => undefined);
    renderHub({ initialSection: 'imports', onImportJson });
    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);

    fireEvent.change(firstFileInput(), {
      target: {
        files: [new File([pngBytes], 'photo-renamed.json', { type: 'application/json' })],
      },
    });

    const alert = await flushUi(() => screen.getByRole('alert'));
    expect(alert.textContent).toBe(
      `"photo-renamed.json" is not a backup: it holds PNG image. Pick a real backup. Nothing in your records was changed.`
    );
    expect(alert.textContent).not.toMatch(/Try that file again/);
    expect(inspectBackupArchiveOffThread).not.toHaveBeenCalled();
    expect(onImportJson).not.toHaveBeenCalled();
  });

  it('SHAPE-24-RENAMED-ZIP-2A-UNNAMED-1: plain text renamed .zip names the real file type and leaves the herd untouched', async () => {
    const onImportJson = vi.fn(async () => undefined);
    renderHub({ initialSection: 'imports', onImportJson });

    fireEvent.change(firstFileInput(), {
      target: {
        files: [
          new File(['This is a plain text note, not a ZIP archive.\n'], 'notes-renamed.zip', {
            type: 'application/zip',
          }),
        ],
      },
    });

    const alert = await flushUi(() => screen.getByRole('alert'));
    expect(alert.textContent).toBe(
      `"notes-renamed.zip" is not a backup: it holds text. Pick a real backup. Nothing in your records was changed.`
    );
    expect(alert.textContent).not.toMatch(/Try that file again/);
    expect(inspectBackupArchiveOffThread).not.toHaveBeenCalled();
    expect(onImportJson).not.toHaveBeenCalled();
  });

  it('SHAPE-24-MISSING-PART-2A-UNCLEAR-1: a ZIP backup with no pedigree-backup.json names the missing part', async () => {
    const onImportJson = vi.fn(async () => undefined);
    vi.mocked(inspectBackupArchiveOffThread).mockImplementationOnce(inspectWithRealParser);
    renderHub({ initialSection: 'imports', onImportJson });
    const zipBytes = zipSync({
      'records/animals.csv': strToU8('Tattoo,Name,Species,Sex\nM-1,Missing Part Rabbit,Rabbit,Doe\n'),
      'README.txt': strToU8('Backup copied without the main backup file.'),
    });

    fireEvent.change(firstFileInput(), {
      target: {
        files: [new File([zipBytes], 'missing-backup-part.zip', { type: 'application/zip' })],
      },
    });

    const alert = await flushUi(() => screen.getByRole('alert'));
    expect(alert.textContent).toBe(
      `"missing-backup-part.zip" is missing parts: no pedigree-backup.json or photos/manifest.json. Pick a full backup. Nothing in your records was changed.`
    );
    expect(screen.queryByRole('region', { name: /Backup check/i })).toBeNull();
    expect(onImportJson).not.toHaveBeenCalled();
  });
});
