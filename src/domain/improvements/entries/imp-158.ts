/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Lazy-Load the Home Species Screen Off the Boot Bundle.
 * PART 2 — FOR AI / DEVELOPERS: IMP-158, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-158.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_158: ImprovementEntry = {
  id: 'IMP-158',
  title: 'Lazy-Load the Home Species Screen Off the Boot Bundle',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'src/App.tsx',
    'src/domain/improvementRegistry.ts',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/routes/home.tsx',
      requiredSubstrings: ['HomeSpeciesScreen = lazyNamedRoute', "() => import('../HomeSpeciesScreen')"],
      forbiddenSubstrings: ["import { HomeSpeciesScreen } from '../HomeSpeciesScreen';"],
      rationale:
        'A static home import puts the largest remaining screen back in the entry chunk; the home route keeps its lazy declaration in its own module (moved out of the boot shell by IMP-410).',
    },
    {
      filePath: 'src/App.tsx',
      requiredSubstrings: ['RouteLoadingFallback label={ROUTE_LABELS.home}', 'ROUTE_VIEWS.home.render(routeContext)'],
      rationale:
        'The shell must keep the home mount and its own skeleton fallback; the screen itself belongs to src/components/routes/home.tsx, so a screen edit no longer re-pins the boot SHA.',
    },
    {
      filePath: 'src/domain/improvementRegistry.ts',
      requiredSubstrings: ["'src/App.tsx': '"],
      rationale:
        'The boot-entry lock only protects the shell while its checksum matches the file; a shell edit that forgets to regenerate this line fails the boot-lock test.',
    },
  ],
};
