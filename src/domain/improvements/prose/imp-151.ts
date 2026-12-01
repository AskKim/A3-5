/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-151, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_151: ImprovementProse = {
  summary: '`src/app/ports/diagnostics.ts` owns those storage edges as a `DiagnosticsPort` with a module-level injectable (`getDiagnosticsPort` / `setDiagnosticsPort` / `resetDiagnosticsPort`) rather than a React context, because error boundaries are class components whose catch path never sees a provider. The port re-exports the log, notice and paused-job types, and the three components now call it instead of the storage module. Two tests cover the swap/restore cycle and a rendered toast host that receives a notice list from the injected port and dismisses through it. The component→storage ledger drops from 49 to 44 edges across 20 files.',
  userIntent: 'The three surfaces that exist to survive a crash (`CrashErrorBoundary`, `DevelopmentErrorBoundary`, `AsyncErrorToastHost`) each imported the crash logger, the freeze coordinator or the off-thread bundle builder directly, so the recovery UI could not be rendered or exercised without the real offline log stores.',
  restorePlaybook: [
    'Add a capability to `DiagnosticsPort` with its storage binding in the port file, not by importing storage in the component.',
    'Swap the port only through `setDiagnosticsPort` and always `resetDiagnosticsPort()` in test cleanup, since the module-level port outlives a test file.',
    'After the edit check `npx tsx scripts/audit-layers.ts`; regenerate the ledger with `--write-ui-budget` only when the edge count fell.',
  ],
};
