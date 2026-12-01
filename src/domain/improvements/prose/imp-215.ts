/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-215, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_215: ImprovementProse = {
  summary: 'Adds diagnosticsAndSupportPanel.deep.render.test.tsx (20 renders) on a swapped diagnostics port, a mocked platform bridge and a controllable quota preflight. Covered: live log metrics and heap card, the log viewer with all/errors/memory filters, row expansion (details, stack, component stack) and collapse; verbose logging plus retention switches; the manual test log and the two-step clear; the emergency-trace banner and the native-wrapper diagnostics button; native container metadata including the old-WebView fallback and vault stats; TXT and JSON error-log downloads; recipient-email rejection before any bundle work; the hydrate-and-download bundle path with the mailto link; a shared and a cancelled share sheet; the tier-1 heavy-bundle caution with both “try anyway” and “drop photos”; the tight-quota caution with continue, drop-photos and cancel; a blocked quota and both bundle failure modes; copy-report plus its selectable-box fallback; photo footprint analysis with species breakdown, orphan pruning, oversized re-optimisation and the blocked-preflight path, and the full-res compaction confirm/cancel/execute flow; the health scan with locate-conflicts and auto-repair repairs list; DB reset success/failure and cache purge with a retained backup; the rebuild phrase gate (wrong phrase disabled, exact phrase runs, cancel); the lazily loaded improvements log with milestone filters, Markdown/JSON downloads and the clipboard fallback; and the visibleSections/collapsible props. DiagnosticsAndSupportPanel goes 27.9% to 92.4% statements (branches 80.1%, functions 86.5%, lines 92.7%); components rise to 55.01/47.96/45.10/56.55, so component floors move to 54/46/44/55. Totals 68.89/59.18/58.75/70.58 sit above the global floors. Not walked: the document-hidden skip in the 15-second refresh timer, the unavailable-native-metadata fallback, and the improvements module load failure catch.',
  userIntent: 'The diagnostics panel is where a breeder recovers from a wedged database, a full disk or a lost session, and where a support bundle copies private barn data off the device. Only the health scan and one unmount race were tested: a retention switch that stopped saving, a log filter that hid the crash, a support .ZIP that shipped without asking about the quota, or a rebuild that ran without the typed phrase would all have shipped unnoticed.',
  restorePlaybook: [
    'Swap the port with setDiagnosticsPort({...browserDiagnosticsPort, ...overrides}) and reset it in afterEach; the panel reads config, logs and summary through that single module-level port.',
    'Quota gates come from the mocked verifyStorageQuotaForDiagnosticAction, so one mutable state field (ok/confirm/blocked) drives the blocked, caution and clean paths without real storage.',
    'The heavy-bundle caution needs deviceCapability with tier 1 and a snapshot that has at least one animal photo, because it only asks when photos would be embedded.',
    'Unchecking the photo checkbox keeps the label mounted (it is inside the barn-data toggle), so assert .checked === false instead of the label disappearing.',
    'The improvements log is a dynamic import of the real registry; wait for the All (n) milestone button rather than a fixed tick after opening it.',
  ],
};
