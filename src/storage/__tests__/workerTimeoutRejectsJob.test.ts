// @vitest-environment jsdom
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
  resetArchiveWorkerForTests,
} from '../offThreadWorkerClient';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';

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
    vi.unstubAllGlobals();
    resetArchiveWorkerForTests();
  });

  it('rejects the timed-out job with the timeout reason instead of leaving it pending', async () => {
    const pending = buildCompleteBackupZipOffThread(buildFullPredefinedSampleSnapshot());
    const settled = expect(pending).rejects.toThrow(
      /Archive operation timed out in background worker/
    );
    await vi.advanceTimersByTimeAsync(90_001);
    await settled;
  });

  it('rejects every job in flight when one of them times out', async () => {
    const first = buildCompleteBackupZipOffThread(buildFullPredefinedSampleSnapshot());
    const second = buildCompleteBackupZipOffThread(buildFullPredefinedSampleSnapshot());
    const both = Promise.allSettled([first, second]);
    await vi.advanceTimersByTimeAsync(90_001);
    const results = await both;
    expect(results.map((r) => r.status)).toEqual(['rejected', 'rejected']);
  });
});
