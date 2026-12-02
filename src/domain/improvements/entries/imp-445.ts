/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Hiding a module now takes its panel out of the code, not just off the page. The
 * scanner is off, so its 60 KiB panel no longer rides inside the import hub's chunk.
 * PART 2 — FOR AI / DEVELOPERS: IMP-445, allocated from `claims/IMP-445.json` (claimToken below).
 *
 * `MODULE_BUILD_PAYLOADS` covers files and the screen plugin covers routes; a route-less module's panel
 * that a staying screen mounts directly had no channel at all, so `ocr-parser` kept `PedigreeOcrScannerPanel`
 * and its parser glue inside `ImportExportHubScreen`'s chunk (239 KiB measured). `MODULE_BUILD_STUBS`
 * names the module and its export, `resolveStubModule` resolves it to the extensionless path an import
 * specifier produces, and the existing `resolveId` redirect serves `() => null` in its place — so the
 * module leaves the graph and the hub chunk measured 179 KiB.
 *
 * `dist/hidden-omitted.json` gains a `stubs` array of the stubs actually applied, and
 * `verify:hidden-omission` fails when a recorded stub's module still has a chunk or is precached, when a
 * recorded stub is no longer declared, and when a stub chunk exists but is not trivial. A declared stub
 * that nothing imported warns instead of failing: its importer may itself be omitted.
 *
 * Registered through the generated `./index.ts`; do not move it into a `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_445: ImprovementEntry = {
  id: 'IMP-445',
  claimToken: '2c5484ee-b626-421e-9713-6b854c2e0a0f',
  title: 'Stub A Hidden Module’s Panel Out Of The Build',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  files: [
    'src/app/moduleHiderIds.ts',
    'scripts/hidden-omission-plan.ts',
    'scripts/vite-plugin-omit-hidden-screens.ts',
    'scripts/verify-hidden-omission.ts',
    'scripts/verify-hidden-builds.ts',
    'src/app/__tests__/hiddenOmissionPlan.test.ts',
    'src/app/adminModuleReference.ts',
    'src/domain/improvements/entries/imp-445.ts',
    'src/domain/improvements/prose/imp-445.ts',
    'src/domain/improvements/claims/IMP-445.json',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/app/moduleHiderIds.ts',
      requiredSubstrings: ['MODULE_BUILD_STUBS', "'ocr-parser': ["],
      rationale:
        'The stub row is the whole code channel for a route-less module: dropping it silently restores the 60 KiB panel in the hub chunk while the module still reads as hidden.',
    },
  ],
};
