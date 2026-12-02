/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-495, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_505: ImprovementProse = {
  summary:
    'The engine bridge recorded diagnostics into a private 50-entry ring and then nothing read them: `PlatformBridge` implemented `getDiagnostics()`, a name its own `IPlatformBridge` contract does not declare, while the interface asked for `getDiagnosticEvents?()` / `onDiagnostic?()`. The pedigree adapter forwarded `logDiagnostic` to the base bridge but served both reader names from the native WebView ring, and `DevelopmentScreen` reads only `getDiagnosticEvents?.()`, so every engine-side failure — a refused OPFS write, a dead IndexedDB open, a refused share or URL open — was written and forgotten. The class now builds each event once, notifies a listener set behind a throwing-listener guard, and exposes the interface names; the adapter merges both rings in timestamp order and unsubscribes both; `initializePedigreeRuntimeDefaults` subscribes once per initialization and forwards each event into `logDiagnosticEvent` with category `runtime`, which is what puts it in the crash ring, the diagnostics panel and the support bundle.',
  userIntent:
    'A diagnostic channel that only writes is worse than no channel: it looks like coverage. The audit found 105 reporting catches whose bodies the suite never executed, and the ones that report through this bridge could not be seen even when they did run — so fixing the channel first makes rows 2 and 3 observable rather than merely tested.',
  restorePlaybook: [
    'Keep the listener notification inside `logDiagnostic` and behind the try/catch: a listener that throws must not turn a recorded diagnostic into a thrown one, and must not stop the other listeners.',
    'Keep `@engine` free of `crashLogger` imports. The ring exists because the engine may not depend on the app layer; forwarding happens in `pedigreeAppWiring`, not in the bridge.',
    'Keep both rings in `getDiagnosticEvents`: the native shell records host behaviour and the engine records app behaviour, and a reader that sees one cannot tell a missing capability from a failed call.',
    'Keep one subscription per initialization (`bridgeDiagnosticsUnsubscribe?.()` before re-subscribing) so a second boot does not double-report every event.',
    'Do not rename `getDiagnostics()`. Tests and callers already use it; the interface names were added beside it.',
  ],
};
