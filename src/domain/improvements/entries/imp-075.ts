/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Dependency Reduction, Deprecated API & Legacy Config Remediation.
 * PART 2 — FOR AI / DEVELOPERS: IMP-075, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02. The object and its `prose/imp-075.ts` are unchanged; `IMPROVEMENTS.md`
 * must render identically, and `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_075: ImprovementEntry = {
  id: 'IMP-075',
  title: 'Dependency Reduction, Deprecated API & Legacy Config Remediation',
  category: 'ci-tooling',
  source: 'session',
  release: 'alpha-3',
  files: [
    'package.json',
    'tsconfig.json',
    'vite.config.ts',
    'index.html',
    'src/engine/binaryEncoding.ts',
    'src/domain/__tests__/binaryEncoding.test.ts',
    'src/storage/storageProtection.ts',
    'src/components/PWAInstallButton.tsx',
    'src/components/ImportExportHubScreen.tsx',
  ],
  invariants: [
    {
      filePath: 'package.json',
      requiredSubstrings: ['"@types/sql.js"'],
      forbiddenSubstrings: ['"autoprefixer"'],
    },
    {
      filePath: 'tsconfig.json',
      requiredSubstrings: ['"target": "ES2018"', '"jsx": "react-jsx"'],
      forbiddenSubstrings: ['"experimentalDecorators"', '"allowJs"'],
    },
    {
      filePath: 'vite.config.ts',
      requiredSubstrings: ["import path from 'node:path';"],
    },
    {
      filePath: 'index.html',
      requiredSubstrings: ['<meta name="mobile-web-app-capable" content="yes" />'],
    },
    {
      filePath: 'src/engine/binaryEncoding.ts',
      requiredSubstrings: ['RFC 3629 UTF-8 fallback'],
      forbiddenSubstrings: ['unescape(', 'escape(raw)'],
    },
    {
      filePath: 'src/components/PWAInstallButton.tsx',
      requiredSubstrings: ['export function PWAInstallButton(', 'export function OfflineIndicator()'],
      forbiddenSubstrings: ['React.FC'],
    },
  ],
};
