/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: CI Honesty: Pages Deploy Guard & Dependency Audit Trigger Fix.
 * PART 2 — FOR AI / DEVELOPERS: IMP-085, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-085.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_085: ImprovementEntry = {
  id: 'IMP-085',
  title: 'CI Honesty: Pages Deploy Guard & Dependency Audit Trigger Fix',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  files: ['.github/workflows/deploy-pages.yml', '.github/workflows/security-audit.yml', 'IMPROVEMENTS.md'],
  invariants: [
    {
      filePath: '.github/workflows/deploy-pages.yml',
      requiredSubstrings: [
        'oven-sh/setup-bun',
        'bun run build --base=',
        'dist/robots.txt',
        'dist/sitemap.xml',
        'build_type',
        'needs.guard.outputs.deploy',
      ],
    },
    {
      filePath: '.github/workflows/security-audit.yml',
      requiredSubstrings: ['package-lock.json', 'android-wrapper/app/build.gradle.kts'],
      forbiddenSubstrings: ['bun.lock'],
    },
  ],
};
