/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: When a background job hangs, the button that started it has to stop spinning
 * and say the job timed out — not wait forever.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `src/storage/offThreadWorkerClient.ts` — the `setTimeout` inside `runInWorker` used to remove the
 * timed-out job from `pendingJobs` *before* `rejectAndResetWorker` ran, and that function is the only
 * place a pending job is rejected. The job's promise therefore never settled; every other in-flight
 * job was rejected, which is why only a single-job test shows it.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildCompleteBackupZipOffThread,
  isArchiveWorkerDisabled,
  resetArchiveWorkerForTests,
} from '../offThreadWorkerClient';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';

/** A worker that accepts work and never answers: the shape a wedged archive job has. */
class SilentWorker {
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  postMessage(): void {}
  terminate(): void {}
}

describe('background worker timeout settles the job it timed out', () => {
  beforeEach(() => {
    vi.stubGlobal('Worker', SilentWorker);
    resetArchiveWorkerForTests();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    resetArchiveWorkerForTests();
  });

  it('rejects the timed-out job with the timeout reason instead of leaving it pending', async () => {
    const pending = buildCompleteBackupZipOffThread(makeCompactSampleSnapshot());
    const settled = expect(pending).rejects.toThrow(
      /Archive operation timed out in background worker/
    );
    await vi.advanceTimersByTimeAsync(90_001);
    await settled;
  });

  it('rejects every job in flight when one of them times out', async () => {
    const first = buildCompleteBackupZipOffThread(makeCompactSampleSnapshot());
    const second = buildCompleteBackupZipOffThread(makeCompactSampleSnapshot());
    const both = Promise.allSettled([first, second]);
    await vi.advanceTimersByTimeAsync(90_001);
    const results = await both;
    expect(results.map((r) => r.status)).toEqual(['rejected', 'rejected']);
  });

  it('gives a job a new id after a module reload in the same millisecond', async () => {
    vi.useRealTimers();
    const workers: Array<{ sent: Array<{ id: string }> }> = [];
    class CapturingWorker {
      onmessage: ((event: { data: unknown }) => void) | null = null;
      onerror: ((event: { message?: string }) => void) | null = null;
      sent: Array<{ id: string }> = [];
      constructor() {
        workers.push(this);
      }
      postMessage(payload: { id: string }): void {
        this.sent.push(payload);
        this.onmessage?.({ data: { id: payload.id, ok: true, result: {} } });
      }
      terminate(): void {}
    }
    vi.stubGlobal('Worker', CapturingWorker);
    vi.spyOn(Date, 'now').mockReturnValue(1_700_000_000_000);
    let tick = 0;
    vi.stubGlobal('crypto', {
      getRandomValues: (bytes: Uint8Array) => {
        for (let i = 0; i < bytes.length; i += 1) {
          tick = (tick + 13) & 0xff;
          bytes[i] = tick;
        }
        return bytes;
      },
    });

    await buildCompleteBackupZipOffThread(makeCompactSampleSnapshot());
    resetArchiveWorkerForTests();
    const firstId = workers[0]?.sent[0]?.id;

    vi.resetModules();
    const reloaded = await import('../offThreadWorkerClient');
    await reloaded.buildCompleteBackupZipOffThread(makeCompactSampleSnapshot());
    const secondId = workers[1]?.sent[0]?.id;
    reloaded.resetArchiveWorkerForTests();

    expect(firstId).toMatch(/^job-/);
    expect(secondId).toMatch(/^job-/);
    expect(secondId).not.toBe(firstId);
  });

  it('rejects the jobs it holds when the worker is reset between sessions', async () => {
    const pending = buildCompleteBackupZipOffThread(makeCompactSampleSnapshot());
    const settled = expect(pending).rejects.toThrow(/Archive worker reset/);

    resetArchiveWorkerForTests();

    await settled;
  });

  it('disables the pool after three runtime errors and still exports on the main thread', async () => {
    vi.useRealTimers();
    const workers: CrashingWorker[] = [];
    class CrashingWorker {
      onmessage: ((event: MessageEvent) => void) | null = null;
      onerror: ((event: ErrorEvent) => void) | null = null;
      constructor() {
        workers.push(this);
      }
      postMessage(): void {}
      terminate(): void {}
      crash(): void {
        this.onerror?.({ message: 'worker blew up' } as ErrorEvent);
      }
    }
    vi.stubGlobal('Worker', CrashingWorker);
    resetArchiveWorkerForTests();

    const pending = buildCompleteBackupZipOffThread(makeCompactSampleSnapshot());
    pending.catch(() => undefined);
    const worker = workers[workers.length - 1];
    if (!worker) throw new Error('archive worker was not constructed');

    worker.crash();
    worker.crash();
    expect(isArchiveWorkerDisabled()).toBe(false);
    worker.crash();
    expect(isArchiveWorkerDisabled()).toBe(true);

    await expect(pending).rejects.toThrow(/worker blew up/);
    const summary = await buildCompleteBackupZipOffThread(makeCompactSampleSnapshot());
    expect(summary.bytes.byteLength).toBeGreaterThan(0);
  });
});
