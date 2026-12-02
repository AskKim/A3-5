/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Every sheet in the app now makes room for the phone keyboard and for the
 * notch, not just the three that happened to carry the classes, and the phone's top bar follows the
 * theme chosen in the app.
 * PART 2 — FOR AI / DEVELOPERS: IMP-490, the execution of the eight findings the 2026-12-02 mobile
 * and PWA audit reported. Allocated from `claims/IMP-490.json` (claimToken below). Registered
 * through the generated `./index.ts`; do not move this entry into a `registry-0N.ts` part file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_490: ImprovementEntry = {
  id: 'IMP-490',
  claimToken: 'a47adc54-e42d-4941-bc58-45102800a163',
  title: 'Every Sheet Clears The Keyboard And The Notch, Not Just Three',
  category: 'stability-pwa',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/index.css',
    'src/hooks/useKeyboardInset.ts',
    'src/hooks/workspaceStore/useWorkspaceShellEffects.ts',
    'src/storage/themeColorSync.ts',
    'src/storage/pwaUpdateManager.ts',
    'src/storage/__tests__/themeColorSync.test.ts',
    'src/storage/__tests__/pwaUpdateManager.test.ts',
    'index.html',
    'public/splash',
    'src/domain/improvements/claims/IMP-490.json',
    'src/domain/improvements/entries/imp-490.ts',
    'src/domain/improvements/prose/imp-490.ts',
  ],
  invariants: [
    {
      filePath: 'src/index.css',
      requiredSubstrings: [
        '.kb-overlay {',
        'min(var(--kb-inset, 0px), 45dvh)',
        "html[data-kb-open='true'] .kb-overlay",
        'min-height: 44px;',
        'scroll-padding-top: calc(3.5rem + env(safe-area-inset-top, 0px));',
      ],
    },
    {
      filePath: 'src/hooks/useKeyboardInset.ts',
      requiredSubstrings: ["root.dataset.kbOpen = 'true'", 'delete root.dataset.kbOpen'],
    },
    {
      filePath: 'src/storage/pwaUpdateManager.ts',
      requiredSubstrings: ['UPDATE_NOTICE_REARM_MS', 'export function rearmDismissedUpdateNotice'],
    },
    {
      filePath: 'src/storage/themeColorSync.ts',
      requiredSubstrings: ['export function syncThemeColorMeta', "light: '#f2e9da'"],
    },
    {
      filePath: 'index.html',
      requiredSubstrings: [
        '(orientation: landscape)',
        'media="(prefers-color-scheme: light)"',
        '1024x1366-2x.png',
      ],
    },
  ],
};
