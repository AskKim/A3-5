/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One Node.js Version: `.nvmrc` Feeds Every Workflow.
 * PART 2 — FOR AI / DEVELOPERS: IMP-235, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-235.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_235: ImprovementEntry = {
  id: 'IMP-235',
  title: 'One Node.js Version: `.nvmrc` Feeds Every Workflow',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    '.nvmrc',
    'package.json',
    '.github/workflows/ci.yml',
    '.github/workflows/preflight.yml',
    '.github/workflows/release.yml',
    '.github/workflows/build-android-apk.yml',
    '.github/workflows/security-audit.yml',
    '.github/workflows/reusable-build.yml',
    '.github/workflows/reusable-android-apk.yml',
    '.github/workflows/reusable-release.yml',
  ],
  invariants: [
    {
      filePath: '.nvmrc',
      requiredSubstrings: ['26'],
      forbiddenSubstrings: ['22'],
      rationale:
        'The single declaration of the Node.js major every workflow, editor and local shell resolves; it has to match the `@types/node` major the app compiles against.',
    },
    {
      filePath: '.github/workflows/ci.yml',
      requiredSubstrings: ['node-version-file: .nvmrc'],
      forbiddenSubstrings: ['node-version: "22"', "node-version: '22'"],
      rationale:
        'A literal here is how `22` kept reappearing: the version comes from `.nvmrc`, the one place the toolchain is declared.',
    },
    {
      filePath: '.github/workflows/preflight.yml',
      requiredSubstrings: ['node-version-file: .nvmrc'],
      forbiddenSubstrings: ['node-version: "22"', "node-version: '22'"],
      rationale:
        'A literal here is how `22` kept reappearing: the version comes from `.nvmrc`, the one place the toolchain is declared.',
    },
    {
      filePath: '.github/workflows/release.yml',
      requiredSubstrings: ['node-version-file: .nvmrc'],
      forbiddenSubstrings: ['node-version: "22"', "node-version: '22'"],
      rationale:
        'The release build must run on the same major the app is compiled and tested against, and that major lives in `.nvmrc`.',
    },
    {
      filePath: '.github/workflows/build-android-apk.yml',
      requiredSubstrings: ['node-version-file: .nvmrc'],
      forbiddenSubstrings: ['node-version: "22"', "node-version: '22'"],
      rationale:
        'The APK ships the bundle this job builds; a different Node major here is a different bundle from the one CI verified.',
    },
    {
      filePath: '.github/workflows/security-audit.yml',
      requiredSubstrings: ['node-version-file: .nvmrc'],
      forbiddenSubstrings: ['node-version: "22"', "node-version: '22'"],
      rationale:
        'A literal here is how `22` kept reappearing: the version comes from `.nvmrc`, the one place the toolchain is declared.',
    },
    {
      filePath: '.github/workflows/reusable-build.yml',
      requiredSubstrings: ['node-version-file:', 'default: ".nvmrc"'],
      forbiddenSubstrings: ['node-version:', 'default: "22"'],
      rationale:
        'Reusable workflows must take the file path, not a version string, or every caller inherits a pinned major it never chose.',
    },
    {
      filePath: '.github/workflows/reusable-android-apk.yml',
      requiredSubstrings: ['node-version-file:', 'default: ".nvmrc"'],
      forbiddenSubstrings: ['node-version:', 'default: "22"'],
      rationale:
        'Reusable workflows must take the file path, not a version string, or every caller inherits a pinned major it never chose.',
    },
    {
      filePath: '.github/workflows/reusable-release.yml',
      requiredSubstrings: ['node-version-file:', 'default: ".nvmrc"'],
      forbiddenSubstrings: ['node-version:', 'default: "22"'],
      rationale:
        'Reusable workflows must take the file path, not a version string, or every caller inherits a pinned major it never chose.',
    },
  ],
};
