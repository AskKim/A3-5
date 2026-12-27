// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * External-importer hook residuals: the archive-parse effect's `finally` guard.
 *
 * The parse runs off-thread, so its reply can land after the hook has been unmounted (the keeper
 * closed the panel) or after a newer request has superseded it (the keeper staged another file).
 * In both cases the late reply must be dropped: the older request must not clear `isParsingArchive`
 * on the newer one, and must not write a preview the keeper never asked for. That is the one dark
 * statement this suite exists to reach; the happy path stays in `externalImporterPanel.render.test.tsx`.
 */

import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PlatformImportPreview } from '../../domain/importers/importerTypes';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import { useExternalImporterBindings } from '../external-importer/useExternalImporterBindings';
import {
  PENDING_KEEPER_ACTION_STORAGE_KEY,
  readInterruptedActionNotice,
} from '../../hooks/workspaceStore/pendingKeeperAction';
import { INTERRUPTED_ACTION_NOTICES } from '../../domain/interruptedActionNotice';
import { computeBackupContentFingerprint } from '../../domain/backupStatus';

const parseExternalImportMock = vi.fn();

vi.mock('../../app/ports/offThreadWorkerClient', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../app/ports/offThreadWorkerClient')>();
  return {
    ...actual,
    parseExternalImportOffThread: (
      ...args: Parameters<typeof actual.parseExternalImportOffThread>
    ) => parseExternalImportMock(...args),
  };
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  parseExternalImportMock.mockReset();
  vi.restoreAllMocks();
});

/** A promise the test settles by hand, so the reply can arrive after an unmount or a supersede. */
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

/** One staged file in the shape the hook's staging handler reads (`length` plus index access). */
function fileListOf(file: File): FileList {
  return { 0: file, length: 1, item: () => file } as unknown as FileList;
}

function buildPreview(): PlatformImportPreview {
  return {
    platformId: 'universal-pedigree',
    platformName: 'Universal Pedigree / Spreadsheet',
    archiveNames: ['herd.csv'],
    diagnostics: [],
    stagedPhotos: [],
    stagedPhotosRawBytes: 0,
    missingPhotoZipRefsCount: 0,
    deferredMediaCount: 0,
    deferredMediaBytes: 0,
    deferredMediaSampleNames: [],
    deferredManifestRowCount: 0,
    animalsWithMultipleImagesCount: 0,
    warnings: [],
    speciesDetected: ['Rabbit'],
    newSpeciesProfiles: [],
    animals: [],
    matchedExistingAnimalsCount: 0,
    conflicts: [],
    parentLinksResolved: 0,
    placeholderAncestorsCreated: 0,
    cages: [],
    breedings: [],
    tasks: [],
    careLogs: [],
    shows: [],
    schemaDiagnosticReport: 'herd.csv · 1 row · headers: Name, Species',
  };
}

const snapshot = buildFullPredefinedSampleSnapshot();
const hookProps = {
  snapshot,
  activeSpeciesName: 'Rabbit',
  onCommitImport: vi.fn(async () => undefined),
};
const stagedFile = () =>
  fileListOf(new File(['Name,Species\nBramble,Rabbit\n'], 'herd.csv', { type: 'text/csv' }));

async function stageOneFile(
  handle: (files: FileList | null) => Promise<void>
): Promise<void> {
  await act(async () => {
    await handle(stagedFile());
  });
}

