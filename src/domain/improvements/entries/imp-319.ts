/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Settings version line, moved out of the frozen part file it had been
 * appended to, because the entries gate requires every per-file entry to sort after the parts.
 * PART 2 — FOR AI / DEVELOPERS: IMP-319. Registered through the generated `./index.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_319: ImprovementEntry = {
  id: 'IMP-319',
  title: 'Settings Says Which Build You Are Running',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/components/AdminBuildStamp.tsx',
    'src/components/SettingsAndSyncScreen.tsx',
    'vite.config.ts',
    'src/components/README.md',
    'src/components/__tests__/adminBuildStamp.render.test.tsx',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'vite.config.ts',
      requiredSubstrings: ['function buildManifestPlugin', "fileName: 'build.json'"],
      rationale:
        'The manifest emitter is the only source of the running build id; without it the stamp has nothing true to report.',
    },
    {
      filePath: 'src/components/AdminBuildStamp.tsx',
      requiredSubstrings: ['RUNNING_BUILD_ENTRY', 'build.json', "isAppRouteEnabled('admin')"],
      rationale:
        'The stamp reads the manifest at runtime and stays admin-gated, so an ordinary screen cannot turn a stale build into a user-visible claim.',
    },
    {
      filePath: 'src/components/SettingsAndSyncScreen.tsx',
      requiredSubstrings: ['<AdminBuildStamp />'],
      rationale:
        'Settings is where support asks a person what build they are on, so the stamp has to be reachable from there.',
    },
  ],
};
