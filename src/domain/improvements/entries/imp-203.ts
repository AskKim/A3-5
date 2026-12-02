/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Park the App Lock and the Installed-App Ingress Proof in Their Own Device Handoff.
 * PART 2 — FOR AI / DEVELOPERS: IMP-203, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-203.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_203: ImprovementEntry = {
  id: 'IMP-203',
  title: 'Park the App Lock and the Installed-App Ingress Proof in Their Own Device Handoff',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: ['docs/plans/handoff-platform-device-verification.yaml'],
  invariants: [
    {
      filePath: 'scripts/verify-android.ts',
      requiredSubstrings: ["'android.permission.INTERNET'", "'android.permission.POST_NOTIFICATIONS'"],
      rationale:
        'The permission footprint is a literal allowlist, so the parked lock can only add USE_BIOMETRIC by editing this list deliberately — a manifest permission added without that edit fails the gate instead of shipping silently.',
    },
  ],
};
