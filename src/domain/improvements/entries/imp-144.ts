/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Diagnostics Panel Drops In-Flight Refreshes After Unmount.
 * PART 2 — FOR AI / DEVELOPERS: IMP-144, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-144.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_144: ImprovementEntry = {
  id: 'IMP-144',
  title: 'Diagnostics Panel Drops In-Flight Refreshes After Unmount',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'src/components/DiagnosticsAndSupportPanel.tsx',
    'src/components/__tests__/backupExportSurfaces.render.test.tsx',
    'src/domain/improvements/registry-part-05.ts',
    'src/domain/improvements/rationales.ts',
  ],
  invariants: [
    {
      filePath: 'src/components/DiagnosticsAndSupportPanel.tsx',
      requiredSubstrings: ['isMountedRef', 'if (!isMountedRef.current) return'],
      rationale:
        'The awaits in `refreshDiagnostics` can resolve after unmount; without this guard the update is dispatched into a document that no longer exists.',
    },
    {
      filePath: 'src/components/__tests__/backupExportSurfaces.render.test.tsx',
      requiredSubstrings: ['drops a diagnostics refresh that resolves after the panel unmounts', 'readEmergencyTraceSpy'],
      rationale:
        'That call sits inside the guarded tail of `refreshDiagnostics`, so a spy on it is the only signal React exposes: an update on an unmounted root is a silent no-op.',
    },
  ],
};
