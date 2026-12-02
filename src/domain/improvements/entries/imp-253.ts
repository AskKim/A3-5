/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Register the native file ingress the shell already implements.
 * PART 2 — FOR AI / DEVELOPERS: IMP-253, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-253.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_253: ImprovementEntry = {
  id: 'IMP-253',
  title: 'Register the native file ingress the shell already implements',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'android-wrapper/app/src/main/AndroidManifest.xml',
    'scripts/verify-android.ts',
    'src/domain/improvements/registry-part-05.ts',
    'docs/plans/handoff-platform-device-verification.yaml',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'android-wrapper/app/src/main/AndroidManifest.xml',
      requiredSubstrings: [
        'android.intent.action.VIEW',
        'android.intent.action.SEND',
        'application/vnd.sqlite3',
      ],
    },
    {
      filePath: 'scripts/verify-android.ts',
      requiredSubstrings: ['Shell advertises the file ingress it implements'],
    },
  ],
};
