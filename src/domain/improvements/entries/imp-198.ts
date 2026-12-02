/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Stop Pinning The Dev Port, And Make hmr:false Actually Remove The HMR Client.
 * PART 2 — FOR AI / DEVELOPERS: IMP-198, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-198.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_198: ImprovementEntry = {
  id: 'IMP-198',
  title: 'Stop Pinning The Dev Port, And Make hmr:false Actually Remove The HMR Client',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'package.json',
    'vite.config.ts',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
    'PROMPT_CHANGES.md',
  ],
  invariants: [
    {
      filePath: 'package.json',
      requiredSubstrings: ['"dev": "vite"'],
      rationale:
        'The pinned port flag was the lock: it outranks `vite.config.ts`, so changing the port meant editing the script. Keeping the script bare is what makes the config authoritative.',
    },
    {
      filePath: 'vite.config.ts',
      requiredSubstrings: ['process.env.PORT', "name: 'strip-vite-hmr-client'"],
      rationale:
        'The env-driven port is the reusability half; the strip plugin is the only place `hmr: false` can be enforced on the page, since Vite injects the client regardless of that flag.',
    },
  ],
};
