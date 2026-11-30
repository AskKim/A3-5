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
  userIntent:
    'The owner could not tell a freshly opened build from the old copy a service worker or a stale preview was still serving, and asked for a small version entry at the very top of Settings that admits when the site is out of date.',
  summary:
    '`AdminBuildStamp` sits above the Settings header and belongs to the `admin` module, so hiding that module hides the stamp with the rest of the toolkit. It prints the app version, the running build reference and the build time, then compares `import.meta.url` — the entry chunk the page is actually executing — against `/build.json`, a file the new `buildManifestPlugin()` in `vite.config.ts` writes on every production build with the entry chunk it emitted. A different entry means the page is an old copy: the stamp says so and offers a Reload. `build.json` is outside the Workbox precache glob on purpose, so the answer cannot come from the installed worker cache and a stale page cannot claim to be current. With no manifest (dev server, or an offline copy that cannot ask) the stamp prints the version and makes no claim.',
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
  restorePlaybook: [
    'The running build is identified by the entry chunk file name, never by a value baked into the bundle: the same build must be able to tell itself apart from another build without a rebuild.',
    '`build.json` stays out of the precache glob. A cached answer would let the oldest copy on a device report itself as current, which is the one failure this entry exists to prevent.',
    'The stamp is an admin surface: gate it on `isAppRouteEnabled(\'admin\')` like every other operator view, and make no claim when the manifest is unreachable.',
  ],
};
