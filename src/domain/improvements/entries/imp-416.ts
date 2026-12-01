/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The paper & PDF scanner is switched off for this release. It was not ready,
 * so its launcher leaves the import hub until the parser has been proven on real cards.
 * PART 2 — FOR AI / DEVELOPERS: IMP-416, allocated from `claims/IMP-416.json` (claimToken below).
 *
 * `ocr-parser` is framework plumbing with no route of its own, so `MODULE_STATUS` is the whole
 * switch: `ImportExportHubScreen` derives `ocrScannerEnabled` from `isAppRouteEnabled`, and
 * `planHiddenOmission` skips a route-less id because its code is shared with screens that stay, so
 * its source stays in the bundle; the payload it owns alone does not — `MODULE_BUILD_PAYLOADS`
 * declares `ocr`, and `vite-plugin-omit-hidden-payloads.ts` deletes `dist/ocr/` while it is hidden.
 *
 * Registered through the generated `./index.ts`; do not move it into a `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_416: ImprovementEntry = {
  id: 'IMP-416',
  claimToken: '44f0ce07-b51f-417b-98bd-5204dc96fbee',
  title: 'Hold The OCR Parser Out Of This Release',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-01',
  files: [
    'src/app/moduleHiderIds.ts',
    'src/domain/improvements/entries/imp-416.ts',
    'src/domain/improvements/prose/imp-416.ts',
    'src/domain/improvements/claims/IMP-416.json',
    'src/components/ImportExportHubScreen.tsx',
    'scripts/vite-plugin-omit-hidden-payloads.ts',
    'scripts/verify-hidden-omission.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/app/moduleHiderIds.ts',
      requiredSubstrings: ["'ocr-parser': 'hidden',"],
      rationale:
        'One word is the whole switch for a route-less module: flipping it back puts the scanner launcher in front of keepers again, and this release has no proof the parser reads real cards correctly.',
    },
  ],
};
