/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The hidden-payload audit knew which bytes ship; it now also knows which
 * upstream package and version they came from, and refuses a record where the two disagree.
 * PART 2 — FOR AI / DEVELOPERS: IMP-580, provenance for the vendored payloads under `public/ocr/`.
 *
 * A SHA-256 proves which bytes ship, which is why the manifest was worth having. It cannot say that
 * `worker.min.js` is the tesseract.js 7 worker rather than the 6 one: both are real files with valid
 * hashes, and these files never enter `package-lock.json`. `PAYLOAD_UPSTREAM` is the hand-kept table
 * of npm package and exact version per vendored path; `payloads:write` refuses a file with no row,
 * and `verify:module-hidability` fails a missing row, a manifest whose recorded package/version
 * disagrees with the table, a table row no declared payload covers, and a file whose line in
 * `THIRD_PARTY_NOTICES.md` does not state the same package and version. The knowledge base renders
 * the upstream beside the hash.
 */
import type { ImprovementEntry } from '../types';

export const IMP_580: ImprovementEntry = {
  id: 'IMP-580',
  claimToken: 'd1541670-ef14-4196-bdab-df1552cb360f',
  title: 'The Hidden Payload Audit Records Each File’s Upstream',
  category: 'ci-tooling',
  topic: 'gate-chain',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'scripts/hidden-payload-manifest.ts',
    'scripts/hidden-payload-manifest.json',
    'scripts/verify-module-hidability.ts',
    'src/app/__tests__/hiddenPayloadManifest.test.ts',
    'scripts/knowledge-base.ts',
    'THIRD_PARTY_NOTICES.md',
    'KNOWLEDGE_BASE.md',
    'src/domain/improvements/entries/imp-580.ts',
    'src/domain/improvements/prose/imp-580.ts',
    'src/domain/improvements/claims/IMP-580.json',
  ],
  invariants: [
    {
      filePath: 'scripts/hidden-payload-manifest.ts',
      requiredSubstrings: [
        'export const PAYLOAD_UPSTREAM',
        'export function auditProvenanceNotices',
        'export function auditManifest',
        'export function buildManifest',
      ],
    },
    {
      filePath: 'scripts/verify-module-hidability.ts',
      requiredSubstrings: ['auditProvenanceNotices(ROOT)'],
    },
    {
      filePath: 'THIRD_PARTY_NOTICES.md',
      requiredSubstrings: ['tesseract.js-core 7.0.0'],
    },
    {
      filePath: 'scripts/knowledge-base.ts',
      requiredSubstrings: ['${entry.package} ${entry.version}'],
    },
  ],
};
