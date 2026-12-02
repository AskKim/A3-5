/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-515.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose, see `loadImprovementsProse()`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_520: ImprovementProse = {
  summary:
    'With the bridge diagnostics channel live, ten of its own failure arms had never executed: native, desktop and Android binary export; the cancelled-share AbortError arm; the blob download failure; native, desktop and Android print; the injected storage-bridge handler, the desktop storage bridge and the iOS postMessage post. Each now has a case that makes the host throw and asserts both halves of the contract — the returned `ok: false` (or the documented fallback) and the exact code recorded through `getDiagnosticEvents()` — so an arm that stops reporting fails the suite instead of quietly returning a worse result. The AbortError case asserts that a dismissed share records nothing: a user cancelling is not a fault.',
  userIntent:
    'A diagnostic channel is only as good as the arms feeding it. Making the ring readable without testing what writes to it would have turned an invisible channel into a verified-looking one.',
  restorePlaybook: [
    'Read the arm before writing the case: every code string here is the one the source records, not a guess.',
    'Assert both the result and the recorded code; a case that only checks `ok: false` passes when the arm stops reporting.',
    'Keep the cancelled-share case asserting that nothing is recorded — user cancellation is not a failure.',
    'This suite runs in the node environment; the download arm stubs `Blob` and `document` deliberately, and that is not a missing jsdom setup.',
  ],
};
