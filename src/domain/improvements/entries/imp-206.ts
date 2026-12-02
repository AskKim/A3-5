/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Pin the Native Bridge Wire Contract in One Executable Spec.
 * PART 2 — FOR AI / DEVELOPERS: IMP-206, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-206.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_206: ImprovementEntry = {
  id: 'IMP-206',
  title: 'Pin the Native Bridge Wire Contract in One Executable Spec',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'src/engine/bridge/__tests__/bridgeConformance.test.ts',
    'src/native/pedigreeBridge.test.ts',
    'scripts/verify-android.ts',
    'apple-wrapper/BRIDGE_CONTRACT.md',
    'ios-wrapper/BRIDGE_CONTRACT.md',
    'src/domain/improvements/registry-part-05.ts',
    'docs/plans/handoff-platform-depth.yaml',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/engine/bridge/__tests__/bridgeConformance.test.ts',
      requiredSubstrings: [
        'sends one correlated metadata frame and then the exact byte view',
        'falls back to an inline base64 frame on a pre-116 WebView',
        'resolves each concurrent request only with the reply that carries its own id',
        'skips a handler that throws',
      ],
      rationale:
        'These four cases are the contract: the two-frame export, the legacy fallback that keeps the same request id, id-based correlation when replies arrive out of order, and a broken back handler that cannot swallow the press. Deleting one would drop the proof while the suite still passed.',
    },
    {
      filePath: 'src/native/pedigreeBridge.test.ts',
      requiredSubstrings: [
        'accepts the asset origin and the opaque "null" origin for native frames',
        'falls back to the asset origin when the document origin is opaque',
      ],
      rationale:
        'The engine layer cannot name a domain, so the receiving-side origin rules live in the shell adapter suite; these two cases are the acceptance half that the old rejection-only test never proved.',
    },
    {
      filePath: 'scripts/verify-android.ts',
      requiredSubstrings: [
        'Bridge conformance spec pins the wire protocol and the origin guard',
        'BRIDGE_CONFORMANCE_SPEC',
      ],
      rationale:
        'The gate is what makes the pointers in both wrapper contracts real: without it the spec could be deleted and the documentation would keep claiming coverage it no longer has.',
    },
  ],
};
