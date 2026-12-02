/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Open a Backup With the App: File Handlers, Share Target and Real Install Screenshots.
 * PART 2 — FOR AI / DEVELOPERS: IMP-199, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-199.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_199: ImprovementEntry = {
  id: 'IMP-199',
  title: 'Open a Backup With the App: File Handlers, Share Target and Real Install Screenshots',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'vite.config.ts',
    'src/sw.ts',
    'src/domain/shareTargetInbox.ts',
    'src/app/ports/incomingFile.tsx',
    'src/components/ImportExportHubScreen.tsx',
    'public/screenshots/app-wide.png',
    'public/screenshots/app-narrow.png',
    'MODULES.md',
  ],
  invariants: [
    {
      filePath: 'vite.config.ts',
      requiredSubstrings: ["strategies: 'injectManifest'", 'share_target:', 'file_handlers:'],
    },
    {
      filePath: 'src/sw.ts',
      requiredSubstrings: ['self.__WB_MANIFEST', 'handleSharedFiles'],
    },
  ],
};
