/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Alpha 3 Modularity Hardening: iOS Backing-Store Write Guard, True Utils Isolation, Zero-Cycle Gate, Core Typecheck & Wrapper Contracts.
 * PART 2 — FOR AI / DEVELOPERS: IMP-070, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02. The object and its `prose/imp-070.ts` are unchanged; `IMPROVEMENTS.md`
 * must render identically, and `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_070: ImprovementEntry = {
  id: 'IMP-070',
  title: 'Alpha 3 Modularity Hardening: iOS Backing-Store Write Guard, True Utils Isolation, Zero-Cycle Gate, Core Typecheck & Wrapper Contracts',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  files: [
    'src/storage/webSqliteAdapter.ts',
    'src/storage/__tests__/nativeBackingStore.test.ts',
    'src/app/PlatformBridgeContext.tsx',
    'src/utils/canvasUtils.ts',
    'src/utils/webPdfActions.ts',
    'src/utils/googleCalendarClient.ts',
    'src/utils/webFileActions.ts',
    'src/utils/es2018Shims.ts',
    'src/app/pedigreeAppWiring.ts',
    'src/domain/inputSanitization.ts',
    'src/domain/syncOutbox.ts',
    'src/engine/primitives/sanitization.ts',
    'src/engine/bridge/desktopBridgeAdapter.ts',
    'src/engine/bridge/platformBridge.ts',
    'src/engine/storage/browserStorageAdapters.ts',
    'src/engine/storage/sqliteWasmStorageAdapter.ts',
    'src/engine/storage/resilientStorageAdapter.ts',
    'src/storage/capturedIdeasStore.ts',
    'src/storage/photoHydration.ts',
    'src/engine/index.ts',
    'src/engine/codecs/index.ts',
    'src/engine/sync/index.ts',
    'tsconfig.engine.json',
    'package.json',
    'apple-wrapper/BRIDGE_CONTRACT.md',
    'apple-wrapper/WKWebViewSQLiteContract.md',
    'desktop-wrapper/BRIDGE_CONTRACT.md',
    'desktop-wrapper/INSTALLER_TARGETS.md',
    'src/domain/__tests__/modularLayerArchitecture.test.ts',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'src/storage/webSqliteAdapter.ts',
      requiredSubstrings: ['(!this.backingStore && !getSafeIndexedDb())'],
    },
    {
      filePath: 'src/utils/webFileActions.ts',
      requiredSubstrings: ['configureWebFileRuntime', 'WebFileRuntimeHooks'],
      forbiddenSubstrings: ['../storage/'],
    },
    {
      filePath: 'tsconfig.engine.json',
      requiredSubstrings: ['src/engine/index.ts', 'src/features/**/*.ts', 'src/utils/*.ts'],
    },
    {
      filePath: 'package.json',
      requiredSubstrings: ['"verify:engine": "tsc -p tsconfig.engine.json --noEmit"'],
    },
    {
      filePath: 'src/domain/__tests__/modularLayerArchitecture.test.ts',
      requiredSubstrings: ['enforces zero circular dependencies across core, features, app, utils, and storage'],
    },
  ],
};
