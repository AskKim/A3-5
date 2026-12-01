/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A reload now puts you back on the screen you were on, without leaving share
 * link parameters in the address bar.
 * PART 2 — FOR AI / DEVELOPERS: IMP-408 (click-through audit: refresh mid-workflow).
 */
import type { ImprovementEntry } from '../types';

export const IMP_408: ImprovementEntry = {
  id: 'IMP-408',
  claimToken: 'e17d824f-b3c5-4195-a306-c9f02ed01ad1',
  title: 'A Reload Returns To The Screen You Left',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  files: [
    'src/hooks/useLastRouteMemory.ts',
    'src/components/RouteHeading.tsx',
    'src/hooks/workspaceStore/useStartupHydration.ts',
    'src/hooks/__tests__/useLastRouteMemory.test.ts',
  ],
  invariants: [
    {
      filePath: 'src/hooks/useLastRouteMemory.ts',
      requiredSubstrings: ['resolveDeepLinkableRouteName', 'pedigree:lastRoute'],
      rationale:
        'The remembered value goes through the same allowlist as a deep link, so a stale or hand-edited key cannot route the shell to a screen this build does not ship.',
    },
    {
      filePath: 'src/hooks/workspaceStore/useStartupHydration.ts',
      requiredSubstrings: ['readRememberedRoute', 'deepTarget.hasDeepLink'],
      rationale:
        'Restoring must never outrank a link: a share target that names an animal decides the screen, and an emergency reset restores nothing.',
    },
  ],
};