describe('useExternalImporterBindings archive parse guard', () => {
  it('leaves the busy flag to the newer request when a superseded parse lands', async () => {
    const reply = deferred<PlatformImportPreview>();
    parseExternalImportMock.mockReturnValueOnce(reply.promise);
    const { result } = renderHook(() => useExternalImporterBindings(hookProps));

    await stageOneFile(result.current.handleStageFiles);
    await waitFor(() => expect(result.current.isParsingArchive).toBe(true));
    expect(parseExternalImportMock).toHaveBeenCalledTimes(1);

    // A second request starts: the hook bumps the sequence, so the first reply is stale.
    act(() => {
      result.current.parseRequestSeqRef.current += 1;
    });

    await act(async () => {
      reply.resolve(buildPreview());
      await reply.promise;
    });

    // The stale reply neither clears the newer request's busy flag nor fills its preview.
    expect(result.current.isParsingArchive).toBe(true);
    expect(result.current.archivePreview).toBeNull();
    expect(result.current.previewParseError).toBeNull();
  });

  it('drops a superseded parse failure instead of showing it as the current error', async () => {
    const reply = deferred<PlatformImportPreview>();
    parseExternalImportMock.mockReturnValueOnce(reply.promise);
    const { result } = renderHook(() => useExternalImporterBindings(hookProps));

    await stageOneFile(result.current.handleStageFiles);
    await waitFor(() => expect(result.current.isParsingArchive).toBe(true));

    act(() => {
      result.current.parseRequestSeqRef.current += 1;
    });

    await act(async () => {
      reply.reject(new Error('Late failure from the superseded read'));
      await reply.promise.catch(() => undefined);
    });

    expect(result.current.previewParseError).toBeNull();
    expect(result.current.isParsingArchive).toBe(true);
  });

  it('settles a parse that lands after the panel closed without throwing', async () => {
    const reply = deferred<PlatformImportPreview>();
    parseExternalImportMock.mockReturnValueOnce(reply.promise);
    const { result, unmount } = renderHook(() => useExternalImporterBindings(hookProps));

    await stageOneFile(result.current.handleStageFiles);
    await waitFor(() => expect(result.current.isParsingArchive).toBe(true));

    unmount();

    // The effect's cleanup flagged the run as cancelled; the late reply is ignored outright.
    await act(async () => {
      reply.resolve(buildPreview());
      await reply.promise;
    });
    expect(parseExternalImportMock).toHaveBeenCalledTimes(1);
  });

  it('HALF-WRITE-NOTICE-1: an open review writes the import mark and clears it on preview clear or unmount', async () => {
    window.localStorage.clear();
    type Props = Parameters<typeof useExternalImporterBindings>[0];
    const withPreview: Props = { ...hookProps, externalOcrPreview: { key: 'ocr-1', preview: buildPreview() } };
    const { rerender } = renderHook(
      (props: Props) => useExternalImporterBindings(props),
      { initialProps: withPreview }
    );
    await waitFor(() =>
      expect(window.localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toContain('"action":"import"')
    );

    rerender({ ...hookProps, externalOcrPreview: null });
    await waitFor(() => expect(window.localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeNull());

    const second = renderHook(() => useExternalImporterBindings(withPreview as Props));
    await waitFor(() =>
      expect(window.localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toContain('"action":"import"')
    );
    second.unmount();
    await waitFor(() => expect(window.localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeNull());
  });

  it('HALF-WRITE-NOTICE-1: a review-only close leaves the old fingerprint matching', async () => {
    window.localStorage.clear();
    const withPreview = { ...hookProps, externalOcrPreview: { key: 'ocr-2', preview: buildPreview() } };
    renderHook(() => useExternalImporterBindings(withPreview));
    // A tab close never runs React cleanup: the mark left by an open review matches the old snapshot.
    await waitFor(() => expect(window.localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).not.toBeNull());
    const raw = window.localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY) ?? '';
    const mark = JSON.parse(raw) as { v: number; action: string; beforeFingerprint: string };
    expect(mark).toMatchObject({ v: 1, action: 'import' });
    expect(mark.beforeFingerprint).toBe(computeBackupContentFingerprint(snapshot));
    expect(await readInterruptedActionNotice(snapshot)).toBe(INTERRUPTED_ACTION_NOTICES.import);
  });

  it('settles a failure that lands after the panel closed without throwing', async () => {
    const reply = deferred<PlatformImportPreview>();
    parseExternalImportMock.mockReturnValueOnce(reply.promise);
    const { result, unmount } = renderHook(() => useExternalImporterBindings(hookProps));

    await stageOneFile(result.current.handleStageFiles);
    await waitFor(() => expect(result.current.isParsingArchive).toBe(true));

    unmount();

    await act(async () => {
      reply.reject(new Error('Archive vanished with the panel'));
      await reply.promise.catch(() => undefined);
    });
    expect(parseExternalImportMock).toHaveBeenCalledTimes(1);
  });
});
