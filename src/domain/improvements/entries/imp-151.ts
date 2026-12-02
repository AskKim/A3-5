/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Route the Crash Surfaces Through an Injectable Diagnostics Port.
 * PART 2 — FOR AI / DEVELOPERS: IMP-151, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-151.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_151: ImprovementEntry = {
  id: 'IMP-151',
  title: 'Route the Crash Surfaces Through an Injectable Diagnostics Port',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'src/app/ports/diagnostics.ts',
    'src/components/CrashErrorBoundary.tsx',
    'src/components/DevelopmentErrorBoundary.tsx',
    'src/components/AsyncErrorToastHost.tsx',
    'src/components/__tests__/diagnosticsPort.render.test.tsx',
    'scripts/ui-storage-coupling-budget.json',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
    'MODULES.md',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'src/components/AsyncErrorToastHost.tsx',
      requiredSubstrings: ['getDiagnosticsPort'],
      rationale:
        'The toast host must keep reading notices through the port; a direct crashLogger import would restore the UI→storage edge and bypass the injectable.',
    },
    {
      filePath: 'src/components/CrashErrorBoundary.tsx',
      requiredSubstrings: ['getDiagnosticsPort'],
      rationale:
        'A class error boundary cannot use a React context, so its diagnostics must go through the module-level port that tests can replace.',
    },
  ],
};
