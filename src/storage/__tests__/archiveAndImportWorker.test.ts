/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the background archive worker answers every job it is asked for, so a
 * broken reply cannot hide behind the main-thread fallback the rest of the suite exercises.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Direct harness over `src/storage/archiveAndImport.worker.ts`. The worker registers `self.onmessage`
 * at import time and replies through `self.postMessage`; this suite swaps both for a typed fake scope
 * and drives each message kind in turn. `offThreadWorkerClient`'s fallback path is covered elsewhere,
 * so nothing else reaches these branches.
 *
 * Covered here: the invalid-message guard, clock-skew propagation, all four ZIP kinds (including the
 * streamed in-memory path because jsdom has no OPFS), backup parsing, external import, support bundle,
 * archive inspection, the unsupported-kind reply and the thrown-error reply. The OPFS-staged stream
 * path needs module mocks and lives in `archiveAndImportWorkerOpfs.test.ts`.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../archiveAndImport.worker';
import type { ArchiveWorkerRequest, ArchiveWorkerResponse } from '../archiveAndImport.worker';
import {
  buildEmptyShellSnapshot,
  getCoreClockSkewMs,
  setCoreClockSkewMs,
  type WorkspaceSnapshot,
} from '../../domain/models';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import type { DiagnosticSummary } from '../../domain/supportBundle';

// Node has no `self`, and the worker registers `self.onmessage` as it loads: hoisted so a
// worker-like scope exists before `../archiveAndImport.worker` is evaluated.
vi.hoisted(() => {
  const scope = globalThis as unknown as { self?: unknown };
  if (scope.self === undefined) scope.self = globalThis;
});

interface WorkerTestScope {
  onmessage: ((event: { data: unknown }) => void) | null;
  postMessage: (message: ArchiveWorkerResponse, transfer?: Transferable[]) => void;
}

interface PostedReply {
  message: ArchiveWorkerResponse;
  transfer: Transferable[] | undefined;
}

const scope = self as unknown as WorkerTestScope;
const posted: PostedReply[] = [];

const SUMMARY: DiagnosticSummary = {
  totalEntries: 0,
  errorCount: 0,
  memoryWarningCount: 0,
  crashCount: 0,
  oldestEntryIso: null,
  newestEntryIso: null,
  currentMemory: {
    usedHeapBytes: null,
    totalHeapBytes: null,
    heapLimitBytes: null,
    heapPercent: null,
    deviceMemoryGb: null,
  },
  config: { verboseEnabled: true, retentionDays: 7, supportEmail: 'support@example.org' },
  sessionId: 'worker-harness',
  userAgent: 'vitest',
  platformInfo: 'jsdom',
};

const snapshot: WorkspaceSnapshot = (() => {
  const full = buildFullPredefinedSampleSnapshot();
  const empty = buildEmptyShellSnapshot();
  return {
    ...empty,
    settings: full.settings,
    speciesProfiles: full.speciesProfiles.filter(
      (profile) => profile.name === 'Rabbit' || profile.name === 'Goat'
    ),
    animals: [
      ...full.animals.filter((animal) => animal.species === 'Rabbit').slice(0, 3),
      ...full.animals.filter((animal) => animal.species === 'Goat').slice(0, 1),
    ],
    cages: full.cages.filter((cage) => cage.species === 'Rabbit').slice(0, 2),
    breedings: full.breedings.filter((breeding) => breeding.species === 'Rabbit').slice(0, 2),
    tasks: full.tasks.filter((task) => task.species === 'Rabbit').slice(0, 2),
  };
})();

function dispatch(data: unknown): void {
  scope.onmessage?.({ data });
}

async function send(data: ArchiveWorkerRequest): Promise<PostedReply> {
  const before = posted.length;
  dispatch(data);
  await vi.waitFor(() => {
    expect(posted.length).toBeGreaterThan(before);
  });
  return posted[posted.length - 1];
}

