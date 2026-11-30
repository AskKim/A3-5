/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Settings says which build is actually running, and admits when the page is a
 * stale copy that a service worker or an old preview is still serving.
 * PART 2 — FOR AI / DEVELOPERS: IMP-316. Registered through `./index.ts`; do not move it into a
 * `registry-part-0N.ts` file. A concurrent chat appended a second, different entry with this id to
 * `registry-part-05.ts`; this one kept its id and moved here so the frozen parts end below the
 * per-file range, and the other took the next free number.
 */
import type { ImprovementEntry } from '../types';

export const IMP_316: ImprovementEntry = {
  id: 'IMP-316',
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
    'src/domain/improvements/entries/imp-316.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'vite.config.ts',
      requiredSubstrings: ['function buildManifestPlugin', "fileName: 'build.json'"],
    },
    {
      filePath: 'src/components/AdminBuildStamp.tsx',
      requiredSubstrings: ['RUNNING_BUILD_ENTRY', 'build.json', "isAppRouteEnabled('admin')"],
    },
    {
      filePath: 'src/components/SettingsAndSyncScreen.tsx',
      requiredSubstrings: ['<AdminBuildStamp />'],
    },
  ],
  restorePlaybook: [
    'The running build is identified by the entry chunk file name, never by a value baked into the bundle: the same build must be able to tell itself apart from another build without a rebuild.',
    '`build.json` stays out of the precache glob. A cached answer would let the oldest copy on a device report itself as current, which is the one failure this entry exists to prevent.',
    'The stamp is an admin surface: gate it on `isAppRouteEnabled(\'admin\')` like every other operator view, and make no claim when the manifest is unreachable.',
  ],
};
