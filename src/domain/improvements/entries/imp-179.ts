/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Honour ?route= Deep Links and Ship Matching App Shortcuts.
 * PART 2 — FOR AI / DEVELOPERS: IMP-179, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-179.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_179: ImprovementEntry = {
  id: 'IMP-179',
  title: 'Honour ?route= Deep Links and Ship Matching App Shortcuts',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'src/domain/deepLinkRoutes.ts',
    'src/domain/__tests__/deepLinkRoutes.test.ts',
    'src/hooks/useWorkspaceStore.ts',
    'vite.config.ts',
    'android-wrapper/app/src/main/AndroidManifest.xml',
    'android-wrapper/app/src/main/res/xml/shortcuts.xml',
    'android-wrapper/app/src/main/res/values/strings.xml',
    'android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/MainActivity.kt',
    'docs/plans/handoff-platform-capabilities.yaml',
    'EXTRACTION_INVENTORY.md',
    'IMPROVEMENTS.md',
    'MODULES.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/deepLinkRoutes.ts',
      requiredSubstrings: ['DEEP_LINKABLE_ROUTE_NAMES', 'resolveDeepLinkableRouteName'],
    },
    {
      filePath: 'src/hooks/workspaceStore/useStartupHydration.ts',
      requiredSubstrings: ['resolveDeepLinkableRouteName'],
    },
    {
      filePath: 'android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/MainActivity.kt',
      requiredSubstrings: ['ACTION_OPEN_ROUTE', 'DEEP_LINKABLE_ROUTES'],
    },
  ],
};
