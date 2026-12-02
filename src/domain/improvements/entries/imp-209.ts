/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Redact the Support Bundle Before It Leaves the Device.
 * PART 2 — FOR AI / DEVELOPERS: IMP-209, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-209.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_209: ImprovementEntry = {
  id: 'IMP-209',
  title: 'Redact the Support Bundle Before It Leaves the Device',
  category: 'backup-safety',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'src/domain/supportBundle.ts',
    'src/storage/__tests__/supportBundleRedaction.test.ts',
    'src/storage/__tests__/crashLoggerRetention.test.ts',
    'src/domain/improvements/registry-part-05.ts',
    'docs/plans/handoff-platform-depth.yaml',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/supportBundle.ts',
      requiredSubstrings: ['[email redacted]', '[path redacted]', '[secret redacted]'],
      rationale:
        'The three markers are the visible half of the contract; deleting a rule while the bundle still builds is the failure mode this pins.',
    },
    {
      filePath: 'src/storage/__tests__/crashLoggerRetention.test.ts',
      requiredSubstrings: ['kept under pressure', 'pedigree_emergency_trace_v1'],
      rationale:
        'The trim-to-one write and the session-trace fallback are the two memory-pressure paths a cleanup would most plausibly drop, because the friendly cap test still passes without them.',
    },
  ],
};
