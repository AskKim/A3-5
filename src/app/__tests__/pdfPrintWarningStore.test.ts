/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The one question a PDF download asks when characters cannot print. A
 * download waits for the answer, refuses to drop characters when no dialog is mounted, and a
 * second request cancels the first instead of stranding it.
 * PART 2 — FOR AI / DEVELOPERS: Exercises the real store `requestPdfPrintConfirmation`,
 * `resolvePdfPrintWarning`, subscribers and snapshots.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getPendingPdfPrintWarning,
  getPendingPdfPrintWarningSnapshot,
  requestPdfPrintConfirmation,
  resolvePdfPrintWarning,
  subscribePdfPrintWarning,
} from '../pdfPrintWarningStore';
import type { PdfPrintIssue } from '../../domain/pdfPrintability';

const issue: PdfPrintIssue = {
  field: 'Dam name',
  value: 'Zoë',
  characters: ['ë'],
  kind: 'unsupported',
};

afterEach(() => {
  resolvePdfPrintWarning(false);
});

describe('pdfPrintWarningStore', () => {
  it('answers yes with no issues and no when no dialog is listening', async () => {
    await expect(requestPdfPrintConfirmation([])).resolves.toBe(true);
    await expect(requestPdfPrintConfirmation([issue])).resolves.toBe(false);
    expect(getPendingPdfPrintWarning()).toBeNull();
  });

  it('notifies a listener, cancels an older pending request and resolves with the answer', async () => {
    const listener = vi.fn();
    const unsubscribe = subscribePdfPrintWarning(listener);

    const first = requestPdfPrintConfirmation([issue]);
    expect(getPendingPdfPrintWarning()).toEqual({ issues: [issue] });
    expect(getPendingPdfPrintWarningSnapshot()).toEqual({ issues: [issue] });
    expect(listener).toHaveBeenCalledTimes(1);

    const second = requestPdfPrintConfirmation([{ ...issue, field: 'Sire name' }]);
    await expect(first).resolves.toBe(false);
    expect(listener).toHaveBeenCalledTimes(2);

    resolvePdfPrintWarning(true);
    await expect(second).resolves.toBe(true);
    expect(getPendingPdfPrintWarning()).toBeNull();
    expect(listener).toHaveBeenCalledTimes(3);

    unsubscribe();
    await expect(requestPdfPrintConfirmation([issue])).resolves.toBe(false);
  });
});
