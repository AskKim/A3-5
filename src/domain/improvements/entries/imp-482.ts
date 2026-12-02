/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Module Hider is now a contract every module has to satisfy: a hidden
 * module leaves the bundle, the crawl surface and the install manifest, and a module added later
 * cannot ship unhidable without failing a gate.
 * PART 2 — FOR AI / DEVELOPERS: IMP-482, allocated from `claims/IMP-482.json` (claimToken below).
 *
 * Four gaps closed in one handoff. (1) `MODULE_SHARED_CODE` is the fourth way a module's code can
 * leave, beside a route screen, `MODULE_BUILD_PAYLOADS` and `MODULE_BUILD_STUBS`, and
 * `verify:module-hidability` fails any registered id with none of them — so silence is not an answer
 * for a new module. (2) Prerender, the sitemap rewrite and `verify:indexability` read one
 * `visibleDeepLinkRoutes()` list, so a hidden route keeps no page, `<loc>` or nav link, and
 * `verify:hidden-omission` checks the crawl half. (3) The install manifest's shortcuts, file handler
 * and share target follow `isRouteVisibleWithHidden`. (4) `MODULE_BUILD_STUBS` rows take
 * `whenAllHidden` for a panel shared by a format family, and the lazy modals of a route-less module
 * are declared, so a dynamic import's chunk leaves the same way a static one does.
 *
 * Registered through the generated `./index.ts`; do not move it into a `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_482: ImprovementEntry = {
  id: 'IMP-482',
  claimToken: 'aba21f3f-dc35-4643-be3c-add791b03bc8',
  title: 'Make Every Module Hidability A Gate, Not A Habit',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  files: [
    'src/app/moduleHiderIds.ts',
    'src/app/moduleSharedCode.ts',
    'src/app/adminModuleReference.ts',
    'src/app/README.md',
    'src/app/__tests__/moduleHidability.test.ts',
    'src/app/__tests__/hiddenOmissionPlan.test.ts',
    'scripts/module-hidability.ts',
    'scripts/verify-module-hidability.ts',
    'scripts/hidden-omission-plan.ts',
    'scripts/prerender.ts',
    'scripts/siteIdentity.ts',
    'scripts/verify-hidden-omission.ts',
    'scripts/verify-hidden-builds.ts',
    'scripts/verify-indexability.ts',
    'vite.config.ts',
    'package.json',
    '.github/workflows/ci.yml',
    'AGENTS.md',
    'docs/agent/AGENT_READING_MAP.md',
    'scripts/README.md',
    'EXTRACTION_INVENTORY.md',
    'src/domain/improvements/entries/imp-482.ts',
    'src/domain/improvements/prose/imp-482.ts',
    'src/domain/improvements/claims/IMP-482.json',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'scripts/verify-module-hidability.ts',
      requiredSubstrings: ['moduleHidabilityGaps', 'resolveStubModule'],
      rationale:
        'The gate is what makes a new module declare a way out of the build; dropping the gaps call turns it into a stub-path linter.',
    },
    {
      filePath: 'scripts/prerender.ts',
      requiredSubstrings: ['visibleDeepLinkRoutes', 'pruneSitemapRoutes'],
      rationale:
        'The crawl surface follows the switch only while prerender reads the visible set and prunes the copied sitemap; a rebuild of both lists by hand is how a hidden screen keeps its page.',
    },
    {
      filePath: 'src/app/moduleSharedCode.ts',
      requiredSubstrings: ['MODULE_SHARED_CODE', 'keptBy'],
      rationale:
        'The shared-code register is the honest half of "why is this code still here?"; without `keptBy` the gate cannot prove the statement, and the entry becomes an excuse.',
    },
  ],
};
