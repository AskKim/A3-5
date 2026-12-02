/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Sweep Hardening: Quota Tests, Import A11y, No Blanket Host Allow.
 * PART 2 — FOR AI / DEVELOPERS: IMP-104, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-104.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_104: ImprovementEntry = {
  id: 'IMP-104',
  title: 'Sweep Hardening: Quota Tests, Import A11y, No Blanket Host Allow',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  files: [
    'src/hooks/__tests__/animalsCrud.test.ts',
    'src/hooks/__tests__/opfsArchiveOffload.test.ts',
    'src/components/WipedStorageRecoveryModal.tsx',
    'vite.config.ts',
  ],
  invariants: [
    {
      filePath: 'vite.config.ts',
      requiredSubstrings: ['__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS'],
      forbiddenSubstrings: ['allowedHosts: true'],
      rationale:
        'A blanket host allow lets any hostname reach the dev server; the env allowlist is the supported way to admit a preview origin.',
    },
    {
      filePath: 'src/components/WipedStorageRecoveryModal.tsx',
      requiredSubstrings: ['aria-label="Choose a backup file to recover from"'],
      rationale:
        'The input is visually hidden, so the label is the only thing that names it for assistive tech.',
    },
    {
      filePath: 'src/hooks/__tests__/animalsCrud.test.ts',
      requiredSubstrings: ['surfaces a quota failure instead of claiming the animal was saved'],
      rationale:
        'Storage-full is a normal state on a phone; the save path must report it rather than toast success over a failed write.',
    },
  ],
};