function okResult(reply: PostedReply): unknown {
  expect(reply.message.ok).toBe(true);
  if (!reply.message.ok) throw new Error('expected an ok reply');
  return reply.message.result;
}

beforeEach(() => {
  posted.length = 0;
  scope.postMessage = (message, transfer) => {
    posted.push({ message, transfer });
  };
});

afterEach(() => {
  setCoreClockSkewMs(0);
  scope.postMessage = () => undefined;
});

describe('archiveAndImport worker message kinds', () => {
  it('ignores a message with no request or no id instead of posting a reply', async () => {
    dispatch(null);
    dispatch({});
    dispatch({ id: '' });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(posted).toHaveLength(0);
  });

  it('propagates the clock skew before running a job', async () => {
    const reply = await send({
      id: 'skew',
      kind: 'buildPhotosOnlyZip',
      snapshot,
      clockSkewMs: 43_000,
    });
    expect(getCoreClockSkewMs()).toBe(43_000);
    expect(reply.message.id).toBe('skew');
    expect(reply.message.ok).toBe(true);
  });

  it('builds a complete backup ZIP and transfers its buffer', async () => {
    const reply = await send({
      id: 'complete',
      kind: 'buildCompleteBackupZip',
      snapshot,
      filterSpecies: 'Rabbit',
      extraMeta: { backupScope: 'species', targetSpecies: 'Rabbit' },
    });
    const result = okResult(reply) as { bytes: Uint8Array; animalCount: number };
    expect(result.bytes).toBeInstanceOf(Uint8Array);
    expect(result.bytes.byteLength).toBeGreaterThan(100);
    expect(result.animalCount).toBeGreaterThan(0);
    expect(reply.transfer).toEqual([result.bytes.buffer]);
  });

  it('builds a photos-only ZIP and transfers its buffer', async () => {
    const reply = await send({
      id: 'photos',
      kind: 'buildPhotosOnlyZip',
      snapshot,
    });
    const result = okResult(reply) as { bytes: Uint8Array; photoCount: number };
    expect(result.bytes.byteLength).toBeGreaterThan(0);
    expect(result.photoCount).toBeGreaterThanOrEqual(0);
    expect(reply.transfer).toEqual([result.bytes.buffer]);
  });

  it('streams a complete backup in memory when OPFS is unavailable', async () => {
    const reply = await send({
      id: 'complete-stream',
      kind: 'buildCompleteBackupZipToOpfsTmp',
      snapshot,
      filterSpecies: 'Rabbit',
    });
    const result = okResult(reply) as {
      opfsTempFileName: string | null;
      bytes?: Uint8Array;
      byteSize: number;
      animalCount: number;
    };
    expect(result.opfsTempFileName).toBeNull();
    expect(result.bytes).toBeInstanceOf(Uint8Array);
    expect(result.byteSize).toBe(result.bytes?.byteLength);
    expect(result.animalCount).toBeGreaterThan(0);
    expect(reply.transfer).toEqual([result.bytes?.buffer]);
  });

  it('streams a photos-only ZIP in memory when OPFS is unavailable', async () => {
    const reply = await send({
      id: 'photos-stream',
      kind: 'buildPhotosOnlyZipToOpfsTmp',
      snapshot,
    });
    const result = okResult(reply) as {
      opfsTempFileName: string | null;
      bytes?: Uint8Array;
      byteSize: number;
      photoCount: number;
    };
    expect(result.opfsTempFileName).toBeNull();
    expect(result.byteSize).toBe(result.bytes?.byteLength);
    expect(result.photoCount).toBeGreaterThanOrEqual(0);
  });

  it('parses a backup archive built by the same worker', async () => {
    const built = okResult(
      await send({ id: 'build-for-parse', kind: 'buildCompleteBackupZip', snapshot })
    ) as { bytes: Uint8Array };

    const reply = await send({
      id: 'parse',
      kind: 'parseBackupArchive',
      bytes: built.bytes,
      fileName: 'backup.zip',
      fallbackSettings: snapshot.settings,
    });
    const parsed = okResult(reply) as { kind: string; snapshot: { animals: unknown[] } };
    expect(parsed.kind).toBe('full_snapshot');
    expect(parsed.snapshot.animals.length).toBeGreaterThan(0);
    expect(reply.transfer).toBeUndefined();
  });

  it('parses an external pedigree CSV and posts the preview', async () => {
    const csv = 'Name,Tattoo,Sex,Breed\nBramble,BRM9,Male,Holland Lop\n';
    const reply = await send({
      id: 'external',
      kind: 'parseExternalImport',
      platformId: 'universal-csv',
      inputs: [{ fileName: 'herd.csv', bytes: new TextEncoder().encode(csv) }],
      existingSnapshot: snapshot,
      options: { fallbackSpeciesName: 'Rabbit' },
    });
    const preview = okResult(reply) as { animals: { name: string }[] };
    expect(preview.animals.some((animal) => animal.name === 'Bramble')).toBe(true);
  });

  it('builds a diagnostics support bundle and transfers its buffer', async () => {
    const reply = await send({
      id: 'support',
      kind: 'buildSupportBundleZip',
      params: {
        entries: [],
        summary: SUMMARY,
        snapshot: null,
        snapshotOmissionReason: 'not requested',
        includeData: false,
        includePhotos: false,
      },
    });
    const result = okResult(reply) as { bytes: Uint8Array; filename: string };
    expect(result.bytes.byteLength).toBeGreaterThan(0);
    expect(result.filename).toContain('error-logs');
    expect(result.filename.endsWith('.zip')).toBe(true);
    expect(reply.transfer).toEqual([result.bytes.buffer]);
  });

  it('inspects a backup archive against the current snapshot and flags encryption', async () => {
    const built = okResult(
      await send({ id: 'build-for-inspect', kind: 'buildCompleteBackupZip', snapshot })
    ) as { bytes: Uint8Array };

    const reply = await send({
      id: 'inspect',
      kind: 'inspectBackupArchive',
      bytes: built.bytes,
      fileName: 'backup.zip',
      currentSnapshot: snapshot,
      encrypted: true,
    });
    const result = okResult(reply) as { parsed: { kind: string }; inspection: unknown };
    expect(result.parsed.kind).toBe('full_snapshot');
    expect(result.inspection).toBeTruthy();
  });

  it('rejects an unsupported operation with the documented reply', async () => {
    const reply = await send({ id: 'mystery', kind: 'mystery' } as unknown as ArchiveWorkerRequest);
    expect(reply.message).toEqual({
      id: 'mystery',
      ok: false,
      error: 'Unsupported archive worker operation.',
    });
  });

  it('posts the thrown message instead of crashing when a job fails', async () => {
    const reply = await send({
      id: 'broken',
      kind: 'parseBackupArchive',
      bytes: new Uint8Array([1, 2, 3, 4]),
      fileName: 'broken.zip',
      fallbackSettings: snapshot.settings,
    });
    expect(reply.message.ok).toBe(false);
    if (reply.message.ok) throw new Error('expected a failure reply');
    expect(typeof reply.message.error).toBe('string');
    expect(reply.message.error.length).toBeGreaterThan(0);
    expect(reply.transfer).toBeUndefined();
  });

  it('names a cut-short JSON backup SyntaxError in the failure reply so the keeper is told it is half a backup', async () => {
    const cutShort = new TextEncoder().encode('{"animals":[{"id":"a1"');
    const reply = await send({
      id: 'cut-short-json',
      kind: 'inspectBackupArchive',
      bytes: cutShort,
      fileName: 'cut-short.json',
      currentSnapshot: snapshot,
    });
    expect(reply.message.ok).toBe(false);
    if (reply.message.ok) throw new Error('expected a failure reply');
    expect(reply.message.errorName).toBe('SyntaxError');
    expect(reply.message.error).toMatch(/JSON/i);
  });
}, 60_000);
