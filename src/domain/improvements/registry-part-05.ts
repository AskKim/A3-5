/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The last and largest part of the list of fixes, holding the later entries.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Improvement registry entries IMP-069 … IMP-127 (59 entries).
 *
 * Split out of `improvementRegistry.ts` so the registry stays reviewable as it grows. The public
 * surface (`IMPROVEMENTS_REGISTRY`, invariant evaluation, markdown/JSON export) still lives in
 * `src/domain/improvementRegistry.ts` and is unchanged.
 */

import type { ImprovementEntry } from './types';

export const REGISTRY_PART_05: ImprovementEntry[] = [
  {
    id: 'IMP-069',
    title: 'Alpha 3 Modularity Remediation: Full Utils Decoupling, IPlatformBridge Context DI, iOS SQLite Backing Seam & Boundary Guardrails',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Close all remaining modularity gaps after Phase 1 DI rollout: decouple src/utils/*, remove all concrete pedigreeBridge imports from components/utils/storage, route iOS WKWebView SQLite persistence through NativeBridgeStorageAdapter, fix double back-handler registration, and harden automated layer tests.',
    summary:
      'Decouples `src/utils/lazyRoute.tsx` (`app_chunk_reload_ts`, `--ui-*` CSS aliases in `src/index.css`, injectable diagnostic hooks), `src/utils/webFileActions.ts` (`configureWebFileBridge`), `src/utils/webPdfActions.ts` -> `src/app/pedigreePdfActions.ts`, and `src/utils/googleCalendarClient.ts` -> `src/app/pedigreeCalendarClient.ts` so 100% of `src/utils/` is domain-free; adds `PlatformBridgeContext` (`usePlatformBridge()`) and extends `IPlatformBridge` with optional diagnostic/dev-panel/container hooks, migrating `PrintPreviewModal`, `HealthReferencePanel`, `SettingsAndSyncScreen`, `DiagnosticsAndSupportPanel`, `DevelopmentScreen`, and `storageProtection.ts` off concrete `pedigreeBridge`; fixes duplicate back-handler registration in `createPedigreeBridgePlatformAdapter`; adds an optional `backingStore?: IStorageAdapter` seam to `WebSqliteAdapter` wired via `createPedigreeDomainStorageAdapter` in `pedigreeAppWiring.ts` so iOS `WKWebView` routes SQLite persistence through `NativeBridgeStorageAdapter`; decouples `CrashErrorBoundary` from direct `WebSqliteAdapter` construction; and upgrades `modularLayerArchitecture.test.ts` with dynamic core/utils scanning, relative cross-feature import detection, and zero concrete `pedigreeBridge` enforcement.',
    files: [
      'src/index.css',
      'src/utils/lazyRoute.tsx',
      'src/utils/webFileActions.ts',
      'src/utils/webPdfActions.ts',
      'src/utils/googleCalendarClient.ts',
      'src/app/PlatformBridgeContext.tsx',
      'src/app/pedigreePdfActions.ts',
      'src/app/pedigreeCalendarClient.ts',
      'src/app/pedigreeAppWiring.ts',
      'src/engine/bridge/platformBridge.interface.ts',
      'src/native/pedigreeBridge.ts',
      'src/storage/storageProtection.ts',
      'src/storage/webSqliteAdapter.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/App.tsx',
      'src/components/CrashErrorBoundary.tsx',
      'src/components/HealthReferencePanel.tsx',
      'src/components/SettingsAndSyncScreen.tsx',
      'src/components/PrintPreviewModal.tsx',
      'src/components/DiagnosticsAndSupportPanel.tsx',
      'src/components/DevelopmentScreen.tsx',
      'src/domain/__tests__/modularLayerArchitecture.test.ts',
      'EXTRACTION_INVENTORY.md',
    ],
    invariants: [
      {
        filePath: 'src/app/PlatformBridgeContext.tsx',
        requiredSubstrings: ['PlatformBridgeProvider', 'usePlatformBridge'],
      },
      {
        filePath: 'src/utils/webFileActions.ts',
        requiredSubstrings: ['configureWebFileBridge', 'NativeExportBridge'],
        forbiddenSubstrings: ['pedigreeBridge'],
      },
      {
        filePath: 'src/app/pedigreeAppWiring.ts',
        requiredSubstrings: [
          'initializePedigreeRuntimeDefaults',
          'createPedigreeDomainStorageAdapter',
          'NativeBridgeStorageAdapter',
        ],
      },
      {
        filePath: 'src/storage/webSqliteAdapter.ts',
        requiredSubstrings: ['backingStore?: IStorageAdapter'],
      },
    ],
    restorePlaybook: [
      'Preserve `PlatformBridgeProvider` in `src/App.tsx` and `usePlatformBridge()` across UI components.',
      'Keep `configureLazyRouteDefaults`, `configureWebFileBridge`, and `configureStorageProtectionBridge` wired in `src/app/pedigreeAppWiring.ts`.',
      'Keep `backingStore?: IStorageAdapter` in `src/storage/webSqliteAdapter.ts` and `createPedigreeDomainStorageAdapter` in `src/app/pedigreeAppWiring.ts`.',
    ],
  },
  {
    id: 'IMP-070',
    title: 'Alpha 3 Modularity Hardening: iOS Backing-Store Write Guard, True Utils Isolation, Zero-Cycle Gate, Core Typecheck & Wrapper Contracts',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Review the completed Alpha 3 modularity rollout, fix missed runtime bugs and boundary leaks, eliminate circular dependencies, harden core storage/bridge adapters, and add an isolated core build profile.',
    summary:
      'Fixes a critical `WebSqliteAdapter` persistence bug where `persistToDiskLocked` and `findRecoveredBackupSnapshot` short-circuited on `!getSafeIndexedDb()` before checking `this.backingStore` (verified with an end-to-end no-IDB SQLite WASM round-trip test over `NativeBridgeStorageAdapter`); syncs injected bridges in `PlatformBridgeProvider`; decouples `src/utils/webFileActions.ts`, `src/utils/googleCalendarClient.ts`, and `src/utils/webPdfActions.ts` (`src/utils/canvasUtils.ts`) from all `src/storage/*` imports and breaks all 3 circular dependencies (`opfsStorage <-> localSyncChannels <-> webFileActions`, `inputSanitization <-> syncOutbox <-> showResults`); adds forbidden-import checks for `src/utils/*` and a DFS zero-cycle test in `modularLayerArchitecture.test.ts`; wires Electron `onBackPressed` in `PlatformBridge`, adds `VersionError`/`QuotaExceededError` hooks to `IndexedDbStorageAdapter`, adds `wasmUrl` to `SqliteWasmStorageAdapter`, and adds SHA-256 + FNV-1a verification to `PortableStorageBundle`; adds `configureCapturedIdeasBackingStore` for iOS anti-eviction; adds modular `core` barrels (`src/engine/index.ts`, `src/engine/codecs/index.ts`, `src/engine/sync/index.ts`) and `tsconfig.engine.json` (`npm run verify:engine`), fixing an ES2019 `.trimStart()` leak in `sanitization.ts`; removes remaining `as any` casts in tests and temporary root plan files; and completes `apple-wrapper/` and `desktop-wrapper/` bridge/storage/installer contracts.',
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
    restorePlaybook: [
      'Keep `(!this.backingStore && !getSafeIndexedDb())` guards in `src/storage/webSqliteAdapter.ts` and preserve `src/storage/__tests__/nativeBackingStore.test.ts`.',
      'Keep `configureWebFileRuntime`, `configureGoogleCalendarClient`, and `src/utils/canvasUtils.ts` decoupled from `src/storage/*` and wired in `src/app/pedigreeAppWiring.ts`.',
      'Keep `tsconfig.engine.json`, `npm run verify:engine`, and the zero-cycle test in `src/domain/__tests__/modularLayerArchitecture.test.ts`.',
    ],
  },
  {
    id: 'IMP-071',
    title: 'Engine Extraction Readiness: Core→Domain Rename, Engine Dependency Direction, Layer Audit Ratchet & Shared Text Encoders',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Review the modularity rollout, fix gaps after the `@core` → `@engine` migration, avoid the term "core" (reserved for the Core Pedigree brand), and add automated enforcement.',
    summary:
      'Moves `binaryEncoding` and `archiveAndCsvUtils` into `src/engine` (shims remain in `src/domain`); renames `src/core/` to `src/domain/` (`@domain`) with the `App.tsx` boot-lock checksum updated; adds `npm run verify:layers` (`scripts/audit-layers.ts`, shrinking-allowlist ratchet) in CI alongside `verify:engine`; globs `tsconfig.engine.json`; moves engine-only tests to `src/engine/__tests__`; and shares CSV/ICS encoders via `@engine/codecs/textFormats`.',
    files: [
      'src/engine/binaryEncoding.ts',
      'src/engine/codecs/archiveAndCsvUtils.ts',
      'src/engine/codecs/textFormats.ts',
      'scripts/audit-layers.ts',
      'scripts/layer-allowlist.json',
      'tsconfig.engine.json',
      'package.json',
      '.github/workflows/ci.yml',
      'EXTRACTION_INVENTORY.md',
    ],
    invariants: [
      {
        filePath: 'src/engine/index.ts',
        requiredSubstrings: ["'./binaryEncoding'", "'./codecs/archiveAndCsvUtils'"],
        forbiddenSubstrings: ['../domain/'],
      },
      {
        filePath: 'src/engine/codecs/textFormats.ts',
        requiredSubstrings: ['escapeCsvCell', 'escapeCsvCellWithLimit', 'escapeIcsText', 'formatIcsAlarmTrigger'],
      },
      {
        filePath: 'package.json',
        requiredSubstrings: ['"verify:layers": "tsx scripts/audit-layers.ts"'],
      },
      {
        filePath: '.github/workflows/ci.yml',
        requiredSubstrings: ['npm run verify:layers', 'npm run verify:engine'],
      },
    ],
    restorePlaybook: [
      'Keep implementations of `binaryEncoding`, `archiveAndCsvUtils` and `textFormats` under `src/engine/` with only re-export shims in `src/domain/`.',
      'Keep `scripts/audit-layers.ts` and `scripts/layer-allowlist.json` (entries may only be removed) and run them in CI.',
      'Use `@domain` / `src/domain/` for pedigree domain logic; never reintroduce "core" in layer names.',
    ],
  },
  {
    id: 'IMP-072',
    title: 'Isolated Engine Extraction Rehearsal Gate & Shared Text-Format Codec Tests',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Add an automated temp-directory extraction rehearsal proving @engine, @features, and src/utils compile standalone without domain/app/storage files, and add direct engine codec unit tests.',
    summary:
      'Adds `scripts/rehearse-engine-extraction.ts` (`npm run verify:extraction`) which copies `src/engine`, `src/features`, `src/utils`, `tsconfig.json`, and `tsconfig.engine.json` into an isolated temp directory and runs `tsc -p tsconfig.engine.json --noEmit` with zero `src/domain`, `src/app`, `src/storage`, `src/hooks`, or `src/components` files present; wires `verify:extraction` into `.github/workflows/ci.yml`; and adds `src/engine/__tests__/textFormats.test.ts` covering CSV cell escaping, `.map(escapeCsvCell)` safety, and RFC-5545 ICS formatting.',
    files: [
      'scripts/rehearse-engine-extraction.ts',
      'package.json',
      '.github/workflows/ci.yml',
      'src/engine/__tests__/textFormats.test.ts',
    ],
    invariants: [
      {
        filePath: 'package.json',
        requiredSubstrings: ['"verify:extraction": "tsx scripts/rehearse-engine-extraction.ts"'],
      },
      {
        filePath: '.github/workflows/ci.yml',
        requiredSubstrings: ['npm run verify:extraction'],
      },
      {
        filePath: 'scripts/rehearse-engine-extraction.ts',
        requiredSubstrings: ["'src/engine'", "'src/features'", "'src/utils'", "'tsconfig.engine.json'"],
      },
    ],
    restorePlaybook: [
      'Keep `scripts/rehearse-engine-extraction.ts` and `"verify:extraction"` in `package.json` and `.github/workflows/ci.yml`.',
      'Keep `src/engine/__tests__/textFormats.test.ts` testing `@engine/codecs/textFormats`.',
    ],
  },
  {
    id: 'IMP-073',
    title: 'Shared Canvas/OCR Decoding, SQLite Statement Cleanup & Workflow Modularity Gates',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Improve modularity and workflows, verify boot and loading, optimize memory management, and reduce token use.',
    summary:
      'Consolidates duplicated image-blob decoding, ObjectURL/bitmap teardown, and contrast-grayscale OCR canvas preprocessing into `src/utils/canvasUtils.ts` (`decodeBlobToCanvasSource`, `buildContrastGrayscaleCanvas`, `releaseCanvas`) across `pedigreeOcrScanner.ts`, `feedTagOcr.ts`, and `webImageOptimizer.ts`; wraps `queryObjectsFromDb` prepared-statement stepping in `try/finally { stmt.free(); }` in `src/storage/webSqliteAdapter.ts`; adds npm download caching, concurrency cancellation, and `verify:layers`/`verify:engine`/`verify:extraction` gates across `.github/workflows/ci.yml`, `deploy-pages.yml`, `build-android-apk.yml`, and `guardrails.yml`; and excludes `.vite`, `.idea`, `.vscode`, `import`, `upload`, and `.map` artifacts in `export_repo_to_md.yml`.',
    files: [
      'src/utils/canvasUtils.ts',
      'src/storage/pedigreeOcrScanner.ts',
      'src/storage/feedTagOcr.ts',
      'src/storage/webImageOptimizer.ts',
      'src/storage/webSqliteAdapter.ts',
      '.github/workflows/ci.yml',
      '.github/workflows/deploy-pages.yml',
      '.github/workflows/build-android-apk.yml',
      '.github/workflows/guardrails.yml',
      '.github/workflows/export_repo_to_md.yml',
    ],
    invariants: [
      {
        filePath: 'src/utils/canvasUtils.ts',
        requiredSubstrings: [
          'decodeBlobToCanvasSource',
          'buildContrastGrayscaleCanvas',
          'releaseCanvas',
        ],
      },
      {
        filePath: 'src/storage/webSqliteAdapter.ts',
        requiredSubstrings: ['try {', 'stmt.free();', '} finally {'],
      },
      {
        filePath: '.github/workflows/deploy-pages.yml',
        requiredSubstrings: ['bun run verify:layers', 'bun run verify:engine', 'bun run verify:extraction'],
      },
      {
        filePath: '.github/workflows/build-android-apk.yml',
        requiredSubstrings: ['npm run verify:layers', 'npm run verify:engine', 'npm run verify:extraction'],
      },
    ],
    restorePlaybook: [
      'Keep `decodeBlobToCanvasSource`, `buildContrastGrayscaleCanvas`, and `releaseCanvas` centralized in `src/utils/canvasUtils.ts` and imported by `pedigreeOcrScanner.ts`, `feedTagOcr.ts`, and `webImageOptimizer.ts`.',
      'Keep `try/finally { stmt.free(); }` in `queryObjectsFromDb` inside `src/storage/webSqliteAdapter.ts`.',
      'Keep `verify:layers`, `verify:engine`, and `verify:extraction` active in `ci.yml`, `deploy-pages.yml`, and `build-android-apk.yml`.',
    ],
  },
  {
    id: 'IMP-074',
    title: 'Settings UI/UX Modernization, Logical Subunits, Title Header & System Links',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Improve the UI/UX of the settings page by condensing logically related items into shared subunits in logical order, adding title text, and providing links to prompts, about, developer, and help pages.',
    summary:
      'Reorganizes `SettingsAndSyncScreen.tsx` into 8 clean, logically ordered subunits beneath a prominent page header and quick-jump navigation bar linking to Prompts (`onOpenPromptsDirectory`), About (`AboutModal.tsx`), Developer (`onOpenDevelopment`), and Help & Husbandry Guides (`onOpenHelpDocs`); groups Farm Identity, Species Setup, Measurement Units, Appearance Studio, Calendar Alarms, Storage & Image Compression, Backup & Installation, and System Resources; and coordinates return routing from `PromptsDirectoryScreen` in `src/App.tsx`.',
    files: [
      'src/components/SettingsAndSyncScreen.tsx',
      'src/components/AboutModal.tsx',
      'src/App.tsx',
    ],
    invariants: [
      {
        filePath: 'src/components/SettingsAndSyncScreen.tsx',
        requiredSubstrings: [
          'Settings &amp; Preferences',
          'onOpenAdmin',
          'handleOpenAboutTrigger',
          'AboutModal',
        ],
      },
      {
        filePath: 'src/components/AboutModal.tsx',
        requiredSubstrings: [
          'The Free Pedigree Project',
          '100% On-Device',
          'Zero Telemetry',
          'AGPL-3.0',
        ],
      },
      {
        filePath: 'src/App.tsx',
        requiredSubstrings: [
          'returnRouteFromPrompts',
          'onOpenAdmin',
        ],
      },
    ],
    restorePlaybook: [
      'Keep Settings header title, quick navigation links (Prompts, About, Developer, Help), and 8 modular subunits in `src/components/SettingsAndSyncScreen.tsx`.',
      'Keep `AboutModal.tsx` accessible modal showing offline guarantees and AGPL license.',
      'Keep `returnRouteFromPrompts` and `onOpenPromptsDirectory` wired in `src/App.tsx`.',
    ],
  },
  {
    id: 'IMP-075',
    title: 'Dependency Reduction, Deprecated API & Legacy Config Remediation',
    category: 'ci-tooling',
    source: 'session',
    release: 'alpha-3',
    userIntent:
      'Remove unused/deprecated dependencies, replace outdated runtime/API calls and legacy syntax, and clean up unsupported or obsolete configurations across the app without feature loss.',
    summary:
      'Removes unused `autoprefixer` (and its unused transitive PostCSS helpers) since Tailwind CSS v4 (`@tailwindcss/vite`) handles prefixing natively via Lightning CSS; moves `@types/sql.js` from `dependencies` to `devDependencies` (`^1.16.1`) with strict peer-dependency resolution verified; strips obsolete `experimentalDecorators`, `useDefineForClassFields`, and `allowJs` from `tsconfig.json`; uses `node:path` in `vite.config.ts`; adds standard `<meta name="mobile-web-app-capable" content="yes" />` alongside iOS meta tags in `index.html`; replaces deprecated Annex B `escape()`/`unescape()` fallbacks in `src/engine/binaryEncoding.ts` with pure RFC 3629 UTF-8 encode/decode loops (covered by `binaryEncoding.test.ts`); prefers `navigator.userAgentData?.platform` before `navigator.platform` in `src/storage/storageProtection.ts`; migrates `PWAInstallButton.tsx` off legacy `React.FC`; and updates `bg-gradient-to-br` to Tailwind v4 `bg-linear-to-br` in `ImportExportHubScreen.tsx`.',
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
    restorePlaybook: [
      'Keep `autoprefixer` removed from `package.json` and `@types/sql.js` in `devDependencies`.',
      'Keep `experimentalDecorators`, `useDefineForClassFields`, and `allowJs` out of `tsconfig.json`, and keep `node:path` in `vite.config.ts`.',
      'Keep `<meta name="mobile-web-app-capable" content="yes" />` in `index.html`.',
      'Preserve pure RFC 3629 UTF-8 fallback in `src/engine/binaryEncoding.ts` (no `escape`/`unescape`), `userAgentData?.platform` check in `src/storage/storageProtection.ts`, React 19 function components in `src/components/PWAInstallButton.tsx`, and `bg-linear-to-br` in `src/components/ImportExportHubScreen.tsx`.',
    ],
  },
  {
    id: 'IMP-076',
    title: 'Older-Browser Performance, Zero-Dep ES2018+ Shims & Graceful CSS/API Fallbacks',
    category: 'stability-pwa',
    source: 'session',
    release: 'alpha-3',
    userIntent:
      'Improve performance and runtime compatibility in older ES2018-era browsers while preserving memory management, strict modularity, and graceful degradation when APIs or CSS features are unavailable.',
    summary:
      'Extends zero-dependency `src/utils/es2018Shims.ts` with non-enumerable, frozen-host-safe shims for `queueMicrotask`, `Object.hasOwn`, `String.prototype.replaceAll`, `Array.prototype.at`, and `String.prototype.at` (covered in `es2018AndPwaUpdate.test.ts`); guards `AbortController` and timeout cleanup in `src/storage/weatherForecast.ts` so older browsers without `AbortController` degrade gracefully; adds `flex-basis` and `@supports not (height: 1dvh)` viewport fallbacks plus `html.pedigree-low-power` / `prefers-reduced-transparency` / `prefers-reduced-motion` GPU compositing reductions in `src/index.css` wired via `useDeviceCapability` with unmount cleanup in `src/storage/deviceCapabilityDetector.ts` (preserving boot-locked `src/App.tsx`); and adds `loading="lazy" decoding="async"` to list/gallery thumbnails in `HerdScreen.tsx`, `SpeciesDashboardScreen.tsx`, `FeedLedgerScreen.tsx`, and `AnimalPhotoGallery.tsx`.',
    files: [
      'src/utils/es2018Shims.ts',
      'src/storage/weatherForecast.ts',
      'src/storage/deviceCapabilityDetector.ts',
      'src/index.css',
      'src/components/HerdScreen.tsx',
      'src/components/SpeciesDashboardScreen.tsx',
      'src/components/FeedLedgerScreen.tsx',
      'src/components/AnimalPhotoGallery.tsx',
      'src/storage/__tests__/es2018AndPwaUpdate.test.ts',
    ],
    invariants: [
      {
        filePath: 'src/utils/es2018Shims.ts',
        requiredSubstrings: [
          'queueMicrotaskShim',
          'objectHasOwnShim',
          'stringReplaceAllShim',
          'arrayAtShim',
          'stringAtShim',
        ],
      },
      {
        filePath: 'src/storage/weatherForecast.ts',
        requiredSubstrings: [
          "typeof AbortController === 'function' ? new AbortController() : null",
          'if (timer !== null) clearTimeout(timer);',
        ],
      },
      {
        filePath: 'src/index.css',
        requiredSubstrings: [
          '@supports not (height: 1dvh)',
          'html.pedigree-low-power',
          'prefers-reduced-transparency: reduce',
          'prefers-reduced-motion: reduce',
        ],
      },
      {
        filePath: 'src/storage/deviceCapabilityDetector.ts',
        requiredSubstrings: [
          'isLegacyOrLowPowerDevice',
          "classList.toggle('pedigree-low-power'",
          "classList.remove('pedigree-low-power')",
        ],
      },
    ],
    restorePlaybook: [
      'Keep `queueMicrotask`, `Object.hasOwn`, `String.prototype.replaceAll`, `Array.prototype.at`, and `String.prototype.at` shims in `src/utils/es2018Shims.ts`.',
      'Keep guarded `AbortController` and `if (timer !== null) clearTimeout(timer)` in `src/storage/weatherForecast.ts`.',
      'Keep `@supports not (height: 1dvh)` and `html.pedigree-low-power` / reduced-motion rules in `src/index.css` and the cleanup `useEffect` in `src/storage/deviceCapabilityDetector.ts`.',
      'Keep `loading="lazy" decoding="async"` on list/gallery thumbnail `<img>` tags.',
    ],
  },
  {
    id: 'IMP-077',
    title: 'Settings Consolidation, Collapsible Subunits, Open All Control & Jump Navigation',
    category: 'workflow-polish',
    source: 'session',
    release: 'alpha-3',
    userIntent:
      'Merge overlapping items into unified units/subsections, simplify Settings navigation, make every subunit collapsible with all subunits collapsed by default except the top unit closest to the title, and add an Open All button near the title.',
    summary:
      'Consolidates duplicated Quick Launchers (Backup Hub, Health Library, Help Guides, Developer, About, Prompts) into a single unified bar inside the Top Unit of `SettingsAndSyncScreen.tsx`, merges `Species & Workspace Setup` with `Units, Currency & Pedigree Standards`, and merges `Backup, Sync & Installation` with `Keyboard Navigation Shortcuts`; adds a "Jump to Settings Section" navigation strip that auto-expands and scrolls to each subunit; makes all subunits (including the Top Overview subunit) collapsible via `subunitOpen` state (`top_overview: true` by default, all 6 configuration subunits `false` by default); and adds an `Open All` / `Collapse All` button directly beside the title.',
    files: ['src/components/SettingsAndSyncScreen.tsx'],
    invariants: [
      {
        filePath: 'src/components/SettingsAndSyncScreen.tsx',
        requiredSubstrings: [
          'createDefaultSubunitOpenMap',
          'handleToggleOpenAll',
          'Open All',
          'Collapse All',
          'jumpToSection',
          'Species, Workspace &amp; Pedigree Standards',
          'Backup, Sync, Install &amp; Shortcuts',
        ],
      },
    ],
    restorePlaybook: [
      'Keep `createDefaultSubunitOpenMap()` with `top_overview: true` and all 6 settings subunits `false` by default in `src/components/SettingsAndSyncScreen.tsx`.',
      'Keep `handleToggleOpenAll` (`Open All` / `Collapse All`) in the top header beside `Settings &amp; Preferences` and `jumpToSection` navigation inside the top overview panel.',
      'Keep consolidated `Species, Workspace &amp; Pedigree Standards` and `Backup, Sync, Install &amp; Shortcuts` subunits without duplicating top-bar launcher cards.',
    ],
  },
  {
    id: 'IMP-078',
    title: 'Multi-Platform & Multi-Model Agent Rules, NO PENDING WORK Notice & Preflight Tooling Repair',
    category: 'ci-tooling',
    source: 'session',
    release: 'alpha-3',
    userIntent:
      'Optimize repository rules, prompt workflows, and preflight tooling for broad compatibility across coding platforms and models, and change the no-pending notice to NO PENDING WORK.',
    summary:
      'Updates `GEMINI.md` Startup Check notice from `NO PENDING PLANS OR HANDOFFS` to `NO PENDING WORK` with explicit cross-model/read-only applicability; reconciles `AGENTS.md`, `ROADMAP.md`, and `prompts/master_system_prompt.md` around model-agnostic `BOOT_ENTRY_LOCK_CHECKSUMS`, full three-layer boundaries (`engine/`, `features/`, `domain/`, `app/`), and CLI fallbacks; expands `CLAUDE.md`, `.cursor/rules/project.mdc`, `.windsurfrules`, and `.github/copilot-instructions.md` with inline non-negotiable guardrails and adds `.clinerules`, `.roorules`, `.aider.conf.yml`, and path-scoped `.cursor/rules/*` + `.github/instructions/*` synced in `.github/structure.txt`; fixes stale `src/core/` and AI Studio-only references in `/prompts/`; repairs invalid JSON, stray characters, JS syntax errors, missing `preflight-run-context.mjs`, and `.github/workflows/preflight.yml` in `prompts/preflight/uni/`; and adds a unified `npm run verify` script plus `tsconfig.json` excludes.',
    files: [
      'GEMINI.md',
      'AGENTS.md',
      'ROADMAP.md',
      'prompts/master_system_prompt.md',
      'CLAUDE.md',
      '.cursor/rules/project.mdc',
      '.windsurfrules',
      '.github/copilot-instructions.md',
      '.clinerules',
      '.roorules',
      '.aider.conf.yml',
      '.github/structure.txt',
      'prompts/start_new_backlog_prompt.md',
      'prompts/resume_backlog_plan_prompt.md',
      'prompts/fix_error_log_prompt.md',
      'prompts/preflight/uni/preflight.config.json',
      'prompts/preflight/uni/handoff-state.schema.json',
      'prompts/preflight/uni/manifest/preflight.manifest.json',
      'prompts/preflight/uni/scripts/preflight-lint.mjs',
      'prompts/preflight/uni/scripts/preflight-log.mjs',
      'prompts/preflight/uni/scripts/gen-preflight.mjs',
      'prompts/preflight/uni/scripts/preflight-run-context.mjs',
      'prompts/preflight/uni/pf-launcher-uni.md',
      '.github/workflows/preflight.yml',
      'package.json',
      'tsconfig.json',
    ],
    invariants: [
      {
        filePath: 'GEMINI.md',
        requiredSubstrings: ['NO PENDING WORK', 'Startup Check: Incomplete Plan / Work Notice'],
        forbiddenSubstrings: ['NO PENDING PLANS OR HANDOFFS'],
      },
      {
        filePath: 'prompts/master_system_prompt.md',
        requiredSubstrings: ['NO PENDING WORK', 'engine/', 'npm run verify'],
      },
      {
        filePath: 'package.json',
        requiredSubstrings: ['"verify":', '"preflight:lint": "node prompts/preflight/uni/scripts/preflight-lint.mjs"'],
      },
      {
        filePath: 'prompts/start_new_backlog_prompt.md',
        requiredSubstrings: ['src/domain/improvementRegistry.ts'],
        forbiddenSubstrings: ['src/core/improvementRegistry.ts'],
      },
    ],
    restorePlaybook: [
      'Keep `NO PENDING WORK` in `GEMINI.md`, `AGENTS.md`, and `prompts/master_system_prompt.md`.',
      'Keep inline non-negotiable summaries and adapters across `CLAUDE.md`, `.cursor/rules/*`, `.windsurfrules`, `.github/copilot-instructions.md`, `.clinerules`, `.roorules`, and `.aider.conf.yml`.',
      'Keep valid JSON and zero-dependency `prompts/preflight/uni/scripts/*.mjs` plus `"verify"` in `package.json`.',
    ],
  },
  {
    id: 'IMP-079',
    title: 'Reusable Modularity Check & Reusability Check Prompts + Two-Pass Boundary & Utility Consolidation',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Provide project-agnostic reusable modularity and reusability evaluation/remediation prompts in /prompts/, improve both prompts, and apply two passes of modularity and reusability improvements across the codebase.',
    summary:
      'Adds reusable, protected `modularity-check.md` (`Modularity Check`) and `reusability-check.md` (`Reusability Check`), later relocated from `/prompts/` into `prompts/preflight/uni/run/` as `[REUSABLE]` preflight steps with mate readmes; expands `scripts/audit-layers.ts` to audit `hooks/` and `components/`, block `node:*` imports in browser source with comment/string-literal-safe import parsing, and verifies zero upward leaks by moving `PendingGoogleCalendarSync` from `CalendarIntegrationModals.tsx` to `src/domain/calendarExport.ts`; consolidates duplicated slugifiers, `escapeRegExp`, `escapeHtml`, `dataUrlToBinary`, and `fnv1a32Base36` onto `@engine/primitives/sanitization`, `@engine/binaryEncoding`, and `@engine/primitives/crypto`; exports `resetLazyRouteDefaults`, `resetWebFileConfiguration`, and `resetGoogleCalendarClientConfiguration` singleton reset hooks; and expands cycle/bridge test coverage in `modularLayerArchitecture.test.ts` with accurate `@engine/*` alias resolution.',
    files: [
      'prompts/preflight/uni/run/modularity-check.md',
      'prompts/preflight/uni/run/reusability-check.md',
      'src/domain/promptsCatalog.ts',
      'scripts/audit-layers.ts',
      'src/engine/primitives/sanitization.ts',
      'src/engine/primitives/crypto.ts',
      'src/domain/calendarExport.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/utils/webPdfActions.ts',
      'src/utils/lazyRoute.tsx',
      'src/utils/webFileActions.ts',
      'src/utils/googleCalendarClient.ts',
      'src/domain/__tests__/modularLayerArchitecture.test.ts',
    ],
    invariants: [
      {
        filePath: 'prompts/preflight/uni/run/modularity-check.md',
        requiredSubstrings: [
          '# Modularity Check',
          'Prompt Reusability:',
          'DO_NOT_REMOVE_WITHOUT_CONFIRMATION',
        ],
      },
      {
        filePath: 'prompts/preflight/uni/run/reusability-check.md',
        requiredSubstrings: [
          '# Reusability Check',
          'Prompt Reusability:',
          'DO_NOT_REMOVE_WITHOUT_CONFIRMATION',
        ],
      },
      {
        filePath: 'scripts/audit-layers.ts',
        requiredSubstrings: ['hooks:', 'components:', 'extractSpecifiers', 'withoutComments'],
      },
      {
        filePath: 'src/engine/primitives/crypto.ts',
        requiredSubstrings: ['export function fnv1a32Base36'],
      },
      {
        filePath: 'src/engine/primitives/sanitization.ts',
        requiredSubstrings: ['export function escapeRegExp', 'export function slugifySegment'],
      },
      {
        filePath: 'src/utils/lazyRoute.tsx',
        requiredSubstrings: ['export function resetLazyRouteDefaults'],
      },
      {
        filePath: 'src/utils/webFileActions.ts',
        requiredSubstrings: ['export function resetWebFileConfiguration'],
      },
      {
        filePath: 'src/utils/googleCalendarClient.ts',
        requiredSubstrings: ['export function resetGoogleCalendarClientConfiguration'],
      },
    ],
    restorePlaybook: [
      'Keep `prompts/preflight/uni/run/modularity-check.md` and `prompts/preflight/uni/run/reusability-check.md` wired as the `modularity-check` / `reusability-check` `[REUSABLE]` preflight steps in `prompts/preflight/uni/preflight.manifest.json` and `prompts/preflight/uni/pf-launcher-uni.md`; both left `src/domain/promptsCatalog.ts` when they moved under `prompts/preflight/uni/`.',
      'Keep `hooks/` and `components/` coverage plus comment/string-safe scanning in `scripts/audit-layers.ts` and keep `PendingGoogleCalendarSync` in `src/domain/calendarExport.ts`.',
      'Keep shared `escapeRegExp`, `slugifySegment`, `fnv1a32Base36`, and `dataUrlToBinary` reuse across domain and utils modules, plus `resetLazyRouteDefaults`, `resetWebFileConfiguration`, and `resetGoogleCalendarClientConfiguration`.',
    ],
  },
  {
    id: 'IMP-080',
    title: 'Dev Lucide ESM Resolution, Boot Graph Decoupling & Parallel SQLite Startup Hydration',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Diagnose and eliminate extreme dev/first-load latency and shrink the initial boot bundle and startup SQLite/IndexedDB waterfall.',
    summary:
      'Fixes `devLucideDirectImportPlugin()` in `vite.config.ts` to read `lucide-react/dist/esm/lucide-react.mjs` (instead of missing `.js`), eliminating a 2,100+ HTTP module waterfall during Vite dev startup; relocates `CURRENT_BACKUP_SCHEMA_VERSION`, `APP_SCHEMA_BUILD_TAG`, `buildEmptyFallbackSettings`, `buildEmptyShellSnapshot`, `isSampleTestingId`, species testing record counters, and `reconcileCarrierTraitLists` into `src/domain/models.ts` (with backwards-compatible facade re-exports in `backupVault.ts`, `sampleData.ts`, and `carrierGenetics.ts`); switches `journal.ts`, `judgeNotebook.ts`, `mileageTaxLog.ts`, `calendarExport.ts`, `icsBuilder.ts`, `capturedIdeasStore.ts`, `pwaUpdateManager.ts`, `upgradeGate.ts`, `archiveInspector.ts`, `backupStatus.ts`, `storageProtection.ts`, `opfsStorage.ts`, `pedigreeAppWiring.ts`, and `useBarnStore.ts` to lightweight `@engine/*`/`models` imports and dynamic `import(...)` on heavy feature paths (`backupVault`, `syncAndExports`, `binder`, `geneticsEngine`, `sampleData`, `pdfDocumentExtractor`); and parallelizes `initSqlJs(...)` WASM compilation with IndexedDB reads in `webSqliteAdapter.ts`.',
    files: [
      'vite.config.ts',
      'src/domain/models.ts',
      'src/domain/backupVault.ts',
      'src/domain/sampleData.ts',
      'src/domain/carrierGenetics.ts',
      'src/domain/calendarExport.ts',
      'src/domain/journal.ts',
      'src/domain/judgeNotebook.ts',
      'src/domain/mileageTaxLog.ts',
      'src/domain/backupStatus.ts',
      'src/domain/upgradeGate.ts',
      'src/domain/archiveInspector.ts',
      'src/features/ics-calendar/icsBuilder.ts',
      'src/storage/pwaUpdateManager.ts',
      'src/storage/capturedIdeasStore.ts',
      'src/storage/storageProtection.ts',
      'src/storage/opfsStorage.ts',
      'src/storage/webSqliteAdapter.ts',
      'src/app/pedigreeAppWiring.ts',
      'src/hooks/useWorkspaceStore.ts',
    ],
    invariants: [
      {
        filePath: 'vite.config.ts',
        requiredSubstrings: ['lucide-react.mjs'],
      },
      {
        filePath: 'src/domain/models.ts',
        requiredSubstrings: [
          'export const CURRENT_BACKUP_SCHEMA_VERSION',
          'export function isSampleTestingId',
          'export function reconcileCarrierTraitLists',
        ],
      },
      {
        filePath: 'src/storage/webSqliteAdapter.ts',
        requiredSubstrings: ['Promise.all([', "import('../domain/sampleData')"],
      },
      {
        filePath: 'src/storage/opfsStorage.ts',
        requiredSubstrings: ["import('../domain/backupVault')"],
      },
      {
        filePath: 'src/domain/journal.ts',
        requiredSubstrings: ['@engine/codecs/textFormats'],
      },
      {
        filePath: 'src/domain/calendarExport.ts',
        requiredSubstrings: ['@engine/primitives/crypto'],
      },
    ],
    restorePlaybook: [
      'Keep `lucide-react.mjs` fallback order inside `loadLucideIconMap()` in `vite.config.ts`.',
      'Keep lightweight schema/sample/carrier helpers in `src/domain/models.ts` and dynamic imports for heavy domain modules in `webSqliteAdapter.ts`, `opfsStorage.ts`, `pedigreeAppWiring.ts`, and `useBarnStore.ts`.',
      'Keep direct `@engine/*` subpath imports in `calendarExport.ts`, `journal.ts`, `judgeNotebook.ts`, `mileageTaxLog.ts`, and `icsBuilder.ts`.',
    ],
  },
  {
    id: 'IMP-081',
    title: 'Prompt Changelog Registry, Core Hygiene/PII Prompt & Split Module Catalog System',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Audit core files for content-specific names (preserving domain modules like useBarnStore.ts), track prompt changes with recovery invariants, add an optimized core-naming + PII audit prompt, and provide a live Core/Non-Content vs Content-Specific module listing system.',
    summary:
      'Confirms `src/hooks/useBarnStore.ts` is content-specific and verifies zero content-specific filenames across `src/engine/`, `src/features/`, and `src/utils/`; adds protected reusable `prompts/preflight/uni/run/core-hygiene.md` (registered in `src/domain/promptsCatalog.ts`) to audit & fix content-specific core names and human/contact PII; introduces `src/domain/promptRegistry.ts` + `PROMPT_CHANGES.md` + `scripts/verify-prompts.ts` (`npm run verify:prompts`) mirroring `improvementRegistry.ts` for `/prompts/*` recovery; and introduces `src/domain/moduleCatalog.ts` + `MODULES.md` + `scripts/list-modules.ts` (`npm run list:modules`, `npm run verify:modules`) wired into `npm run verify`.',
    files: [
      'prompts/preflight/uni/run/core-hygiene.md',
      'PROMPT_CHANGES.md',
      'MODULES.md',
      'package.json',
      'src/domain/promptsCatalog.ts',
      'src/domain/promptRegistry.ts',
      'src/domain/moduleCatalog.ts',
      'scripts/verify-prompts.ts',
      'scripts/list-modules.ts',
      'src/domain/__tests__/promptsCatalog.test.ts',
      'src/domain/__tests__/promptRegistry.test.ts',
      'src/domain/__tests__/moduleCatalog.test.ts',
    ],
    invariants: [
      {
        filePath: 'prompts/preflight/uni/run/core-hygiene.md',
        requiredSubstrings: [
          '<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->',
          '# Core Hygiene & PII Check',
          'Track B: Personal Identifiable Information (PII) & Human Contact Scan',
        ],
      },
      {
        filePath: 'src/domain/promptRegistry.ts',
        requiredSubstrings: [
          'export const PROMPT_CHANGES_REGISTRY',
          'export function evaluatePromptInvariants',
          'export function formatPromptChangelogMarkdown',
        ],
      },
      {
        filePath: 'src/domain/moduleCatalog.ts',
        requiredSubstrings: [
          'export function classifyModulePath',
          'export function buildModuleCatalog',
          'export function verifyNoContentNamesInReusableModules',
        ],
      },
      {
        filePath: 'package.json',
        requiredSubstrings: ['verify:prompts', 'list:modules', 'verify:modules'],
      },
    ],
    restorePlaybook: [
      'Keep `prompts/preflight/uni/run/core-hygiene.md` registered in `src/domain/promptsCatalog.ts` and tracked in `src/domain/promptRegistry.ts` (`PRM-008`).',
      'Keep `PROMPT_CHANGES.md` synced from `src/domain/promptRegistry.ts` and `MODULES.md` synced via `npx tsx scripts/list-modules.ts --write`.',
      'Keep `verify:prompts` and `verify:modules` chained into `npm run verify` in `package.json`.',
    ],
  },
  {
    id: 'IMP-082',
    title: 'Three-Phase Full-Sweep Routine, Catalog/Inventory Sync & Typed Memory Probe',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Define one comprehensive full-sweep verification routine and clear every issue it surfaced: stale MODULES.md, missing EXTRACTION_INVENTORY coverage for the split SQLite row mapper/writer modules, and untyped performance.memory access in useBarnStore.',
    summary:
      'Records the three-phase full-sweep contract in `AGENTS.md` (repo gates, Git/CI environment, live browser runtime checks ending in a report artifact); resynchronizes `MODULES.md` with `src/` via `scripts/list-modules.ts --write`; classifies `src/storage/sqliteRowMappers.ts` and `src/storage/sqliteRowWriters.ts` as `pedigree-domain` in `EXTRACTION_INVENTORY.md` so the 100% coverage invariant passes; replaces both `as any` casts in `useBarnStore.ts` with a typed Chromium `performance.memory` interface; and commits `package-lock.json` so installs resolve deterministically.',
    files: [
      'AGENTS.md',
      'MODULES.md',
      'EXTRACTION_INVENTORY.md',
      'src/hooks/useWorkspaceStore.ts',
      'package-lock.json',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'EXTRACTION_INVENTORY.md',
        requiredSubstrings: [
          '`src/storage/sqliteRowMappers.ts` — `pedigree-domain`',
          '`src/storage/sqliteRowWriters.ts` — `pedigree-domain`',
        ],
      },
      {
        filePath: 'MODULES.md',
        requiredSubstrings: ['sqliteRowMappers.ts', 'sqliteRowWriters.ts', 'useWorkspaceStore.ts'],
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['interface PerformanceMemory', 'memory?: PerformanceMemory'],
        forbiddenSubstrings: ['as any'],
      },
      {
        filePath: 'AGENTS.md',
        requiredSubstrings: [
          "### Phase 1 — The repo's own gates",
          '### Phase 2 — Repo & Git environment',
          '### Phase 3 — Agent environment',
          'Trigger: full sweep',
        ],
      },
    ],
    restorePlaybook: [
      'Regenerate `MODULES.md` with `npx tsx scripts/list-modules.ts --write` and re-run `npm run verify:modules`.',
      'Keep `src/storage/sqliteRowMappers.ts` and `src/storage/sqliteRowWriters.ts` classified as `pedigree-domain` in `EXTRACTION_INVENTORY.md`.',
      'Keep the typed `PerformanceMemory` interface in `src/hooks/useBarnStore.ts` instead of `as any`, and keep `package-lock.json` committed for deterministic installs.',
    ],
  },
  {
    id: 'IMP-083',
    title: 'Complete Gradle Wrapper, Static Android Gate & Remote APK Dispatch',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Fix the Android wrapper issues that do not require a multi-gigabyte SDK install, document what the full build needs, and make the GitHub APK build callable from a local agent.',
    summary:
      'Completes the half-installed Gradle wrapper (adds `gradlew`, `gradlew.bat` and `gradle-wrapper.jar` pinned to 8.13, matching CI), recreates the tracked `assets/www/.gitkeep` asset root, adds `android-wrapper/scripts/stage-web-assets.sh` plus `syncWebAssets`/`verifyWebAssets` Gradle tasks so a bare assemble fails fast instead of packaging an empty shell, adds `scripts/verify-android.ts` (`npm run verify:android`, 16 static checks: wrapper completeness, Gradle/CI pin agreement, four-way release version alignment, manifest security flags, SDK levels, staging guards, dependency policy and native bridge-name agreement) wired into `npm run verify`, adds `scripts/android-build-remote.mjs` to dispatch `.github/workflows/build-android-apk.yml` through the GitHub API with a dry-run and explicit token error, and documents the JDK 17 + Android SDK (~3-4 GB) requirement in `android-wrapper/README.md`.',
    files: [
      'android-wrapper/gradlew',
      'android-wrapper/gradlew.bat',
      'android-wrapper/gradle/wrapper/gradle-wrapper.jar',
      'android-wrapper/app/src/main/assets/www/.gitkeep',
      'android-wrapper/scripts/stage-web-assets.sh',
      'android-wrapper/app/build.gradle.kts',
      'android-wrapper/README.md',
      'scripts/verify-android.ts',
      'scripts/android-build-remote.mjs',
      'package.json',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'android-wrapper/gradle/wrapper/gradle-wrapper.properties',
        requiredSubstrings: ['gradle-8.13-bin.zip'],
      },
      {
        filePath: 'android-wrapper/app/build.gradle.kts',
        requiredSubstrings: ['tasks.register<Copy>("syncWebAssets")', 'verifyWebAssets', 'dependsOn("verifyWebAssets")'],
      },
      {
        filePath: 'scripts/verify-android.ts',
        requiredSubstrings: ['[verify:android] PASS', 'Gradle wrapper is complete', 'Release version is aligned across manifests'],
      },
      {
        filePath: 'package.json',
        requiredSubstrings: ['verify:android'],
      },
      {
        filePath: 'android-wrapper/README.md',
        requiredSubstrings: ['./gradlew', 'stage-web-assets.sh', 'JDK 17'],
      },
    ],
    restorePlaybook: [
      'Keep `gradlew`, `gradlew.bat` and `gradle/wrapper/gradle-wrapper.jar` committed and pinned to Gradle 8.13; regenerate with `gradle wrapper --gradle-version 8.13` if lost.',
      'Keep `npm run verify:android` chained into `npm run verify` and run it before touching `android-wrapper/`.',
      'Keep `assets/www/.gitkeep` tracked and stage assets with `android-wrapper/scripts/stage-web-assets.sh` or `./gradlew syncWebAssets`.',
    ],
  },
  {
    id: 'IMP-084',
    title: 'Preflight Workflow Validation Fix (Never-Starting CI Job)',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Find out why the preflight workflow had never passed and make it actually run, now that CI results are readable from the public API.',
    summary:
      'Preflight.yml had failed on all seven pushes since the repository first commit, producing zero jobs and no check-runs — GitHub rendering the workflow name as the file path, which is what it does for a definition it rejects. The `workflow_dispatch` `branch` input used `${{ github.ref_name }}` as its default, an expression GitHub does not evaluate in that position. The default is now empty and the step-level `github.event.inputs.branch || github.ref_name` fallback supplies the branch; the workflow runs all eight steps green for the first time. A forbidden-substring invariant prevents an expression default from returning.',
    files: ['.github/workflows/preflight.yml', 'IMPROVEMENTS.md'],
    invariants: [
      {
        filePath: '.github/workflows/preflight.yml',
        requiredSubstrings: [
          'name: Preflight CI',
          'workflow_dispatch',
          'npm run preflight:lint',
          'github.event.inputs.branch || github.ref_name',
        ],
        forbiddenSubstrings: ['default: "${{'],
      },
      {
        filePath: 'package.json',
        requiredSubstrings: ['preflight:lint', 'preflight'],
      },
    ],
    restorePlaybook: [
      'Keep the `branch` input default a literal empty string; resolve the branch with `${{ github.event.inputs.branch || github.ref_name }}` inside the step env instead.',
      'If the preflight run shows zero jobs and its name is the file path, the workflow definition was rejected — check `on.workflow_dispatch.inputs.*.default` first.',
    ],
  },
  {
    id: 'IMP-085',
    title: 'CI Honesty: Pages Deploy Guard & Dependency Audit Trigger Fix',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Stop a deploy workflow from reporting failures for conditions it cannot control, and make the dependency audit actually re-run when the npm lockfile changes.',
    summary:
      'deploy-pages.yml failed on every push because `actions/configure-pages` cannot configure a site that is served from a branch, or one that does not exist in this copy of the repository. A `guard` job now asks the Pages API (with the workflow token) for the site and its `build_type`: deployment proceeds only when Pages reports `workflow`; otherwise the run ends green with a step-summary notice naming the exact Settings change, and an unreadable response falls through to the real deploy rather than blocking it. Branch triggers, Bun tooling and the SEO artifact assertions are otherwise untouched (the trigger itself is now `workflow_dispatch` only, owner decision 2026-11-30). Separately, security-audit.yml watched `bun.lock`, a file this npm project does not have, so dependency changes never triggered the audit; it now watches `package-lock.json`.',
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
    restorePlaybook: [
      'Keep the `guard` job first and both `if: needs.guard.outputs.deploy == \'true\'` conditions on `build` and `deploy`; removing them restores the permanent red failure.',
      'Treat an unreadable Pages API response as "proceed", so a token-scope change can never silently stop real deployments.',
      'Never point the security audit at a lockfile the project does not ship.',
    ],
  },
  {
    id: 'IMP-086',
    title: 'Registry Maintainability: Five Part Modules & On-Demand Rationale Prose',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Make the improvement registry reviewable and stop shipping explanatory prose that only the markdown/JSON export ever reads.',
    summary:
      'Splits the 85 entries out of a 6,428-line improvementRegistry.ts into five part modules (IMP-001–017 through IMP-069–085) assembled by the unchanged public surface, with shared types in improvements/types.ts so parts never import the registry that owns them. The 484 invariant rationale strings move to improvements/rationales.ts keyed entryId#filePath#ordinal and are resolved by resolveEntryRationales only for markdown export, recovery JSON and verifier messages, which the diagnostics panel loads on demand. The registry chunk drops from 287 KB to 225 KB raw (76 KB to 58.5 KB gzipped) and IMPROVEMENTS.md regenerates byte-identically; a test asserts every invariant still resolves to non-empty prose.',
    files: [
      'src/domain/improvementRegistry.ts',
      'src/domain/improvements/types.ts',
      'src/domain/improvements/rationales.ts',
      'scripts/audit-layers.ts',
    ],
    invariants: [
      {
        filePath: 'src/domain/improvementRegistry.ts',
        requiredSubstrings: [
          'export const IMPROVEMENTS_REGISTRY',
          'resolveEntryRationales',
          'formatImprovementsMarkdown',
          'buildImprovementsRecoveryJson',
        ],
        rationale:
          'The registry must keep one public surface even though its entries are split across part modules and its prose lives elsewhere.',
      },
      {
        filePath: 'vite.config.ts',
        requiredSubstrings: ['improvement-registry', 'registry-part-'],
        rationale:
          'The facade and its entry parts must stay in one chunk; splitting them produced a circular chunk pair that threw "not iterable" when the improvements panel opened.',
      },
      {
        filePath: 'src/domain/improvements/types.ts',
        requiredSubstrings: ['ImprovementRationaleMap', 'rationale?: string'],
        rationale:
          'Shared types must stay available so part modules can be typed without importing the registry, and rationale must stay optional for entries that carry it inline.',
      },
    ],
    restorePlaybook: [
      'Keep the five import and spread lines in improvementRegistry.ts; concatenating entries inline again reintroduces the 6,428-line file.',
      'When adding an entry, add its rationale to improvements/rationales.ts under entryId#filePath#ordinal — the resolution test fails if you forget.',
      'The part data files and rationales.ts are exempt from the DOM/Node text scans in scripts/audit-layers.ts because their content is prose, not code.',
      'Keep the `improvement-registry` codeSplitting group matching `improvements/registry-part-*.ts` as well as the facade — separating them reintroduces the circular chunk that broke the panel in production while dev looked fine.',
    ],
  },
  {
    id: 'IMP-087',
    title: 'Production Chunk-Cycle Gate (Dev-Passes/Prod-Breaks Guard)',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Stop a bundling split that works in dev from shipping a production build that throws on first use.',
    summary:
      'Adds `npm run verify:chunks` (scripts/verify-chunk-graph.ts), which walks the static import edges of every emitted chunk in dist/assets and fails when two chunks import each other. Cycles that already exist in the graph are frozen in scripts/chunk-cycle-allowlist.json — a ratchet keyed by hash-stripped chunk names, so content-hash churn does not create phantom entries — and stale entries must be removed. CI runs it after the production build. This is the gate that would have caught the registry split, whose parts chunk and facade chunk imported each other and left the parts undefined at init while dev hid the problem completely.',
    files: [
      'scripts/verify-chunk-graph.ts',
      'scripts/chunk-cycle-allowlist.json',
      'package.json',
      '.github/workflows/ci.yml',
    ],
    invariants: [
      {
        filePath: 'scripts/verify-chunk-graph.ts',
        requiredSubstrings: ['chunk-cycle-allowlist', 'no new circular chunk imports', 'STATIC_IMPORT_RE'],
        rationale:
          'The gate must exist, keep its ratchet file, and keep ignoring dynamic imports while inspecting static ones.',
      },
      {
        filePath: 'package.json',
        requiredSubstrings: ['"verify:chunks"'],
        rationale: 'The gate needs a stable npm entry point for CI and the sweep.',
      },
      {
        filePath: '.github/workflows/ci.yml',
        requiredSubstrings: ['npm run verify:chunks'],
        rationale:
          'CI must run the chunk gate on the real build output; running it locally without a fresh dist proves nothing.',
      },
      {
        filePath: '.github/workflows/deploy-pages.yml',
        requiredSubstrings: ['verify:chunks'],
        rationale:
          'The Pages workflow can deploy without CI, so it must run the chunk gate on the bundle it is about to publish.',
      },
    ],
    restorePlaybook: [
      'Keep `npm run verify:chunks` in CI after `npm run build`; the check needs the emitted bundles, not the source.',
      'When it reports a new cycle, group the members in one `codeSplitting` chunk (see the improvement-registry group) instead of adding an allowlist entry.',
      'Only regenerate scripts/chunk-cycle-allowlist.json with `tsx scripts/verify-chunk-graph.ts --write-allowlist` for cycles that already predate the gate.',
    ],
  },
  {
    id: 'IMP-088',
    title: 'Diagnostics Chunks Stay Precached (Offline-First Beats Install Size)',
    supersededBy: 'IMP-243',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Keep every reachable feature working on a first run with no network, without paying for it with a panel that only fails offline.',
    summary:
      'Excluding the lazily-imported improvement registry (`improvement-registry-*.js`) and its rationale prose (`rationales-*.js`) from the Workbox precache was measured and rejected: it trimmed install weight from 113 files / 4.64 MB to 111 / 4.35 MB, but it also meant a device that opened the developer diagnostics panel for the first time while offline got a load error there. In an offline-first app every reachable screen must work with no network, so both chunks stay in `globPatterns` and the exclusion/runtime-cache pair was removed. If install weight ever needs to shrink again, shrink the registry data itself — never the offline capability.',
    files: ['vite.config.ts'],
    invariants: [
      {
        filePath: 'vite.config.ts',
        requiredSubstrings: ['globPatterns: ['],
        rationale:
          'Superseded by IMP-243 on the owner instruction; that entry pins the exclusion and the runtime cache that replaced it.',
      },
    ],
    restorePlaybook: [
      'Do not exclude `improvement-registry-*.js` or `rationales-*.js` from `globPatterns`; a lazy import is still reachable, and reachable means precached.',
      'Before any future precache trim, test the screen offline on a device that has never visited it — the online path hides this class of bug completely.',
      'Genuine offline-safe savings must come from smaller registry data, not from dropping a feature out of the precache.',
    ],
  },
  {
    id: 'IMP-089',
    title: 'Barn Store Surface Contract (Prerequisite for the Slice Decomposition)',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Make it impossible to lose or rename a store action while `useBarnStore` is split up, without a DOM test harness the project does not have.',
    summary:
      'The store returns 200 keys through a single context value consumed by every screen, and the repo has no jsdom/testing-library renderer, so no runtime test could catch a dropped action. `storeContract.test.ts` parses the hook\'s returned object literal straight from source and compares its keys against `storeContract.keys.json`. Adding a key is a normal snapshot update; removing or renaming one fails by name until the snapshot and consumers move in the same commit. The parser rejects spread and computed keys so the contract cannot be silently bypassed, and a `MIN_EXPECTED_KEYS` floor stops a parser regression from passing by finding nothing. Proven against a real edit: deleting `deviceId` from the literal fails the test naming `deviceId`. `export type WorkspaceStore = ReturnType<typeof useWorkspaceStore>` gives the same guarantee at the type level.',
    files: [
      'src/hooks/useWorkspaceStore.ts',
      'src/hooks/__tests__/storeContract.test.ts',
      'src/hooks/__tests__/storeContract.keys.json',
    ],
    invariants: [
      {
        filePath: 'src/hooks/__tests__/storeContract.test.ts',
        requiredSubstrings: ['storeContract.keys.json', 'MIN_EXPECTED_KEYS', 'computed key is not allowed'],
        rationale:
          'The contract must keep comparing against its snapshot, keep its sanity floor, and keep refusing spread/computed keys.',
      },
      {
        filePath: 'src/hooks/__tests__/storeContract.keys.json',
        requiredSubstrings: ['"deviceId"', '"isLoading"'],
        rationale:
          'The snapshot is the record of the public surface; deleting it or trimming it to a stub would let a decomposition drop actions unnoticed.',
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['export type WorkspaceStore = ReturnType<typeof useWorkspaceStore>'],
        rationale:
          'Consumers and slices must be able to type against the exported store shape rather than re-deriving it.',
      },
    ],
    restorePlaybook: [
      'When splitting the store, carry the returned keys over unchanged and update `storeContract.keys.json` only in the same commit that changes a consumer.',
      'Never satisfy this contract by adding spread (`...slice`) or computed keys: the parser rejects both on purpose.',
      'Extend this file into the per-slice contract as slices land; the snapshot stays the single source of truth for the public surface.',
    ],
  },
  {
    id: 'IMP-090',
    title: 'Barn Store Decomposition Begins: Pure Policy Leaves First',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Start shrinking the 9.5k-line store without changing behaviour, one provably pure slice at a time.',
    summary:
      'First slice of the `useBarnStore` decomposition: `getPhotoCacheBudgetForTier` moved to `src/hooks/barnStore/photoCacheBudget.ts` with a `PhotoCacheBudget` type and its first direct unit tests (tier floors, caps, monotonicity, non-finite probes). The hook keeps all state and wiring and simply imports the policy. Extraction was made behaviour-neutral on purpose: a non-finite tier still falls through to the largest budget because that is what the inline version did, and the test now pins that as intentional rather than letting a refactor quietly change cache sizing. The `src/hooks/barnStore/*` folder is the destination for later slices; `MODULES.md` was regenerated for the new module.',
    files: [
      'src/hooks/workspaceStore/photoCacheBudget.ts',
      'src/hooks/__tests__/photoCacheBudget.test.ts',
      'src/hooks/useWorkspaceStore.ts',
      'MODULES.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/photoCacheBudget.ts',
        requiredSubstrings: ['export function getPhotoCacheBudgetForTier', 'export interface PhotoCacheBudget'],
        rationale:
          'The extracted slice must keep its public surface so the hook and any future slice share one policy.',
      },
      {
        filePath: 'src/hooks/workspaceStore/usePhotoCache.ts',
        requiredSubstrings: ["from './photoCacheBudget'"],
        rationale:
          'The photo-cache slice must consume the extracted budget policy rather than re-deriving cache sizes, which would let the two drift.',
      },
      {
        filePath: 'src/hooks/__tests__/photoCacheBudget.test.ts',
        requiredSubstrings: ['never shrinks as the tier rises', 'non-finite tiers'],
        rationale:
          'The slice keeps the guard rails that made it safe to move: monotonic sizing and the preserved non-finite behaviour.',
      },
    ],
    restorePlaybook: [
      'Every later slice follows this shape: pure policy to `src/hooks/barnStore/*`, state and wiring stay in the hook, tests land with the move.',
      'Never change behaviour inside a move. Pin the old quirk in a test first (as with non-finite tiers) or leave it in place.',
      'Run `npm test`, `npm run verify` and `npx tsx scripts/list-modules.ts --write` for each slice; the contract snapshot must stay untouched unless a key truly changes.',
    ],
  },
  {
    id: 'IMP-091',
    title: 'Backup-Reminder Policy Extracted From the Barn Store',
    category: 'backup-safety',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Keep the reminder logic testable and out of the monolith, without changing when or how the app nags about backups.',
    summary:
      'Second barn-store slice: the reminder persistence and snooze policy moved to `src/hooks/barnStore/backupReminder.ts`. Four inline `localStorage` blocks in the hook (state initialisers, reset, export recording, snooze) became named helpers with an injected `ReminderStorage` seam, so they are now unit-tested with fakes and a throwing storage. Behaviour is unchanged: unparsable values still read as "not snoozed", snapshot settings still win over the local mirror via `??` (an explicit stored `0` is respected, not treated as absent), snooze deadlines still use the skew-adjusted clock, and blocked storage still degrades to a no-op. The 200-key contract snapshot did not change.',
    files: [
      'src/hooks/workspaceStore/backupReminder.ts',
      'src/hooks/__tests__/backupReminder.test.ts',
      'src/hooks/useWorkspaceStore.ts',
      'MODULES.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/backupReminder.ts',
        requiredSubstrings: [
          'pedigree.backupReminderSnoozedUntil.v1',
          'pedigree.lastBackupMeta.v1',
          'resolveEffectiveSnoozedUntilMs',
          'computeSnoozedUntilMs',
        ],
        rationale:
          'The storage keys and both policy functions live only here now; losing either key would silently reset reminders for existing installs.',
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ["from './workspaceStore/backupReminder'"],
        forbiddenSubstrings: ['pedigree.lastBackupMeta.v1', 'pedigree.backupReminderSnoozedUntil.v1'],
        rationale:
          'The hook must consume the slice rather than re-inline storage keys, which is how the four duplicated blocks appeared in the first place.',
      },
      {
        filePath: 'src/hooks/__tests__/backupReminder.test.ts',
        requiredSubstrings: ['never throws when storage is blocked', 'explicit zero', "treats missing, empty or unparsable snooze values as \"not snoozed\""],
        rationale:
          'These three cases encode the behaviour a future refactor is most likely to break: blocked storage, explicit zero versus absent, and corrupt values.',
      },
    ],
    restorePlaybook: [
      'Reminder storage belongs to `barnStore/backupReminder.ts`; pass a `ReminderStorage` fake in tests instead of touching global `localStorage`.',
      'Keep `resolveEffectiveSnoozedUntilMs` on `??`: a stored `0` means "not snoozed" and must not fall back to the local mirror.',
      'Do not change the two storage key strings — they are the only link to reminders already snoozed on users\' devices.',
    ],
  },
  {
    id: 'IMP-092',
    title: 'Backup-Reminder Callbacks Moved Into a Sub-Hook',
    category: 'backup-safety',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Make the store actually smaller by moving the reminder actions out, not just their inline expressions.',
    summary:
      'Third barn-store slice: `recordBackupExport` and `snoozeBackupReminder` now live in `src/hooks/barnStore/useBackupReminderActions.ts`, which takes exactly the wiring it needs — `enqueueStoreMutation`, `updateSettingsInternal`, `snapshotRef`, and the two local setters. Their bodies are plain exported functions (`recordBackupExportAction`, `snoozeBackupReminderAction`) so the real logic is unit-tested without a renderer; `useBackupReminderActions` only adds `useCallback` identity with the same dependency list the inline versions had. Behaviour is unchanged: export metadata still uses the adjusted UTC clock, the snooze is cleared on export, a 24-hour default is kept, settings writes stay wrapped in the write queue and marked silent, and nothing is written to settings before a snapshot exists. `useBarnStore.ts` dropped from 9,530 to 9,498 lines and the 200-key contract snapshot is untouched.',
    files: [
      'src/hooks/workspaceStore/useBackupReminderActions.ts',
      'src/hooks/__tests__/backupReminderActions.test.ts',
      'src/hooks/useWorkspaceStore.ts',
      'MODULES.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/useBackupReminderActions.ts',
        requiredSubstrings: [
          'export function useBackupReminderActions',
          'recordBackupExportAction',
          'snoozeBackupReminderAction',
          'Deps',
        ],
        rationale:
          'The actions and their dependency contract must stay in this slice; the plain bodies are what make the behaviour testable.',
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ["from './workspaceStore/useBackupReminderActions'"],
        forbiddenSubstrings: ['const recordBackupExport = useCallback(', 'const snoozeBackupReminder = useCallback('],
        rationale:
          'Re-inlining either callback would undo the extraction and split the ownership of reminder behaviour again.',
      },
      {
        filePath: 'src/hooks/__tests__/backupReminderActions.test.ts',
        requiredSubstrings: ['defaults to a 24 hour snooze', 'no snapshot is loaded yet'],
        rationale:
          'The two easy-to-break behaviours: the default snooze length and skipping settings writes when no snapshot is loaded.',
      },
    ],
    restorePlaybook: [
      'Reminder actions live in `useBackupReminderActions`; extend the deps object rather than reaching back into the store for new wiring.',
      'Keep the plain `*Action` bodies exported and tested — they are the only place reminder behaviour can be verified without a DOM harness.',
      'Preserve `{ silent: true }` on these settings writes; they must not fire the "Barn preferences saved" toast after an export or snooze.',
    ],
  },
  {
    id: 'IMP-093',
    title: 'Photo Cache Cluster Moved Into a Sub-Hook',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Get the photo cache and its four loaders out of the monolith while keeping the memory behaviour and lookup order identical.',
    summary:
      'Fourth barn-store slice: `src/hooks/barnStore/usePhotoCache.ts` now creates the bounded LRU (sized from the device capability tier) and owns the four loaders for animal photos, animal photo batches, feed-batch tags and ledger receipts. The sub-hook takes only `adapterRef`, `snapshotRef` and the live `snapshot`, and returns the cache ref plus the loaders, so the thirty-odd imperative `photoCacheRef` touch points elsewhere in the store keep working unchanged. Lookup order is unchanged and now testable: cache, snapshot data URL, storage adapter, snapshot thumbnail, with the batch loader deduping, capping at 60 ids and falling back to thumbnails when the adapter throws. Every remaining set/delete/clear in the store now goes through `rememberPhoto`, `forgetPhoto` and `clearPhotoCache` — 25 call sites, with only the read passed to `hydrateSnapshotWithPhotoDataUrls` still touching the ref directly. `useBarnStore.ts` dropped from 9,498 to 9,386 lines; the memory-pressure effect moved two statements down but still clears the same cache every five seconds above 80% heap. The 200-key contract snapshot is untouched.',
    files: [
      'src/hooks/workspaceStore/usePhotoCache.ts',
      'src/hooks/__tests__/photoCache.test.ts',
      'src/hooks/useWorkspaceStore.ts',
      'MODULES.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/usePhotoCache.ts',
        requiredSubstrings: [
          'export function usePhotoCache',
          'createBudgetedPhotoCache',
          'loadAnimalPhotoDataUrlWith',
          'loadFeedBatchTagPhotoDataUrlWith',
          'loadLedgerEntryReceiptPhotoDataUrlWith',
          'rememberPhoto',
          'forgetPhoto',
          'clearPhotoCache',
        ],
        rationale:
          'The loaders and the budgeted cache construction must stay in this slice; the plain `*With` bodies are the only testable record of the lookup order.',
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ["from './workspaceStore/usePhotoCache'"],
        forbiddenSubstrings: ['const loadAnimalPhotoDataUrl = useCallback('],
        rationale:
          'Re-inlining a loader would fork the cache lookup order and reopen the drift this extraction closed.',
      },
      {
        filePath: 'src/hooks/__tests__/photoCache.test.ts',
        requiredSubstrings: ['survives a failing adapter batch', 'namespaced cache key'],
        rationale:
          'The two behaviours most likely to regress: adapter failures must not break print preview, and feed/ledger keys must not collide with animal photo ids.',
      },
    ],
    restorePlaybook: [
      'Photo cache policy lives in `barnStore/usePhotoCache.ts`; the store keeps the ref only for imperative clear/set/delete calls.',
      'Keep the key prefixes (`feed-tag:`, `ledger-receipt:`) — dropping them lets a batch or entry id overwrite an animal photo.',
      'The cache is transient and rebuildable: never persist it, and keep the memory-pressure clear wired to the same ref the loaders use.',
    ],
  },
  {
    id: 'IMP-094',
    title: 'Task & Memo Alert Dismissals Moved Into a Sub-Hook',
    category: 'alerts-home',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Shrink the barn store again with the smallest remaining cluster, without changing when an ignored task or dismissed memo alert returns.',
    summary:
      'Fifth barn-store slice: `src/hooks/barnStore/useAlertDismissals.ts` now owns the three settings-only dismissal actions (permanent task-alert ignore, clearing one species overdue-alert group, dismissing a species memo alert). The sub-hook takes `enqueueStoreMutation`, `updateSettingsInternal`, `snapshotRef` and `notify`; the store keeps revisions, the outbox and the settings writer. The map merges are plain exported functions (`mergeIgnoredTaskIds`, `buildDismissedTaskGroupKeys`, `buildDismissedMemoAlertSignatures`) with a shared `normalizeAlertSpeciesKey`, so the persistence decisions are pinned by tests instead of hidden in callbacks: blank or empty-array signatures record nothing, other species are preserved, task ids dedupe against existing entries, and only the task-ignore and group-clear paths toast. Toast strings, silent writes, empty-input early returns and the no-snapshot guard are unchanged. `useBarnStore.ts` dropped from 9,391 to 9,347 lines and the 200-key contract snapshot is untouched.',
    files: [
      'src/hooks/workspaceStore/useAlertDismissals.ts',
      'src/hooks/__tests__/alertDismissals.test.ts',
      'src/hooks/useWorkspaceStore.ts',
      'docs/plans/handoff-modularity-reusability.yaml',
      'MODULES.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/useAlertDismissals.ts',
        requiredSubstrings: [
          'export function useAlertDismissals',
          'mergeIgnoredTaskIds',
          'buildDismissedTaskGroupKeys',
          'buildDismissedMemoAlertSignatures',
          'normalizeAlertSpeciesKey',
        ],
        rationale:
          'The three merges and the species-key normaliser are the only record of which dismissal survives and under which key; inlining them again would hide the rule inside a callback.',
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ["from './workspaceStore/useAlertDismissals'"],
        forbiddenSubstrings: ['const clearTaskAlertGroup = useCallback('],
        rationale:
          'Re-inlining a dismissal callback forks the map merge and silently changes when the alert returns.',
      },
      {
        filePath: 'src/hooks/__tests__/alertDismissals.test.ts',
        requiredSubstrings: ['Dismissed 2 task alert(s) permanently.', 'ignores a blank signature'],
        rationale:
          'The count-toasted message and the blank-signature no-op are the two behaviours most likely to drift; both are user-visible.',
      },
    ],
    restorePlaybook: [
      'Alert dismissals live in `barnStore/useAlertDismissals.ts`; the store only wires the queue, settings writer, ref and notifier.',
      'Keep `normalizeAlertSpeciesKey` shared by all three maps — divergent keys make a dismissal appear not to stick.',
      'Only the task-ignore and group-clear paths toast; memo dismissal is deliberately silent, and empty input must never write settings.',
    ],
  },
  {
    id: 'IMP-095',
    title: 'Cloud-Sync Settings & PKCE Actions Moved Into a Sub-Hook',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Move the cloud app-folder settings and sign-in controls out of the store so the OAuth hand-off and its toasts are readable and testable in one place.',
    summary:
      'Sixth barn-store slice: `src/hooks/barnStore/useCloudSyncActions.ts` owns the four cloud-sync controls — persist a settings patch, adopt a hand-entered access token, disconnect, and start the OAuth PKCE redirect. Each mirrors the client-state module result into React state, so the slice takes `setCloudSyncState` and `notify`; the client-state module is reached through `CLOUD_SYNC_CLIENT_PORT`, which tests replace with fakes and production leaves unset. Behaviour is unchanged: a rejected token keeps the previously persisted `enabled` flag, persists `provider` anyway and stays silent; an accepted one forces `enabled: true` and toasts the provider label; disconnect always toasts and clears either one provider or all of them; PKCE persists `provider`, `customOAuthClientId` and `enabled` before the redirect and lets a redirect failure reject to the caller. The store keeps the sync run, background schedule and busy flag. `useBarnStore.ts` dropped from 9,347 to 9,302 lines; the 200-key contract snapshot is untouched.',
    files: [
      'src/hooks/workspaceStore/useCloudSyncActions.ts',
      'src/hooks/__tests__/cloudSyncActions.test.ts',
      'src/hooks/useWorkspaceStore.ts',
      'docs/plans/handoff-modularity-reusability.yaml',
      'MODULES.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/useCloudSyncActions.ts',
        requiredSubstrings: [
          'export function useCloudSyncActions',
          'CLOUD_SYNC_CLIENT_PORT',
          'cloudSyncProviderLabel',
          'startCloudSyncPkceAction',
        ],
        rationale:
          'The provider label and the injectable client port are what keep the four actions testable; recreating the label inline is how OneDrive and Drive toasts drift apart.',
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ["from './workspaceStore/useCloudSyncActions'"],
        forbiddenSubstrings: ['const startCloudSyncPkce = useCallback('],
        rationale:
          'Re-inlining an auth control would split the settings write from the state mirror and can strand a token without an enabled provider.',
      },
      {
        filePath: 'src/hooks/__tests__/cloudSyncActions.test.ts',
        requiredSubstrings: [
          'held in memory only',
          'persists provider, client id and enabled before redirecting',
        ],
        rationale:
          'Memory-only tokens are a privacy promise, and persisting settings before redirecting is what lets the OAuth callback find its provider.',
      },
    ],
    restorePlaybook: [
      'Cloud-sync controls live in `barnStore/useCloudSyncActions.ts`; the store supplies `setCloudSyncState` and `notify` and keeps the actual sync run.',
      'Never persist an access token — only settings and the custom client id may be written; tokens stay in memory by design.',
      'Persist the provider and client id before starting the PKCE redirect, or the callback cannot resolve which provider it belongs to.',
    ],
  },
  {
    id: 'IMP-096',
    title: 'OPFS Vault Save/Describe/Delete/Restore Moved Into a Sub-Hook',
    category: 'backup-safety',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Keep the vault restore path — the one operation that overwrites a live barn — in a small, tested module instead of a 9k-line hook.',
    summary:
      'Seventh barn-store slice: `src/hooks/barnStore/useOpfsVaultActions.ts` owns the four vault operations — save a manual snapshot, describe a backup by key or file name, download it, delete it, and restore it by key. The restore keeps the exact order that makes it safe to interrupt (safety snapshot → photo-cache clear → snapshot replace → sync-state clear → species reset → reload) and still runs inside `enqueueStoreMutation`; the wiped-recovery path calls the unqueued variant so it never waits on a lock it already holds. Save still mirrors to the native vault and still falls back to the rolling IndexedDB vault when OPFS is missing, with the same toasts. Storage primitives are an injectable `OPFS_VAULT_STORAGE_PORT`, so tests drive every branch without OPFS or IndexedDB. `useBarnStore.ts` dropped from 9,302 to 9,199 lines; the 200-key contract snapshot is untouched.',
    files: [
      'src/hooks/workspaceStore/useOpfsVaultActions.ts',
      'src/hooks/__tests__/opfsVaultActions.test.ts',
      'src/hooks/useWorkspaceStore.ts',
      'docs/plans/handoff-modularity-reusability.yaml',
      'MODULES.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/useOpfsVaultActions.ts',
        requiredSubstrings: [
          'export function useOpfsVaultActions',
          'OPFS_VAULT_STORAGE_PORT',
          'describeOpfsVaultBackup',
          'restoreOpfsVaultBackupUnqueued',
        ],
        rationale:
          'The injected storage port is what lets the restore path be tested without a real OPFS; the unqueued restore is what keeps the wiped-recovery path from deadlocking on the mutation lock.',
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ["from './workspaceStore/useOpfsVaultActions'"],
        forbiddenSubstrings: ['const restoreOpfsVaultBackupInternal = useCallback('],
        rationale:
          'Re-inlining restore would separate the safety snapshot from the replace, which is the one ordering that prevents a failed restore from destroying the only copy of a barn.',
      },
      {
        filePath: 'src/hooks/__tests__/opfsVaultActions.test.ts',
        requiredSubstrings: [
          'runs inside the mutation queue in safety order',
          'skips the safety snapshot after a wiped-storage recovery',
        ],
        rationale:
          'Those two tests are the guard rails for the restore: the order of side effects, and the deliberate exception after storage was wiped (there is nothing left to back up).',
      },
    ],
    restorePlaybook: [
      'Vault operations live in `barnStore/useOpfsVaultActions.ts`; the store supplies the snapshot refs, adapter replace and listing.',
      'Restore order is the safety contract: safety snapshot, clear photo cache, replace snapshot, clear sync/reminder state, reset species, reload — then toast.',
      'Call `restoreOpfsVaultBackupUnqueued` only from code that already runs inside `enqueueStoreMutation`, never from UI handlers.',
    ],
  },
  {
    id: 'IMP-097',
    title: 'Sync-Conflict Dismissal Moved Into a Sub-Hook',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Make the two ways a sync conflict is cleared share one definition of “resolved”, so dismissing and resolving can never disagree about what the settled record looks like.',
    summary:
      'Eighth barn-store slice: `src/hooks/barnStore/useSyncConflictDismissal.ts` owns dismissing a sync conflict — find it, mark a resolved copy, persist it, replace it in the React list — and exports the two pure helpers (`buildResolvedSyncConflict`, `markSyncConflictResolved`) that `resolveSyncConflict` now also uses instead of rebuilding the same `{ ...conflict, resolved: true }` mapping inline. Behaviour is unchanged: an unknown conflict id stays a silent no-op with no IndexedDB write, dismissal applies no delta operation and toasts nothing (the toast belongs to resolve), and a failed write propagates without touching the list. The store keeps `syncConflicts` state, `resolveSyncConflict` and the sync runs. `useBarnStore.ts` dropped from 9,199 to 9,195 lines; the 200-key contract snapshot is untouched.',
    files: [
      'src/hooks/workspaceStore/useSyncConflictDismissal.ts',
      'src/hooks/__tests__/syncConflictDismissal.test.ts',
      'src/hooks/useWorkspaceStore.ts',
      'docs/plans/handoff-modularity-reusability.yaml',
      'MODULES.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/useSyncConflictDismissal.ts',
        requiredSubstrings: [
          'export function useSyncConflictDismissal',
          'buildResolvedSyncConflict',
          'markSyncConflictResolved',
        ],
        rationale:
          'Both cleared-conflict paths must build the same resolved record; a local `resolved: true` guess in either caller is how the list and IndexedDB drift apart.',
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ["from './workspaceStore/useSyncConflictDismissal'"],
        forbiddenSubstrings: ['const dismissSyncConflict = useCallback('],
        rationale:
          'Dismissal is the quiet path: it must not grow a delta operation or a toast of its own, which is exactly what re-inlining it next to resolve invites.',
      },
      {
        filePath: 'src/hooks/__tests__/syncConflictDismissal.test.ts',
        requiredSubstrings: [
          'persists the resolved copy before updating the list',
          'leaves the workspace-data fields alone',
        ],
        rationale:
          'Dismissal must write before it mutates UI state, and it must never touch winning/losing values — those two facts are what make it a dismissal rather than a resolution.',
      },
    ],
    restorePlaybook: [
      'Conflict dismissal lives in `barnStore/useSyncConflictDismissal.ts`; the store supplies the list, its setter and the IndexedDB write.',
      'Dismissal is silent by design — no toast, no delta operation, no barn write. Only `resolveSyncConflict` applies a chosen value.',
      'Use `buildResolvedSyncConflict` + `markSyncConflictResolved` for any new cleared-conflict path instead of rebuilding the mapping.',
    ],
  },
  {
    id: 'IMP-098',
    title: 'Sync-Conflict Resolution Moved Into a Sub-Hook',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Make “apply the winning/losing value” a single reviewed path, since it is the only conflict action that rewrites both the barn snapshot and the operation log.',
    summary:
      'Ninth barn-store slice: `src/hooks/barnStore/useSyncConflictResolution.ts` owns resolving a sync conflict — build the outbox operation for the chosen side, merge it into the snapshot and op log, reindex revisions, mark the conflict resolved, reload and toast. It runs inside `enqueueStoreMutation`, loads the op log only when it is not hydrated yet (and then deliberately leaves React state alone), and shares the resolved-marking helpers with dismissal. The pure sync engine is a port (`SYNC_RESOLUTION_ENGINE`), so tests assert the exact operation parameters without running a real merge. Behaviour is unchanged, including swallowing failures into `reportPersistenceFailure` and skipping unknown ids or an unloaded snapshot. The 200-key contract snapshot is untouched.',
    files: [
      'src/hooks/workspaceStore/useSyncConflictResolution.ts',
      'src/hooks/__tests__/syncConflictResolution.test.ts',
      'src/hooks/useWorkspaceStore.ts',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/useSyncConflictResolution.ts',
        requiredSubstrings: [
          'export function useSyncConflictResolution',
          'SYNC_RESOLUTION_ENGINE',
          'syncOperationsHydratedRef',
        ],
        rationale:
          'The hydrated check is what stops resolution from replacing the in-memory op log with a stale reloaded one; removing it silently drops operations from the sync index.',
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ["from './workspaceStore/useSyncConflictResolution'"],
        forbiddenSubstrings: ['const resolveSyncConflict = useCallback('],
        rationale:
          'Resolution rewrites snapshot and op log together; re-inlining it invites a caller that does only one of the two.',
      },
      {
        filePath: 'src/hooks/__tests__/syncConflictResolution.test.ts',
        requiredSubstrings: [
          'loads the operation log when it is not hydrated yet',
          'reports a failure without marking the conflict resolved',
        ],
        rationale:
          'Those are the two ways this path can corrupt sync state: stale op-log replacement and a half-applied resolution marked clean.',
      },
    ],
    restorePlaybook: [
      'Conflict resolution lives in `barnStore/useSyncConflictResolution.ts`; the store supplies the sync refs, revision index and adapter.',
      'Only resolve rewrites the barn; dismissal never applies a value.',
      'When the op log is not hydrated, use the freshly loaded operations and do not mirror the merge into React state.',
    ],
  },
  {
    id: 'IMP-099',
    title: 'Rolling IndexedDB Backup Actions Moved Into a Sub-Hook',
    category: 'backup-safety',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Give the always-available rolling vault the same tested restore ordering as the OPFS vault, instead of a second hand-copied sequence.',
    summary:
      'Tenth barn-store slice: `src/hooks/barnStore/useRollingBackupActions.ts` owns restoring and deleting rolling IndexedDB snapshots. Restore keeps the safety order (safety snapshot → photo-cache clear → replace with bookkeeping stripped → sync/reminder clear → reload → toast) inside `enqueueStoreMutation`, and intentionally differs from the OPFS restore in one way: it does not switch the active species, because the rolling snapshot came from this same app instance and the current selection is still valid. Both restore paths now share `stripRestoredBackupBookkeeping`. Storage primitives are an injectable `ROLLING_BACKUP_STORAGE_PORT`. The 200-key contract snapshot is untouched.',
    files: [
      'src/hooks/workspaceStore/useRollingBackupActions.ts',
      'src/hooks/__tests__/rollingBackupActions.test.ts',
      'src/hooks/useWorkspaceStore.ts',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/useRollingBackupActions.ts',
        requiredSubstrings: [
          'export function useRollingBackupActions',
          'ROLLING_BACKUP_STORAGE_PORT',
          'runDestructiveRestore',
        ],
        rationale:
          'Both restore paths must strip `lastBackupMeta` and the reminder snooze; a local copy of that cleaning step is how a restored backup immediately triggers “backup overdue” again.',
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ["from './workspaceStore/useRollingBackupActions'"],
        forbiddenSubstrings: ['const restoreRollingBackupByKey = useCallback('],
        rationale:
          'Re-inlining the rolling restore would let it drift from the OPFS ordering, which is the pair users rely on when one storage backend fails.',
      },
      {
        filePath: 'src/hooks/__tests__/rollingBackupActions.test.ts',
        requiredSubstrings: [
          'restores in safety order inside the mutation queue',
          'keeps the selected species',
        ],
        rationale:
          'Order is the safety contract, and the species difference from the OPFS path is deliberate — asserting it stops a future “unify these two” edit from changing behaviour.',
      },
    ],
    restorePlaybook: [
      'Rolling restore lives in `barnStore/useRollingBackupActions.ts`; the store supplies the refs, adapter replace and vault refresh.',
      'Keep restore inside the mutation queue, and keep the safety snapshot before replacing anything.',
      'Do not add a species switch here — the rolling snapshot belongs to the current session.',
    ],
  },
  {
    id: 'IMP-100',
    title: 'OPFS /archives Offload Moved Into a Sub-Hook',
    category: 'backup-safety',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Keep the archive offload — the operation that removes animals from the live barn — in a tested module that always reads the authoritative snapshot.',
    summary:
      'Eleventh and final planned barn-store slice: `src/hooks/barnStore/useOpfsArchiveOffload.ts` owns moving animals out of the active database into a zipped OPFS archive bundle: read the adapter snapshot (never React state, so a post-save offload cannot archive a stale barn), hydrate photos, build the bundle, save it, replace the snapshot with the stubs-only one, clear photo cache, drop selections pointing at animals that left, reload and toast. Empty selections, unsupported OPFS, nothing-eligible and build failures all keep their original silent-or-toast behaviour. `backupVault` stays a dynamic import so its chunk is unchanged; tests inject the builder instead of running the ZIP pipeline. The unqueued variant is exposed for callers that already hold `enqueueStoreMutation`. `useBarnStore.ts` dropped from 9,130 to 9,075 lines; the 200-key contract snapshot is untouched.',
    files: [
      'src/hooks/workspaceStore/useOpfsArchiveOffload.ts',
      'src/hooks/__tests__/opfsArchiveOffload.test.ts',
      'src/hooks/useWorkspaceStore.ts',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/useOpfsArchiveOffload.ts',
        requiredSubstrings: [
          'export function useOpfsArchiveOffload',
          'OPFS_ARCHIVE_STORAGE_PORT',
          'loadBundleBuilder',
        ],
        rationale:
          'The lazy bundle builder keeps `backupVault` and its ZIP code out of the main chunk; a static import here would silently undo that split.',
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ["from './workspaceStore/useOpfsArchiveOffload'"],
        forbiddenSubstrings: ['const offloadAnimalsToOpfsArchiveInternal = useCallback('],
        rationale:
          'Offload deletes live animals; re-inlining it next to snapshot state invites reading React state instead of the adapter and archiving the wrong barn.',
      },
      {
        filePath: 'src/hooks/__tests__/opfsArchiveOffload.test.ts',
        requiredSubstrings: [
          'drops stale selections',
          'stays disabled with a toast when OPFS archives are unavailable',
        ],
        rationale:
          'Selections must not survive an offload that removed their animal, and a browser without OPFS must keep the animals in the Archived tab rather than pretending to offload.',
      },
    ],
    restorePlaybook: [
      'Offload lives in `barnStore/useOpfsArchiveOffload.ts`; the store supplies the adapter read/replace and selection setters.',
      'Always build from `loadFreshSnapshot`, never from React state.',
      'Keep the `backupVault` dynamic import; `verify:chunks` guards the split.',
    ],
  },
  {
    id: 'IMP-101',
    title: 'Typed Facades Over the Barn Store Surface',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Let a screen import only the part of the store it needs, without changing the flat return object that the 200-key contract pins.',
    summary:
      'Adds `src/hooks/barnStore/storeFacades.ts`: nine `Pick<BarnStore, ...>` facades (shell, animal, photo, backup, sync, species, calendar, husbandry, data) plus identity selectors, so consumers can name the slice they use and a domain-crossing call becomes visible in review. Nothing is added to the store object: the runtime surface, key order and `storeContract.keys.json` are unchanged. `WorkspaceStoreFacadeCoverage` is a compile-time `AssertNever<Exclude<keyof BarnStore, WorkspaceStoreFacadeKeys>>`, so a new store key that no facade claims fails the typecheck instead of drifting. Typecheck and the 3-test contract gate pass unchanged.',
    files: [
      'src/hooks/workspaceStore/storeFacades.ts',
      'src/hooks/__tests__/storeContract.keys.json',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/storeFacades.ts',
        requiredSubstrings: [
          'export type WorkspaceStoreFacadeCoverage',
          'WorkspaceStoreUnfacetedKeys',
          'selectAnimalFacade',
          'export type WorkspaceStoreBackupFacade',
        ],
        rationale:
          'The coverage assertion is the whole point: without it the facades silently fall behind the store and stop describing the surface.',
      },
      {
        filePath: 'src/hooks/__tests__/storeContract.keys.json',
        requiredSubstrings: ['addOptimizedAnimalPhotos'],
        rationale:
          'The contract snapshot must stay byte-identical through facade work — facades are type-level and may never add, rename or reorder a key.',
      },
    ],
    restorePlaybook: [
      'Facades are type-only `Pick`s plus identity selectors; never add runtime keys to the store for them.',
      'When the store gains a key, claim it in exactly one facade or the build fails by design.',
    ],
  },
  {
    id: 'IMP-102',
    title: 'Animal CRUD Moved Into `useAnimalsCrud`',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Keep the four actions that write or remove animal rows together, so the revision and outbox rules are written once instead of four times.',
    summary:
      'Extracts `saveAnimal`, `archiveAnimals`, `deleteAnimalsBatch` and `deleteAnimal` into `src/hooks/barnStore/useAnimalsCrud.ts` (~348 lines out of the store). Behaviour is unchanged: saves still reconcile carriers, parse genotypes lazily, merge concurrent edits and refuse with `ConcurrentEditConflictError`; archives still auto-offload retired stock when OPFS is available; deletes still write a safety snapshot first, unlink offspring sire/dam references before removing rows, forget cached photos, clear stale selections and emit a `__delete__` outbox operation per animal. The store passes a stable adapter facade memoised once, so the returned callbacks keep their identity across renders. `useBarnStore.ts` 9,075 → 8,727 lines; 12 new unit tests; the 200-key contract snapshot is untouched.',
    files: [
      'src/hooks/workspaceStore/useAnimalsCrud.ts',
      'src/hooks/__tests__/animalsCrud.test.ts',
      'src/hooks/useWorkspaceStore.ts',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/useAnimalsCrud.ts',
        requiredSubstrings: [
          'export function useAnimalsCrud',
          'saveAnimalAction',
          'deleteAnimalsBatchAction',
          'ConcurrentEditConflictError',
        ],
        rationale:
          'A concurrent edit must keep rejecting the save rather than silently overwrite a remote change; that check lives in the save action and nowhere else.',
      },
      {
        filePath: 'src/hooks/workspaceStore/useEntityAdapters.ts',
        requiredSubstrings: ["from './useAnimalsCrud'"],
        forbiddenSubstrings: ['const saveAnimal = useCallback('],
        rationale:
          'Re-inlining save would separate the `_rev` bump from the outbox diff, which is how rows and sync operations drift apart.',
      },
      {
        filePath: 'src/hooks/__tests__/animalsCrud.test.ts',
        requiredSubstrings: [
          'takes a safety snapshot, unlinks offspring and forgets photos',
          'hands retired stock to the offloader and stops when it succeeds',
        ],
        rationale:
          'Those two tests pin the destructive-delete ordering and the archive-to-offload hand-off, the two paths where a regression loses user data.',
      },
    ],
    restorePlaybook: [
      'Animal mutations live in `barnStore/useAnimalsCrud.ts`; the store supplies a memoised adapter facade and the refs.',
      'Every animal row write needs a matching `diffEntityFieldsToOperations` call with the same `_rev` and timestamp.',
      'Deletes take a safety rolling snapshot before any unlink or removal.',
    ],
  },
  {
    id: 'IMP-103',
    title: 'One Destructive-Restore Orchestrator With Verified Rollback',
    category: 'backup-safety',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Make it impossible for a restore path to skip the safety snapshot or reorder the steps that protect a live barn.',
    summary:
      'Adds `src/hooks/barnStore/restoreOrchestrator.ts` and points both the OPFS vault and rolling IndexedDB restores at it. The orchestrator owns the order once — load and refuse, safety snapshot (skipped after a wiped recovery or with an empty barn), photo-cache clear, replace with backup bookkeeping stripped, sync-state clear, recovery-context clear, source hook, verification, reload, toast. It also adds the step every path lacked: after the replace it re-reads the committed snapshot and compares animal and photo counts with the file; on a mismatch it puts the safety snapshot back, toasts what was expected versus found, and fails the restore instead of leaving a half-loaded barn. `stripRestoredBackupBookkeeping` now lives with the orchestrator, so the two slices no longer import each other. Recorded as ADR `docs/decisions/0001-destructive-restore.md`; 9 orchestrator tests cover ordering, both safety-snapshot skips, verification match, rollback and write failure.',
    files: [
      'src/hooks/workspaceStore/restoreOrchestrator.ts',
      'src/hooks/__tests__/restoreOrchestrator.test.ts',
      'src/hooks/workspaceStore/useOpfsVaultActions.ts',
      'src/hooks/workspaceStore/useRollingBackupActions.ts',
      'docs/decisions/0001-destructive-restore.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/restoreOrchestrator.ts',
        requiredSubstrings: [
          'export async function runDestructiveRestore',
          'verifyRowCounts',
          'Your previous workspace was put back.',
        ],
        rationale:
          'Verification without a rollback is worse than none: it detects a bad restore and still leaves the user with it.',
      },
      {
        filePath: 'src/hooks/workspaceStore/useOpfsVaultActions.ts',
        requiredSubstrings: ['runDestructiveRestore'],
        forbiddenSubstrings: ['const cleanedVaultSnap'],
        rationale:
          'The OPFS path must not clean and replace on its own again — that is how the two restore paths drifted apart the first time.',
      },
      {
        filePath: 'docs/decisions/0001-destructive-restore.md',
        requiredSubstrings: ['Every destructive restore goes through one orchestrator', 'verify the committed row counts'],
        rationale:
          'The ordering is a contract, and an ADR is what stops a future path from quietly doing it differently.',
      },
    ],
    restorePlaybook: [
      'All restores go through `runDestructiveRestore`; callers only decode their format and add source-specific steps.',
      'Keep the safety snapshot before the replace and keep the count verification plus rollback after it.',
      'A new restore source gets the net for free — do not copy the sequence.',
    ],
  },
  {
    id: 'IMP-104',
    title: 'Sweep Hardening: Quota Tests, Import A11y, No Blanket Host Allow',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Close the small, concrete gaps the full sweep found instead of leaving them as report findings.',
    summary:
      'Three sweep fixes. (1) Quota-failure coverage: new tests drive `QuotaExceededError` through animal save, batch delete and archive offload, asserting the failure is reported and that no success toast or reload happens. (2) Accessibility: the hidden backup file input in `WipedStorageRecoveryModal` now has `aria-label="Choose a backup file to recover from"`, so strict audits and automation see a named control. (3) Dev-server exposure: `vite.config.ts` no longer uses `allowedHosts: true`; localhost is allowed by default and preview hostnames come from `__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS` for the process that needs them, so the blanket any-Host acceptance is gone.',
    files: [
      'src/hooks/__tests__/animalsCrud.test.ts',
      'src/hooks/__tests__/opfsArchiveOffload.test.ts',
      'src/components/WipedStorageRecoveryModal.tsx',
      'vite.config.ts',
    ],
    invariants: [
      {
        filePath: 'vite.config.ts',
        requiredSubstrings: ['__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS'],
        forbiddenSubstrings: ['allowedHosts: true'],
        rationale:
          'A blanket host allow lets any hostname reach the dev server; the env allowlist is the supported way to admit a preview origin.',
      },
      {
        filePath: 'src/components/WipedStorageRecoveryModal.tsx',
        requiredSubstrings: ['aria-label="Choose a backup file to recover from"'],
        rationale:
          'The input is visually hidden, so the label is the only thing that names it for assistive tech.',
      },
      {
        filePath: 'src/hooks/__tests__/animalsCrud.test.ts',
        requiredSubstrings: ['surfaces a quota failure instead of claiming the animal was saved'],
        rationale:
          'Storage-full is a normal state on a phone; the save path must report it rather than toast success over a failed write.',
      },
    ],
    restorePlaybook: [
      'Preview hostnames are per-process: start the dev server with `__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS=<host>`, never by re-enabling blanket host acceptance.',
      'Hidden inputs still need accessible names.',
      'Quota paths must report and stay silent, never toast success.',
    ],
  },
  {
    id: 'IMP-105',
    title: 'Backlog Workflow Gate Now Covers Open Handoffs, Not Just Plans',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Stop a new backlog item from starting while an unfinished handoff still owns the work — the gate only looked for plans and silently ignored handoffs.',
    summary:
      'Both backlog prompts now treat an open `handoff-*.yaml` as work in progress. `start_new_backlog_prompt.md` prechecks for active plans *and* handoffs whose `status:` still contains `[WIP]`/`[TODO]`, and refuses to pick a new entry until the handoff is finished; `resume_backlog_plan_prompt.md` now continues an open handoff when no active plan exists, instead of jumping straight to a new backlog item. `docs/plans/suggestions-backlog.md` records the gate in its header note and states plainly that the file is the owner’s scratch pad, worked one entry at a time and deliberately kept near-empty between releases. PRM-003/PRM-004 gained `handoff-*.yaml` invariants so the check cannot be dropped again.',
    files: [
      'prompts/start_new_backlog_prompt.md',
      'prompts/resume_backlog_plan_prompt.md',
      'docs/plans/suggestions-backlog.md',
      'src/domain/promptRegistry.ts',
      'src/domain/promptsCatalog.ts',
    ],
    invariants: [
      {
        filePath: 'prompts/start_new_backlog_prompt.md',
        requiredSubstrings: ['handoff-*.yaml', 'open handoff'],
        rationale:
          'Without the handoff branch the precheck only guards plans, which is exactly how an unfinished handoff got abandoned for a fresh backlog item.',
      },
      {
        filePath: 'prompts/resume_backlog_plan_prompt.md',
        requiredSubstrings: ['handoff-*.yaml'],
        rationale:
          'The resume path is the one that decides what to work on when no plan exists; it must see handoffs before falling through to the starter.',
      },
      {
        filePath: 'docs/plans/suggestions-backlog.md',
        requiredSubstrings: ['no open plan and no open handoff', 'scratch pad'],
        rationale:
          'The backlog file itself has to say that it is a one-at-a-time scratch pad behind an open-work gate, or the next reader treats an empty list as an invitation.',
      },
    ],
    restorePlaybook: [
      'Both backlog prompts gate on open handoffs: continue `handoff-*.yaml` work with `[WIP]`/`[TODO]` before starting a new backlog entry.',
      'The backlog is a scratch pad, not a queue — keep the header gate note and the one-at-a-time rule intact.',
    ],
  },
  {
    id: 'IMP-106',
    title: 'Photo Mutations Moved Into `usePhotoMutations`',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Keep the four photo writes together, because the easy mistakes are all photo-specific: two primaries, wrong sort order, or binary payloads leaking into the sync log.',
    summary:
      'Milestone 1 continuation: `src/hooks/barnStore/usePhotoMutations.ts` now owns adding optimized photos, changing the primary cover, retitling and deleting. Behaviour is unchanged — appends after existing `sortOrder`, only the first photo becomes primary when none exists, every sibling gets a `_rev` bump when the cover changes, sync operations are metadata-only (`stripPhotoBlobsForSync`, `ignoreFields` on `dataUrl`/`thumbnailDataUrl`), and deleting the primary promotes the next sibling by sort order. Captions stay silent on success; deleting toasts `Photo removed.`. The store passes a memoised adapter facade, so the callbacks keep their identity across renders. `useBarnStore.ts` 8,731 → 8,531 lines; 11 new unit tests; the 200-key contract snapshot is untouched.',
    files: [
      'src/hooks/workspaceStore/usePhotoMutations.ts',
      'src/hooks/__tests__/photoMutations.test.ts',
      'src/hooks/useWorkspaceStore.ts',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/usePhotoMutations.ts',
        requiredSubstrings: [
          'export function usePhotoMutations',
          'stripPhotoBlobsForSync',
          'isPrimary: !hasPrimary && idx === 0',
        ],
        rationale:
          'Photo binaries must never enter the sync log, and the primary rule must stay one-per-animal — both are silent corruption when they drift.',
      },
      {
        filePath: 'src/hooks/workspaceStore/useEntityAdapters.ts',
        requiredSubstrings: ["from './usePhotoMutations'"],
        forbiddenSubstrings: ['const deleteAnimalPhoto = useCallback('],
        rationale:
          'Re-inlining delete would separate the primary-promotion step from the delete, leaving an animal with no cover photo.',
      },
      {
        filePath: 'src/hooks/__tests__/photoMutations.test.ts',
        requiredSubstrings: [
          'promotes the next sibling when the primary is deleted',
          'never creates a second primary',
        ],
        rationale:
          'Those two are the invariants a future “simplify photos” edit is most likely to break.',
      },
    ],
    restorePlaybook: [
      'Photo writes live in `barnStore/usePhotoMutations.ts`; the store supplies the adapter facade, cache helpers and mutation queue.',
      'Keep sync operations metadata-only and keep exactly one primary per animal.',
    ],
  },
  {
    id: 'IMP-107',
    title: 'Breeding Lifecycle Moved Into `useBreeding`',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Keep the rule that a breeding record and its post-birth chores agree about dates in one place, instead of five callbacks that each half-implement it.',
    summary:
      'Milestone 1 continued: `src/hooks/barnStore/useBreeding.ts` owns log, outcome, recalculation, chore check-off and delete. `BreedingTaskCheckoffAction` moved with them and is re-exported from the store, so callers are unchanged. The date coupling now lives in one module: logging cascades chores from the gestation profile, marking Missed clears pending cleanup chores, recording a birth shifts post-birth chores to the actual date (excluding the chore just completed), and deleting removes the linked chores in the same operation batch. The store passes a memoised adapter facade plus the calendar/online probes. `useBarnStore.ts` 8,531 → 7,718 lines; 13 new unit tests; 200-key contract snapshot untouched.',
    files: [
      'src/hooks/workspaceStore/useBreeding.ts',
      'src/hooks/__tests__/breeding.test.ts',
      'src/hooks/useWorkspaceStore.ts',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/useBreeding.ts',
        requiredSubstrings: [
          'export function useBreeding',
          'getPendingBreedingCleanupTasks',
          'recalculatePostBirthTasksForBreeding',
        ],
        rationale:
          'A breeding write that forgets to clear or shift its chores leaves the barn showing work for a litter that will never arrive.',
      },
      {
        filePath: 'src/hooks/workspaceStore/useBreedingAndTasks.ts',
        requiredSubstrings: ["from './useBreeding'"],
        forbiddenSubstrings: ['const logBreedingWithCascade = useCallback('],
        rationale:
          'Re-inlining any one breeding callback would split the date coupling that this module exists to hold together.',
      },
      {
        filePath: 'src/hooks/__tests__/breeding.test.ts',
        requiredSubstrings: [
          'clears pending chores when the breeding is marked missed',
          'refuses to run before a birth date is recorded',
        ],
        rationale:
          'These two guard the cleanup and the precondition that keeps a wrong-date recalculation from silently moving chores.',
      },
    ],
    restorePlaybook: [
      'Breeding writes live in `barnStore/useBreeding.ts`; the store supplies the adapter facade, calendar queue and online probe.',
      'Never save a breeding status change without reconciling its linked post-birth chores.',
    ],
  },
  {
    id: 'IMP-108',
    title: 'React-Free Store Ports Factory (`createStorePorts`)',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Let backup import, reconciliation and tests drive the same mutation slices as the UI, without mounting a React component to get a write queue and revision allocator.',
    summary:
      'Milestone 1 complete: `src/hooks/barnStore/storePorts.ts` builds the shared deps bundle for the extracted slices — serial write queue that survives a rejected mutation, per-entity revision allocation that never goes backwards even when handed a stale rev, the persisted logical sync counter, a caller-owned snapshot ref and no-op defaults for the UI-only callbacks. Together with the exported action functions this makes the store logic reusable outside React.',
    files: [
      'src/hooks/workspaceStore/storePorts.ts',
      'src/hooks/__tests__/storePorts.test.ts',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/storePorts.ts',
        requiredSubstrings: [
          'export function createStorePorts',
          'bumpRecordRevision',
          'allocateNextLogicalCounter',
        ],
        rationale:
          'A second revision allocator or counter source would let two writers mint the same revision for one entity.',
      },
      {
        filePath: 'src/hooks/__tests__/storePorts.test.ts',
        requiredSubstrings: ['keeps going after a rejection'],
        rationale:
          'A rejected mutation that kills the queue silently freezes every later write in the session.',
      },
    ],
    restorePlaybook: [
      'Unmountable callers build deps with `createStorePorts({ deviceId, snapshotRef })` rather than hand-rolling a queue and rev counter.',
      'One storage-backed sync counter; never a second in-memory counter.',
    ],
  },
  {
    id: 'IMP-109',
    title: 'Milestone Closure Is Not a Turn Boundary',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'A handoff run asked to go milestone to milestone stopped after each green verification instead of continuing, because the closure ritual read like the end of the work.',
    summary:
      'The handoff now states its own execution policy: a milestone is not a turn boundary and not a stopping point, and gates, registry entries and commits are batched to the end of the run (IMP-303 tightened this from the earlier per-milestone checkpoint). After a checkpoint the run continues straight into the next milestone with no confirmation and no hand-back, and it ends only when the remaining list is empty or the run budget is exhausted — at which point the stop is reported as budget, with what landed and what remains. Missing tooling for a later milestone (coverage provider, jsdom harness, SDK) is added when needed and reported as a limitation instead of ending the run early. The resume prompt carries the same rule in an *Execution Continuity* section, and its “work remains ongoing” branch now says to continue rather than stop, with PRM-004 enforcing the phrase so the rule cannot be quietly dropped.',
    files: [
      'GEMINI.md',
      'prompts/resume_backlog_plan_prompt.md',
      'src/domain/promptRegistry.ts',
      'src/domain/promptsCatalog.ts',
    ],
    invariants: [
      {
        filePath: 'prompts/resume_backlog_plan_prompt.md',
        requiredSubstrings: [
          'not a stopping point',
          'Execution Continuity',
          'only acceptable reason to stop with work left',
        ],
        rationale:
          'Without the continuity rule the resume workflow hands back after every verified milestone — the exact behaviour this entry exists to prevent.',
      },
      {
        filePath: 'GEMINI.md',
        requiredSubstrings: ['execution_policy', 'not a stopping point'],
        rationale:
          'The rule has to live in the always-loaded rules, not in a single handoff: a finished handoff is deleted, so a rule parked only in one disappears with it.',
      },
    ],
    restorePlaybook: [
      'A milestone is a progress note, not a stop: start the next milestone in the same run, and batch gates, registry entries and the commit to the end.',
      'Only an empty remaining list or an exhausted budget ends a handoff run; report budget stops as budget, with what landed.',
    ],
  },
  {
    id: 'IMP-110',
    title: 'Sync Outbox Retention (Age Window Plus Hard Cap)',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Stop the sync operation log from growing for the life of the install, which made every full rewrite pay for the entire history.',
    summary:
      'Milestone 3, first half: `src/domain/syncRetention.ts` decides what a bounded outbox keeps, and the store applies it in `replaceSyncOperationsWithRetention` on every full rewrite — the path all merges and conflict resolutions already go through. Retention stays out of the storage layer deliberately: importing the policy there pulled the domain module into the storage chunk and created a new chunk cycle. The policy is age-first and conservative: an operation is only expired once it is older than the retention window (120 days) because peers have had many chances to pull it, the hard ceiling (20,000) is a pathological-growth backstop that drops only the oldest, ordering is timestamp-then-logical-counter so a clock tie cannot invert age, and an unparseable timestamp is treated as recent rather than ancient. The common case — a log inside both limits — returns the operations untouched, so ordering cannot be perturbed. Pruning is reported as a storage diagnostic event rather than happening silently.',
    files: [
      'src/domain/syncRetention.ts',
      'src/hooks/useWorkspaceStore.ts',
      'EXTRACTION_INVENTORY.md',
      'src/hooks/__tests__/syncRetention.test.ts',
    ],
    invariants: [
      {
        filePath: 'src/domain/syncRetention.ts',
        requiredSubstrings: [
          'export function planSyncOperationRetention',
          'DEFAULT_SYNC_RETENTION_POLICY',
        ],
        rationale:
          'Retention is a policy decision, not a storage detail; it has to stay a pure, testable function.',
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['planSyncOperationRetention', 'replaceSyncOperationsWithRetention'],
        rationale:
          'Without the prune on the rewrite path the outbox silently returns to unbounded growth, which is exactly the regression this entry exists to prevent — and the policy must stay in the store, not the storage chunk.',
      },
    ],
    restorePlaybook: [
      'Expire by age before cap, never the reverse: a young operation is never dropped merely because the log is large.',
      'Undated operations are kept; treat an unparseable timestamp as recent.',
    ],
  },
  {
    id: 'IMP-111',
    title: 'Bulk Sync-Conflict Resolution in One Merge',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Clearing a review queue of conflicts meant clicking through each one, and each click rewrote the snapshot and the whole operation log — twenty conflicts, twenty full merges.',
    summary:
      'Milestone 3, second half: `resolveAllSyncConflictsAction` builds one operation per open conflict, merges them together, writes the snapshot and op log once, then marks each conflict resolved. Returns how many were resolved; `resolveSyncConflict` keeps its per-item path. The slice still returns only `resolveSyncConflict` to the store, so the 200-key contract is untouched, and the batched action sits on the same deps seam (`engine`, hydrated-ref fast path) as the single resolver. Four tests cover the single merge, the chosen side, the nothing-open case and a failed merge.',
    files: [
      'src/hooks/workspaceStore/useSyncConflictResolution.ts',
      'src/hooks/__tests__/syncConflictBulkResolve.test.ts',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/useSyncConflictResolution.ts',
        requiredSubstrings: [
          'export async function resolveAllSyncConflictsAction',
          'resolve all sync conflicts',
        ],
        rationale:
          'A bulk path that loops the single resolver would silently reintroduce one full merge per conflict.',
      },
      {
        filePath: 'src/hooks/__tests__/syncConflictBulkResolve.test.ts',
        requiredSubstrings: ['merges every open conflict in a single pass'],
        rationale:
          'The single-merge property is the entire point of this action and is invisible from the outside.',
      },
    ],
    restorePlaybook: [
      'Bulk resolution builds all operations first, merges once, then marks conflicts resolved.',
      'Open conflicts are those with `resolved === false`; never re-resolve an already cleared one.',
    ],
  },
  {
    id: 'IMP-112',
    title: 'Seeded Property Tests for `mergeDeltaOperations`',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Hand-picked merge fixtures prove one path each; nothing checked the properties multi-device sync actually depends on across many different divergences.',
    summary:
      'Milestone 4: `src/domain/__tests__/mergeDeltaProperties.test.ts` drives real `diffSnapshotsToSyncOperations` output through the merge engine across five seeds, asserting that merge order does not change the resulting operation set, that operation ids never duplicate, that replaying the same delta is idempotent, that local operations keep their order with unseen remote operations appended, and that repeated replay does not grow the log. The generator is a small LCG, so a failure names the seed and reproduces exactly — no new dependency and no randomised CI failures.',
    files: ['src/domain/__tests__/mergeDeltaProperties.test.ts'],
    invariants: [
      {
        filePath: 'src/domain/__tests__/mergeDeltaProperties.test.ts',
        requiredSubstrings: [
          'mergeDeltaOperations',
          'diffSnapshotsToSyncOperations',
          'SEEDS',
        ],
        rationale:
          'The seeds must stay fixed: a random seed turns a reproducible failure into an intermittent one.',
      },
    ],
    restorePlaybook: [
      'Merge properties: order-independent op set, no duplicate ids, idempotent replay, stable local order, bounded log.',
      'Keep the seed list literal so a failing case is reproducible.',
    ],
  },
  {
    id: 'IMP-113',
    title: 'Bulk Conflict Resolution Is Reachable From the Review Log',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'The batched resolver existed but nothing could call it — the review UI only had per-conflict buttons, so the whole queue still meant clicking each row.',
    summary:
      'The Field Collision Review Log header now carries **Keep all applied** and **Use all alternate** whenever more than one conflict is open. They share the row lock under a dedicated key (never a real conflict id), so a bulk run and a row click cannot overlap. The first attempt added a 201st store key and wired it through `src/App.tsx`, and the boot-entry checksum gate rejected the edit — `App.tsx` is checksum-locked, correctly. Instead the existing `resolveSyncConflict` now accepts either one id or a list: a list routes to the batched merge, so the key set stays at 200, no facade claim was needed, and no locked file was touched. The changelog records the widened signature anyway.',
    files: [
      'src/components/ImportExportHubScreen.tsx',
      'src/hooks/workspaceStore/useSyncConflictResolution.ts',
      'docs/contracts/barn-store-contract.md',
    ],
    invariants: [
      {
        filePath: 'src/components/ImportExportHubScreen.tsx',
        requiredSubstrings: ['BULK_RESOLVE_LOCK_KEY', 'Keep all applied', 'Use all alternate'],
        rationale:
          'The bulk resolver is worthless if no control reaches it, and an unlocked bulk run can interleave with a row click.',
      },
      {
        filePath: 'src/hooks/workspaceStore/useSyncConflictResolution.ts',
        requiredSubstrings: ['typeof conflictId !== \'string\'', 'resolveAllSyncConflictsAction'],
        rationale:
          'The list form is the only route to the single-merge path; without it the bulk buttons silently fall back to one merge per conflict.',
      },
    ],
    restorePlaybook: [
      'Bulk resolve lives on the review-log header, guarded by its own lock key.',
      'Adding a store key means claiming it in a facade and recording it in the contract changelog.',
    ],
  },
  {
    id: 'IMP-114',
    title: 'Contract-Change Gate Requires a Recorded Reason',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'The contract test froze the key set but said nothing about why it changed, so a snapshot edit could land with no explanation beyond the diff.',
    summary:
      'Milestone 6, first half: `npm run verify:contract` compares `storeContract.keys.json` against `docs/contracts/store-contract.md`. The doc must declare the current key count and the snapshot’s SHA-256, and carry at least one dated changelog entry; any silent snapshot edit fails with a message naming the mismatch and telling you to add the line and update both. Added to `npm run verify`, so it runs with the rest of the gates. The changelog starts with the 200-key freeze and the 201st key added for bulk conflict resolution.',
    files: [
      'scripts/verify-contract-changelog.ts',
      'docs/contracts/store-contract.md',
      'package.json',
    ],
    invariants: [
      {
        filePath: 'docs/contracts/store-contract.md',
        requiredSubstrings: ['## Changelog', '- Keys: 200', '- SHA-256:'],
        rationale:
          'The doc is the gate’s only input; without the declared count, hash and a changelog section the gate has nothing to compare.',
      },
      {
        filePath: 'package.json',
        requiredSubstrings: ['verify:contract'],
        rationale:
          'A gate that is not in `npm run verify` is a gate nobody runs.',
      },
    ],
    restorePlaybook: [
      'Changing the store contract: update the snapshot, add a dated changelog line, then update the declared key count and SHA-256 in the same change.',
      'The hash is over the snapshot file’s exact bytes.',
    ],
  },
  {
    id: 'IMP-115',
    title: 'Coverage Provider With a Ratcheted Floor',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Test count is not coverage: the suite could grow while whole modules stayed untested, and nothing in the pipeline would notice.',
    summary:
      'Milestone 6 complete: `@vitest/coverage-v8` is installed at the vitest version, `vitest.config.ts` measures `src/**` (tests excluded) and enforces floors of 47% statements, 39% branches, 33% functions and 48% lines, and `npm run verify:coverage` joins `npm run verify`. Measuring over all of `src/**` matters: the first run without an explicit include only counted files a test happened to import and reported 71.88 / 59.73 / 69.09 / 74.07, while the honest figure over every source file is 48.01 / 40.31 / 34.35 / 49.23 — untested modules were simply absent. Floors sit a point under the honest numbers as a ratchet.',
    files: ['vitest.config.ts', 'package.json'],
    invariants: [
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ["provider: 'v8'", 'thresholds:'],
        rationale:
          'A provider without thresholds reports coverage and enforces nothing — the exact state this entry replaces.',
      },
      {
        filePath: 'package.json',
        requiredSubstrings: ['verify:coverage'],
        rationale:
          'The floor only holds if the pipeline runs it.',
      },
    ],
    restorePlaybook: [
      'Coverage floors are a ratchet: raise them when the real numbers rise, lower them only with a recorded reason.',
      'Coverage measures `src/**` minus tests; do not exclude source to make a floor pass.',
    ],
  },
  {
    id: 'IMP-116',
    title: 'Timing Instrumentation for Restores',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Slow restores were reported as “it feels slow”, with no number to compare across barn sizes or releases.',
    summary:
      'Milestone 5, third item: `src/utils/perfTiming.ts` provides a bounded recorder that times an async operation, records whether it resolves or rejects, rounds to hundredths and never throws into the caller. `runDestructiveRestore` is wrapped in `restore:destructive`, so every OPFS, rolling and archive restore lands a comparable duration in the process-wide `appPerfTimings` ring without touching the restore logic itself.',
    files: [
      'src/utils/perfTiming.ts',
      'src/hooks/workspaceStore/restoreOrchestrator.ts',
      'src/utils/__tests__/perfTiming.test.ts',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/restoreOrchestrator.ts',
        requiredSubstrings: ["appPerfTimings.time('restore:destructive'"],
        rationale:
          'Instrumentation that is not on the shared restore path measures nothing, because every restore goes through this function.',
      },
      {
        filePath: 'src/utils/perfTiming.ts',
        requiredSubstrings: ['createPerfTimingRecorder', 'while (kept.length > limit)'],
        rationale:
          'The ring bound is what keeps instrumentation from becoming its own memory leak.',
      },
    ],
    restorePlaybook: [
      'Wrap long operations with `appPerfTimings.time(label, fn)`; never let measurement throw into the caller.',
      'Keep the sample ring bounded.',
    ],
  },
  {
    id: 'IMP-117',
    title: 'Conflicts Can Be Cleared by Expiry Without a Delete Path',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'The review log kept every collision ever detected, and the loader sorted the whole history on every load — but there was no way to delete a row, so nothing could ever age out.',
    summary:
      'Milestone 3 tail: `src/domain/syncConflictExpiry.ts` decides what ages out and the store applies it during conflict hydration, using a new `deleteSyncConflictsFromIdb` indexed delete. The rule that matters more than the window: **an unresolved conflict never expires**, because resolving is a decision only the owner can make and dropping the row would silently pick a side. Only rows already marked resolved expire, 30 days after `resolved_at` — the moment the owner decided — falling back to `detected_at` for rows resolved before that field existed; an unparseable timestamp counts as recent, a disabled window or bad clock returns the log unchanged, and survivors keep their newest-first order. Pruning is reported as a storage diagnostic rather than happening silently.',
    files: [
      'src/domain/syncConflictExpiry.ts',
      'src/storage/localSyncChannels.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/domain/__tests__/syncConflictExpiry.test.ts',
      'EXTRACTION_INVENTORY.md',
    ],
    invariants: [
      {
        filePath: 'src/domain/syncConflictExpiry.ts',
        requiredSubstrings: [
          'export function planSyncConflictRetention',
          'conflict.resolved === true',
        ],
        rationale:
          'The resolved check is the safety property: expiring an open conflict destroys an undecided choice.',
      },
      {
        filePath: 'src/hooks/workspaceStore/useStartupHydration.ts',
        requiredSubstrings: ['planSyncConflictRetention', 'deleteSyncConflictsFromIdb'],
        rationale:
          'A planner nobody calls leaves the log growing forever — the state this entry replaces.',
      },
    ],
    restorePlaybook: [
      'Only resolved conflicts expire; the window runs from `resolved_at`.',
      'Deleting review-log rows is best effort: the log is history, not source of truth.',
    ],
  },
  {
    id: 'IMP-118',
    title: 'Development Page Is Called Development Again',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      '“The Development” started life as a section title inside Settings and got carried over as the page name when the section became its own screen. The page is the development and diagnostics console; it should say so.',
    summary:
      'Every user-visible label now reads **Development**: the route title and lazy-route label in `src/App.tsx`, the Settings launcher tooltip, the two offline/probe hints, the weather panel’s pointer, the About modal entry, the back links from the Prompts Directory and the Suggestions Backlog, the diagnostics log message, the isolated error panel heading and the screen’s own update-policy toast. Internal identifiers (`development` route key, `DevelopmentScreen`, `onOpenDevelopment`, `DevelopmentErrorBoundary`) are unchanged, so the registry’s structural invariants still hold. Because the route label lives in the boot-locked `src/App.tsx`, the owner’s explicit request made this a sanctioned boot-entry edit: `BOOT_ENTRY_LOCK_CHECKSUMS` was regenerated for `src/App.tsx` in the same commit.',
    files: [
      'src/App.tsx',
      'src/domain/improvementRegistry.ts',
      'src/components/DevelopmentScreen.tsx',
      'src/components/DevelopmentErrorBoundary.tsx',
      'src/components/SettingsAndSyncScreen.tsx',
      'src/components/AboutModal.tsx',
      'src/components/PromptsDirectoryScreen.tsx',
      'src/components/SuggestionsBacklogScreen.tsx',
      'src/components/DiagnosticsAndSupportPanel.tsx',
      'src/storage/weatherForecast.ts',
    ],
    invariants: [
      {
        filePath: 'src/App.tsx',
        requiredSubstrings: ["development: 'Development'"],
        forbiddenSubstrings: ['The Development'],
        rationale:
          'The old settings-section title was the page name by accident; keeping it out of the route table is the point of this entry.',
      },
      {
        filePath: 'src/components/DevelopmentScreen.tsx',
        requiredSubstrings: ['Development'],
        forbiddenSubstrings: ['The Development'],
        rationale:
          'User-visible copy must not reintroduce the section title as a page name.',
      },
    ],
    restorePlaybook: [
      'The page is “Development”; the route key and component names were renamed in IMP-120.',
      'Renaming user-visible copy in `src/App.tsx` requires regenerating its boot-entry checksum in the same commit.',
    ],
  },
  {
    id: 'IMP-119',
    title: 'Build-Time Site Identity: One Authored URL Instead of Hardcoded /Pedigree/ Paths',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Keep the app modular and reusable so the same source deploys from a differently named repository without hand-editing public URLs.',
    summary:
      'Moves every public URL the build emits behind one authored value, `package.json#homepage`. A new `scripts/siteIdentity.ts` resolves origin, deployment base path and sitemap date - explicit `--base` flag first, then `GITHUB_REPOSITORY` in CI, then the homepage path - into `%SITE_URL%` / `%SITE_BASE%` / `%SITE_LASTMOD%` tokens. `vite.config.ts` registers the `site-identity-tokens` plugin, which substitutes the canonical/OpenGraph/Twitter/JSON-LD tags during the HTML transform and rewrites `dist/robots.txt`, `dist/sitemap.xml` and `dist/404.html` after the public folder is copied, so a fork or a personal test repository needs no source edits to stop pointing at `/Pedigree/`. A `verify:site-identity` gate then fails any build in which the canonical link, the `robots.txt` sitemap URL, the `sitemap.xml` location or the `404.html` redirect disagrees with the `--base` it was built with.',
    files: [
      'scripts/siteIdentity.ts',
      'scripts/verify-site-identity.ts',
      'vite.config.ts',
      'index.html',
      'public/robots.txt',
      'public/sitemap.xml',
      'public/404.html',
      'package.json',
      '.github/workflows/ci.yml',
      '.github/workflows/deploy-pages.yml',
      'IMPROVEMENTS.md',
      'AGENTS.md',
    ],
    invariants: [
      {
        filePath: 'scripts/siteIdentity.ts',
        requiredSubstrings: [
          '%SITE_URL%',
          'resolveSiteIdentity',
          'GITHUB_REPOSITORY',
          'site-identity-tokens',
        ],
      },
      {
        filePath: 'vite.config.ts',
        requiredSubstrings: ['siteIdentityPlugin'],
      },
      {
        filePath: 'scripts/verify-site-identity.ts',
        requiredSubstrings: ['rel="canonical"', 'Sitemap:', '<loc>', '404.html', '--base'],
      },
      {
        filePath: 'package.json',
        requiredSubstrings: ['"verify:site-identity"'],
      },
      {
        filePath: '.github/workflows/ci.yml',
        requiredSubstrings: ['npm run verify:site-identity -- --base='],
      },
      {
        filePath: '.github/workflows/deploy-pages.yml',
        requiredSubstrings: ['bun scripts/verify-site-identity.ts --base='],
      },
    ],
    restorePlaybook: [
      'Keep both token passes in `site-identity-tokens`: `transformIndexHtml` (order `pre`) for `index.html` and `closeBundle` for the `public/` files Vite copies verbatim.',
      'Never re-introduce a hardcoded owner, repository or `/Pedigree/` path in `index.html`, `public/robots.txt`, `public/sitemap.xml` or `public/404.html`; author the URL once in `package.json#homepage`.',
      'Keep base-path precedence as explicit `--base` (including `/`, which must win over the homepage path for root and custom-domain deploys), then `GITHUB_REPOSITORY`, then the homepage path; reordering it silently breaks subpath or root deployments.',
      'Run `npm run verify:site-identity -- --base=<deployment base>` after every build; it is the only check that reads the emitted canonical, robots and sitemap URLs and the 404 redirect against the base actually used.',
    ],
  },
  {
    id: 'IMP-120',
    title: 'Development Rename Reaches Files, Symbols and the Route Key',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'Renaming only the labels left the old settings-section name everywhere else — file names, component names, prop names, the route key, the guardrails module and the crash-dump filename — so the codebase still called the page by the wrong name.',
    summary:
      'The rename is complete rather than cosmetic: `TechyStuffScreen.tsx` → `DevelopmentScreen.tsx`, `TechyStuffErrorBoundary.tsx` → `DevelopmentErrorBoundary.tsx`, `domain/techyStuffGuardrails.ts` → `domain/developmentGuardrails.ts` (test included), `onOpenTechyStuff` → `onOpenDevelopment`, `onBackToTechyStuff` → `onBackToDevelopment`, and the `techyStuff` route key → `development` across the route table, `WorkspaceRoute`, the settings launcher and the isolated boundary mounts. The crash-dump filename became `pedigree-development-fault-*.txt`. Registry text, rationales, the extraction inventory and the generated docs were rewritten to match, and `src/App.tsx`’s boot-entry checksum was regenerated again in the same commit. One fallout fix: the OPFS multi-vault restore test legitimately takes ~6s in a full parallel suite, so `vitest.config.ts` now sets a 15s test timeout instead of letting a slow machine fail the build.',
    files: [
      'src/components/DevelopmentScreen.tsx',
      'src/components/DevelopmentErrorBoundary.tsx',
      'src/domain/developmentGuardrails.ts',
      'src/domain/__tests__/developmentGuardrails.test.ts',
      'src/App.tsx',
      'src/domain/improvementRegistry.ts',
      'vitest.config.ts',
    ],
    invariants: [
      {
        filePath: 'src/components/DevelopmentScreen.tsx',
        requiredSubstrings: ['DevelopmentScreen'],
        rationale:
          'The screen file anchors the rename; if it disappears the rest of the renames are dangling.',
      },
      {
        filePath: 'src/domain/developmentGuardrails.ts',
        requiredSubstrings: ['evaluateStorageQuotaForOperation'],
        rationale:
          'The guardrails module carries the page policy; it must stay findable under the new name.',
      },
      {
        filePath: 'src/App.tsx',
        requiredSubstrings: ['DevelopmentScreen'],
        forbiddenSubstrings: ['techyStuff'],
        rationale:
          'The route key was the last place the old section title survived in code.',
      },
    ],
    restorePlaybook: [
      'The page, its files and its route key are all “development”; only historical changelog prose may still name the old section.',
      'Any rename touching `src/App.tsx` must regenerate its boot-entry checksum in the same commit.',
    ],
  },
  {
    id: 'IMP-121',
    title: 'Sync-Conflict Slice Leaves Prop Drilling',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    userIntent:
      'The Import/Export hub was handed conflicts and their two actions as props it only forwarded to one panel, so every conflict change re-rendered the whole hub and the derived open-conflict list was rebuilt on every render.',
    summary:
      'First slice of the milestone 5 context split: `hooks/barnStore/syncConflictSlice.tsx` now carries `syncConflicts`, its two actions and a memoised `openConflicts` list on their own context, and `SyncConflictSliceProvider` wraps the hub in `App.tsx`. The hub no longer declares `syncConflicts`, `onResolveSyncConflict` or `onDismissSyncConflict`; it reads the slice, which also means the open list keeps one identity per conflict-array change instead of one per render. `useBarnStore` still returns the same keys, so the contract snapshot is untouched. `selectOpenConflicts` is pure and unit-tested.',
    files: [
      'src/hooks/workspaceStore/syncConflictSlice.tsx',
      'src/hooks/__tests__/syncConflictSlice.test.ts',
      'src/components/ImportExportHubScreen.tsx',
      'src/App.tsx',
      'src/domain/improvementRegistry.ts',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/syncConflictSlice.tsx',
        requiredSubstrings: [
          'selectOpenConflicts',
          'SyncConflictSliceProvider',
          'useSyncConflictSlice',
        ],
        rationale:
          'The slice is the only place the open-conflict list is derived; losing it re-introduces per-render filtering.',
      },
      {
        filePath: 'src/components/ImportExportHubScreen.tsx',
        requiredSubstrings: ['useSyncConflictSlice'],
        forbiddenSubstrings: ['onResolveSyncConflict', 'onDismissSyncConflict'],
        rationale:
          'The hub reads conflicts from the slice; re-adding the props restarts prop drilling for the next screen.',
      },
    ],
    restorePlaybook: [
      'Wrap any consumer that needs conflicts in `<SyncConflictSliceProvider>`; it throws outside one, by design.',
      'Keep `useBarnStore` returning every key it did before the split — slices are additional ways in, not removals.',
      'Add the next slice the same way: provider at the route, derived lists memoised inside it.',
    ],
  },
  {
    id: 'IMP-122',
    title: 'Append-Only Ledgers Generated From Their Registries',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    rejected:
      'Keeping a hand-appended ledger tail that regeneration carries over. It lost because two writers had already drifted ten lines in PRM-003/PRM-004, and once appends moved to the registry the region logic rendered the new contract entry and then cut it back out of the file.',
    userIntent:
      'IMPROVEMENTS.md and PROMPT_CHANGES.md were hand-maintained and generated at the same time, so the append-only header vanished on regeneration and their prose silently drifted from the registries.',
    summary:
      'Both ledgers open with a contract header emitted by `src/domain/ledgerContract.ts` (`formatLedgerHeader`), and their registries carry optional `decidedOn`/`status`/`rejected` ledger fields that render the documented `## YYYY-MM-DD — title` shape. `npm run regen:ledgers` writes each ledger from its registry, and `npm run verify:improvements` / `npm run verify:prompts` fail on a missing header, a malformed new entry, or any line that differs from a fresh registry render — so appending means a registry entry plus regeneration, never a hand edit. The formatter\'s shared module also joins the `improvement-registry` manual chunk, because leaving it outside split the facade from its parts and rebuilt the `not iterable` chunk cycle; `npm run verify:site-identity` likewise defaults to the base the build resolves (flag, then `GITHUB_REPOSITORY`, then `homepage`) instead of assuming the domain root.',
    files: [
      'IMPROVEMENTS.md',
      'PROMPT_CHANGES.md',
      'src/domain/ledgerContract.ts',
      'src/domain/improvementRegistry.ts',
      'src/domain/promptRegistry.ts',
      'src/domain/improvements/types.ts',
      'src/domain/__tests__/ledgerContract.test.ts',
      'scripts/regen-ledgers.ts',
      'scripts/verify-improvements.ts',
      'scripts/verify-prompts.ts',
      'scripts/verify-site-identity.ts',
      'vite.config.ts',
      'package.json',
      'AGENTS.md',
      'GEMINI.md',
      'CLAUDE.md',
    ],
    invariants: [
      {
        filePath: 'src/domain/ledgerContract.ts',
        requiredSubstrings: [
          'export function formatLedgerHeader',
          'export function evaluateLedgerContract',
          'export function evaluateLedgerFreshness',
        ],
        rationale:
          'The header, the entry-shape gate and the freshness comparison must stay in one module, or the two ledgers drift apart again.',
      },
      {
        filePath: 'scripts/verify-improvements.ts',
        requiredSubstrings: ['evaluateLedgerFreshness'],
        rationale:
          'A ledger checked only for its header still drifts; the improvement verifier must compare the file with the registry render.',
      },
      {
        filePath: 'scripts/verify-prompts.ts',
        requiredSubstrings: ['evaluateLedgerFreshness'],
        rationale:
          'The prompt changelog is generated too — stale prose there is exactly the drift this gate exists to catch.',
      },
      {
        filePath: 'package.json',
        requiredSubstrings: ['regen:ledgers'],
        rationale:
          'Appending means registry plus regeneration; without the command the documented workflow cannot be followed.',
      },
    ],
    restorePlaybook: [
      'Keep `formatLedgerHeader` as the only source of the ledger header and run `npm run regen:ledgers` after every registry change.',
      'Add the ledger fields (`decidedOn`, `status`, `rejected`) to new registry entries; never hand-edit the generated ledgers.',
    ],
  },
  {
    id: 'IMP-123',
    title: 'Vault State Moves to Its Own Slice',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The Import/Export hub accepted four vault collections and five vault actions as props and forwarded every one to a backup panel, so a single new vault snapshot re-rendered the whole hub.',
    summary:
      'Second slice of the milestone 5 split: `hooks/barnStore/vaultSlice.tsx` carries the vault collections, the five vault actions and memoised counts, and `VaultSliceProvider` wraps the hub inside the conflict provider. The hub no longer declares `opfsSupported`, `opfsVaultBackups`, `rollingBackups`, `archivedHerdBundles`, `onSaveManualOpfsVaultBackup`, `onCreateVerifiedPreUpgradeBackup`, `onRestoreOpfsVaultBackup`, `onDeleteOpfsVaultBackup` or `onRestoreRollingBackup`; it reads them from `useVaultSlice()`, which throws outside the provider. `useBarnStore` still returns all 200 keys, so the contract snapshot is untouched.',
    files: [
      'src/hooks/workspaceStore/vaultSlice.tsx',
      'src/components/ImportExportHubScreen.tsx',
      'src/App.tsx',
      'src/domain/improvementRegistry.ts',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/vaultSlice.tsx',
        requiredSubstrings: ['VaultSliceProvider', 'useVaultSlice', 'vaultBackupCount'],
        rationale:
          'The slice is the only place the vault counts are derived; losing it hands the panels back their per-render filtering.',
      },
      {
        filePath: 'src/components/ImportExportHubScreen.tsx',
        requiredSubstrings: ['useVaultSlice'],
        forbiddenSubstrings: ['onSaveManualOpfsVaultBackup?:', 'opfsVaultBackups?:'],
        rationale:
          'The hub reads vault state from the slice; reinstating optional vault props restarts prop drilling.',
      },
    ],
    restorePlaybook: [
      'Wrap a consumer in `<VaultSliceProvider>` before calling `useVaultSlice()`; the hook throws outside one by design.',
      'Keep `useBarnStore` returning every key it did before the split — slices are additional ways in, not removals.',
      'Next slice on the same pattern: sync state (`syncOperations`, backup status), then drop the pass-through props.',
    ],
  },
  {
    id: 'IMP-124',
    title: 'Sync State Moves to Its Own Slice',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The Import/Export hub accepted the outbox, backup status, storage-protection status and the whole backup-sync/cloud-sync action surface as nineteen props it only forwarded to the sync and backup panels, so any outbox or cloud-sync change re-rendered the hub.',
    summary:
      'Third slice of the milestone 5 split: `hooks/barnStore/syncStateSlice.tsx` carries `backupStatus`, `syncOperations`, `backupSyncStatus`, `pruneSyncWarning`, `storageStatus`, `cloudSyncState`, `cloudSyncBusy`, their twelve backup-sync/cloud-sync actions and a memoised `pendingOperationCount`, and `SyncStateSliceProvider` wraps the hub inside the vault provider. The hub no longer declares any of those nineteen props; it reads them from `useSyncStateSlice()`, which throws outside the provider. `useBarnStore` still returns all 200 keys, so the contract snapshot is untouched. `selectPendingOperationCount` is pure and unit-tested.',
    files: [
      'src/hooks/workspaceStore/syncStateSlice.tsx',
      'src/hooks/__tests__/syncStateSlice.test.ts',
      'src/components/ImportExportHubScreen.tsx',
      'src/App.tsx',
      'src/domain/improvementRegistry.ts',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/syncStateSlice.tsx',
        requiredSubstrings: ['SyncStateSliceProvider', 'useSyncStateSlice', 'pendingOperationCount'],
        rationale:
          'The slice is the only place the outbox count is derived; losing it hands the sync panel back its per-render length.',
      },
      {
        filePath: 'src/components/ImportExportHubScreen.tsx',
        requiredSubstrings: ['useSyncStateSlice'],
        forbiddenSubstrings: ['syncOperations?:', 'cloudSyncBusy?:', 'backupSyncStatus?:'],
        rationale:
          'The hub reads sync state from the slice; reinstating optional sync props restarts prop drilling.',
      },
    ],
    restorePlaybook: [
      'Wrap a consumer in `<SyncStateSliceProvider>` before calling `useSyncStateSlice()`; the hook throws outside one by design.',
      'Keep `useBarnStore` returning every key it did before the split — slices are additional ways in, not removals.',
      'Remaining milestone 5 work is rev-keyed memoised selectors for the derived lists; no store key may be dropped.',
    ],
  },
  {
    id: 'IMP-125',
    title: 'Rev-Keyed Memoised Species Selectors',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      '`baseSpeciesData` re-filtered and re-sorted every collection whenever the snapshot object changed identity, which any settings or outbox write does, so an untouched collection paid a full localeCompare sort on every store write.',
    summary:
      'Final milestone 5 item: `hooks/barnStore/speciesSelectors.ts` owns the twenty per-collection species selectors that used to be inline in `baseSpeciesData`, plus the photo index. Each is memoised by `memoizeByCollectionRev` on `collectionRevKey`, an FNV-1a signature over every row\'s `id`/`_rev`, so a write to one collection no longer re-filters or re-sorts the other nineteen, and an unchanged collection keeps the array identity the downstream memos compare. The cache is bounded at 64 entries; `resetSpeciesSelectorCache` clears it for tests. Sorting, filtering, task archived-animal exclusion and photo ordering are unchanged, and `useBarnStore` still returns all 200 keys.',
    files: [
      'src/hooks/workspaceStore/speciesSelectors.ts',
      'src/hooks/__tests__/speciesSelectors.test.ts',
      'src/hooks/useWorkspaceStore.ts',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/speciesSelectors.ts',
        requiredSubstrings: [
          'collectionRevKey',
          'memoizeByCollectionRev',
          'selectSpeciesAnimals',
          'selectSpeciesPhotoIndex',
        ],
        rationale:
          'The rev signature is what makes reuse safe; losing it either drops the memo or serves stale rows.',
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['selectSpeciesAnimals', 'selectSpeciesPhotoIndex'],
        forbiddenSubstrings: ['const animals = snapshot.animals'],
        rationale:
          'The store must read the memoised selectors; the inline derivation is what this item removed.',
      },
    ],
    restorePlaybook: [
      'Keep every selector a pure function of one collection and the species name — the cache key assumes it.',
      'Bump the entity `_rev` on every write; a silent field edit would serve a stale list until the next revision.',
      'Call `resetSpeciesSelectorCache()` in a test that reuses ids and revisions with different content.',
    ],
  },
  {
    id: 'IMP-126',
    title: 'Selector Cache Flushed on Dataset Replacement',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The rev-keyed selector cache keyed on row ids and revisions could not tell a restored or imported dataset from the one it replaced: a backup holding the same ids at the same revisions with different field values would have been served from the old cache.',
    summary:
      'Every selector cache key is now scoped to a dataset generation. `invalidateSpeciesSelectorCache()` bumps the generation and clears the cache, and it is called by `runDestructiveRestore` after the replace (and after a rollback replace) plus at every wholesale dataset entry point in the store: JSON backup import, archive import, delta import, archived-herd restore, platform import and SQLite import. Ordinary writes keep reusing the cache, because they do not replace the dataset. Three selector tests document the collision and prove the flush, and `restoreOrchestrator.test.ts` proves the restore path itself flushes before the replacement is observable.',
    files: [
      'src/hooks/workspaceStore/speciesSelectors.ts',
      'src/hooks/workspaceStore/restoreOrchestrator.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/hooks/__tests__/speciesSelectors.test.ts',
      'src/hooks/__tests__/restoreOrchestrator.test.ts',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/speciesSelectors.ts',
        requiredSubstrings: ['invalidateSpeciesSelectorCache', 'datasetEpoch'],
        rationale:
          'The generation is the only guard between a restore and a stale list; losing it silently reintroduces the hazard.',
      },
      {
        filePath: 'src/hooks/workspaceStore/restoreOrchestrator.ts',
        requiredSubstrings: ['invalidateSpeciesSelectorCache'],
        rationale:
          'All restores share this path, so the flush belongs here rather than in each caller.',
      },
      {
        // The wholesale-entry imports live in the backup file slice now (IMP-293); the flush has to
        // travel with them or an import can render against the previous dataset's cache.
        filePath: 'src/hooks/workspaceStore/useBackupFileTransfers.ts',
        requiredSubstrings: ['invalidateSpeciesSelectorCache'],
        rationale:
          'Imports bypass the restore orchestrator and need their own flush.',
      },
    ],
    restorePlaybook: [
      'Call `invalidateSpeciesSelectorCache()` in any new path that replaces the snapshot wholesale, before the replacement can render.',
      'Never rely on revision signatures alone for cross-dataset identity — restores reuse ids and revisions.',
      'Keep the generation bump ahead of the cache clear so in-flight entries cannot be re-keyed to the old dataset.',
    ],
  },
  {
    id: 'IMP-127',
    title: 'Render-Level Store Harness',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'Every store test so far was a pure-function test or a key snapshot, so the loops that actually break \u2014 a real React commit, a write through the adapter, a snapshot that comes back as a new object, derived selectors and their memo re-running, and a restore replacing the dataset underneath them \u2014 had no coverage at all.',
    summary:
      'Milestone 7 starts with `hooks/__tests__/barnStoreIntegration.test.tsx`, a jsdom render-level harness driving `useBarnStore` through `renderHook`, and `hooks/__tests__/support/memoryStorageAdapter.ts`, a typed in-memory `StorageAdapter` that upserts and deletes by method name, cascades animal deletes to photos and care logs, and returns a deep copy per `loadSnapshot` so the hook sees the browser\'s new-object-per-reload shape. All four loops are covered: a save through the store appearing in the derived species list, a JSON replace import serving the restored rows for the same ids and revisions (the IMP-126 guard, proven through the store rather than the selector alone), an OPFS archive offload that writes the bundle and reloads the stub-only barn, and a peer field collision that is logged then resolved through the store. The shared in-memory OPFS tree moved to `storage/__tests__/support/inMemoryOpfs.ts` so the storage tests and the harness use one mock. `jsdom`, `@testing-library/react`, its `@testing-library/dom` peer and `fake-indexeddb` are dev dependencies.',
    files: [
      'src/hooks/__tests__/workspaceStoreIntegration.test.tsx',
      'src/hooks/__tests__/support/memoryStorageAdapter.ts',
      'src/storage/__tests__/support/inMemoryOpfs.ts',
      'package.json',
    ],
    invariants: [
      {
        filePath: 'src/hooks/__tests__/workspaceStoreIntegration.test.tsx',
        requiredSubstrings: ['@vitest-environment jsdom', 'renderHook', 'importJsonBackup'],
        rationale:
          'Without the jsdom environment or a real render the file silently degrades to the same unit-level coverage it replaces.',
      },
      {
        filePath: 'src/hooks/__tests__/support/memoryStorageAdapter.ts',
        requiredSubstrings: ['replaceSnapshot', 'loadSnapshot', 'structuredClone'],
        rationale:
          'A shallow adapter that hands back the same object would hide the identity bugs the harness exists to catch.',
      },
    ],
    restorePlaybook: [
      'Keep the adapter honest: every write must be visible to the next `loadSnapshot`, and the snapshot must come back as a new object.',
      'Enter a species route (`setRoute(\'herd\')`) before asserting derived lists; non-species routes return empty lists by design.',
      'Keep `fake-indexeddb/auto` imported before the store so the outbox and conflict log persist as they do in the browser.',
    ],
  },
  {
    id: 'IMP-128',
    title: 'Checksum-Level Restore Verification',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'Restores verified only row counts, so a backup that landed the right number of animals with the wrong field values passed verification and silently overwrote the barn.',
    summary:
      'Adds `domain/snapshotChecksum.ts`: a canonical SHA-256 over the snapshot (sorted keys, collections sorted by id, photo and receipt payloads and backup bookkeeping excluded) built on the engine\'s `sha256HexPure`. `runDestructiveRestore` now takes `verifyChecksum` and, after re-reading what the adapter committed, compares the checksum as well as the counts; a mismatch rolls the previous barn back exactly like a count mismatch and throws `Restore checksum verification failed`. Both restore callers (OPFS vault and rolling) enable it. Canonicalisation is required because a committed read is a lightweight-photo read: hashing raw bytes would false-fail every successful restore.',
    files: [
      'src/domain/snapshotChecksum.ts',
      'src/domain/__tests__/snapshotChecksum.test.ts',
      'src/hooks/workspaceStore/restoreOrchestrator.ts',
      'src/hooks/workspaceStore/useOpfsVaultActions.ts',
      'src/hooks/workspaceStore/useRollingBackupActions.ts',
      'src/hooks/__tests__/restoreOrchestrator.test.ts',
    ],
    invariants: [
      {
        filePath: 'src/domain/snapshotChecksum.ts',
        requiredSubstrings: ['computeSnapshotChecksum', 'sha256HexPure', 'VOLATILE_KEYS'],
        rationale:
          'Volatile payload exclusion is what keeps checksum verification from failing every real restore.',
      },
      {
        filePath: 'src/hooks/workspaceStore/restoreOrchestrator.ts',
        requiredSubstrings: ['verifyChecksum', 'computeSnapshotChecksum', 'Restore checksum verification failed'],
        rationale:
          'A restore path without the checksum gate only proves the row count survived.',
      },
      {
        filePath: 'src/hooks/workspaceStore/useOpfsVaultActions.ts',
        requiredSubstrings: ['verifyChecksum: true'],
        rationale:
          'Every restore plan must opt into the checksum check, or the default leaves it off.',
      },
    ],
    restorePlaybook: [
      'Never hash photo dataUrl payloads: the committed read is lightweight, so compare records, not bytes.',
      'A checksum mismatch must roll back exactly like a count mismatch, using the pre-restore safety snapshot.',
      'Add new volatile fields to `VOLATILE_KEYS` when a read path changes their presence.',
    ],
  },
  {
    id: 'IMP-129',
    title: 'Prompt Changelog Wires Up Like the Improvements Ledger',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    rejected:
      'Requiring `Supersedes` as the opt-in condition. It reads well for a revision but makes the contract branch unreachable for a first kept version, so no prompt entry could ever render the documented shape.',
    userIntent:
      'The prompt changelog was generated like IMPROVEMENTS.md but every entry still rendered the legacy `### PRM-0NN:` block, and its status vocabulary could not name the entry that replaced it.',
    summary:
      '`PromptChangeEntry` now opts into the contract shape on `decidedOn` + `version` + `commitShaOrTag` alone, renders `Supersedes:` only when the entry has a previous version, and renders `Status: superseded by <entry>` through a new `supersededBy` field — the same shape and status vocabulary the improvement ledger uses, with `Prompt:`/`Supersedes:` as the prompt-specific fields. `evaluateLedgerContract` drops `Supersedes` from the prompt required fields (it stays validated for shape whenever present) and accepts `superseded by <entry>` there.',
    files: [
      'src/domain/promptRegistry.ts',
      'src/domain/ledgerContract.ts',
      'src/domain/__tests__/ledgerContract.test.ts',
      'src/domain/__tests__/promptRegistry.test.ts',
      'PROMPT_CHANGES.md',
    ],
    invariants: [
      {
        filePath: 'src/domain/promptRegistry.ts',
        requiredSubstrings: [
          'supersededBy',
          'entry.decidedOn && entry.version',
          'superseded by ${entry.supersededBy}',
        ],
        rationale:
          'Prompts must opt in without a Supersedes line and keep the shared `superseded by <entry>` status, or the two ledgers diverge again.',
      },
      {
        filePath: 'src/domain/ledgerContract.ts',
        requiredSubstrings: [
          "'prompt-changes': ['Prompt', 'Why', 'Changed', 'Status']",
          'superseded(?: by \\S.*)?',
          'omit for a first version',
        ],
        rationale:
          'The shape gate must require only the fields every kept prompt version has, and the header must say Supersedes is optional.',
      },
    ],
    restorePlaybook: [
      'Keep the prompt opt-in at `decidedOn` + `version` + `commitShaOrTag`; add `Supersedes` only when a previous kept version exists.',
      'When a prompt version is replaced, set `status: superseded` with `supersededBy` naming the replacing entry, then run `npm run regen:ledgers`.',
    ],
  },
  {
    id: 'IMP-130',
    title: 'The Prompt Ledger Rejects Half-Opted-In Entries',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    rejected:
      'Relying on review to catch it. The bug this closes was a field combination the formatter ignored in silence, so a check that only runs when someone notices cannot be the gate.',
    userIntent:
      'An entry that set `decidedOn` but not `version` or `commitShaOrTag` rendered as a legacy `### PRM-` block with no failure, so a change could look logged while only part of it was.',
    summary:
      '`findLedgerOptInViolations` in `src/domain/promptRegistry.ts` reports any entry that sets a ledger field without all three opt-in fields (`decidedOn`, `version`, `commitShaOrTag`), and any `status: superseded` entry that does not name its replacement in `supersededBy`; `npm run verify:prompts` fails with the missing field names. Entries with no ledger fields stay legacy and pass, so the older prompt entries are untouched.',
    files: [
      'src/domain/promptRegistry.ts',
      'scripts/verify-prompts.ts',
      'src/domain/__tests__/promptRegistry.test.ts',
    ],
    invariants: [
      {
        filePath: 'src/domain/promptRegistry.ts',
        requiredSubstrings: ['findLedgerOptInViolations', 'LEDGER_OPT_IN_FIELDS', 'supersededBy'],
        rationale:
          'The formatter falls back to the legacy block whenever the opt-in is incomplete; without this check that fallback is silent again.',
      },
      {
        filePath: 'scripts/verify-prompts.ts',
        requiredSubstrings: ['findLedgerOptInViolations', 'half-opted-in'],
        rationale:
          'A helper nothing calls is not a gate — the prompt verifier must run it and fail on it.',
      },
    ],
    restorePlaybook: [
      'Keep `findLedgerOptInViolations` called from `scripts/verify-prompts.ts` and in its pass condition, not just imported.',
      'Log a prompt version with all three opt-in fields, or with none at all.',
    ],
  },
  {
    id: 'IMP-131',
    title: 'Documentation Pass: Layer READMEs, Gate Map and Corrected Doc Paths',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'After the Alpha 3 slice work, the docs no longer described the tree: README/CONTRIBUTING/CLAUDE listed a six-gate verification suite that had grown to ten, ARCHITECTURE still pointed at the pre-split registry path, the module folders with the most new structure (engine, features, storage, barn-store slices, scripts, improvements) had no README, and the registry part headers claimed 85 entries when part 05 alone held 59.',
    summary:
      'Adds `docs/README.md` (documentation index plus generated-file rules), `scripts/README.md` (every gate, allowlist, build dependency and failure meaning), and layer READMEs for `src/engine`, `src/features`, `src/storage`, `src/hooks/barnStore` and `src/domain/improvements`. Corrects the verification and registry paths in `README.md`, `CONTRIBUTING.md`, `CLAUDE.md`, `ARCHITECTURE.md`, `docs/ARCHITECTURE_GUIDE.md` and `AGENTS.md`; points the CI description at the gates `ci.yml` actually runs; rewrites the contradictory iOS placeholder README to defer to the Apple contracts; appends a dated delta to `EXTRACTION_INVENTORY.md` instead of rewriting its audit; and fixes the five registry part-module headers plus the restore-orchestrator license header order (it sat below an import). Adds JSDoc to the rev-keyed species selectors, the React-free store ports and the restore payload/deps contracts. A second pass documents the highest-traffic modules by import count: `models.ts` (202 importers), `inputSanitization`, `syncAndExports`, `syncOutbox`, `pedigreeCalculator`, `imageOptimizationSpec`, `backupVault`, `geneticsEngine`, `carrierGenetics`, `showResults`, `alerts`, `deviceCapability` and `backupArchive` in the domain; `storageProtection`, `crashLogger`, `storageProbes`, `deviceCapabilityDetector`, `webImageOptimizer` and `offThreadWorkerClient` in storage; and `webFileActions`, `useAsyncSubmitLock` and `useAccessibleDialog` in utils.',
    files: [
      'README.md',
      'CONTRIBUTING.md',
      'CLAUDE.md',
      'ARCHITECTURE.md',
      'AGENTS.md',
      'EXTRACTION_INVENTORY.md',
      'docs/README.md',
      'docs/ARCHITECTURE_GUIDE.md',
      'scripts/README.md',
      'src/engine/README.md',
      'src/features/README.md',
      'src/storage/README.md',
      'src/hooks/workspaceStore/README.md',
      'src/domain/improvements/README.md',
      'src/domain/improvements/registry-part-01.ts',
      'src/domain/improvements/registry-part-02.ts',
      'src/domain/improvements/registry-part-03.ts',
      'src/domain/improvements/registry-part-04.ts',
      'src/domain/improvements/registry-part-05.ts',
      'src/hooks/workspaceStore/restoreOrchestrator.ts',
      'src/hooks/workspaceStore/speciesSelectors.ts',
      'src/hooks/workspaceStore/storePorts.ts',
      'src/domain/models.ts',
      'src/domain/inputSanitization.ts',
      'src/domain/syncAndExports.ts',
      'src/domain/syncOutbox.ts',
      'src/domain/pedigreeCalculator.ts',
      'src/domain/imageOptimizationSpec.ts',
      'src/domain/backupVault.ts',
      'src/domain/geneticsEngine.ts',
      'src/domain/carrierGenetics.ts',
      'src/domain/showResults.ts',
      'src/domain/alerts.ts',
      'src/domain/deviceCapability.ts',
      'src/domain/backupArchive.ts',
      'src/storage/storageProtection.ts',
      'src/storage/crashLogger.ts',
      'src/storage/storageProbes.ts',
      'src/storage/deviceCapabilityDetector.ts',
      'src/storage/webImageOptimizer.ts',
      'src/storage/offThreadWorkerClient.ts',
      'src/utils/webFileActions.ts',
      'src/utils/useAsyncSubmitLock.ts',
      'src/utils/useAccessibleDialog.ts',
      'ios-wrapper/README.md',
      '.github/WORKFLOWS_GUIDE.md',
    ],
    invariants: [
      {
        filePath: 'README.md',
        requiredSubstrings: ['npm run verify', 'docs/README.md', 'scripts/README.md'],
        rationale:
          'The front page is where a new contributor gets the command list; a stale list sends them to a subset of the gates.',
      },
      {
        filePath: 'docs/README.md',
        requiredSubstrings: ['store-contract.md', 'src/hooks/workspaceStore/README.md', 'regen:ledgers'],
        rationale:
          'The index is only useful if it reaches the contract, the module maps and the generated-file rule.',
      },
      {
        filePath: 'scripts/README.md',
        requiredSubstrings: ['verify:chunks', 'verify:site-identity', 'regen:ledgers'],
        rationale:
          'The build-dependent gates and the one writing command are exactly the ones people forget.',
      },
      {
        filePath: 'src/hooks/workspaceStore/README.md',
        requiredSubstrings: ['runDestructiveRestore', 'invalidateSpeciesSelectorCache', 'verify:contract'],
        rationale:
          'The two rules that cause data loss when forgotten, plus the gate that guards the key surface.',
      },
    ],
    restorePlaybook: [
      'When a gate or npm script changes, update `scripts/README.md` and the command blocks in README, CONTRIBUTING and CLAUDE in the same change.',
      'Keep generated files generated: edit the registry and run `npm run regen:ledgers`, never the ledger.',
      'If a folder gains a second concern or a new contract, add or update its README rather than growing the top-level one.',
    ],
  },
  {
    id: 'IMP-132',
    title: 'Storage Adapters Exercised Through Their Failure Arms',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'Branch coverage sat at 41% with the storage layer weakest (webSqliteAdapter 36%, sqliteIdbPersistence 32%, browserStorageAdapters 0%), and the untaken arms were exactly the offline failure paths: QuotaExceededError purge-and-retry, VersionError recovery, corrupt vault envelopes and a returning user whose IndexedDB was evicted.',
    summary:
      'Adds `src/storage/__tests__/quotaRecoveryAndIdbAdapters.test.ts` and `src/storage/__tests__/opfsVaultCorruption.test.ts` (23 tests). The first drives `executeIdbWriteWithQuotaRecovery` through success, non-quota rethrow, purge-then-succeed, quota-again (actionable message), non-quota retry failure and a throwing purge; exercises `OpfsStorageAdapter` purge-and-rewrite after QuotaExceededError, non-quota propagation, the unsupported-runtime throw, and `IndexedDbStorageAdapter` VersionError reset/no-reset plus batch quota retry with and without `onQuotaExceeded`, using deterministic hand-built fake IndexedDB/OPFS factories rather than the network or a browser. The second covers a structurally invalid vault envelope (rejects instead of importing partial data), empty and missing `/backups` namespaces, a corrupt `vault-index.json` that self-heals into a loadable backup, sentinel/backup/empty wiped-storage detection, and the `dumpIndexedDbDatabaseToOpfs` rescue dump written before a destructive reset.',
    files: [
      'src/storage/__tests__/quotaRecoveryAndIdbAdapters.test.ts',
      'src/storage/__tests__/opfsVaultCorruption.test.ts',
      'src/domain/improvements/registry-part-05.ts',
    ],
    invariants: [
      {
        filePath: 'src/storage/__tests__/quotaRecoveryAndIdbAdapters.test.ts',
        requiredSubstrings: ['executeIdbWriteWithQuotaRecovery', 'onQuotaExceeded', 'resetOnVersionError'],
        rationale:
          'The quota-retry and VersionError-reset branches are the ones that silently regress when an adapter is refactored.',
      },
      {
        filePath: 'src/storage/__tests__/opfsVaultCorruption.test.ts',
        requiredSubstrings: ['loadOpfsVaultBackup', 'detectReturningUserWipedStorage', 'dumpIndexedDbDatabaseToOpfs'],
        rationale:
          'A corrupt backup must fail loudly and an evicted user must still be recognised; both are data-loss paths if untested.',
      },
    ],
    restorePlaybook: [
      'Keep the adapters on hand-built fake IndexedDB/OPFS factories: no browser, no network, deterministic failure injection.',
      'When an adapter adds a retry or fallback arm, add the failing case to these files rather than a happy-path assertion.',
      'If a threshold in `vitest.config.ts` moves, re-measure first and raise the ratchet in the same change as the tests that earned it.',
    ],
  },
  {
    id: 'IMP-133',
    title: 'Ledger Opt-In Gates for New Entries & Prompt Verification in CI',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'Both ledger gates only rejected half-opted-in entries, so a brand-new prompt revision or improvement could still be logged in the old `### IMP-` / `### PRM-` shape simply by omitting every ledger field — and `verify:prompts` ran nowhere in CI, so prompt drift only failed on the author\'s machine.',
    summary:
      'Pins the pre-contract IDs (`LEGACY_PROMPT_ENTRY_IDS` PRM-001–PRM-008, `LEGACY_IMPROVEMENT_ENTRY_IDS` IMP-001–IMP-121) so every entry outside them must carry the ledger fields: `findLedgerOptInViolations` / `findLedgerPinViolations` in `src/domain/promptRegistry.ts` and `findImprovementLedgerOptInViolations` / `findImprovementLedgerPinViolations` in `src/domain/improvementRegistry.ts`, the pin checks running in both directions so an exemption cannot outlive its entry. Adds `npm run verify:prompts` to the `ci`, `deploy-pages`, `release` and `build-android-apk` workflows that already ran `verify:improvements`.',
    files: [
      'src/domain/promptRegistry.ts',
      'src/domain/improvementRegistry.ts',
      'scripts/verify-prompts.ts',
      'scripts/verify-improvements.ts',
      '.github/workflows/ci.yml',
    ],
    invariants: [
      {
        filePath: 'src/domain/promptRegistry.ts',
        requiredSubstrings: ['LEGACY_PROMPT_ENTRY_IDS', 'findLedgerPinViolations'],
        rationale:
          'A new prompt revision must not be able to render legacy by omission; only the pinned IDs may skip the opt-in, and a stale pin must fail.',
      },
      {
        filePath: 'src/domain/improvementRegistry.ts',
        requiredSubstrings: ['LEGACY_IMPROVEMENT_ENTRY_IDS', 'findImprovementLedgerOptInViolations'],
        rationale:
          'The same hole existed for improvements: without the pinned list, a new entry with no `decidedOn` rendered a legacy block and passed.',
      },
      {
        filePath: '.github/workflows/ci.yml',
        requiredSubstrings: ['verify:prompts'],
        rationale:
          'A gate that only runs locally is advice; CI has to fail on prompt drift before a merge lands.',
      },
    ],
    restorePlaybook: [
      'Log a new improvement with `decidedOn` (plus `status`/`rejected` where they apply) and a new prompt revision with all three of `decidedOn`, `version`, `commitShaOrTag`.',
      'When an old entry opts into the contract, delete its ID from `LEGACY_*_ENTRY_IDS` — the pin gate fails until the list is pruned.',
      'Keep `npm run verify:prompts` in `ci.yml` beside `verify:improvements`, and run `npm run regen:ledgers` after touching a registry.',
    ],
  },
  {
    id: 'IMP-134',
    title: 'Tier A Screens and the Backup/Export Surfaces Render-Tested',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The suite had one render-level file against 53 components and 68k lines, so a selector, a dialog gate or a save-lock regression could reach the user with every gate green. The owner asked for the Tier A screens — the ones where a rendering bug looks like data loss — and then the backup/export surfaces to be tested the same way.',
    summary:
      'Adds 26 jsdom render tests in three files. `tierARecoveryAndEditor.render.test.tsx` covers `WipedStorageRecoveryModal` (hidden without a context, restore-with-count, restore failure surfaced as an alert, Start Fresh behind an explicit confirm, rolling-snapshot restore by key), `ArchivedHerdsModal` (closed render, OPFS-unsupported explanation with a disabled toggle, name/species filtering, delete behind a confirm, restore-to-active options), `UnifiedBackupVaultPanel` (empty state, manual save with note, failed save as an alert rather than a success claim, confirm-before-restore, confirm-before-delete for rolling snapshots) and `AnimalEditorModal` (edit-mode dialog naming the animal, save of the prefilled draft, cancel without saving). `backupExportSurfaces.render.test.tsx` renders `ImportExportHubScreen` inside the conflict/vault/sync-state slice providers, asserting the exporters workspace lists the built-in formats, the section tabs switch to system backup and imports, and the engine/species context renders; plus `DiagnosticsAndSupportPanel` health scan through the real `analyzeBarnDataHealth` and the absence of the auto-repair action on a healthy barn. `speciesSwitch.render.test.tsx` switches species through the real store hook and asserts the derived slice swaps, the selection clears, and records never leak across hubs.',
    files: [
      'src/components/__tests__/tierARecoveryAndEditor.render.test.tsx',
      'src/components/__tests__/backupExportSurfaces.render.test.tsx',
      'src/hooks/__tests__/speciesSwitch.render.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
    ],
    invariants: [
      {
        filePath: 'src/components/__tests__/tierARecoveryAndEditor.render.test.tsx',
        requiredSubstrings: ['WipedStorageRecoveryModal', 'Confirm Restore', 'Confirm Delete'],
        rationale:
          'A recovery or delete that fires without its confirm step is the most expensive rendering regression in the app.',
      },
      {
        filePath: 'src/components/__tests__/backupExportSurfaces.render.test.tsx',
        requiredSubstrings: ['SyncStateSliceProvider', 'VaultSliceProvider', 'BUILTIN_NON_NATIVE_EXPORTERS'],
        rationale:
          'The hub reads three slice contexts; dropping one provider breaks the screen for every caller, and the exporter list is the surface users export through.',
      },
      {
        filePath: 'src/hooks/__tests__/speciesSwitch.render.test.tsx',
        requiredSubstrings: ['selectSpeciesWorkspace', 'selectedAnimalId'],
        rationale:
          'Species isolation is the domain invariant; a switch that keeps the old selection leaks one herd into another.',
      },
    ],
    restorePlaybook: [
      'Render screens through their real slice providers and callbacks; do not mock the component under test.',
      'Assert user-visible text, roles and the callback contract, plus surfaced alerts — never whole-DOM snapshots.',
      'Tier A tests belong in jsdom files named `*.render.test.tsx`; keep pure units out of them so the slow tier stays small.',
    ],
  },
  {
    id: 'IMP-136',
    title: 'SQLite Snapshot Readers and Mutation Helpers Split Out of the Adapter',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'webSqliteAdapter.ts was still 2,609 lines and carried three unrelated jobs inside one class: connection lifecycle, reading every barn table back into a snapshot, and its own copies of the transaction envelope, batch-write and multi-row-delete loops. A new entity had to re-implement the transaction handling to add a batch save or a cascade delete.',
    summary:
      'Adds `src/storage/sqliteSnapshotReaders.ts` (`readSnapshotFromDatabase`, `queryObjectsFromDb`, `mapAnimalRow`, lightweight-photo projections, missing-table tolerance) and `src/storage/sqliteMutationHelpers.ts` (`runSqliteTransaction`, `writeRowsInTransaction`, `deleteRowsForIds`). The adapter drops 2,609 → 2,352 lines and now describes statements instead of loop-and-transaction plumbing: `saveEntityBatch` calls `writeRowsInTransaction`, and `deleteAnimalsBatch`/`deleteTasksBatch` pass their cascade SQL to `deleteRowsForIds`. New `sqliteSnapshotReaders.test.ts` and `sqliteMutationHelpers.test.ts` (10 tests) cover name ordering, malformed JSON falling back without dropping the row, lightweight payload stripping, a missing optional table, commit, rollback-and-rethrow, empty batches, and multi-statement deletes.',
    files: [
      'src/storage/sqliteSnapshotReaders.ts',
      'src/storage/sqliteMutationHelpers.ts',
      'src/storage/__tests__/sqliteSnapshotReaders.test.ts',
      'src/storage/__tests__/sqliteMutationHelpers.test.ts',
      'src/storage/webSqliteAdapter.ts',
      'EXTRACTION_INVENTORY.md',
      'docs/plans/handoff-modularity-reusability.yaml',
      'src/domain/improvements/registry-part-05.ts',
    ],
    invariants: [
      {
        filePath: 'src/storage/sqliteSnapshotReaders.ts',
        requiredSubstrings: ['readSnapshotFromDatabase', 'queryObjectsFromDb', 'lightweightPhotos'],
        rationale:
          'The lightweight-photo projection is the difference between a fast boot and a 40 MB snapshot read; it has to stay next to the readers that apply it.',
      },
      {
        filePath: 'src/storage/webSqliteAdapter.ts',
        requiredSubstrings: ["from './sqliteSnapshotReaders'", 'deleteRowsForIds', 'writeRowsInTransaction'],
        rationale:
          'The adapter must keep delegating snapshot reads and batch mutations instead of growing a second copy of either loop.',
      },
    ],
    restorePlaybook: [
      'Snapshot reads belong in `sqliteSnapshotReaders.ts`; a new table is one query plus one mapper call there, not a new adapter method.',
      'Batch writes and multi-row deletes belong in `sqliteMutationHelpers.ts`; pass statements, do not re-open a transaction by hand.',
      'Keep the missing-table tolerance in `safeTableQuery` — older imported databases legitimately lack the newer tables.',
    ],
  },
  {
    id: 'IMP-137',
    title: 'Handoff Closure Must Scan Every Handoff File',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'Finishing one handoff was reported as `NO PENDING WORK` while `docs/plans/handoff-modularity-reusability.yaml` still had seven open steps. The workflow only ever looked at the file it was reading, so a second open handoff was invisible at the exact moment a run decided it was done.',
    summary:
      '`prompts/resume_backlog_plan_prompt.md` and `prompts/start_new_backlog_prompt.md` now require scanning **every** `handoff-*.yaml`, name the failure mode they prevent, and treat a finished file as not a finished directory: the run re-scans `docs/plans/` after each closure and continues the next open handoff. The run-end rule in the resume prompt now says the run ends only when every open handoff and plan is empty. `GEMINI.md` emits one `PENDING HANDOFF` line per open file and reserves `NO PENDING WORK` for a directory with no open steps, with the same re-scan rule in the Resume protocol.',
    files: [
      'prompts/resume_backlog_plan_prompt.md',
      'prompts/start_new_backlog_prompt.md',
      'GEMINI.md',
      'src/domain/improvements/registry-part-05.ts',
    ],
    invariants: [
      {
        filePath: 'GEMINI.md',
        requiredSubstrings: ['PLANS: mine=', 'held=', '--verbose'],
        rationale:
          'The status line is the first thing a run reports; if it can name only one file, a second open handoff stays invisible.',
      },
      {
        filePath: 'prompts/resume_backlog_plan_prompt.md',
        requiredSubstrings: [
          're-scan `docs/plans/handoff-*.yaml` after every closure',
          'List **every** open `handoff-*.yaml`',
        ],
        rationale:
          'The resume path decides when a run is finished, so the all-files scan and the re-scan rule have to live there.',
      },
      {
        filePath: 'prompts/start_new_backlog_prompt.md',
        requiredSubstrings: [
          'scan every `handoff-*.yaml`, not just the first',
          'a finished file is not a finished directory',
        ],
        rationale:
          'The backlog gate is the other place that can start unrelated work while a handoff is still open.',
      },
    ],
    restorePlaybook: [
      'Never report `NO PENDING WORK` from the file in hand: list `docs/plans/handoff-*.yaml` and read every `status:` block first.',
      'After closing a handoff, re-scan the directory before moving to a backlog item or ending the run.',
      'When a new prompt is added to this workflow, give it the same all-files scan rather than a single-file check.',
    ],
  },
  {
    id: 'IMP-138',
    title: 'Coverage Ratchet Raised and the CSV Exporter Executed End to End',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The coverage floors were still set against the 48/40/34/49 baseline, roughly four points under the post-render-test measurement, so a new untested module could absorb the render gains before the gate noticed. The hub tests also only proved the exporter registry rendered, never that an export produced a file.',
    summary:
      'Raises the `vitest.config.ts` floors to statements 51, branches 42, functions 37 and lines 53 — one point under the re-measured 52.69 / 43.02 / 38.77 / 54.11 — and records the measurement and its rationale in the config comment. Adds an end-to-end exporter test: `backupExportSurfaces.render.test.tsx` now mocks only `downloadTextFile` from `webFileActions` (via `importOriginal`, keeping every other export real), locates the Herd Roster Spreadsheet card, clicks its export button, and asserts the download received a `.csv` filename, a `text/csv` MIME type, a UTF-8 BOM, the `Species` header and a real animal tattoo from the snapshot, then that the panel reports its artifact summary through `role="status"`.',
    files: [
      'vitest.config.ts',
      'src/components/__tests__/backupExportSurfaces.render.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
    ],
    invariants: [
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ['thresholds:', 'src/domain/**', 'src/components/**', 'src/hooks/**'],
        rationale:
          'The ratchet is the only thing that stops an untested module from diluting the render and storage gains; a floor left below the measurement is a silent allowance. These tokens track the latest ratchet, raised with IMP-146.',
      },
      {
        filePath: 'src/components/__tests__/backupExportSurfaces.render.test.tsx',
        requiredSubstrings: ['downloadTextFileMock', 'Herd Roster Spreadsheet', "getByRole('status')"],
        rationale:
          'Only a click that reaches the download layer proves the exporter runs; asserting the registry list alone would pass with every exporter broken.',
      },
    ],
    restorePlaybook: [
      'Re-measure before moving a floor, and keep it one point under the measured number so the ratchet stays achievable but tight.',
      'Stub only the boundary in an end-to-end UI test: mock the download call, keep the exporter registry, snapshot and CSV serializer real.',
      'Assert the artifact contract (filename, MIME type, BOM, header, a real record) rather than a snapshot of generated text.',
    ],
  },
  {
    id: 'IMP-139',
    title: 'Ratchet Tests That Freeze the Pinned Legacy ID Lists',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The pinned legacy lists made the opt-in gates sound, but nothing stopped the lists themselves from growing: appending a new entry ID to `LEGACY_*_ENTRY_IDS` exempts that entry from the contract without touching a verifier, so the gate could be bypassed by pinning.',
    summary:
      'Adds a ratchet test per registry — `ratchets the pinned legacy prompt IDs so the exemption list can never grow` and its improvement counterpart — that compares the exported pin list against a frozen expected snapshot, so any added, removed or reordered ID fails the suite. Extending an exemption now takes a deliberate, reviewable edit to the expectation and the pin list together instead of a one-line append.',
    files: [
      'src/domain/__tests__/promptRegistry.test.ts',
      'src/domain/__tests__/improvementRegistry.test.ts',
      'src/domain/improvements/registry-part-05.ts',
      'src/domain/improvements/rationales.ts',
    ],
    invariants: [
      {
        filePath: 'src/domain/__tests__/promptRegistry.test.ts',
        requiredSubstrings: ['ratchets the pinned legacy prompt IDs', 'pinnedSnapshot'],
        rationale:
          'The pin list is the only exemption from the opt-in; without a frozen snapshot a new PRM ID can be appended and skip the gate silently.',
      },
      {
        filePath: 'src/domain/__tests__/improvementRegistry.test.ts',
        requiredSubstrings: ['ratchets the pinned legacy improvement IDs', 'pinnedSnapshot'],
        rationale:
          'The improvement pins need the same ratchet, or a `decidedOn`-less entry passes simply by being added to the list.',
      },
    ],
    restorePlaybook: [
      'Keep both ratchet tests comparing `[...LEGACY_*_ENTRY_IDS]` to a frozen snapshot with `toEqual`, not a length-only assertion.',
      'To pin a genuinely old entry, change the snapshot and the list in one reviewable commit and state why that entry cannot opt in.',
      'Prefer opting an entry into the contract and pruning its pin over widening an exemption.',
    ],
  },
  {
    id: 'IMP-140',
    title: 'Store Entity CRUD and Backup Import Controllers',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      '`src/hooks/useBarnStore.ts` was still 7,676 lines because every flat collection repeated the same write by hand: queue the mutation, look up the previous row, allocate a revision, persist, diff it into the outbox, reload, toast. Thirteen save/delete pairs differed only in their builder and copy, and both file imports (JSON backup and archive) carried their own copy of the same destructive install order, so a fix to one import did not reach the other.',
    summary:
      'Adds `src/hooks/barnStore/entityCrudController.ts` (`saveEntityRecord` / `deleteEntityRecord` over one `EntityCrudPorts` bundle: serial queue, revision allocation, field-level outbox diff with `ignoreFields` and create-only `outboxRow`, reload, toast, failure report) and `src/hooks/barnStore/backupImportController.ts` (`installImportedSnapshot` owning the shared replace/merge order: safety snapshot, photo-cache purge, conflict attention flags and alert, stripped backup bookkeeping, sync-state and recovery-context reset, reload). Cages, ledger entries, processing logs, youth project books, client contacts, waitlist entries, feed batches, wool harvests, mileage logs, journal entries and judge clubs/assignments/expenses now delegate to the CRUD controller; both imports delegate to the installer. `useBarnStore.ts` drops 7,676 → 6,986 lines with the 200-key contract snapshot unchanged, plus 16 new tests (`entityCrudController.test.ts`, `backupImportController.test.ts`). Collections with cross-entity effects (show legs, feed-batch allocations, reservation occupancy) and the ~40 hand-wired sub-hook ports stay in the store for the next slice.',
    files: [
      'src/hooks/workspaceStore/entityCrudController.ts',
      'src/hooks/workspaceStore/backupImportController.ts',
      'src/hooks/__tests__/entityCrudController.test.ts',
      'src/hooks/__tests__/backupImportController.test.ts',
      'src/hooks/useWorkspaceStore.ts',
      'IMPROVEMENTS.md',
      'MODULES.md',
      'docs/plans/handoff-modularity-reusability.yaml',
      'src/domain/improvements/registry-part-05.ts',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/entityCrudController.ts',
        requiredSubstrings: ['saveEntityRecord', 'deleteEntityRecord', '__delete__'],
        rationale:
          'Every flat collection must write through this one path; a collection that hand-rolls its own queue/revision/outbox order is how the copies drifted apart.',
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['saveEntityRecord', 'deleteEntityRecord', 'installImportedSnapshot'],
        rationale:
          'The store must keep delegating to the controllers rather than re-growing inline CRUD bodies or a second import install order.',
      },
      {
        filePath: 'src/hooks/workspaceStore/backupImportController.ts',
        requiredSubstrings: ['installImportedSnapshot', 'stripRestoredBackupBookkeeping', 'clearLocalSyncAndBackupReminderState'],
        rationale:
          'A destructive replace must always take the safety snapshot, strip backup bookkeeping and reset sync state; that order only stays correct while there is one implementation of it.',
      },
    ],
    restorePlaybook: [
      'A new flat collection gets a spec (`readRows`, `build`, `persist`, `describe`, `failureLabel`) and a `useCallback` pair over `entityCrudPorts`; do not copy the old inline body.',
      'Collections whose save touches other rows (show legs, feed-batch allocations, reservation occupancy) keep their own action until they get a controller that also owns the cascade.',
      'A new file format imports through `installImportedSnapshot`; decode it, then pass `mode` and the safety note, and word the toast in the caller.',
    ],
  },
  {
    id: 'IMP-141',
    title: 'Barn Store Cascade Controllers and One Shared Slice-Port Bundle',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The remaining store actions that touch more than one row (show legs, feed-batch allocations, reservation waitlist sync, task calendar export) still hand-rolled the whole queue/diff/reload sequence, and every one of the nine `use*` slices was wired by hand with the same ten capabilities — a capability added at one call site could be silently missing at another.',
    summary:
      'Extends `entityCrudController` with a `cascade` hook (related rows written before the outbox flush, sharing the primary row timestamp and operations batch), an `afterSave` hook whose text is appended to the toast, and an `onAborted` hook for builders that reject a draft; delete specs gain `cascade` and an optional `message`. Shows now delegate their leg-counter cascade, feed batches their linked-allocation cascade, feed allocations their batch/cage stock cascade, reservations their waitlist status cascade and tasks their calendar-export side effect, all through the one controller. Adds `src/hooks/barnStore/slicePorts.ts` (`SliceCorePorts`, `SLICE_CORE_PORT_KEYS`, `createSliceCorePorts`) and spreads one memoised `sliceCorePorts` bundle into all nine slices, so a shared capability is wired once; `slicePorts.test.ts` proves at compile time that every slice\'s declared core capabilities are satisfied by the bundle. `useBarnStore.ts` drops 6,986 → 6,743 lines (7,676 at the start of this phase) with the 200-key contract snapshot unchanged.',
    files: [
      'src/hooks/workspaceStore/entityCrudController.ts',
      'src/hooks/workspaceStore/slicePorts.ts',
      'src/hooks/__tests__/slicePorts.test.ts',
      'src/hooks/__tests__/entityCrudController.test.ts',
      'src/hooks/useWorkspaceStore.ts',
      'IMPROVEMENTS.md',
      'MODULES.md',
      'docs/plans/handoff-modularity-reusability.yaml',
      'src/domain/improvements/registry-part-05.ts',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/slicePorts.ts',
        requiredSubstrings: ['SliceCorePorts', 'SLICE_CORE_PORT_KEYS', 'createSliceCorePorts'],
        rationale:
          'The shared bundle and its key list are the wiring contract; a slice that needs a new shared capability must take it from here, not from the store.',
      },
      {
        filePath: 'src/hooks/workspaceStore/entityCrudController.ts',
        requiredSubstrings: ['EntitySaveCascadeContext', 'EntityDeleteCascadeContext', 'afterSave'],
        rationale:
          'Cascades must run inside the same queue slot and operations batch as the row that caused them, or a crash between the two writes leaves related rows permanently out of step.',
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['sliceCorePorts'],
        rationale:
          'The store must keep spreading the shared bundle into every slice instead of wiring one by hand.',
      },
      {
        filePath: 'src/hooks/workspaceStore/useShowAndFeedActions.ts',
        requiredSubstrings: ['applyShowLegDeltasAction'],
        rationale:
          'Show leg maths stays one helper used by both save and delete (IMP-282).',
      },
    ],
    restorePlaybook: [
      'An action that writes related rows belongs on the controller with a `cascade`; that is how the related rows share the primary row timestamp, revision allocation and outbox batch.',
      'Never wire a slice by hand: spread `sliceCorePorts` and add only that slice\'s own capabilities.',
      'A slice that needs a new shared capability adds it to `SliceCorePorts` and `SLICE_CORE_PORT_KEYS`; the test tuple then fails until every slice agrees on the shape.',
    ],
  },
  {
    id: 'IMP-142',
    title: 'Retire the Domain Binary/Archive Compatibility Shims',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      '`src/domain/binaryEncoding.ts` and `src/domain/importers/archiveAndCsvUtils.ts` were eight-line re-export shims kept alive for six callers plus three tests. They advertised the engine path as optional, so new code could keep importing through the domain and quietly re-couple the domain layer to what was meant to be the extracted engine surface.',
    summary:
      'Every caller now imports `@engine/binaryEncoding` and `@engine/codecs/archiveAndCsvUtils` directly: the four importer consumers (`herdBossImporter`, `pedigreeOcrParser`, `universalPedigreeImporter`, `csvColumnMapper`), `backupVault`, `backupArchive`, and the three test files. Both shim files are deleted, IMP-052\'s invariant on `backupVault.ts` now requires the engine path, and `EXTRACTION_INVENTORY.md` records the retirement instead of listing the shims as pending.',
    files: [
      'src/domain/binaryEncoding.ts',
      'src/domain/importers/archiveAndCsvUtils.ts',
      'src/domain/importers/herdBossImporter.ts',
      'src/domain/importers/pedigreeOcrParser.ts',
      'src/domain/importers/universalPedigreeImporter.ts',
      'src/domain/importers/csvColumnMapper.ts',
      'src/domain/backupVault.ts',
      'src/domain/backupArchive.ts',
      'EXTRACTION_INVENTORY.md',
      'IMPROVEMENTS.md',
      'MODULES.md',
      'src/domain/improvements/registry-part-04.ts',
      'src/domain/improvements/registry-part-05.ts',
    ],
    invariants: [
      {
        filePath: 'src/domain/backupVault.ts',
        requiredSubstrings: ["from '@engine/binaryEncoding'"],
        rationale:
          'The vault must import encoding helpers straight from the engine module; the domain re-export that used to sit in between is gone.',
      },
      {
        filePath: 'src/domain/importers/universalPedigreeImporter.ts',
        requiredSubstrings: ["from '@engine/codecs/archiveAndCsvUtils'"],
        rationale:
          'Importers read archive/CSV helpers from the engine codec module, which is what makes the domain layer droppable later.',
      },
      {
        filePath: 'EXTRACTION_INVENTORY.md',
        requiredSubstrings: ['retired in IMP-142'],
        rationale:
          'The inventory must not advertise deleted shims as available entry points.',
      },
    ],
    restorePlaybook: [
      'Import `@engine/binaryEncoding` and `@engine/codecs/archiveAndCsvUtils` directly; do not recreate a domain re-export.',
      'Before deleting a shim, codemod every caller (production and test) in one change; a partially migrated shim is worse than none.',
      'Update the inventory and any registry invariant that names the old path in the same change, or the ledger advertises a file that no longer exists.',
    ],
  },
  {
    id: 'IMP-143',
    title: 'Ledger Gates Reject Impossible Dates and Dangling Replacements',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The gates checked that the ledger fields were present but never what they said: `decidedOn: 2026-13-45` rendered an impossible heading and passed both verifiers, and a `supersededBy: PRM-999` typo was accepted even though no such entry exists, so the replacing entry could never be found.',
    summary:
      'Adds `isRealCalendarDate` to `src/domain/ledgerContract.ts` (UTC round-trip, so `2026-13-45` and `2026-02-30` fail while a real leap day passes) and uses it in both opt-in gates. Each gate now also resolves `supersededBy` against the registry it is validating, so a replacement that names no entry is reported instead of being rendered as fact. Both checks live beside the existing violation list, so `verify:improvements` and `verify:prompts` fail with the entry ID and the offending value.',
    files: [
      'src/domain/ledgerContract.ts',
      'src/domain/promptRegistry.ts',
      'src/domain/improvementRegistry.ts',
      'src/domain/__tests__/promptRegistry.test.ts',
      'src/domain/__tests__/improvementRegistry.test.ts',
      'src/domain/improvements/registry-part-05.ts',
      'src/domain/improvements/rationales.ts',
    ],
    invariants: [
      {
        filePath: 'src/domain/ledgerContract.ts',
        requiredSubstrings: ['isRealCalendarDate', 'Date.UTC'],
        rationale:
          'A regex-shaped date is not a real date; only a UTC round-trip rejects an impossible month or day while keeping leap days valid.',
      },
      {
        filePath: 'src/domain/promptRegistry.ts',
        requiredSubstrings: ['isRealCalendarDate', 'knownIds'],
        rationale:
          'The prompt gate has to validate the value it renders into the heading and resolve `supersededBy`, or a typo becomes a permanent dangling reference.',
      },
      {
        filePath: 'src/domain/improvementRegistry.ts',
        requiredSubstrings: ['isRealCalendarDate', 'knownIds'],
        rationale:
          'The improvement gate needs the same two checks; otherwise only one ledger rejects impossible dates and dangling replacements.',
      },
      {
        filePath: 'src/domain/__tests__/promptRegistry.test.ts',
        requiredSubstrings: ['rejects an impossible decidedOn', 'real calendar date'],
        rationale:
          'The rejection has to be asserted, not assumed: the impossible month, the missing February day and the leap day pin the boundary.',
      },
      {
        filePath: 'src/domain/__tests__/improvementRegistry.test.ts',
        requiredSubstrings: ['rejects an impossible decidedOn', 'real calendar date'],
        rationale:
          'Both gates are separate functions, so each needs its own value-validation test rather than one shared expectation.',
      },
    ],
    restorePlaybook: [
      'Keep `isRealCalendarDate` in `src/domain/ledgerContract.ts` and call it from both gates whenever `decidedOn` is set.',
      'Resolve `supersededBy` against the entries being validated; a replacement must be an entry in the same registry.',
      'Extend the boundary tests with any new date rule rather than deleting the impossible-month and missing-day cases.',
    ],
  },
  {
    id: 'IMP-144',
    title: 'Diagnostics Panel Drops In-Flight Refreshes After Unmount',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'CI kept failing the render tests with `ReferenceError: window is not defined` from a state update dispatched by `DiagnosticsAndSupportPanel`, so a suite that passes locally would go red on an unrelated commit — the failure looked like the ledger work and was not.',
    summary:
      '`refreshDiagnostics` performs two awaited reads and then sets four state slices with no mounted check, and it is started by the mount effect, the diagnostic-log subscription and the 15-second interval. When the panel unmounted while those reads were in flight, React scheduled the update against a torn-down jsdom document and the file reported an unhandled error after its tests finished. The panel now keeps an `isMountedRef` (the same pattern as `SuggestionsBacklogScreen`) and drops a refresh result when it is no longer mounted. This fixes the cause in the component: the test keeps unmounting through Testing Library `cleanup()` rather than being skipped, retried or wrapped. A regression test unmounts in the same tick as the mount refresh and asserts the guarded tail never runs; removing the guard makes it fail with the late applications counted.',
    files: [
      'src/components/DiagnosticsAndSupportPanel.tsx',
      'src/components/__tests__/backupExportSurfaces.render.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'src/domain/improvements/rationales.ts',
    ],
    invariants: [
      {
        filePath: 'src/components/DiagnosticsAndSupportPanel.tsx',
        requiredSubstrings: ['isMountedRef', 'if (!isMountedRef.current) return'],
        rationale:
          'The awaits in `refreshDiagnostics` can resolve after unmount; without this guard the update is dispatched into a document that no longer exists.',
      },
      {
        filePath: 'src/components/__tests__/backupExportSurfaces.render.test.tsx',
        requiredSubstrings: ['drops a diagnostics refresh that resolves after the panel unmounts', 'readEmergencyTraceSpy'],
        rationale:
          'That call sits inside the guarded tail of `refreshDiagnostics`, so a spy on it is the only signal React exposes: an update on an unmounted root is a silent no-op.',
      },
    ],
    restorePlaybook: [
      'Keep the `isMountedRef` check after the awaits in `refreshDiagnostics`, before any `setState` call.',
      'Treat a post-teardown state update as a component bug, not a test-ordering problem: fix the guard instead of skipping, retrying or serialising the test.',
      'New async handlers that set state after an await need the same check if they can outlive the panel.',
    ],
  },
  {
    id: 'IMP-145',
    title: 'Measure Component→Storage Coupling and Move the Install Prompt Behind an @app Port',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The modularity handoff requires the layer checks to cover components and storage, but nothing measured how many UI files still load a storage module at runtime, so the UI decoupling milestone had no denominator and could regress silently. The install button and offline banner were also the simplest example of a presentational header component reaching into `src/storage/storageProtection` for the PWA prompt and connectivity.',
    summary:
      '`scripts/audit-layers.ts` now counts component→storage runtime imports (type-only imports are erased, so they are exempt) and checks them against `scripts/ui-storage-coupling-budget.json`, a burn-down ledger that may only shrink: a new edge fails the audit, and a cleared edge must be pruned. `scripts/layer-allowlist.json` stays empty, so no legacy exception list was introduced. The counted baseline is 50 edges across 24 component files, and `PWAInstallButton`/`OfflineIndicator` now read `useInstallPromptPort()` from `src/app/ports/installPrompt.tsx`, which owns the storage import and can be replaced through `InstallPromptPortProvider` in a test.',
    files: [
      'scripts/audit-layers.ts',
      'scripts/ui-storage-coupling-budget.json',
      'scripts/layer-allowlist.json',
      'src/app/ports/installPrompt.tsx',
      'src/components/PWAInstallButton.tsx',
      'src/components/DeviceCapabilityCard.tsx',
      'src/components/UnifiedBackupVaultPanel.tsx',
      'src/components/BarnSchedulerGantt.tsx',
      'src/components/CloudAppFolderSyncPanel.tsx',
      'src/components/HealthReferencePanel.tsx',
      'src/components/SettingsAndSyncScreen.tsx',
      'src/components/WipedStorageRecoveryModal.tsx',
      'src/components/__tests__/pwaInstallPort.render.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'MODULES.md',
    ],
    invariants: [
      {
        filePath: 'scripts/audit-layers.ts',
        requiredSubstrings: ['ui-storage-coupling-budget.json'],
        rationale:
          'The burn-down ledger must stay wired into the layer audit; unwiring it would let component coupling creep back unmeasured.',
      },
      {
        filePath: 'src/components/PWAInstallButton.tsx',
        requiredSubstrings: ['useInstallPromptPort'],
        rationale:
          'The install button must consume the @app port rather than importing the storage layer directly.',
      },
    ],
    restorePlaybook: [
      'A component that needs storage behaviour takes an `@app/ports/*` capability (context hook with a browser default plus a provider) or a narrow prop — never a direct `../storage/*` import.',
      'Type-only imports from storage are allowed: they are erased at compile time and create no runtime edge.',
      'After migrating a seam run `npx tsx scripts/audit-layers.ts --write-ui-budget` so the ledger records the smaller set; never edit the budget upward.',
    ],
  },
  {
    id: 'IMP-146',
    title: 'Coverage Expansion: Domain Normalizers, Workspace Screens and Store Actions',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'Only the model layer and a handful of render surfaces were tested while 76 files carried zero executable coverage, so the app\'s largest screens, the JSON sanitizer defaults and the store mutations could regress without a single failing test. The floors also allowed one area\'s gains to pay for another\'s gaps.',
    summary:
      'Adds eight focused test files and ratchets the gate to statements 57, branches 47, functions 43, lines 58 with per-area floors for domain, components, storage, hooks and engine. Coverage moved from 52.75/43.09/38.86/54.17 to 58.03/48.59/44.02/59.38: table-driven normalizer tests for every `models.ts` coercion (including fallbacks and clamps), a messy-backup parse test that drives the JSON sanitizer defaults and both CRM reports, jsdom mounts for the herd, species hub, economics, breeding, pedigree, CRM and print-preview screens against the full sample barn, store mutation tests through the injected memory adapter, and LAN transport capability/controller tests. Each ratchet batch landed with the tests that earned it instead of after the fact.',
    files: [
      'vitest.config.ts',
      'src/domain/__tests__/modelsNormalizers.test.ts',
      'src/domain/__tests__/crmReportsAndBackupSanitization.test.ts',
      'src/components/__tests__/clientCrm.render.test.tsx',
      'src/components/__tests__/screensSmoke.render.test.tsx',
      'src/components/__tests__/printPreview.render.test.tsx',
      'src/hooks/__tests__/workspaceStoreActions.test.tsx',
      'src/engine/storage/__tests__/lanWebRtcTransport.test.ts',
      'src/domain/improvements/registry-part-05.ts',
    ],
    invariants: [
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ['thresholds:', 'src/domain/**', 'src/components/**', 'src/hooks/**'],
        rationale:
          'Global floors plus per-area floors are what stop a new untested screen from riding on the tested domain layer; a missing area floor reopens that trade.',
      },
      {
        filePath: 'src/components/__tests__/screensSmoke.render.test.tsx',
        requiredSubstrings: ['HerdScreen', 'SpeciesDashboardScreen', 'EconomicsLedgerScreen', 'BreedingScreen', 'PedigreeScreen'],
        rationale:
          'These five screens carried the bulk of the zero-coverage statements; a mount that silently disappears would take thousands of statements back to unexecuted.',
      },
    ],
    restorePlaybook: [
      'Measure with the json-summary reporter, rank files by missing statements, and spend the next batch on the area floor that is furthest below its measurement.',
      'For pure domain code, test the fallback and clamp arms the happy path never reaches; that is where the branch coverage sits.',
      'Mount large screens with real fixture data and at least one interaction, not a bare heading assertion, or statements rise while branches stay flat.',
      'Exercise store mutations through the injected memory adapter instead of extracting the hook; the adapter is the existing seam.',
    ],
  },
  {
    id: 'IMP-147',
    title: 'Move the Offline Ideas Backlog Behind an @app Port',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The suggestions screen is a developer screen with no persistence logic of its own, yet it imported `loadCapturedIdeas`, `saveCapturedIdea`, `deleteCapturedIdea` and `clearCapturedIdeas` straight out of `src/storage/capturedIdeasStore`. That was the largest single dependency a screen carried into the storage layer, and it could not be tested without the real offline stores.',
    summary:
      '`src/app/ports/ideasBacklog.tsx` now owns the storage edge as an `IdeasBacklogPort` capability with a browser default and an `IdeasBacklogPortProvider` for injection. `SuggestionsBacklogScreen` and its capture composer read the port through `useIdeasBacklogPort()`, so the screen loads, saves, removes and clears ideas without naming a storage module; three render tests drive the pending list, the remove action and the clear action through a fake port. The component\'s coupling budget drops from 50 to 49 edges.',
    files: [
      'src/app/ports/ideasBacklog.tsx',
      'src/components/SuggestionsBacklogScreen.tsx',
      'src/components/__tests__/suggestionsIdeasPort.render.test.tsx',
      'scripts/ui-storage-coupling-budget.json',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'MODULES.md',
      'EXTRACTION_INVENTORY.md',
    ],
    invariants: [
      {
        filePath: 'src/components/SuggestionsBacklogScreen.tsx',
        requiredSubstrings: ['useIdeasBacklogPort'],
        rationale:
          'The screen must keep reading the offline idea list through the @app port rather than importing capturedIdeasStore directly.',
      },
    ],
    restorePlaybook: [
      'Keep the idea store behind `IdeasBacklogPort`; a new screen operation becomes a method on the port with the browser default, not a direct storage import.',
      'Check the burn-down ledger after the edit (`npx tsx scripts/audit-layers.ts`) and regenerate it with `--write-ui-budget` only when it shrank.',
      'Assert the screen contract through an injected port so the test does not depend on IndexedDB/OPFS being present.',
    ],
  },
  {
    id: 'IMP-148',
    title: 'Coverage Ratchet Raised Again With Feed, Judge, Editor and Importer Tests',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The remaining zero-coverage workspace screens (feed inventory, judge notebook) and the partially covered animal editor and HerdBoss importer were the largest cheap gaps left after IMP-146, and the global floors still sat a full point below the measured values.',
    summary:
      'Adds feed-inventory and judge-notebook mounts to the screen suite, a direct animal-editor render suite (existing animal save draft, cancel without saving, new animal creation) and four malformed-export cases for the HerdBoss importer (quoted commas with CRLF and BOM, duplicate ids kept unique, pedigree stubs synthesized for unmatched sire/dam names, header-only file). Together they moved coverage to 59.05/49.13/44.64/60.45, so the floors rise to 58/48/43/59 and the component floor to 24/17/14/24 and hooks to 45/33/44/46. Numeric floors are pinned by this entry only, so future raises do not rewrite older registry entries.',
    files: [
      'vitest.config.ts',
      'src/components/__tests__/screensSmoke.render.test.tsx',
      'src/components/__tests__/animalEditor.render.test.tsx',
      'src/domain/__tests__/herdBossImporter.test.ts',
      'src/domain/improvements/registry-part-05.ts',
    ],
    invariants: [
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ['thresholds:', 'src/components/**', 'src/domain/**'],
        rationale:
          'The ratchet is the only automated guard that the feed/judge/editor/importer gains cannot be spent by an untested module; the numeric floors live in the newest ratchet entry.',
      },
      {
        filePath: 'src/components/__tests__/animalEditor.render.test.tsx',
        requiredSubstrings: ['Save ${speciesProfile.name}', 'Cancel', 'onSave'],
        rationale:
          'The editor is the only write path for animal records; a suite that stops asserting the save draft or the cancel path would leave that path unverified.',
      },
    ],
    restorePlaybook: [
      'When a screen renders tab-gated sections, assert the heading and the interactive controls rather than text that only appears on a non-default tab.',
      'For an importer, test the malformed export arms: quoted commas, BOM/CRLF, duplicate ids and unmatched pedigree names are where the branches live.',
      'Keep numeric coverage floors pinned in the newest ratchet entry only; older entries should guard the shape of the ratchet, not its historical values.',
    ],
  },
  {
    id: 'IMP-149',
    title: 'Lift the Species Profile Save Out of useBarnStore',
    category: 'species-ux',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      '`useBarnStore` was still a 6,743-line function with no internal seam, so a change to the species editor paid the cost of the whole file and every branch touched the same merge surface. The species save was the largest self-contained workflow left in it (209 lines) and the one with the most branchy rename cascade inside.',
    summary:
      '`src/hooks/barnStore/useSpeciesProfileActions.ts` now owns `saveSpeciesProfile`: a React-free `saveSpeciesProfileAction(deps, profile)` plus a `useSpeciesProfileActions(deps)` wrapper that memoises on the same scalar dependencies the inline callback used. The slice takes the adapter lazily through `getAdapter()` (the ref is still empty while the store boots), receives `nowIsoUtc` instead of importing the storage clock, and imports only the domain normalisers it needs. `useBarnStore.ts` drops from 6,743 to 6,556 lines and keeps assembling the same 200-key return literal, so `storeContract.keys.json` is untouched. Four new tests cover the plain save, the rename cascade (one snapshot replace that moves animals/settings and re-keys dismissed groups), creation of a new profile, and the persistence-failure path.',
    files: [
      'src/hooks/workspaceStore/useSpeciesProfileActions.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/hooks/__tests__/speciesProfileActions.test.ts',
      'src/hooks/workspaceStore/README.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'MODULES.md',
      'EXTRACTION_INVENTORY.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['useSpeciesProfileActions'],
        rationale:
          'The species save must stay in its own slice; the hook is a composer and must not take the rename cascade back inline.',
      },
      {
        filePath: 'src/hooks/__tests__/storeContract.keys.json',
        requiredSubstrings: ['saveSpeciesProfile'],
        rationale:
          'The public key stays part of the frozen 200-key surface even though its implementation now lives in barnStore/.',
      },
    ],
    restorePlaybook: [
      'Keep `speciesProfileAction` React-free and pass adapter access as `getAdapter()`; the adapter ref is null during the first render.',
      'Do not move the `return {` literal out of `useBarnStore` in the same change as a slice move — `storeContract.test.ts` locates it by text and would report a missing literal instead of a diff.',
      'Run the contract test and `npm run verify` after any species rename change; the cascade must still happen in one `replaceSnapshot`.',
    ],
  },
  {
    id: 'IMP-150',
    title: 'Give useBarnStore Section Banners and Move the Inline Return Closures Out',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'After the slice work, `useBarnStore` was still one unbroken 6.5k-line function: a reader had no way to see the seams while scrolling, and the frozen 200-key return literal still carried four closures (`clearStatusMessage`, `clearErrorMessage`, `dismissImportConflictAlert`, `locateConflictsInHerd`) instead of listing the keys a slice already built.',
    summary:
      'Twenty-four banner headings now mark the hook body from the store shell through persistence, startup, calendar delivery, routing, species, animals, adapters, breeding, care logs, shows/feed, ledger, sync, restores, diagnostics and the public surface. The four inline arrows moved to `src/hooks/barnStore/storeNoticeActions.ts` as `createStoreNoticeActions` / `createLocateConflictsInHerd` factories memoised in the hook, so the return literal lists them as keys while `storeContract.keys.json` stays byte-identical. `completeReservationSale` (160 lines, four entity writes in one queue slot) moved to `src/hooks/barnStore/useReservationSale.ts` with a React-free action and a `useReservationSale` wrapper; the hook is now 6,523 lines. Three notice tests and three sale tests pin the moved behaviour.',
    files: [
      'src/hooks/useWorkspaceStore.ts',
      'src/hooks/workspaceStore/storeNoticeActions.ts',
      'src/hooks/workspaceStore/useReservationSale.ts',
      'src/hooks/__tests__/storeNoticeActions.test.ts',
      'src/hooks/__tests__/reservationSale.test.ts',
      'src/hooks/workspaceStore/README.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'MODULES.md',
      'EXTRACTION_INVENTORY.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['createStoreNoticeActions', 'useReservationSale'],
        rationale:
          'The notice closures and the sale workflow must stay in their slices; recreating them inline would put the `return {` literal back in the business of building behaviour.',
      },
      {
        filePath: 'src/hooks/__tests__/storeContract.keys.json',
        requiredSubstrings: ['clearStatusMessage', 'locateConflictsInHerd', 'completeReservationSale'],
        rationale:
          'These keys survived a move of their implementation, which is exactly what the frozen snapshot is there to prove.',
      },
    ],
    restorePlaybook: [
      'Keep section banners as `// ====` blocks directly above the first declaration of a section; they are parsing-neutral and the contract test ignores them.',
      'Notice actions are factories over the store setters, memoised on those setters, so the returned identities stay stable across renders.',
      'A sale completion must still collect every entity diff and call `recordOutboxOps` once, after all four writes.',
    ],
  },
  {
    id: 'IMP-151',
    title: 'Route the Crash Surfaces Through an Injectable Diagnostics Port',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The three surfaces that exist to survive a crash (`CrashErrorBoundary`, `DevelopmentErrorBoundary`, `AsyncErrorToastHost`) each imported the crash logger, the freeze coordinator or the off-thread bundle builder directly, so the recovery UI could not be rendered or exercised without the real offline log stores.',
    summary:
      '`src/app/ports/diagnostics.ts` owns those storage edges as a `DiagnosticsPort` with a module-level injectable (`getDiagnosticsPort` / `setDiagnosticsPort` / `resetDiagnosticsPort`) rather than a React context, because error boundaries are class components whose catch path never sees a provider. The port re-exports the log, notice and paused-job types, and the three components now call it instead of the storage module. Two tests cover the swap/restore cycle and a rendered toast host that receives a notice list from the injected port and dismisses through it. The component→storage ledger drops from 49 to 44 edges across 20 files.',
    files: [
      'src/app/ports/diagnostics.ts',
      'src/components/CrashErrorBoundary.tsx',
      'src/components/DevelopmentErrorBoundary.tsx',
      'src/components/AsyncErrorToastHost.tsx',
      'src/components/__tests__/diagnosticsPort.render.test.tsx',
      'scripts/ui-storage-coupling-budget.json',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'MODULES.md',
      'EXTRACTION_INVENTORY.md',
    ],
    invariants: [
      {
        filePath: 'src/components/AsyncErrorToastHost.tsx',
        requiredSubstrings: ['getDiagnosticsPort'],
        rationale:
          'The toast host must keep reading notices through the port; a direct crashLogger import would restore the UI→storage edge and bypass the injectable.',
      },
      {
        filePath: 'src/components/CrashErrorBoundary.tsx',
        requiredSubstrings: ['getDiagnosticsPort'],
        rationale:
          'A class error boundary cannot use a React context, so its diagnostics must go through the module-level port that tests can replace.',
      },
    ],
    restorePlaybook: [
      'Add a capability to `DiagnosticsPort` with its storage binding in the port file, not by importing storage in the component.',
      'Swap the port only through `setDiagnosticsPort` and always `resetDiagnosticsPort()` in test cleanup, since the module-level port outlives a test file.',
      'After the edit check `npx tsx scripts/audit-layers.ts`; regenerate the ledger with `--write-ui-budget` only when the edge count fell.',
    ],
  },
  {
    id: 'IMP-152',
    title: 'Developer Console and External Importer Render Coverage',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The developer console carried 341 statements with zero executable coverage and the external importer panel sat at 24% even though both are screens a breeder opens to recover from a bad import or a storage problem.',
    summary:
      'Adds a developer-console render suite (mount with host telemetry and the tier matrix, switching between the storage/runtime/logs/maintenance workspaces, the open-all-sections toggle, and the destructive lab staying locked until safety is armed and the exact phrase is typed) and an external-importer suite (starter CSV template download, staging an uploaded file through the stubbed off-thread parser, merging the parsed preview into the barn, and surfacing a parse failure). Together they moved coverage to 59.91/50.12/45.66/61.36, so the floors rise to 58/49/44/60, components to 26/20/16/27, storage to 53/40/48/55 and the engine function floor to 75.',
    files: [
      'vitest.config.ts',
      'src/components/__tests__/developmentConsole.render.test.tsx',
      'src/components/__tests__/externalImporterPanel.render.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
    ],
    invariants: [
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ['thresholds:', "'src/components/**'", "'src/storage/**'"],
        rationale:
          'A later entry pins the current numbers, so this one only guards the shape: per-area thresholds for components and storage must keep existing, because without them the two suites could be deleted while the global gate still passed.',
      },
      {
        filePath: 'src/components/__tests__/developmentConsole.render.test.tsx',
        requiredSubstrings: ['Arm Destructive Controls', 'PURGE TMP', 'onPurgeOpfsTmp'],
        rationale:
          'The phrase gate is the only thing between an operator and a wiped barn; a suite that stops asserting the lock, the wrong-phrase arm and the executed purge would leave that guard unverified.',
      },
      {
        filePath: 'src/components/__tests__/externalImporterPanel.render.test.tsx',
        requiredSubstrings: ['parseExternalImportOffThread', 'onCommitImport'],
        rationale:
          'Imports are the only way external records enter the barn; the stub keeps the test on the panel contract, and the commit assertion is what proves the parsed preview is what gets merged.',
      },
    ],
    restorePlaybook: [
      'For a screen with tab-gated workspaces, click every tab and assert its tabpanel; a single default-tab mount leaves the other workspaces unexecuted.',
      'For a phrase-gated destructive action, assert three states: locked (no input), armed with a wrong phrase (button disabled), armed with the exact phrase (callback fires).',
      'Stub the off-thread parser rather than mocking the whole panel; the staging tray, review queue and merge button are the panel code worth covering.',
    ],
  },
  {
    id: 'IMP-153',
    title: 'Fail the Verify Suite on a Finished Handoff or Plan File',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'Finished plans and handoffs were meant to be deleted as they finished, but nothing enforced it: a completed handoff stayed in `docs/plans/` and came back on every startup as an `EXISTING INCOMPLETE:` notice, so the rule lived only in prose.',
    summary:
      '`npm run verify:plans` (`scripts/verify-plans.ts`) reads every `handoff-*.yaml` and `plan-*.yaml` in `docs/plans/`, treats a file with no `[WIP]`/`[TODO]` step as finished, and fails with the file name plus the one-line fix `git rm docs/plans/<file>`; files that are still open are listed in the PASS line. It is wired into `npm run verify` and into `ci.yml` as its own step, so a finished file can no longer linger silently.',
    files: [
      'scripts/verify-plans.ts',
      'package.json',
      '.github/workflows/ci.yml',
      'AGENTS.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'scripts/verify-plans.ts',
        requiredSubstrings: ['[WIP]', 'git rm docs/plans/', 'process.exit(1)'],
        rationale:
          'Removing the failure path or the printed fix would let a finished file pass silently again, which is exactly the state this entry exists to prevent.',
      },
      {
        filePath: 'package.json',
        requiredSubstrings: ['npm run verify:plans'],
        rationale:
          'The gate only protects the suite while it is inside `npm run verify`; a standalone script nobody calls catches nothing.',
      },
    ],
    restorePlaybook: [
      'A `handoff-*`/`plan-*` file with no `[WIP]`/`[TODO]` line is finished: delete it instead of leaving it for the next startup notice.',
      'Keep the gate inside `npm run verify` and as its own CI step; on failure it reports the file name and the `git rm` fix.',
    ],
  },
  {
    id: 'IMP-154',
    title: 'Drain the Diagnostics Panel and Photo Compression Through @app Ports',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      '`DiagnosticsAndSupportPanel` made twenty direct crash-logger calls and seven photo surfaces compressed uploads by importing `webImageOptimizer`, so the support bundle builder and every editor depended on storage modules they cannot render without.',
    summary:
      'The diagnostics port gained the rest of the log surface (`logDiagnosticEvent`, config read/write, log subscription, emergency trace, clear) and the panel now makes all twenty calls through `getDiagnosticsPort()`. A new `src/app/ports/imageOptimizer.ts` exposes `optimizeImageFile` and `optimizeStagedImporterPhotos` as an injectable `ImageOptimizerPort`, and `AnimalEditorModal`, `AnimalPhotoGallery`, `EconomicsLedgerScreen`, `PrintPreviewModal`, `SettingsAndSyncScreen`, `SpeciesDashboardScreen` and `ExternalImporterPanel` use it. Component→storage coupling drops from 44 to 35 edges across 16 files.',
    files: [
      'src/app/ports/diagnostics.ts',
      'src/app/ports/imageOptimizer.ts',
      'src/components/DiagnosticsAndSupportPanel.tsx',
      'src/components/AnimalEditorModal.tsx',
      'src/components/AnimalPhotoGallery.tsx',
      'src/components/EconomicsLedgerScreen.tsx',
      'src/components/PrintPreviewModal.tsx',
      'src/components/SettingsAndSyncScreen.tsx',
      'src/components/SpeciesDashboardScreen.tsx',
      'src/components/ExternalImporterPanel.tsx',
      'scripts/ui-storage-coupling-budget.json',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'MODULES.md',
      'EXTRACTION_INVENTORY.md',
    ],
    invariants: [
      {
        filePath: 'src/components/DiagnosticsAndSupportPanel.tsx',
        requiredSubstrings: ['getDiagnosticsPort'],
        rationale:
          'Every log read/write in the panel must go through the port; a direct crashLogger import would restore the UI→storage edge.',
      },
      {
        filePath: 'src/components/AnimalEditorModal.tsx',
        requiredSubstrings: ['getImageOptimizerPort'],
        rationale:
          'Photo compression is a capability, not a storage call: the editor must keep using the injectable optimiser.',
      },
    ],
    restorePlaybook: [
      'A storage-backed capability goes into an @app port with its storage binding in the port file; the component only imports the port.',
      'Keep the module-level injectables (`get*Port` / `set*Port` / `reset*Port`) symmetric so tests can restore them in cleanup.',
      'Regenerate the coupling ledger with `--write-ui-budget` only after `audit-layers.ts` shows a smaller set, and never raise it.',
    ],
  },
  {
    id: 'IMP-155',
    title: 'Move the Remaining Screen Crash-Logger Calls Onto the Diagnostics Port',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'Four more screens still imported the crash logger directly: the developer console and the photo gallery for `logDiagnosticEvent`, the import hub for `emitAsyncErrorToast`, and the print preview for the dismiss/isMemory/log quartet.',
    summary:
      '`emitAsyncErrorToast` joined the diagnostics port, and `DevelopmentScreen`, `AnimalPhotoGallery`, `ImportExportHubScreen` and `PrintPreviewModal` now call every one of those functions through `getDiagnosticsPort()`. Component→storage coupling drops from 35 to 31 edges across 15 files, with the remaining edges concentrated in the two big hub screens and a set of single-capability stragglers.',
    files: [
      'src/app/ports/diagnostics.ts',
      'src/components/DevelopmentScreen.tsx',
      'src/components/ImportExportHubScreen.tsx',
      'src/components/PrintPreviewModal.tsx',
      'src/components/AnimalPhotoGallery.tsx',
      'scripts/ui-storage-coupling-budget.json',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'MODULES.md',
      'EXTRACTION_INVENTORY.md',
    ],
    invariants: [
      {
        filePath: 'src/components/ImportExportHubScreen.tsx',
        requiredSubstrings: ['getDiagnosticsPort'],
        rationale:
          'The import hub raises async-error toasts; it must do so through the port rather than importing the log store.',
      },
      {
        filePath: 'src/components/PrintPreviewModal.tsx',
        requiredSubstrings: ['getDiagnosticsPort'],
        rationale:
          'Print failures are logged and toasted through the port, which keeps the modal renderable in tests without the offline log store.',
      },
    ],
    restorePlaybook: [
      'Add the capability to the port first, then replace the call sites; never leave one component importing both the port and the storage module.',
      'Keep `browserDiagnosticsPort` complete: a missing binding is a compile error, which is the intended failure mode.',
    ],
  },
  {
    id: 'IMP-156',
    title: 'Close the Component→Storage Coupling Ledger at Zero',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The last 31 component→storage runtime edges still sat in the two hub screens and a handful of single-capability stragglers, so `scripts/ui-storage-coupling-budget.json` could never reach empty and the `/engine` extraction was blocked behind it.',
    summary:
      'Sixteen `@app/ports` re-export the storage capability each remaining screen needs — storage protection, local sync channels, the off-thread worker, OPFS, device capability detection, freeze coordination, PWA updates, storage probes, photo hydration, weather, vet documents, feed-tag OCR, pedigree OCR, passphrase crypto, the LAN channel and SQLite cache purging — and every component imports the port instead of the storage singleton. The coupling ledger is now `[]`, so the burn-down ratchet is closed rather than merely smaller.',
    files: [
      'src/app/ports/storageProtection.ts',
      'src/app/ports/localSyncChannels.ts',
      'src/app/ports/offThreadWorkerClient.ts',
      'src/app/ports/opfsStorage.ts',
      'src/app/ports/deviceCapabilityDetector.ts',
      'src/app/ports/backgroundFreezeCoordinator.ts',
      'src/app/ports/pwaUpdateManager.ts',
      'src/app/ports/storageProbes.ts',
      'src/app/ports/photoHydration.ts',
      'src/app/ports/weatherForecast.ts',
      'src/app/ports/vetDocsFolder.ts',
      'src/app/ports/feedTagOcr.ts',
      'src/app/ports/pedigreeOcrScanner.ts',
      'src/app/ports/passphraseCrypto.ts',
      'src/app/ports/p2pLanChannel.ts',
      'src/app/ports/webSqliteMaintenance.ts',
      'src/components/DevelopmentScreen.tsx',
      'src/components/ImportExportHubScreen.tsx',
      'scripts/ui-storage-coupling-budget.json',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'MODULES.md',
      'EXTRACTION_INVENTORY.md',
    ],
    invariants: [
      {
        filePath: 'scripts/ui-storage-coupling-budget.json',
        requiredSubstrings: ['[]'],
        rationale:
          'The ledger is a ratchet: an empty array is the finished state, and any new edge belongs in an @app port instead.',
      },
      {
        filePath: 'src/components/DevelopmentScreen.tsx',
        requiredSubstrings: ['../app/ports/'],
        rationale:
          'The developer console reads storage, OPFS, worker and PWA state through ports, so it renders in tests without the storage layer.',
      },
    ],
    restorePlaybook: [
      'Never import `src/storage/*` from `src/components/*` at runtime: add the capability to an `@app/ports` module and import that instead (type-only imports are already exempt).',
      'Regenerate the ledger with `npx tsx scripts/audit-layers.ts --write-ui-budget` after a migration; an empty file is the goal, and `verify:layers` fails if the file is stale in either direction.',
    ],
  },
  {
    id: 'IMP-157',
    title: 'Mount the Memo, Wool, Mileage and Founder Species Panels',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'Four species workspaces that breeders open routinely — the memo pad, the wool harvest panel, the mileage/tax panel and the founder & heritability panel — carried zero executable statements, so their summaries and form transitions were only ever checked by opening the app by hand.',
    summary:
      'Adds `speciesPanels.render.test.tsx`, which mounts each panel against the predefined sample barn: the memo pad saves edited notes on blur, renders them in the formatted view and clears them only through the confirmation gate; the wool panel shows the lifetime totals and 90-day pass badge for a real clip and opens then cancels the harvest form; the mileage panel opens and closes the trip modal; the founder panel renders the heritability cards and switches to the founder-loss ledger table. Coverage rises past 60/50/46/62, so the global floors move to 59/49/45/61 and the component floors to 28/22/18/29.',
    files: [
      'vitest.config.ts',
      'src/components/__tests__/speciesPanels.render.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ['thresholds:', "'src/components/**'", "'src/hooks/**'"],
        rationale:
          'A later entry pins the current numbers, so this one only guards the shape: the per-area thresholds must keep existing, because without them the suites could be deleted while the global gate still passed.',
      },
      {
        filePath: 'src/components/__tests__/speciesPanels.render.test.tsx',
        requiredSubstrings: ['Confirm Clear', 'Founder-Loss Ledger', 'Save Harvest'],
        rationale:
          'These three assertions are the only proof that the clear-notes gate, the tab switch and the harvest form actually render; dropping them would leave the suite counting mounts instead of behaviour.',
      },
    ],
    restorePlaybook: [
      'Mount panels against `buildFullPredefinedSampleSnapshot()` and a local `activeDataFrom()` helper rather than hand-building species data; the sample barn already exercises the populated branches.',
      'When a summary block is gated on a non-empty collection, pass a minimal typed record (see the wool harvest fixture) instead of asserting on the hidden block.',
      'Clear-notes flows need both states: the confirmation prompt after the first click and the executed save after the second.',
    ],
  },
  {
    id: 'IMP-158',
    title: 'Lazy-Load the Home Species Screen Off the Boot Bundle',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'Every workspace route was already code-split except the one every launch renders first: `HomeSpeciesScreen` was still a static import in the boot-locked shell, so its tables, cards and species summaries were parsed and compiled as part of the entry chunk on every cold start, including launches that jump straight to a species workspace.',
    summary:
      'The home view is now declared with the same `lazyNamedRoute` helper as the other 22 routes and rendered inside its own `Suspense` with the `All Species` skeleton, so `src/App.tsx` no longer imports it eagerly. The entry chunk drops from 395,880 to 350,131 bytes (-45,749, -11.6%) and `HomeSpeciesScreen` becomes its own 26,848-byte chunk that Workbox precaches like the rest. Every view module in the shell is now a dynamic import, so rolldown emits one chunk per view without any new grouping rule; the existing `codeSplitting.groups` still pin the vendors, the SQLite/sync storage modules and the domain/registry chunks, and no manual view group was added because grouped screen modules would drag their shared dependencies into a cycle the chunk ratchet rejects. Because the edit touched a boot-locked file at the owner\'s explicit request, `BOOT_ENTRY_LOCK_CHECKSUMS` was regenerated for `src/App.tsx` in the same commit.',
    files: [
      'src/App.tsx',
      'src/domain/improvementRegistry.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/App.tsx',
        requiredSubstrings: ['HomeSpeciesScreen = lazyNamedRoute', 'RouteLoadingFallback label={ROUTE_LABELS.home}'],
        forbiddenSubstrings: ["import { HomeSpeciesScreen } from './components/HomeSpeciesScreen';"],
        rationale:
          'A static home import puts the largest remaining screen back in the entry chunk; the route must keep its lazy declaration and its own skeleton fallback.',
      },
      {
        filePath: 'src/domain/improvementRegistry.ts',
        requiredSubstrings: ["'src/App.tsx': '"],
        rationale:
          'The boot-entry lock only protects the shell while its checksum matches the file; a shell edit that forgets to regenerate this line fails the boot-lock test.',
      },
    ],
    restorePlaybook: [
      'Declare a view with `lazyNamedRoute` and render it inside `RouteErrorBoundary` + `Suspense`, never with a static import in `src/App.tsx`.',
      'Any sanctioned edit to `src/main.tsx`, `src/App.tsx` or `index.html` must regenerate its SHA-256 in `BOOT_ENTRY_LOCK_CHECKSUMS` in the same commit.',
      'Measure the entry chunk before and after (`ls -l dist/assets/index-*.js`); do not add per-view `codeSplitting.groups` entries, because grouping a screen module pulls its shared dependencies into a chunk cycle.',
    ],
  },
  {
    id: 'IMP-159',
    title: 'Prove the Framework Layers Stand Alone Before Any /engine Extraction',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The /engine milestone had one unproven claim left: that `src/engine`, `src/features` and `src/utils` could travel to a standalone package unchanged. `verify:extraction` only typechecked the sources, so three UI tests filed under `src/utils/__tests__` still imported `PrintPreviewModal`, `SearchableParentPicker` and the crash logger and would have broken the moment the directory was copied.',
    summary:
      'Those three tests now live in `src/components/__tests__` next to their subjects, and `scripts/rehearse-engine-extraction.ts` additionally fails when any file in the extracted layers — tests included — resolves a relative import into `src/domain`, `src/app`, `src/storage`, `src/hooks` or `src/components`, which `tsc` could not catch because `tsconfig.engine.json` excludes `__tests__`. The framework layers now name no domain, application, storage, hook or component file at all, so their standalone compile is a real isolation proof rather than a partial one.',
    files: [
      'scripts/rehearse-engine-extraction.ts',
      'src/components/__tests__/printPreviewFileActions.test.ts',
      'src/components/__tests__/printPreviewHelpers.test.ts',
      'src/components/__tests__/parentPickerAndMemory.test.ts',
      'EXTRACTION_INVENTORY.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'docs/plans/handoff-modularity-reusability.yaml',
    ],
    invariants: [
      {
        filePath: 'scripts/rehearse-engine-extraction.ts',
        requiredSubstrings: ['FORBIDDEN_LAYER_RE', 'collectForeignImports'],
        rationale:
          'The extraction rehearsal must name the reach-back check, or a framework test can quietly re-acquire a component dependency.',
      },
    ],
    restorePlaybook: [
      'Keep UI tests in `src/components/__tests__`; a test that renders or asserts on a component is a UI test no matter which pure helper it covers.',
      'Run `npm run verify:extraction` after adding any file to `src/engine`, `src/features` or `src/utils`; it is the only gate that sees test-only imports inside the framework layers.',
    ],
  },
  {
    id: 'IMP-160',
    title: 'Mount the Health Reference and Settings Screens',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The health reference library and the Settings & Sync screen were the two largest remaining modules with zero executable statements (~1,500 lines between them), even though settings is the screen every breeder visits at least once and the health library is what they open when an animal is sick.',
    summary:
      'Adds `healthAndSettingsPanels.render.test.tsx`: the health panel lists the species guide cards, widens the filter from four species guides to every species, opens and closes the preferred-source editor, and renders only the offline vet-PDF pointer for the pdfs section; Settings renders the storage/backup summary, expands the identity section and saves a renamed barn through `onUpdateSettings`, consumes an `openAddSpeciesOnMount` handoff, and expands the storage section from the jump list. Coverage rises to 61.37/51.42/47.29/62.89, so the global floors move to 60/50/46/61 and the component floors to 31/24/19/32.',
    files: [
      'vitest.config.ts',
      'src/components/__tests__/healthAndSettingsPanels.render.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ['thresholds:', "'src/components/**'", "'src/engine/**'"],
        rationale:
          'A later entry pins the current numbers, so this one only guards the shape: the per-area thresholds must keep existing, or the two suites could be deleted while the global gate still passed.',
      },
      {
        filePath: 'src/components/__tests__/healthAndSettingsPanels.render.test.tsx',
        requiredSubstrings: ['All Species (16)', 'Workspace / Farm / Rabbitry Name', 'openAddSpeciesOnMount: true'],
        rationale:
          'These assertions are the only proof that the guide filter widens, the identity field writes through and the add-species handoff is consumed; without them the suite would only count mounts.',
      },
    ],
    restorePlaybook: [
      'Settings renders every section collapsed except the top panel, so expand a section through its jump button before querying the fields inside it.',
      'The health panel filter tabs are labelled with their counts (`Rabbit & General (4)`), so assert the widened filter by comparing `Open Guide` counts rather than by a fixed number.',
      'A whole-panel toggle (Preferred Wiki Sources) carries its state in the button text (`Manage` / `Hide`); assert the flip instead of hunting a separate control.',
    ],
  },
  {
    id: 'IMP-161',
    title: 'Load the SQLite WASM Build On First Storage Call, Not in the Boot Graph',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The 688,280-byte `sql-wasm.wasm` build sat on every cold start: `webSqliteAdapter.ts` imported `sql.js` and `sql-wasm.wasm?url` at module scope, so rolldown put the 58 KB `vendor-sql` chunk in the modulepreload graph and the WASM download began with the boot storage call, i.e. at first contentful paint rather than after it.',
    summary:
      '`webSqliteAdapter.ts` now reaches the SQLite runtime through two memoized dynamic imports (`import(\'sql.js\')` and `import(\'sql.js/dist/sql-wasm.wasm?url\')`) behind `createSqlJsStatic()`, which keeps the existing `Promise.all([...])` that compiles the WASM in parallel with the IndexedDB read. Both promises clear on rejection so a transient chunk or WASM fetch error retries on the next storage call. The build now emits `import("./vendor-sql-*.js")` from `storage-sqlite-*.js` instead of a static edge: the boot graph drops from 31 modulepreloaded files / 1,265,895 bytes to 30 / 1,207,858 bytes (-58,037 B, -56.7 KiB) and `vendor-sql` leaves the first-paint graph. In a production build the 688 KB `sql-wasm.wasm` is requested after FCP (1389 ms against FCP 924 ms, versus 1395 ms against FCP 1396 ms before), while boot and storage still round-trip: `window.__PEDIGREE_BOOT_OK__ === true`, the same 129 controls and 4,121 rendered characters, and the IndexedDB `sqlite_files` store intact across a reload. Time-to-data was then measured in clean browser contexts (service worker unregistered, caches deleted, one static server, three runs per build) to decide whether to defer the boot storage call past first paint as well. That deferral was built (two animation frames plus `requestIdleCallback`) and measured as noise, then reverted: first data 3,167 / 3,358 / 4,663 ms before against 3,496 / 3,024 / 3,019 ms after, FCP 1,728 / 1,880 / 3,172 ms against 1,672 / 1,700 / 1,628 ms, and the WASM request FCP+274 ms against FCP+260 ms — because opening the database is already asynchronous, the idle slot lands within ~30 ms of FCP either way.',
    files: [
      'src/storage/webSqliteAdapter.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/storage/webSqliteAdapter.ts',
        requiredSubstrings: ["import('sql.js')", "import('sql.js/dist/sql-wasm.wasm?url')", 'createSqlJsStatic()'],
        forbiddenSubstrings: ["import initSqlJs from 'sql.js';", "import sqlWasmUrl from 'sql.js/dist/sql-wasm.wasm?url';"],
        rationale:
          'A static import of sql.js or its WASM URL puts the 58 KB vendor-sql chunk back in the modulepreload graph and starts the WASM download with the boot shell; both must stay dynamic imports resolved on the first storage call.',
      },
    ],
    restorePlaybook: [
      'Load `sql.js` and `sql-wasm.wasm?url` with `import()` inside the adapter, never at module scope, and keep the memoized promises so repeated `initialize()`/`inspectRawSqliteBytes()` calls reuse one compile.',
      'Keep the `Promise.all([sqlPromise, storeReadPromise])` shape: the WASM compile and the IndexedDB read must stay concurrent so laziness does not add a serial round trip.',
      'Measure with `dist/index.html` modulepreload entries and `performance.getEntriesByType(\'paint\')` on a production build; the WASM request must land after first-contentful-paint.',
      'If the SQLite boot ever has to leave startup entirely, defer the data render behind a skeleton or an explicit idle/demand trigger — not the boot call: a first-paint gate resolves within ~30 ms of FCP and only adds latency (measured above).',
    ],
  },
  {
    id: 'IMP-162',
    title: 'Mount the Reports, Journal and Bench Screens',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'Three daily-use workspaces — the printable reports catalog, the personal barn journal and the fast sequential entry bench — still had zero executable statements, so their species switching, filter selects and cage-walk queue were only ever exercised by hand.',
    summary:
      'Adds `reportsJournalBench.render.test.tsx`: the catalog lists its reports and switches species, narrows to the Financial category (dropping the calendar reports), and opens a report into its preview; the journal shows its empty state, opens the entry editor and applies the star/category filters; the bench renders the five-cage walk queue, records a weight and commits the entry through `onCommitEntry`, and switches focus mode to BCS. Coverage rises to 61.99/52.01/48.10/63.54, so the global floors move to 60/51/47/62 and the component floors to 33/26/21/34.',
    files: [
      'vitest.config.ts',
      'src/components/__tests__/reportsJournalBench.render.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ['thresholds:', "'src/components/**'", "'src/storage/**'"],
        rationale:
          'A later entry pins the current numbers, so this one only guards the shape: the per-area thresholds must keep existing, or the suites could be deleted while the global gate still passed.',
      },
      {
        filePath: 'src/components/__tests__/reportsJournalBench.render.test.tsx',
        requiredSubstrings: ['Goat Only', 'onCommitEntry', '5★ Only'],
        rationale:
          'These three assertions are the only proof that the catalog really switches species, the bench writes through its commit callback and the journal filters actually run.',
      },
    ],
    restorePlaybook: [
      'The reports category filter is a labelled `<select>`; the header line (`Rabbit Only · N reports · Unit: …`) is split across spans, so assert it against `document.body.textContent`.',
      'The bench disables both save buttons until a draft exists, so a commit test must type a weight into the `Weight Check (…)` field first.',
      'Journal rating is a select (`5★ Only`), but colour categories are toggle buttons; query them by their pressed state rather than by role alone.',
    ],
  },
  {
    id: 'IMP-163',
    title: 'Mount the Photo Gallery, Home Hub and Migration Modal, and Guard the OCR Scanner',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The animal photo gallery, the first-run home screen and the cross-species migration modal were the last three component modules at zero executable statements, and the offline pedigree scanner was at 2% because nothing exercised its file guards.',
    summary:
      'Adds `photoHomeMigration.render.test.tsx` (gallery footprint summary and primary promotion, full-size viewer stepping and closing, inline delete confirmation; home barn naming and species-hub opening across all 11 sample cards; migration configure → confirm step) and `pedigreeOcrGuards.test.ts` (an SVG upload is refused with the security message, a PDF with no text or embedded scan degrades to one manual-entry page with the requested species and unit). Coverage rises to 62.63/52.60/48.90/64.17, so the global floors move to 61/51/47/63, the component floors to 35/28/23/36 and the storage branch floor to 41. Real page OCR stays uncovered on purpose: it needs a raster image and a browser engine that jsdom does not provide.',
    files: [
      'vitest.config.ts',
      'src/components/__tests__/photoHomeMigration.render.test.tsx',
      'src/storage/__tests__/pedigreeOcrGuards.test.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ['thresholds:', "'src/components/**'", "'src/storage/**'"],
        rationale:
          'A later entry pins the current numbers, so this one only guards the shape: the per-area thresholds must keep existing, or the suites could be deleted while the global gate still passed.',
      },
      {
        filePath: 'src/storage/__tests__/pedigreeOcrGuards.test.ts',
        requiredSubstrings: ['SVG vector files are blocked for security', 'pdf_unsupported', 'manual_empty'],
        rationale:
          'The SVG refusal is a security guard and the manual-page fallback is the recovery path for an unreadable PDF; losing either assertion leaves both unverified.',
      },
      {
        filePath: 'src/components/__tests__/photoHomeMigration.render.test.tsx',
        requiredSubstrings: ['Remove', 'Save Farm Name', 'Confirm Cross-Species Migration'],
        rationale:
          'These assert the delete confirmation gate, the first-run barn naming write and the migration review step, which are the three irreversible-looking actions in the batch.',
      },
    ],
    restorePlaybook: [
      'The gallery delete is a two-step inline control: the trash button arms it and a `Remove` button performs the delete.',
      'The OCR guards need no engine: an SVG File is rejected before any decode, and a `%PDF-1.4` header with junk bytes returns `pdf_unsupported` with one `manual_empty` page.',
      'Do not try to cover raster OCR in jsdom; it needs canvas/ImageBitmap and a Tesseract worker, so it stays a browser-only path.',
    ],
  },
  {
    id: 'IMP-164',
    title: 'Cover the Weather Client and the LAN WebRTC Transport',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The opt-in weather client sat at 6% and the generic LAN WebRTC transport at 14%: both are the kind of code that only runs when a breeder is offline or pairing two devices on the same Wi-Fi, which is exactly when a silent regression is hardest to notice.',
    summary:
      'Adds `weatherForecast.test.ts` (cache round-trip and location mismatch, corrupt cache, freshness window, manual and device offline, geocoding normalisation with rounded coordinates and dropped rows, HTTP failure, timeout, live payload parsing with rounded codes and clamped precipitation, empty payload, and the stale-cache fallbacks) and extends `lanWebRtcTransport.test.ts` with a fake peer connection and data channel (offer/answer/answer-apply handshake, wrong signal types, missing WebRTC, empty SDP, ICE-gathering timeout, send-before-open, chunked sends, out-of-order chunk reassembly with duplicate frames, malformed and oversized frames, channel and connection failures, incoming channel acceptance). Weather coverage goes 6% → 96% and the transport 14% → 84%; totals rise to 63.12/52.95/49.18/64.66, so the global floors move to 62/51/48/63, storage to 55/43/49/57 and engine to 72/62/79/74.',
    files: [
      'vitest.config.ts',
      'src/storage/__tests__/weatherForecast.test.ts',
      'src/engine/storage/__tests__/lanWebRtcTransport.test.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ['thresholds:', "'src/components/**'", "'src/storage/**'"],
        rationale:
          'A later entry pins the current numbers, so this one only guards the shape: the per-area thresholds must keep existing, or the suites could be deleted while the global gate still passed.',
      },
      {
        filePath: 'src/storage/__tests__/weatherForecast.test.ts',
        requiredSubstrings: ['Manual App Offline Mode', 'Location lookup failed (HTTP 503)', 'pedigree.weatherForecast.cache.v1'],
        rationale:
          'The manual-offline branch, the HTTP failure branch and the real cache key are the three places where a silent change would quietly break offline behaviour for users.',
      },
      {
        filePath: 'src/engine/storage/__tests__/lanWebRtcTransport.test.ts',
        requiredSubstrings: ['FakePeerConnection', 'engine-lan-chunk-v1', 'LAN DataChannel is not open yet'],
        rationale:
          'The handshake, the chunk framing and the not-open guard are the transport contract; without them the tests would only prove the module imports.',
      },
    ],
    restorePlaybook: [
      'Stub `fetch` with a `{ ok, status, json }` object; do not use a real Response, because the client only reads those three members.',
      'The connectivity snapshot is module state: flip `navigator.onLine` for device-offline and `setManualOfflineMode` for the manual override, and reset both in `afterEach`.',
      'The WebRTC tests never open a socket: a fake peer connection whose `iceGatheringState` is `complete` resolves the gather wait immediately, and `iceGatherTimeoutMs: 5` exercises the timeout path.',
    ],
  },
  {
    id: 'IMP-165',
    title: 'Protect Live Hosting From Any Dev Copy, Not Just This One',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The hosting rules named one repository and one branch, so an agent working in a different dev copy could read them as “not about this tree” and delete `deploy-pages.yml`, retarget the Pages workflow or push to `release` — all of which are live, in active use by real users, and reachable from any copy that carries this repository.',
    summary:
      'Replaces the single-repository `release` note in `AGENTS.md` with a portable rule (“Live hosting is off-limits unless the request says otherwise”) covering live-serving branches, the Pages/release deploy workflows, the Pages source, the custom domain and the `404.html` / site-identity wiring as shared production in any repo or branch, with an explicit-request gate for changing them and an instruction to report a live-side failure rather than repair it by editing the workflow. Mirrors it as a short `## Live Hosting: Never Without A Request` section in `GEMINI.md` and as a one-line non-negotiable in `CLAUDE.md`, `.cursor/rules/project.mdc`, `.github/copilot-instructions.md`, `.windsurfrules`, `.clinerules` and `.roorules`, so inline agents in every supported editor see it without loading the long files.',
    files: [
      'AGENTS.md',
      'GEMINI.md',
      'CLAUDE.md',
      '.cursor/rules/project.mdc',
      '.github/copilot-instructions.md',
      '.windsurfrules',
      '.clinerules',
      '.roorules',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'AGENTS.md',
        requiredSubstrings: [
          'Live hosting is off-limits unless the request says otherwise',
          'Hosting plumbing is live infrastructure',
          'An explicit request is required',
          'a failing live-side check is reported, not fixed',
        ],
        rationale:
          'This is the only place the rule is stated in full; without the explicit-request clause an agent working in a dev copy treats the live deploy path as scaffolding and deletes or retargets it.',
      },
      {
        filePath: 'GEMINI.md',
        requiredSubstrings: ['## Live Hosting: Never Without A Request', 'not permission to clean up the live path'],
        rationale:
          'GEMINI.md is loaded alongside AGENTS.md on every task, so the short form must stay to catch agents that only read the handoff rules.',
      },
      {
        filePath: 'CLAUDE.md',
        requiredSubstrings: ['Live Hosting Off-Limits'],
        rationale:
          'The one-line non-negotiables are what inline editors load; dropping this bullet silently narrows the rule back to the long files they never read.',
      },
    ],
    restorePlaybook: [
      'Keep the rule repo-agnostic: name `release` only as the current example of a live branch, never as the whole rule, because the live copy can be another repository, branch or dev server.',
      'Never phrase this so a live check can be “fixed” by editing the workflow, deleting `deploy-pages.yml` or changing the Pages source; the instruction is to report the setting mismatch instead.',
      'If a repository genuinely has no live deployment, that is a fact to report — it is not a licence to delete the deploy plumbing.',
    ],
  },
  {
    id: 'IMP-166',
    title: 'Say “Could Not Reach Open-Meteo” Instead of “Failed to Fetch”',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'A browser-level network failure surfaced in the weather drawer as the raw `TypeError: Failed to fetch` for both Refresh and the city lookup, which reads like a bug in the app rather than a dropped connection.',
    summary:
      'Adds one `describeWeatherRequestFailure` helper in `src/storage/weatherForecast.ts`: aborts keep their existing timeout copy, `TypeError` or a `Failed to fetch` / `NetworkError` / `Load failed` / `Network request failed` message becomes “Could not reach Open-Meteo — check your internet connection and try again.”, and anything else keeps its own message. Both the geocoding search and the forecast fetch route through it, and the forecast error branch still returns the cached bundle so the last 7-day strip stays on screen. The weather suite pins the new copy through a `CONNECTION_MESSAGE` constant, asserting a `TypeError` rejection yields that message for search, and for the forecast yields `source: \'error\'` with the cached bundle intact and the stale cache not overwritten.',
    files: [
      'src/storage/weatherForecast.ts',
      'src/storage/__tests__/weatherForecast.test.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/storage/weatherForecast.ts',
        requiredSubstrings: [
          'describeWeatherRequestFailure',
          'Could not reach Open-Meteo — check your internet connection and try again.',
        ],
        rationale:
          'Both catch blocks must keep routing through the helper; a direct `err.message` return would bring back the raw browser string the fix exists to remove.',
      },
      {
        filePath: 'src/storage/__tests__/weatherForecast.test.ts',
        requiredSubstrings: ['CONNECTION_MESSAGE', "new TypeError('Failed to fetch')"],
        rationale:
          'The tests pin the user-visible copy and the exact browser error shape that triggered the fix, so a message change is a deliberate test edit.',
      },
    ],
    restorePlaybook: [
      'Chrome rejects with `TypeError`, Firefox with `TypeError(\'NetworkError when attempting to fetch resource.\')`, Safari with `TypeError(\'Load failed\')` — the helper matches all three.',
      'Never let the connection message replace the timeout message: an `AbortError` means the request started, so the 6s timeout copy is the accurate one.',
      'Assert the cache timestamp is unchanged after a failed refresh; that is what keeps the offline strip truthful.',
    ],
  },
  {
    id: 'IMP-167',
    title: 'Render the Weather Drawer\'s Failed Refresh',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'IMP-166 fixed the copy in the storage layer and pinned it there, but nothing checked that the drawer actually renders that message or that the cached days survive the failure — a component change could have dropped either promise while the storage test still passed.',
    summary:
      'Adds `src/components/__tests__/weatherDrawer.render.test.tsx`, which mounts the real `BreedingCalendarPanel` with weather enabled at 44.5/-72.9 and a fresh cached bundle seeded in `localStorage`. One test proves the cached strip renders on mount (`Copper Creek`, `Clear Sky · 0%`, `Overcast · 99%`) with `fetch` never called; the other stubs `fetch` to reject with the browser `TypeError`, clicks Refresh, and asserts the plain connection copy appears, the raw `Failed to fetch` string does not, and both cached day lines are still on screen with unchanged text.',
    files: [
      'src/components/__tests__/weatherDrawer.render.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/components/__tests__/weatherDrawer.render.test.tsx',
        requiredSubstrings: [
          'Could not reach Open-Meteo — check your internet connection and try again.',
          "new TypeError('Failed to fetch')",
          "name: 'Refresh'",
        ],
        rationale:
          'The mount test, the failing-refresh test and the exact Refresh control are the three things that make this a drawer test rather than a copy of the storage test.',
      },
    ],
    restorePlaybook: [
      'Seed `pedigree.weatherForecast.cache.v1` with a `fetchedAtIso` of now; that keeps the mount effect from fetching and makes the rendered days deterministic.',
      'Scope day assertions to the strip line (`Clear Sky · 0%`) — the selected-day details also print the label, so a bare label query matches twice.',
      'Build settings from `buildFullPredefinedSampleSnapshot().settings` and override only `weatherForecast`; BarnSettings has too many required fields to hand-write.',
    ],
  },
  {
    id: 'IMP-168',
    title: 'Move the Print-Stage Presenters Into the Document-Export Feature',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The coupling milestone had one presenter extraction left unbuilt: ' +
      '`PrintPreviewModal` (2,228 lines) carried the pure print-document composition rules itself, so any other printable surface had to import a React component to reuse them.',
    summary:
      'The print-stage presenters moved to ' +
      '`src/features/document-export/printStagePresenters.ts` — zoom clamping, `#barn-print-stage` selector scoping, `@page`/`@media` extraction, orientation detection, executable-markup stripping and abort detection — because the feature already owns `buildPrintableHtmlDocument`. Two pieces deliberately stayed out: `canShareHtmlDocument` uses `navigator`/`File`, so it joined the file actions in `src/utils/webFileActions.ts`, and the failure wording stayed in the modal, where `document.pdf` would trip the framework DOM-purity gate. The isolated engine build also caught `trimStart` (ES2019) in the moved code, which the app tsconfig had masked; it is now an ES2018-safe regex. The IMP-011/IMP-043 invariants follow the symbols to their new homes.',
    files: [
      'src/features/document-export/printStagePresenters.ts',
      'src/features/document-export/index.ts',
      'src/utils/webFileActions.ts',
      'src/components/PrintPreviewModal.tsx',
      'src/components/__tests__/printPreviewHelpers.test.ts',
      'src/components/__tests__/printPreviewFileActions.test.ts',
      'src/domain/improvements/registry-part-03.ts',
      'src/domain/improvements/registry-part-04.ts',
      'EXTRACTION_INVENTORY.md',
      'docs/plans/handoff-modularity-reusability.yaml',
      'IMPROVEMENTS.md',
      'MODULES.md',
    ],
    invariants: [
      {
        filePath: 'src/components/PrintPreviewModal.tsx',
        requiredSubstrings: ['@features/document-export'],
        rationale:
          'The modal must keep consuming the feature presenters instead of re-inlining its own copy of the CSS scoping and sanitising rules.',
      },
      {
        filePath: 'src/features/document-export/printStagePresenters.ts',
        requiredSubstrings: ['export function clampPreviewZoom', 'sanitizePrintStageHtml'],
        rationale:
          'The presenters are the shared contract for printable surfaces; losing either symbol sends the UI back to a component-local copy.',
      },
    ],
    restorePlaybook: [
      'Keep DOM-touching helpers out of `@features/*`: a capability probe like `canShareHtmlDocument` belongs in `src/utils/webFileActions.ts`, and user-facing error copy stays with the modal.',
      'Run `npm run verify:extraction` after touching `src/features` or ' +
      '`src/utils`: it compiles them against the ES2018 lib, which is stricter than the app tsconfig that allowed `trimStart`.',
    ],
  },
  {
    id: 'IMP-169',
    title: 'Cover the Barn Scheduler Gantt Timeline',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The drag-and-drop Gantt timeline sat at zero coverage: it is the only place a breeder nudges chore dates, applies smart escalations and reconciles a LAN outbox, and a regression there would look like chores silently moving or vanishing.',
    summary:
      'Adds `schedulerGantt.render.test.tsx`, mounting the real component against the predefined sample barn: the empty-filter copy, timeline bars with the click-to-inspect panel, `Move +1d` reschedule with its shifted due date, Done/Reopen and delete calls, a Low-priority five-day-late nestbox chore that escalates to High so the banner and `Apply N Smart Escalations` run, the 14/21/30-day window and grouping toggles, unresolved outbox collisions with keep/use-other/dismiss callbacks, a malformed manual delta rejected with an alert and a valid one merged through `onReconcileOutboxOps`, and the no-WebRTC fallback copy. Coverage goes 0% → 46.8%, totals to 63.46/53.35/49.67/65.03, so the global floors move to 62/52/48/64 and components to 36/29/24/38.',
    files: [
      'vitest.config.ts',
      'src/components/__tests__/schedulerGantt.render.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ['thresholds:', "'src/components/**'", "'src/domain/**'"],
        rationale:
          'A later entry pins the current numbers, so this one only guards the shape: the per-area thresholds must keep existing, or the Gantt suite could be deleted while the global gate still passed.',
      },
      {
        filePath: 'src/components/__tests__/schedulerGantt.render.test.tsx',
        requiredSubstrings: [
          "role=\"button\"",
          'Apply 1 Smart Escalation',
          "getByLabelText('Paste peer delta JSON')",
        ],
        rationale:
          'The bar role, the escalation banner button and the manual-delta input are the three interactive surfaces this suite exists to protect.',
      },
    ],
    restorePlaybook: [
      'Gantt bars are `role="button"` divs labelled `Title (start to due)`; find one by its due date rather than by title, which is formatted from animals and breedings.',
      'Escalation needs a priority bump, so clone a sample chore to `category: \'Nestbox\'`, `priority: \'Low\'` and a due date five days back — an already-High chore is overdue but not escalated.',
      'jsdom has no `RTCPeerConnection`, so `supportsLanWebRtcP2p()` is false: assert the fallback copy and the disabled Generate button instead of a handshake.',
    ],
  },
  {
    id: 'IMP-170',
    title: 'Add a Pure Reminder Schedule Builder for On-Device Delivery',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The app has no reminder implementation at all, and the first platform-ingress milestone needs the scheduling rules to exist before any delivery channel (service worker or WorkerManager) can transport them.',
    summary:
      'New `@features/reminders` module: `buildReminderSchedule` turns dated tasks and milestone offsets into an ordered reminder list, with lead reminders always including the day itself, watermark keys that never re-fire, snoozes that defer the fire time instead of duplicating, grace/horizon windows, strict UTC calendar arithmetic and a deterministic sort. It stays free of React, storage, DOM globals and domain vocabulary — the caller supplies species-adjusted offsets and titles — so it can run inside a worker, a native bridge or a plain test. 17 cases cover month/year/leap boundaries, impossible dates, dedupe, snooze and ordering.',
    files: [
      'src/features/reminders/reminderSchedule.ts',
      'src/features/reminders/index.ts',
      'src/features/reminders/__tests__/reminderSchedule.test.ts',
      'docs/plans/handoff-platform-ingress.yaml',
      'EXTRACTION_INVENTORY.md',
      'IMPROVEMENTS.md',
      'MODULES.md',
    ],
    invariants: [
      {
        filePath: 'src/features/reminders/reminderSchedule.ts',
        requiredSubstrings: ['export function buildReminderSchedule', 'addReminderDaysIso'],
        rationale:
          'Every delivery channel transports this one pure schedule; if it grows a React hook or a storage import it can no longer run in a worker or a native bridge.',
      },
    ],
    restorePlaybook: [
      'Keep biological rules out of `@features/reminders`: the caller passes species-adjusted offset days and titles, so the builder holds no gestation or species table.',
      'Calendar math stays `Date.UTC`-based like the rest of the repo; never add millisecond arithmetic or a local-time parse.',
    ],
  },
  {
    id: 'IMP-171',
    title: 'Cover Gantt Drag, Resize and Keyboard Rescheduling',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'IMP-169 covered the Gantt grid but left its pointer path untested: dragging a bar, resizing its start edge and arrow-key nudging are the gestures that actually write new chore dates, and a sign error there would move work silently.',
    summary:
      'Extends `schedulerGantt.render.test.tsx` with the pointer and keyboard path: a two-column drag commits `onRescheduleTask` with both dates shifted two days, a same-day drag and a cancelled drag commit nothing, dragging the bar separator resizes the start edge by one day while the due date stays put, arrow keys nudge one day each way, and a chore with an unusable date lands in the unscheduled strip where `Schedule Today` reschedules it to today. Gantt coverage goes 46.8% → 64.5% (branches 70%, functions 61%), so the component statement floor moves to 37.',
    files: [
      'vitest.config.ts',
      'src/components/__tests__/schedulerGantt.render.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ['thresholds:', "'src/components/**'", "'src/storage/**'"],
        rationale:
          'A later entry pins the current numbers, so this one only guards the shape: the per-area thresholds must keep existing, or the pointer-coverage tests could be deleted while the global gate still passed.',
      },
      {
        filePath: 'src/components/__tests__/schedulerGantt.render.test.tsx',
        requiredSubstrings: ['COLUMN_PX', 'pointerCancel', "getByRole('separator')"],
        rationale:
          'The pixel-to-column constant, the cancel branch and the resize separator are the three pieces that make the drag tests exercise real commit logic instead of a click.',
      },
    ],
    restorePlaybook: [
      'jsdom reports `clientWidth` as 0, so the component falls back to a 560px track; with the default 21-day window one column is 560/21 ≈ 26.7px and a two-column drag is +2 days.',
      'Fire `pointermove` and `pointerup` on `window` (the effect binds there), and wait for the bar to report `aria-pressed="true"` before moving, or the listener is not attached yet.',
      'Starting a drag from the separator selects the owning bar, not the separator: assert selection on the bar.',
    ],
  },
  {
    id: 'IMP-172',
    title: 'Cover the Gantt LAN Handshake Wiring',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The Gantt drawer mounts the whole LAN pairing UI — offer code, answer code, connect, push outbox, shared folder — but every one of those handlers was unreachable in tests because jsdom has no WebRTC, so a mis-wired argument would have shipped silently.',
    summary:
      'Adds `schedulerGanttLan.render.test.tsx`, mocking the `p2pLanChannel` port and driving the drawer: generating an offer passes the device id and shows the token, a rejected offer shows its error instead of a code, a pasted host offer produces the answer code, Connect refuses with no session and then completes a real one, Push Outbox is absent until the link reports connected and then sends the delta (with send failures surfaced), a picked sync folder reads peer files and merges them through `onReconcileOutboxOps`, and unmounting closes the session. Gantt coverage goes 64.5% → 85.1% (branches 79%); totals 63.79/53.55/49.98/65.38, inside the existing floors, so no ratchet is needed.',
    files: [
      'src/components/__tests__/schedulerGanttLan.render.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/components/__tests__/schedulerGanttLan.render.test.tsx',
        requiredSubstrings: [
          "vi.mock('../../app/ports/p2pLanChannel'",
          'Paste host Offer code',
          'Push Outbox to Peer',
        ],
        rationale:
          'The port mock, the offer-code input and the connected-only push control are what make this a wiring test of the drawer rather than of the transport.',
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ['thresholds:', "'src/components/**'", "'src/engine/**'"],
        rationale:
          'The floors did not move in this change, so the entry only guards that the per-area thresholds still exist.',
      },
    ],
    restorePlaybook: [
      'Use `vi.hoisted` for the controller stub and keep mutable capture (the options handed to `createLanP2pSession`) inside that hoisted object — referencing the hoisted object from its own initializer is a TDZ error.',
      'Drive the connected state by calling the captured `onStateChange(\'connected\')` inside `act`, then the Push Outbox button appears.',
      'The component closes the session on unmount, so assert `close` after `unmount()` rather than after a click.',
    ],
  },
  {
    id: 'IMP-173',
    title: 'Add the Web Reminder Delivery Port and Persisted Opt-In',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The schedule builder needs a channel: an opt-in that survives reloads, a permission handshake that never nags, and delivery that cannot double-fire when a tab is reopened — with the layering rule that `src/storage` may not import `@features`.',
    summary:
      'Two modules instead of one: `src/storage/reminderScheduler.ts` owns the persisted state (`pedigree.reminders.v1`), the OS permission mapping, snoozes and the delivered-key watermark, and shows notifications only when permission is granted, the user opted in, the document is visible and a service worker is ready; `src/app/ports/reminders.tsx` is the composition point that builds the `@features/reminders` schedule and hands the due entries to delivery, exposed as an injectable port with a provider. Delivery is a silent no-op in every failure mode and one failing notification cannot block the batch. 13 storage cases and 4 port cases cover persistence, permission, freeze, dedupe and composition.',
    files: [
      'src/storage/reminderScheduler.ts',
      'src/storage/__tests__/reminderScheduler.test.ts',
      'src/app/ports/reminders.tsx',
      'src/app/ports/__tests__/remindersPort.test.ts',
      'docs/plans/handoff-platform-capabilities.yaml',
      'EXTRACTION_INVENTORY.md',
      'IMPROVEMENTS.md',
      'MODULES.md',
    ],
    invariants: [
      {
        filePath: 'src/storage/reminderScheduler.ts',
        requiredSubstrings: ['deliverDueReminders', 'pedigree.reminders.v1'],
        rationale:
          'Delivery must stay a single, watermark-guarded path: a second notifier or an uncapped key ring either double-fires or grows storage without bound.',
      },
      {
        filePath: 'src/app/ports/reminders.tsx',
        requiredSubstrings: ['buildReminderSchedule', 'deliverDueReminders'],
        rationale:
          'The app layer is the only place allowed to import both halves; losing either import means the schedule and its channel drifted apart.',
      },
    ],
    restorePlaybook: [
      'Do not move delivery into `@features/reminders` and do not import `@features` from `src/storage`: the app port is the permitted composition point.',
      'Keep the tag equal to the reminder key — it is what makes a re-open replace, not duplicate, the same notification.',
    ],
  },
  {
    id: 'IMP-174',
    title: 'Cover the Crash Logger Config, Toasts and Retention',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The crash logger only got exercised incidentally, yet it decides what survives a dying tab: which messages are kept, how long, what a breeder sees as a toast, and whether the next boot reports an unclean exit.',
    summary:
      'Adds `crashLogger.test.ts` with `fake-indexeddb` for the verbose store and real jsdom storage for the ring buffer: config defaults against missing/corrupt/invalid values, patches persisted with `supportEmail` forced empty, the Vite websocket noise filter, memory-fault classification for Errors and strings, heap sampling, toast emission with dedupe/dismiss/subscriber notification, verbose-off suppression with errors still recorded, quota reclassification to the memory category, React crash entries, base64 scrubbing and message truncation, newest-first listing with summary counts and clearing, subscriber notification, and the emergency trace compaction/dedupe/clear paths including a corrupt blob. Coverage 54.1% → 68.3%; storage rises to 57.9/44.7/51.9/59.8, so storage floors move to 56/43/50/58 and the global function floor to 49.',
    files: [
      'vitest.config.ts',
      'src/storage/__tests__/crashLogger.test.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ['thresholds:', 'statements:', 'branches:'],
        rationale:
          'The numeric floors themselves are pinned by the newest entry that raised them (IMP-212); this entry only asserts the gate still declares global thresholds, so the crash-logger suite cannot be deleted while the gate quietly stops checking anything.',
      },
      {
        filePath: 'src/storage/__tests__/crashLogger.test.ts',
        requiredSubstrings: ["import 'fake-indexeddb/auto'", 'writeEmergencySessionTraceSync', 'QuotaExceededError'],
        rationale:
          'The IDB shim, the synchronous trace write and the quota reclassification are the three behaviours that only exist because a crash destroys the normal async path.',
      },
    ],
    restorePlaybook: [
      'Import `fake-indexeddb/auto` first: `listDiagnosticLogs`, pruning and clearing all open the verbose store, and without the shim the IDB branches silently fall back to the ring buffer.',
      '`isMemoryLikeError` only classifies strings and `Error` instances — a plain object stringifies to "[object Object]", so pass a real `RangeError`.',
      'The config storage key is private; seed it with `updateDiagnosticConfig(...)` and then find the `diagnostic`-named key instead of hard-coding it.',
    ],
  },
  {
    id: 'IMP-175',
    title: 'Carry Reminders and Shared Files Across the Android Boundary',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The web half of reminders and file ingress only matters if the shell can actually act on it: a phone must wake up for a reminder with the app closed, and a .json backup shared from another app must reach the app instead of being ignored.',
    summary:
      'Three small native pieces instead of one shell monolith. \`ReminderNotifications\` owns the lazily created channel and the API 33 permission gate; \`ReminderWorker\` is a one-shot WorkManager job that only displays the reminder the PWA already computed; \`ReminderScheduleBridge\` turns a SCHEDULE_REMINDERS envelope into \`enqueueUniqueWork(REPLACE)\` per key, so a re-sent schedule replaces work instead of duplicating it, and skips entries whose fire time already passed. \`IncomingFileBridge\` reads ACTION_VIEW/ACTION_SEND, parks the envelope until the page posts its first message, and emits OPEN_EXTERNAL_FILE with a 4 MiB base64 cap. On the JS side, \`scheduleNativeReminders\` and \`onIncomingFile\` were added to the existing bridge and a fourth app port (\`incomingFile\`) exposes them injectably. The only new Gradle dependency is work-runtime-ktx, and \`verify:android\`\'s permission allowlist now names POST_NOTIFICATIONS explicitly rather than forbidding every permission.',
    files: [
      'android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/ReminderNotifications.kt',
      'android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/ReminderWorker.kt',
      'android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/ReminderScheduleBridge.kt',
      'android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/IncomingFileBridge.kt',
      'android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/MainActivity.kt',
      'android-wrapper/app/src/main/AndroidManifest.xml',
      'android-wrapper/app/build.gradle.kts',
      'scripts/verify-android.ts',
      'src/native/pedigreeBridge.ts',
      'src/app/ports/incomingFile.tsx',
      'src/app/ports/__tests__/incomingFilePort.test.ts',
      'docs/plans/handoff-platform-capabilities.yaml',
      'EXTRACTION_INVENTORY.md',
      'IMPROVEMENTS.md',
      'MODULES.md',
    ],
    invariants: [
      {
        filePath: 'android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/ReminderScheduleBridge.kt',
        requiredSubstrings: ['SCHEDULE_REMINDERS', 'enqueueUniqueWork'],
        rationale:
          'Unique work per reminder key is what keeps a re-sent schedule from stacking duplicate wake-ups; a plain enqueue would fire the same chore twice.',
      },
      {
        filePath: 'android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/IncomingFileBridge.kt',
        requiredSubstrings: ['OPEN_EXTERNAL_FILE', 'MAX_PAYLOAD_BYTES'],
        rationale:
          'The envelope type is the contract with the incoming-file port, and the size cap is what stops a shared multi-gigabyte file from being base64-ed into the bridge.',
      },
      {
        filePath: 'src/native/pedigreeBridge.ts',
        requiredSubstrings: ['onIncomingFile', 'scheduleNativeReminders'],
        rationale:
          'Both halves of the new boundary live on the singleton bridge; losing either leaves the Kotlin side talking to nobody.',
      },
      {
        filePath: 'src/app/ports/incomingFile.tsx',
        requiredSubstrings: ['readBytes', 'nativeIncomingFilePort'],
        rationale:
          'The port must keep decode logic out of components: file bytes arrive already parsed, once, through the injectable port.',
      },
    ],
    restorePlaybook: [
      'Keep reminder biology out of Kotlin: the shell receives absolute fire instants, never lead-day rules.',
      'POST_NOTIFICATIONS is the only permission the wrapper may add; verify:android fails on anything else, deliberately.',
      'If incoming files ever need to exceed the 4 MiB base64 cap, add a same-origin staging route in PedigreeAssetPathHandler rather than raising the cap.',
    ],
  },
  {
    id: 'IMP-176',
    title: 'Cover the Crash Logger Boot Wiring and Memory Sampler',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'IMP-174 covered everything the crash logger does once an entry exists, but the one call that starts it — `installGlobalCrashHandlers()` in `src/main.tsx` — and the heap sampler it schedules were never executed in CI, so a broken listener registration or a wrong threshold would only show up in a tab that was already crashing.',
    summary:
      'Adds `crashLoggerGlobals.test.ts`, which installs the real handlers and then drives the DOM: the install is idempotent and announces exactly one session start, an uncaught error is recorded as a fatal runtime entry with its source position, a failed `<img>` is reported as a resource error rather than a script crash, an unhandled rejection becomes a log entry plus a toast, `console.error`/`console.warn` are captured while the Vite websocket noise is dropped (and the originals still receive the call), `pagehide` marks the session clean and `resume` revives it with the current route, and the visibility flip freezes then revives the heartbeat. The sampler is exercised through `resume` with stubbed `performance.memory` and `navigator.storage`, walking critical heap, high heap, high storage quota, a 60 MB spike, the quiet verbose snapshot and a refusing storage manager. Crash logger coverage goes 68.3% → 87.0%; storage rises to 60.1/47.0/53.8/62.0, so storage floors move to 59/46/52/61. Totals 64.26/53.86/50.39/65.88 stay inside the global floors.',
    files: [
      'vitest.config.ts',
      'src/storage/__tests__/crashLoggerGlobals.test.ts',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ['thresholds:', 'statements:', 'branches:'],
        rationale:
          'The numeric floors themselves are pinned by the newest entry that raised them (IMP-212); this entry only asserts the gate still declares global thresholds, so the boot-wiring suite cannot be deleted while the gate quietly stops checking anything.',
      },
      {
        filePath: 'src/storage/__tests__/crashLoggerGlobals.test.ts',
        requiredSubstrings: [
          'installGlobalCrashHandlers',
          "'unhandledrejection'",
          'pedigree_session_heartbeat_v1',
        ],
        rationale:
          'The install call, the rejection listener and the heartbeat key are the three pieces that prove this suite exercises the boot path rather than the helpers alongside it.',
      },
    ],
    restorePlaybook: [
      '`handlersInstalled` is module state, so the install can only happen once per module instance: keep these tests in their own file (each file gets a fresh registry) and call `installGlobalCrashHandlers()` from `beforeEach` — every call after the first is the early return being asserted.',
      'Spy on `console.error`/`console.warn` before the first install: the logger binds the originals at install time, so a later spy is never called and the captured output lands in the test report.',
      'jsdom reports no `performance.memory` and no `navigator.storage`, so stub both with `Object.defineProperty`. The quiet verbose snapshot is throttled to five minutes, so advance `Date.now` between tests or only the first quiet sample is recorded.',
      'Clear the intervals with `markCleanSessionExit()` after the file; the heartbeat and memory watchdogs are real `setInterval` handles otherwise.',
    ],
  },
  {
    id: 'IMP-177',
    title: 'Folder READMEs Are Gated, Starting With `src/utils`',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The layer READMEs are the map a reuser reads before extracting anything, and nothing kept them honest: `src/utils` had no README at all, a README could silently omit a module or cite a file that had been moved, and the reminders barrel sent readers to a `src/storage/reminderScheduler.ts` and a `src/app/ports/reminders.tsx` that did not exist on this branch yet.',
    summary:
      'Adds `src/utils/README.md`, documenting all 11 utilities, the one import rule the layer audit enforces (`utils: [\'engine\']` — no domain, app, storage, hooks or components, no Node built-ins) and what the layer really is: the browser swap boundary a native build replaces wholesale (`webFileActions.ts`, `webPdfActions.ts`). Adds `npm run verify:readmes` (`scripts/verify-readmes.ts`), which walks each `src/` folder that ships a README and fails when a module in that folder is never named by it, or when it names a `.ts`/`.tsx` file that exists in no folder; it expands `part-01.ts … part-05.ts` elisions and ignores `*.test.ts(x)` citations. Wires the gate into `npm run verify` and `ci.yml`, and corrects the stale reminders header: the feature decides what is due and when, while delivery belongs to a channel outside the barrel (the split IMP-170 records).',
    files: [
      'src/utils/README.md',
      'scripts/verify-readmes.ts',
      'scripts/README.md',
      'package.json',
      '.github/workflows/ci.yml',
      'src/features/reminders/index.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'scripts/verify-readmes.ts',
        requiredSubstrings: ['never named', 'exists in no folder', 'TEST_FILE', 'ELISION'],
        rationale:
          'Both failure modes and the two leniencies are the whole gate: dropping any of them lets a README silently lose a module or cite a moved file.',
      },
      {
        filePath: 'package.json',
        requiredSubstrings: [
          '"verify:readmes": "tsx scripts/verify-readmes.ts"',
          'npm run verify:readmes',
        ],
        rationale:
          'A gate without an npm entry point is not run by anyone, and it must stay chained into the umbrella `verify` command.',
      },
      {
        filePath: '.github/workflows/ci.yml',
        requiredSubstrings: ['npm run verify:readmes'],
        rationale:
          'CI must run the README gate too, or the local umbrella is the only place that notices README drift.',
      },
      {
        filePath: 'src/utils/README.md',
        requiredSubstrings: [
          'webFileActions.ts',
          'webPdfActions.ts',
          'swap boundary',
          "utils: ['engine']",
        ],
        rationale:
          'The import rule and the two swap files are the facts a reuser cannot infer from the code, which is why the README exists at all.',
      },
      {
        filePath: 'src/features/reminders/index.ts',
        requiredSubstrings: ['Delivery belongs', 'IMP-170'],
        rationale:
          'The header must keep scheduling and delivery apart and point at the entry that records the split; a barrel that claims delivery is a trap for the next person wiring a channel.',
      },
    ],
    restorePlaybook: [
      'Numbered elisions need the same prefix on both sides (`part-01.ts` … `part-05.ts`); a mismatched prefix is not expanded, and the modules it hid then fail as `never named`.',
      'Citations of `*.test.ts(x)` are exempt by design: folder READMEs point at tests that live in another layer (the features and registry READMEs both do).',
      'The gate only checks folders that already ship a README; requiring a README for every layer is the wider follow-up recorded as IMP-178.',
      'If a README fails as never naming a module, add the module name to the README — never exempt the file in the gate.',
    ],
  },
  {
    id: 'IMP-178',
    title: 'Every Layer Ships a README',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'IMP-177 only checked folders that already shipped a README, so `src/domain`, `src/app`, `src/components`, `src/hooks` and `src/native` — the half of the tree a contributor actually edits — had no map at all, and a citation could be satisfied by a copy sitting in `docs/archive/`.',
    summary:
      'Adds `README.md` to `src/domain`, `src/app`, `src/components`, `src/hooks` and `src/native`: a catalog naming every module in each folder, the import direction `audit-layers.ts` enforces for that layer, and the verification commands that cover it. Widens `verify:readmes` so every immediate `src/` subdirectory is a layer that must ship a README, instead of only checking folders that happen to have one, and tightens the citation check to source-only basenames (`docs/`, `old/`, `import/` and `export/` no longer satisfy a stale path). The gate immediately caught seven modules the existing READMEs had stopped naming, which were documented rather than exempted.',
    files: [
      'src/domain/README.md',
      'src/app/README.md',
      'src/components/README.md',
      'src/hooks/README.md',
      'src/native/README.md',
      'src/hooks/workspaceStore/README.md',
      'src/storage/README.md',
      'scripts/verify-readmes.ts',
      'scripts/README.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'scripts/verify-readmes.ts',
        requiredSubstrings: [
          'every layer documents the modules it owns',
          "'docs',",
          'is a layer with no README.md',
        ],
        rationale:
          'The per-layer requirement and the source-only owned set are the two things that stop the covered half of the tree shrinking back to a handful of folders.',
      },
      {
        filePath: 'src/domain/README.md',
        requiredSubstrings: ['models.ts', 'upgradeGate.ts', 'improvements/README.md'],
        rationale:
          'The purchase record, the release gate and the registry pointer are the pieces a reuser needs first; losing them makes the domain map useless.',
      },
      {
        filePath: 'src/app/README.md',
        requiredSubstrings: ['pedigreeAppWiring.ts', 'ports/'],
        rationale:
          'The wiring module and the ports boundary are the whole point of the app layer; without them the README would not describe a composition root.',
      },
      {
        filePath: 'src/components/README.md',
        requiredSubstrings: ['HerdScreen.tsx', 'ui-storage-coupling-budget.json'],
        rationale:
          'The screen catalog and the UI coupling budget are what keep components presentational instead of quietly reaching into storage.',
      },
      {
        filePath: 'src/hooks/README.md',
        requiredSubstrings: ['useWorkspaceStore.ts', 'workspaceStore/README.md'],
        rationale:
          'The hook is the only public surface and the slices have their own README; a reader must be sent to both.',
      },
      {
        filePath: 'src/native/README.md',
        requiredSubstrings: ['pedigreeBridge.ts', 'Correlated replies'],
        rationale:
          'The bridge module and the request/reply correlation rule are the contract the wrappers implement.',
      },
    ],
    restorePlaybook: [
      'The layer list is derived from the directories in `src/`, so a new layer is covered the moment it exists — no list to update.',
      'Each catalog line mirrors the module\'s `PART 1 — FOR HUMANS` header, so `verify:dual-audience` and a reader see the same sentence.',
      'If a layer README fails as never naming a module, add the module to the catalog; never add the folder to an exemption.',
    ],
  },
  {
    id: 'IMP-179',
    title: 'Honour ?route= Deep Links and Ship Matching App Shortcuts',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'QR codes, app shortcuts and share targets all emit a ?route= deep link, but the app parsed it and then landed on the pinned species anyway — so every outward link silently went to the wrong screen.',
    summary:
      'A shared allowlist (\`src/domain/deepLinkRoutes.ts\`) names the eleven workspaces an outside link may open, and the boot deep-link branch now honours it instead of falling through to the pinned landing species. The allowlist is deliberately narrower than the route union: screens that need a preselected animal, cage or chore still arrive through their own parameter so a deleted record can be named. Both shortcut sets now use those names — three manifest shortcuts plus three Android long-press shortcuts whose OPEN_ROUTE intents append the validated query to the asset start URL. 4 domain cases cover the guard.',
    files: [
      'src/domain/deepLinkRoutes.ts',
      'src/domain/__tests__/deepLinkRoutes.test.ts',
      'src/hooks/useWorkspaceStore.ts',
      'vite.config.ts',
      'android-wrapper/app/src/main/AndroidManifest.xml',
      'android-wrapper/app/src/main/res/xml/shortcuts.xml',
      'android-wrapper/app/src/main/res/values/strings.xml',
      'android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/MainActivity.kt',
      'docs/plans/handoff-platform-capabilities.yaml',
      'EXTRACTION_INVENTORY.md',
      'IMPROVEMENTS.md',
      'MODULES.md',
    ],
    invariants: [
      {
        filePath: 'src/domain/deepLinkRoutes.ts',
        requiredSubstrings: ['DEEP_LINKABLE_ROUTE_NAMES', 'resolveDeepLinkableRouteName'],
        rationale:
          'One allowlist, one guard: a second list in the shell or in the manifest is how the two drift apart and a shortcut starts opening a screen that no longer exists.',
      },
      {
        filePath: 'src/hooks/workspaceStore/useStartupHydration.ts',
        requiredSubstrings: ['resolveDeepLinkableRouteName'],
        rationale:
          'If the boot branch stops consulting the guard, ?route= silently falls back to the pinned landing screen again — the exact bug this entry fixes.',
      },
      {
        filePath: 'android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/MainActivity.kt',
        requiredSubstrings: ['ACTION_OPEN_ROUTE', 'DEEP_LINKABLE_ROUTES'],
        rationale:
          'The shell must validate before it forwards: an unchecked route string reaches the WebView as a query the app may not understand.',
      },
    ],
    restorePlaybook: [
      'Keep the Kotlin DEEP_LINKABLE_ROUTES set in step with the TypeScript list; both carry a comment saying so.',
      'Adding a route here means it must render with nothing preselected. Animal/cage/chore screens belong in the id-parameter branch, not this list.',
    ],
  },
  {
    id: 'IMP-180',
    title: 'Cover the Import & Export Hub Backup and Restore Paths',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The hub is where a breeder gets their barn out of the app and back in again, yet only the CSV exporter had ever executed: the JSON and ZIP downloads, the raw SQLite export, the encryption guard and the restore preview/confirm path were all untested, and a wrong filename or a wrong merge mode there loses or overwrites real records.',
    summary:
      'Adds `importExportHubBackupRestore.render.test.tsx` with the worker ports mocked: the timestamped full JSON backup writes a `pedigree-full-backup-*.json` chunk stream and records the export, the records-only backup strips photos and writes `pedigree-records-only-*.json`, the complete archive builds off-thread and is handed to the temp-OPFS downloader (walking the heavy-archive caution gate jsdom trips), the encrypted export refuses to run without a four-character passphrase, the raw SQLite export reports the fallback-mode error when the engine returns no bytes and downloads them with the right MIME when it does, and a dropped JSON backup opens the pre-restore inspector with merge impact before committing `onImportJson(text, "merge")`, a ZIP archive commits `onImportBackupArchive(bytes, name, mode)`, and Cancel drops the pending preview without importing. Hub coverage goes 23.3% → 44.4%; components rise to 39.6/31.5/26.5/41.0, so component floors move to 38/30/25/40. Totals 64.54/54.09/50.64/66.18 stay inside the global floors.',
    files: [
      'vitest.config.ts',
      'src/components/__tests__/importExportHubBackupRestore.render.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ['thresholds:', "'src/components/**'", "'src/storage/**'"],
        rationale:
          'The newest entry owns the numbers so a later ratchet does not break this one; the shape check keeps the per-area threshold block itself from being deleted.',
      },
      {
        filePath: 'src/components/__tests__/importExportHubBackupRestore.render.test.tsx',
        requiredSubstrings: [
          'downloadTextChunks',
          'inspectBackupArchiveOffThread',
          'Confirm & Merge Into Workspace',
        ],
        rationale:
          'The chunk downloader, the inspection worker and the confirm control are the three seams that make this a test of the hub contract rather than of the download or restore implementations.',
      },
    ],
    restorePlaybook: [
      'The hub renders one hidden file input per import route; the merge input is the first, the replace input the second. Fire `change` with a `File` built from real bytes so the handler reaches `readBlobAsText`.',
      'Mock `offThreadWorkerClient` through `importOriginal` and override only the ZIP builders and `inspectBackupArchiveOffThread`: the nested importer and vault panels import the rest of that module and break on a partial mock.',
      'jsdom reports a low-memory device, so a complete-archive click first shows the caution alert — click `Try .ZIP Export Anyway` before asserting the temp-OPFS download.',
      'This repo has no jest-dom matchers: assert `(await screen.findByRole("status")).textContent` rather than `toHaveTextContent`.',
    ],
  },
  {
    id: 'IMP-181',
    title: 'Say Which Plan a Chat Is Actually Working On',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'Several chats share one repo and one docs/plans directory. A PENDING list that cannot tell "nobody is on this" from "someone is mid-flight" makes it impossible to know which handoff is safe to pick up.',
    summary:
      'A plan file can carry a top-level \`held_by: <kebab-label>\` naming the chat that claimed it. The startup status block gains a third line, \`HELD: handoff-x (label)\`, and a held plan is removed from \`PENDING:\` because pending means nobody is on it. The line is omitted entirely when nothing is held, so a quiet turn costs no extra tokens. \`verify:plans\` now owns the marker: it fails on a malformed or empty label and on a hold left on a file with no open steps, and it prints held plans in its own summary.',
    files: [
      'GEMINI.md',
      'prompts/master_system_prompt.md',
      'scripts/verify-plans.ts',
      'docs/plans/handoff-platform-capabilities.yaml',
      'IMPROVEMENTS.md',
      'MODULES.md',
    ],
    invariants: [
      {
        filePath: 'scripts/verify-plans.ts',
        requiredSubstrings: ['HELD_BY', 'held_by'],
        rationale:
          'The hold marker is only worth trusting if a malformed one fails a gate; otherwise a typo silently returns a claimed plan to PENDING.',
      },
      {
        filePath: 'GEMINI.md',
        requiredSubstrings: ['PLANS:', 'held_by:'],
        rationale:
          'The status block is generated from this rule, not from memory: losing the HELD bullet loses the subsection on every future turn.',
      },
    ],
    restorePlaybook: [
      'Keep the HELD line conditional — printing an empty HELD: on every turn defeats its purpose.',
      'A finished plan is deleted, not marked: a hold on a file with no open steps is a gate failure.',
    ],
  },
  {
    id: 'IMP-182',
    title: 'Cover the Species Hub Blocks, Chore Views and Breeding Shortcuts',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The species hub is the screen a breeder opens every morning, and the parts that were never executed are the parts they touch first: reordering the module cards, switching the chore list to the scheduler, and marking a palpation or a birth straight from the chore row. A regression in any of those silently removes a checkoff the whole task cascade depends on.',
    summary:
      'Adds `speciesDashboardHub.render.test.tsx` against the predefined sample barn with only the tasks, breeding and settings that matter swapped in. The stored block order drives the card order and the up/down/top arrows fire `onMoveHubBlock`; dragging one card onto another hands `onReorderHubBlocks` the reordered id list; the chore block switches to the lazily imported Gantt (stubbed at its own boundary) and back to the checklist, hiding the open/done filter while the scheduler is shown. The chore rows are then walked through complete/open toggling, the open/done filter, calendar export, app-link copy and delete; a new chore is saved through the inline form with its category and priority; a calendar highlight flips the filter and offers its dismiss control. The breeding shortcuts fire `onCompleteBreedingTask` for `palpated_positive` and `missed`, and the inline birth tray posts the live/stillborn counts with the post-birth shift flag before closing. SpeciesDashboardScreen goes 29.2% \u2192 40.0%; components rise to 40.3/32.1/27.5/41.7, so component floors move to 39/31/26/41. Totals 64.71/54.25/51.06/66.35 stay inside the global floors.',
    files: [
      'vitest.config.ts',
      'src/components/__tests__/speciesDashboardHub.render.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ['thresholds:', "'src/components/**'", "'src/storage/**'"],
        rationale:
          'The newest entry owns the numbers so a later ratchet does not break this one; the shape check keeps the per-area threshold block itself from being deleted.',
      },
      {
        filePath: 'src/components/__tests__/speciesDashboardHub.render.test.tsx',
        requiredSubstrings: ['Chore view mode', 'Record ', 'onReorderHubBlocks'],
        rationale:
          'The view-mode trap (no list filter while the scheduler is shown), the birth tray control and the drag reorder callback are the three seams that make this a test of the hub contract rather than a mount smoke test.',
      },
    ],
    restorePlaybook: [
      'The Gantt child is mocked at `../BarnSchedulerGantt`: the boundary under test is the lazy/Suspense wrapper handing it the hub task list, and the scheduler has its own suites.',
      'jsdom has no layout engine, so `Element.prototype.scrollIntoView` is stubbed once for the calendar-highlight test instead of wrapping it in a cast.',
      'The feed block heading is `Feed Inventory & Lot Ledger (n)` while its reorder group says `Feed & Lot Ledger` — address the section by the heading and the arrows by the group label.',
      'Two `Add Testing Data` buttons exist on an empty hub (the ready card and the settings section); take the first rather than assuming a unique name.',
    ],
  },
  {
    id: 'IMP-183',
    title: 'Cover the Pedigree Explorer Depth, Zoom and Parent Assignment',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The pedigree chart is the record breeders use to prove lineage, and the controls that build it had never been executed: the depth switcher, the zoom frame, the drill-down trail and the dialog that fills a missing parent. A wrong parent linked into the wrong slot is a data error that spreads through every descendant pedigree.',
    summary:
      'Adds `pedigreeExplorer.render.test.tsx` against a small explicit five-animal chain (Kit ← Atlas/Clover, Cedar behind Atlas, Bramble behind Cedar, one unrelated male) so every slot the assertions touch is known. The depth selector reports 4 and 6 generations and the 5-gen view offers and fires `Use 3-Gen (Lighter)`; the 7-gen view explains its on-demand sheets. Zoom steps 100% → 115% → 130% → back, resets through the percentage label, fits to the 240px floor jsdom reports and follows the region keyboard (`0`, `+`, arrows). The subject dropdown calls `onSelectSubject`, clicking an ancestor card drills in and shows the `Pedigree trail` breadcrumb with a Back control, and the root card opens the animal in the herd. At four generations the screen probes the Gen-3 ancestors through `onCheckPedigreeBranchesHaveAncestors`, hydrates the neighbourhood, and the branch toggle fetches the deeper neighbourhood before flipping to `Collapse generation 4 plus ancestors`. The parent dialog links a chosen candidate into the empty dam-sire slot through `onSaveAnimal`, cancels cleanly, and hands off to the create-and-link editor. Print, share-card and blank-template previews open with their real documents, and an animal-less species still reaches the blank template. PedigreeScreen goes 39.2% → 73.6%; components rise to 42.6/34.3/28.8/44.0, so component floors move to 41/33/27/43. Totals 65.30/54.91/51.63/66.95 stay inside the global floors.',
    files: [
      'vitest.config.ts',
      'src/components/__tests__/pedigreeExplorer.render.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ['thresholds:', "'src/components/**'"],
        rationale:
          'The floors this entry earned are now pinned by the newest entry; keeping only the shape here means the next ratchet cannot be blocked by a stale number while the pedigree suite still has to stay in place.',
      },
      {
        filePath: 'src/components/__tests__/pedigreeExplorer.render.test.tsx',
        requiredSubstrings: ['Assign Parent', 'Expand generation 4 plus ancestors', 'Zoom in pedigree'],
        rationale:
          'The parent dialog, the lazy branch boundary and the zoom contract are the three seams that make this a test of the explorer rather than another mount smoke test.',
      },
    ],
    restorePlaybook: [
      'The herd is a hand-built chain so every slot is predictable; the subject must carry both `sireId` and `damId` or the chart renders only the root card and every slot turns into a Link button at generation 1.',
      'Gen-3 ancestors come from the depth-3 neighbourhood probe: with `onLoadPedigreeNeighborhood` supplied, the map is walked breadth-first to depth 3, so only a slot that has a real animal produces a branch toggle that can fetch.',
      '`FounderAndHeritabilityPanel` is mocked at its lazy boundary; it has its own suite and its tables would double every name in the document.',
      'jsdom reports a zero-width viewport, so Fit clamps to the 240px minimum and the label lands on 22% for the 3-generation canvas.',
    ],
  },
  {
    id: 'IMP-184',
    title: 'Leave the Standalone Engine Package Unbuilt Until a Project Needs It',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The next project does not need the framework gutted out of this repo, so packaging it now would buy ceremony without a consumer — while the readiness work that makes extraction cheap later is already done and gated.',
    summary:
      'Owner decision: \`/engine\` stays in-tree and unbuilt until a project actually consumes it. What survives the deferral is the proof, not the intent — \`verify:extraction\` still compiles the three framework layers with the domain, app, storage, hooks and component directories absent, and \`verify:layers\` still keeps the import direction one-way with an empty allowlist and 0/0 component-to-storage coupling. Extraction later is therefore a packaging task against a tree that already refuses reach-backs, not another modularity pass. The modularity handoff is closed with this entry as its record.',
    files: [
      'ROADMAP.md',
      'scripts/rehearse-engine-extraction.ts',
      'scripts/verify-layers.ts',
      'IMPROVEMENTS.md',
      'MODULES.md',
    ],
    invariants: [
      {
        filePath: 'ROADMAP.md',
        requiredSubstrings: ['Deferred by owner'],
        rationale:
          'The decision has to be readable where the next planner looks, otherwise the deferral gets re-litigated as an unfinished TODO.',
      },
      {
        filePath: 'scripts/rehearse-engine-extraction.ts',
        requiredSubstrings: ['verify'],
        rationale:
          'The deferral keeps its value only while the isolation gate keeps running; removing that gate would make the extraction estimate a guess again.',
      },
    ],
    restorePlaybook: [
      'Un-defer by creating the package against the gated tree, not by relaxing a layer rule to make the move fit.',
      'If the gate is ever deleted, expect extraction to surface reach-backs that were previously impossible to introduce.',
    ],
  },
  {
    id: 'IMP-185',
    title: 'Pin A One-Line Chat Status In AGENTS.md',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The owner tracks this work from the chat title on a phone, where a long, stale or missing title means re-reading a whole reply to learn what is happening. Nothing in the repo said what that line should contain, so it drifted with each turn and each chat.',
    summary:
      'Adds `AGENTS.md` §7 (`Chat Title Status Line (Required)`): every reply opens with `STATUS: <state of the work now>` after `ALIGNED` and the `GEMINI.md` pending/held line, capped at 45 characters total — one line that fits roughly two-thirds of a phone screen and is paste-ready as the chat name. It has to describe the present step or patch, be rewritten whenever the work moves, keep a commit SHA only when the SHA is the only useful fact, and be omitted exactly where the other status lines are omitted (import-only fast-boot, read-only Q&A, inline completions, handoff-only requests). The rule lives in the binding rules file so it survives chats that never see this conversation.',
    files: [
      'AGENTS.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'AGENTS.md',
        requiredSubstrings: [
          '## 7. Chat Title Status Line (Required)',
          'STATUS: <topic> (<plan-or-handoff>)',
          '≤ 45 characters',
        ],
        rationale:
          'Without the heading, the length cap and the topic-then-plan shape, the line degrades back to long, stale, unlabelled prose that cannot be pasted into a chat title.',
      },
    ],
    restorePlaybook: [
      'The line belongs after `ALIGNED` and the `GEMINI.md` pending status, not before them: those two are asserted by the master prompt and by existing tests, while this line is a presentation convention.',
      'The 45-character cap is a phone-width budget for the topic part, not a style preference — a longer line is truncated in the chat title on the owner’s device and loses the part that says what is happening. IMP-320 keeps the fixed plan parenthetical outside that budget.',
      'Rewriting on movement is the point: a line left unchanged after the work moved is worse than no line, because it reports a finished step as current.',
    ],
  },
  {
    id: 'IMP-186',
    title: 'Close Every Reply With The Next Owner Action',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'A reply that ends on a summary leaves the owner to work out whether anything is waiting on them — a token to add, a run to check, a decision to make — and the honest answer was usually buried in the middle of the prose or missing entirely.',
    summary:
      'Adds `AGENTS.md` §8 (`Turn-End Handoff Line (Required)`): every reply’s last line is `Need from you: <one concrete action, decision or answer>`, or `Need from you: nothing.` when no input is needed. The line must name the single blocking item (a yes/no, a secret for Settings → Secrets, a button in the GitHub UI, a device to test on, the next request to type), mark the rest optional rather than listing chores, and never end on "let me know if…". It stays distinct from the `STATUS:` chat-title line at the top (§7) and the `GEMINI.md` pending/held line, which report state rather than the owner’s next move.',
    files: [
      'AGENTS.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'AGENTS.md',
        requiredSubstrings: [
          '## 8. Turn-End Handoff Line (Required)',
          'Need from you: <one concrete action, decision or answer>',
          'Need from you: nothing.',
        ],
        rationale:
          'The heading and both literal forms are the whole rule; without the `nothing.` case, models pad a finished job with invented asks, and without the concrete form they revert to "let me know".',
      },
    ],
    restorePlaybook: [
      'Three separate lines, three separate jobs — `STATUS:` (now), `PENDING:`/`HELD:` (plan state), `Need from you:` (next owner action). Collapsing them is how the next-action line disappears again.',
      '`Need from you: nothing.` is a valid, expected ending; a rule that only allows asks produces busywork on finished tasks.',
      'State the blocking item first: a list of options at the end of a long reply is read as optional, and the real blocker gets skipped.',
    ],
  },
  {
    id: 'IMP-187',
    title: 'Cover the Herd Registry Toolbar, Bulk Actions and Cage-Side Care Log',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The herd list is the screen a breeder works in every day: the search box decides which animal is found, the bulk bar decides which records are archived or deleted, and the cage-side form is the only place a weight or a medication withdrawal enters the barn. None of those controls had been executed, so a search that quietly missed a field or a delete confirmation that skipped a step would have shipped unseen.',
    summary:
      'Adds herdRegistry.render.test.tsx against four explicit rabbits (a For-Sale doe with two weigh-ins and a withdrawal, a buck needing attention with a shorter withdrawal, a junior and an archived doe). Search matches name, tattoo, variety and cage, clears through the inline X, and the empty state offers Clear Search. The live tabs report All 4, Bucks 1, Does 3, Juniors 1, Active 3, For Sale 1, Withdrawal 2 and Archived 1, and the For-Sale Catalog button appears only while stock exists. Sorts cover name, tattoo, newest DOB and Withdrawal Clear Date ordering. Bulk coverage selects all shown rows, cancels a Delete Selected confirmation before confirming the four-animal delete, then archives, restores, opens growth compare and clears a single checked animal. On the animal page the suite records a weight check (parsed through the species weight unit), a Health / Vet entry with medication, dosage, route and a computed withdrawal clear date, a Health Score / BCS entry, and a palpation with its offspring estimate; a refused save keeps the form and its values open, Cancel discards the draft, a delete button removes a log, and a 32-entry history pages through Show Next 30. The profile also restores an archived animal and resolves a needs-attention flag. HerdScreen goes 37.3% to 57.5% statements (lines 56.8%, branches 45.8%); components rise to 43.7/36.7/30.4/45.1, so component floors move to 42/35/29/44. Totals 65.60/55.58/52.28/67.24 stay inside the global floors.',
    files: [
      'vitest.config.ts',
      'src/components/__tests__/herdRegistry.render.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ['thresholds:', "'src/components/**'"],
        rationale:
          'The floors this entry earned are pinned by the newest entry; keeping only the shape here means the next ratchet cannot be blocked by a stale number while the herd suite still has to stay in place.',
      },
      {
        filePath: 'src/components/__tests__/herdRegistry.render.test.tsx',
        requiredSubstrings: ['Select All Shown', 'Confirm Delete (4)', 'Save Entry', 'Withdrawal (2)'],
        rationale:
          'The select-all path, the two-step delete, the care-log submit and the withdrawal filter are the four contracts this suite exists to protect.',
      },
    ],
    restorePlaybook: [
      'The care-log form is only on the animal page, so the tests render with selectedAnimalId set and the herdById map carrying that id; without the map entry the list view renders instead.',
      'The weight assertion derives its expected grams through resolveSpeciesWeightUnit so a species-level unit override does not silently change the expectation; the input label carries the short unit.',
      'Number inputs declare min and max (withdrawal 365, FAMACHA 5), and jsdom blocks an out-of-range submit before the handler runs, so clamp behaviour is asserted through valid values rather than values the browser refuses to submit.',
      'Row order is read from the row buttons in document order; the log delete button is picked by index, so the fixture log array is the source of truth for which id is expected.',
    ],
  },

  {
    id: 'IMP-188',
    title: 'Exempt the Identity the Repository Declares for Itself From the PII Scan',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The hygiene and preflight checks require every human name, email and personal handle to be scrubbed, but the repository has to author its own commits as somebody: a future audit following `core-hygiene.md` Track B literally would redact the maintainer identity, rewrite authorship, or report the owner as a PII finding, and hardcoding one maintainer inside a reusable prompt would make every other repository exempt the wrong person.',
    summary:
      'Adds Track B item 0 to `prompts/preflight/uni/run/core-hygiene.md`: the repository declares its own author identity in `package.json` `author`, and that declared identity is deliberate public attribution rather than PII, so it must not be flagged, anonymized or stripped from the git config, commit authors, trailer lines or the docs that cite it, and the remediation phase may not rewrite existing authorship. `@users.noreply.github.com` is GitHub\'s privacy relay, so no private mailbox is exposed. The carve-out is expressed as a field reference, never as a name, so the same prompt stays correct in a repository with a different owner. The exemption is scoped to the repository\'s own declared author: third-party names, addresses and handles stay in scope. Preflight does not restate it: those steps point at this prompt instead (IMP-190), so the exemption is written once, and PRM-008\'s invariants require both the exemption and the `package.json` `author` reference, so restoring the prompt cannot silently drop either.',
    files: [
      'package.json',
      'prompts/preflight/uni/run/core-hygiene.md',
      'prompts/preflight/uni/run/audit.md',
      'prompts/preflight/uni/run/release-check.md',
      'prompts/preflight/uni/human-review-needed.md',
      'src/domain/promptRegistry.ts',
      'PROMPT_CHANGES.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'package.json',
        requiredSubstrings: ['"author": "'],
        rationale:
          'The exemption resolves the maintainer from this field, so dropping it would leave the checks exempting nobody while every prompt still claimed to exempt someone.',
      },
      {
        filePath: 'prompts/preflight/uni/run/core-hygiene.md',
        requiredSubstrings: [
          'Declared Maintainer Identity (Exempt)',
          '`author` field in `package.json`',
          'Attribution is not a PII finding',
        ],
        rationale:
          'Track B keeps its shape only if all three survive: the heading that marks item 0, the field it resolves the identity from, and the line that forbids rewriting authorship. Without them the audit can scrub the maintainer out of the repository, or exempt whoever a stale literal happened to name.',
      },
    ],
    restorePlaybook: [
      'The identity lives in `package.json` `author` and nowhere else. The prompts and preflight steps reference the field, so a change of maintainer is one metadata edit, never a prompt rewrite.',
      'Never restore a literal name into the prompt: it is reused across repositories, and a hardcoded maintainer would exempt the wrong person while looking correct here.',
      'Never satisfy a PII finding by editing commit authorship or the local git config — the exemption exists precisely so attribution survives an audit.',
      'The carve-out is repeated in three preflight files because each one is read on its own; if the exemption wording changes, update `core-hygiene.md` and all three together.',
    ],
  },

  {
    id: 'IMP-189',
    title: 'Scan for Real Addresses and Contributor Identity, Not Just Names',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'Every check that guarded identity said only "personal legal names", so a street line, PO box, hometown, county or postal code — the owner\'s or a contributor\'s — could be committed without any check calling it PII, even though a real city/state pair identifies a person as plainly as a name does.',
    summary:
      'Every place that said legal names now also names real postal addresses, including real city/state/region/postal-code references, and says so for the owner and for any contributor: `core-hygiene.md` Track B (item 0 adds that addresses are never exempt, item 2 treats a real place name as a finding even with no street line, item 3 covers a contributor\'s name, remediation forbids swapping one real address for another); the preflight steps stopped restating any of it in the same change (IMP-190), so this list is the only copy. Clearly synthetic placeholders (`123 Sample St, Anytown, ST 00000`, `Sample City`, `555-0100`) are named as the expected form, so fixtures and docs have somewhere safe to point.',
    files: [
      'prompts/preflight/uni/run/core-hygiene.md',
      'prompts/preflight/uni/run/audit.md',
      'prompts/preflight/uni/run/release-check.md',
      'prompts/preflight/uni/human-review-needed.md',
      'prompts/preflight/uni/pf-launcher-uni.md',
      'prompts/preflight/uni/templates/pf-launcher-uni-clean.md',
      'src/domain/promptRegistry.ts',
      'PROMPT_CHANGES.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'prompts/preflight/uni/run/core-hygiene.md',
        requiredSubstrings: ['real city/state', 'every contributor', 'never exempt'],
        rationale:
          'The address rule is the whole change: a real city/state pair has to be a finding on its own, it has to name contributors as well as the owner, and it has to stay outside the declared-identity exemption.',
      },
    ],
    restorePlaybook: [
      'A real city/state pair is a finding with no street address beside it — do not reintroduce the assumption that an address needs a street number to identify someone.',
      'The synthetic forms are the escape hatch: `123 Sample St, Anytown, ST 00000`, `Sample City`, `555-0100`. Replacing a real address with a different real one is not a fix.',
      'Never widen the declared-identity exemption to cover an address: attribution is the author name and its noreply email, nothing else.',
      'The preamble exists twice (`pf-launcher-uni.md` and its clean template) because `preflight:lint` compares them; edit both or the reset path silently reverts the rule.',
    ],
  },

  {
    id: 'IMP-190',
    title: 'One Hygiene List, With Preflight Pointing at It',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The hygiene rules were copied into four separate prompts, so one policy change took four passes across five files and every pass could miss a copy — and a preflight step read on its own never saw a rule that had been added to `prompts/preflight/uni/run/core-hygiene.md` rather than to itself.',
    summary:
      '`prompts/preflight/uni/run/core-hygiene.md` is now the only copy. Track B holds emails, phones and real addresses (including real city/state references), contributor names, other PII and secrets, plus local absolute paths and machine names, together with the declared-identity exemption and the synthetic placeholders that are safe — and says on its face that preflight points here rather than copying it. The attribution audit, the release hygiene bullet, the human review and the launcher preamble with its clean template each replaced their enumerated rule with one pointer line, so the rule text exists once. Invariants on those files require the pointer and forbid the old wording, which is what catches a copy being reintroduced later.',
    files: [
      'prompts/preflight/uni/run/core-hygiene.md',
      'prompts/preflight/uni/run/audit.md',
      'prompts/preflight/uni/run/release-check.md',
      'prompts/preflight/uni/human-review-needed.md',
      'prompts/preflight/uni/pf-launcher-uni.md',
      'prompts/preflight/uni/templates/pf-launcher-uni-clean.md',
      'src/domain/promptRegistry.ts',
      'PROMPT_CHANGES.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'prompts/preflight/uni/run/core-hygiene.md',
        requiredSubstrings: ['This list is the only copy', 'Local Paths & Machine Names', 'real city/state'],
        rationale:
          'The prompt has to claim sole ownership of the list and keep both halves that preflight used to duplicate: the address rule and the local-path rule.',
      },
      {
        filePath: 'prompts/preflight/uni/run/audit.md',
        requiredSubstrings: ['prompts/preflight/uni/run/core-hygiene.md'],
        forbiddenSubstrings: ['personal legal names', 'real postal addresses'],
        rationale:
          'The audit is where hygiene is grepped, so it must send the reader to the list; the forbidden terms catch a well-meaning contributor pasting the rules back in.',
      },
      {
        filePath: 'prompts/preflight/uni/run/release-check.md',
        requiredSubstrings: ['prompts/preflight/uni/run/core-hygiene.md'],
        forbiddenSubstrings: ['personal legal names', 'real postal addresses'],
        rationale:
          'The release gate runs last; a local copy of the rules there would drift silently until a release failed for a rule nobody had updated.',
      },
      {
        filePath: 'prompts/preflight/uni/human-review-needed.md',
        requiredSubstrings: ['prompts/preflight/uni/run/core-hygiene.md'],
        forbiddenSubstrings: ['personal legal names', 'real postal addresses'],
        rationale:
          'This is the human step that reads commit messages, the most likely place for someone to restate the rules by hand.',
      },
      {
        filePath: 'prompts/preflight/uni/pf-launcher-uni.md',
        requiredSubstrings: ['prompts/preflight/uni/run/core-hygiene.md'],
        forbiddenSubstrings: ['personal legal names', 'real postal addresses'],
        rationale:
          'The preamble is the rule every run reads first; if it enumerates its own version, the instructions above the steps disagree with the prompt they point at.',
      },
      {
        filePath: 'prompts/preflight/uni/templates/pf-launcher-uni-clean.md',
        requiredSubstrings: ['prompts/preflight/uni/run/core-hygiene.md'],
        forbiddenSubstrings: ['personal legal names', 'real postal addresses'],
        rationale:
          'The clean template re-arms the launcher and `preflight:lint` compares the two preambles, so a reset must not restore the duplicated wording.',
      },
    ],
    restorePlaybook: [
      'If a preflight step needs a hygiene rule, add it to `prompts/preflight/uni/run/core-hygiene.md` Track B and leave the step pointing at the file. Reintroducing an enumerated list is the regression this entry exists to prevent.',
      'The pointer is one line on purpose: a summary of the categories is fine, a copy of the rules is not.',
      '`preflight:lint` compares `pf-launcher-uni.md` and `templates/pf-launcher-uni-clean.md`; edit both preambles together or the reset path wins.',
    ],
  },

  {
    id: 'IMP-191',
    title: 'Keep the PII Scan on Committed Content, Not User Records',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The hygiene rules never said what they applied to, so the honest reading was "all data" — wrong in both directions: it left the shipped sample dataset unexamined as data, and it implied a breeder\'s own records were a problem, when holding their real names, addresses and phone numbers is the whole point of the app.',
    summary:
      'Track B now opens with its scope: committed content only — source, tests, fixtures, the seeded `src/domain/sampleData.ts`, scripts, configs, docs, prompts, release notes, the notices file and commit messages — and explicitly excludes anything a person enters or imports at runtime. It names the boundary as committed versus entered and forbids scrubbing, masking, rejecting or making-optional a field to satisfy the check, and forbids weakening a schema, importer or exporter for it, so a later audit cannot "fix" a finding by narrowing what a user is allowed to record. A pass over the current tree found no personal email addresses, no real street or city/state data, a sample dataset built from fictional rabbitry and farm names with animal names only, and phone numbers confined to synthetic 555 ranges plus public feed-manufacturer hotlines.',
    files: [
      'prompts/preflight/uni/run/core-hygiene.md',
      'src/domain/promptRegistry.ts',
      'PROMPT_CHANGES.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'prompts/preflight/uni/run/core-hygiene.md',
        requiredSubstrings: [
          'Scope: committed content only',
          'committed versus entered',
          'src/domain/sampleData.ts',
        ],
        rationale:
          'Without the scope line the track reads as "all data": the sample dataset goes unexamined while a user\'s own records look like a finding, which is the one outcome that would make the app worse.',
      },
    ],
    restorePlaybook: [
      'The scope paragraph is what stops a future agent from satisfying the check by making breeder fields optional or stripping real values out of an imported file. Those are regressions, not fixes.',
      'A future automated scan may read committed paths only. Anything that opens a user database, an exported backup or a runtime store is out of bounds.',
      'The shipped sample dataset stays fictional: named rabbitries, farms and animals that do not exist, never a real breeder\'s records with the names swapped.',
    ],
  },

  {
    id: 'IMP-192',
    title: 'Move the Hygiene Rules Into the Sweep as a Step, and Take the Audit Off the Release Track',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The hygiene rules were a standalone prompt in `prompts/` that nothing enforced: only preflight pointed at them, and the one step that applied them (`attribution-audit`) sat on the release track, so an ordinary sweep never ran it — and this project has no release to trigger it. A rule that protects people cannot depend on a trigger that never fires.',
    summary:
      '`prompts/core_hygiene.md` becomes `prompts/preflight/uni/run/core-hygiene.md`, wired as the `core-hygiene` REUSABLE Phase A sweep step with a mate readme, so every sweep executes it and `preflight-lint` fails if either half disappears. `attribution-audit` loses its `track: release`, so attribution and hygiene run on the sweep instead of waiting for a release that does not exist. The rules are unchanged and still the single copy; the pointer lines in the audit step, the release check, the human review and the launcher now name the step path. The in-app Prompts Directory only globbed top-level `/prompts/*`, so this prompt briefly left that screen; `IMP-193` widened the directory to the whole `/prompts` tree, so it is listed there again by path.',
    files: [
      'prompts/preflight/uni/run/core-hygiene.md',
      'prompts/preflight/uni/run/read/core-hygiene-readme.md',
      'prompts/preflight/uni/manifest/preflight.manifest.json',
      'prompts/preflight/uni/pf-launcher-uni.md',
      'prompts/preflight/uni/pf-release-uni.md',
      'prompts/preflight/uni/pf-launcher-uni-wiring.md',
      'prompts/preflight/uni/templates/pf-launcher-uni-clean.md',
      'prompts/preflight/uni/run/audit.md',
      'prompts/preflight/uni/run/release-check.md',
      'prompts/preflight/uni/human-review-needed.md',
      'src/domain/promptRegistry.ts',
      'src/domain/promptsCatalog.ts',
      'src/domain/__tests__/promptsCatalog.test.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'PROMPT_CHANGES.md',
    ],
    invariants: [
      {
        filePath: 'prompts/preflight/uni/manifest/preflight.manifest.json',
        requiredSubstrings: ['"id": "core-hygiene"', '"type": "REUSABLE"'],
        rationale:
          'The step entry is what makes the audit run: remove it from the manifest and the launcher simply stops scheduling the single list of safety rules.',
      },
      {
        filePath: 'prompts/preflight/uni/run/core-hygiene.md',
        requiredSubstrings: [
          'This list is the only copy',
          'prompts/preflight/uni/run/read/core-hygiene-readme.md',
          'OK [core-hygiene] clean',
        ],
        rationale:
          'The step has to stay the single copy, keep the mate link `preflight:lint` requires, and keep a pass signal a later run can record.',
      },
      {
        filePath: 'prompts/preflight/uni/run/read/core-hygiene-readme.md',
        requiredSubstrings: ['prompts/preflight/uni/run/core-hygiene.md'],
        rationale:
          'The readmate and its prompt must link to each other or the lint gate fails the whole preflight folder.',
      },
      {
        filePath: 'prompts/preflight/uni/pf-launcher-uni.md',
        requiredSubstrings: ['sweep track, not the release track'],
        rationale:
          'The launcher is what a runner reads first; without the note, the next tidy-up can move the step back behind a release gate and silently switch the audit off again.',
      },
    ],
    restorePlaybook: [
      'The step must stay REUSABLE and on the preflight track. Moving it back to `track: release` is exactly how it stopped running in the first place.',
      'If `preflight:lint` reports a missing mate readme, restore `prompts/preflight/uni/run/read/core-hygiene-readme.md` — never delete the step to clear the error.',
      'Do not move the prompt back to top-level `/prompts/` for visibility: the Prompts Directory lists the whole tree (`IMP-193`), and top level would still lose the lint and wiring guarantees.',
      'Run `npm run preflight:gen -- --write` after any manifest edit: the launcher, release runner, wiring table and clean template are all rendered from it, and `preflight:lint` fails on drift.',
    ],
  },

  {
    id: 'IMP-193',
    title: 'List Every Prompt in the Directory, Including the Preflight Step Library',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The Prompts Directory exists to show what prompts this repository has, but it only globbed the top level of `/prompts`. Every preflight step prompt lives under `prompts/preflight/uni/`, so twenty-two working prompts were invisible on that screen — including the hygiene step that had just moved there.',
    summary:
      'The catalog is now path-aware: entries keep their `relativePath` (`prompts/preflight/uni/run/audit.md`) instead of collapsing to a bare filename, so two files with the same name cannot collide and the screen can say where a prompt lives. `isCataloguedPromptPath` decides what counts as a prompt — everything `.md` under `/prompts`, minus the `read/`, `templates/`, `scripts/` and `manifest/` companions, `*-readme.md`, `*-wiring.md` and `*.schema.json.md` — and the same rule now drives the bundled `import.meta.glob` and the Vite disk scanner, which both walk the tree recursively. Preflight steps read well without hand-written copy because summaries fall back to the `- **Purpose:**` line or the `> **Part 1 — For A Human**` brief (skipping HTML comment blocks and metadata headers), and `whenToUse` names the `Step ID` and its track; the launcher, release runner and human-review guide get curated descriptions. 31 entries: 7 root prompts, 21 step prompts and 3 preflight runners/doc-prompts; the audit reports under `reports/` are excluded, because a step writes them rather than running them.',
    files: [
      'src/domain/promptsCatalog.ts',
      'src/components/PromptsDirectoryScreen.tsx',
      'vite.config.ts',
      'src/domain/__tests__/promptsCatalog.test.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'PROMPT_CHANGES.md',
    ],
    invariants: [
      {
        filePath: 'src/domain/promptsCatalog.ts',
        requiredSubstrings: ['isCataloguedPromptPath', 'PROMPTS_CATALOG_NON_PROMPT_SEGMENTS'],
        rationale:
          'One exported predicate decides what the directory lists; if a second, drifting copy of that rule appears, the screen and the disk scanner can disagree about the same folder.',
      },
      {
        filePath: 'src/components/PromptsDirectoryScreen.tsx',
        requiredSubstrings: ["import.meta.glob('/prompts/**/*.md'"],
        rationale:
          'The recursive glob is what puts the preflight prompts on the screen; narrowing it back to `/prompts/*` silently hides twenty-two of them again.',
      },
      {
        filePath: 'vite.config.ts',
        requiredSubstrings: ['collectPromptFiles'],
        rationale:
          'The disk scanner feeds the Force Refresh path and the shipped `prompts-manifest.json`; a non-recursive scan would make Refresh claim files disappeared.',
      },
      {
        filePath: 'src/domain/__tests__/promptsCatalog.test.ts',
        requiredSubstrings: [
          'prompts/preflight/uni/run/core-hygiene.md',
          'expect(paths).toEqual(',
          'expect(stepPrompts).toHaveLength(',
        ],
        rationale:
          'The inventory test is the only thing that fails when a prompt is added or the glob stops reaching it, so it must name a real preflight step and keep the total pinned. The invariant pins the assertions, not a literal count: a number here drifts on every added prompt and would force a registry edit just to add a step.',
      },
    ],
    restorePlaybook: [
      'Keep the glob recursive and keep `isCataloguedPromptPath` as the single selection rule. Widening or narrowing one without the other is how the screen and the disk scan start disagreeing.',
      'The readmes (`read/`, `*-readme.md`), the pristine launcher template and the JSON schema doc are excluded on purpose: they are documentation companions, and listing them would show one preflight step three times.',
      'A new prompt added under `prompts/preflight/uni/` needs no code change — it appears on the next build or Force Refresh. Only the inventory test needs the new path added.',
      'If a new preflight file deserves better copy than the fallback, add a `CURATED_PROMPT_DESCRIPTIONS` entry keyed by its full `relativePath` (`prompts/preflight/uni/…`).',
    ],
  },

  {
    id: 'IMP-194',
    title: 'Nest the Whole Preflight Under prompts/preflight/uni and Rename run-uni to run',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The preflight had grown into a pile of loose files, step prompts, readmes, scripts, schemas and a template sitting directly in `prompts/preflight/`, mixed in with the prompts folder itself. One folder holding one `uni` kit makes the boundary obvious: everything a sweep needs is inside `uni/`, and the step prompts live in a folder actually called `run`.',
    summary:
      '`prompts/preflight/*` moved into `prompts/preflight/uni/*` (launcher, release runner, wiring guide, readme, human-review guide, config, schemas, shell exporters, `manifest/`, `scripts/`, `templates/`), and `run-uni/` inside it became `run/`. The move is mechanical but every path that named the old tree moved with it: the generator root and lint root (`prompts/preflight/uni`), `run/` for the step folder and its `read/` mates, manifest step `file` values (`run/audit.md`), launcher/release/wiring/clean-template renderings, `package.json` preflight scripts, `.github/workflows/preflight.yml`, the matcher in `vite.config.ts` (already recursive), the catalogue paths and curated descriptions, the ledger entries, `AGENTS.md`, the workflows guide and the prompt-registry invariants. Regenerated with `npm run preflight:gen -- --write` and verified by `npm run preflight:lint`. The Prompts Directory rule did not become "include the whole preflight folder": it still lists prompts only, so `run/`, the launcher, release runner and human-review guide appear, while `read/`, `templates/`, `scripts/`, `manifest/`, `*-readme.md`, `*-wiring.md` and `*.schema.json.md` stay out — 29 entries, now with the `uni/` paths.',
    files: [
      'prompts/preflight/uni/pf-launcher-uni.md',
      'prompts/preflight/uni/pf-release-uni.md',
      'prompts/preflight/uni/pf-launcher-uni-wiring.md',
      'prompts/preflight/uni/pf-launcher-uni-readme.md',
      'prompts/preflight/uni/human-review-needed.md',
      'prompts/preflight/uni/preflight.config.json',
      'prompts/preflight/uni/manifest/preflight.manifest.json',
      'prompts/preflight/uni/scripts/gen-preflight.mjs',
      'prompts/preflight/uni/scripts/preflight-lint.mjs',
      'prompts/preflight/uni/templates/pf-launcher-uni-clean.md',
      'package.json',
      '.github/workflows/preflight.yml',
      'AGENTS.md',
      '.github/WORKFLOWS_GUIDE.md',
      'src/domain/promptsCatalog.ts',
      'src/domain/__tests__/promptsCatalog.test.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'PROMPT_CHANGES.md',
    ],
    invariants: [
      {
        filePath: 'prompts/preflight/uni/manifest/preflight.manifest.json',
        requiredSubstrings: ['"file": "run/core-hygiene.md"'],
        rationale:
          'The manifest is the source of truth the generator and the linter both read; a step still pointing at `run-uni/` would render a launcher that names a file that does not exist.',
      },
      {
        filePath: 'prompts/preflight/uni/scripts/gen-preflight.mjs',
        requiredSubstrings: ["const ROOT = 'prompts/preflight/uni'"],
        rationale:
          'The generator writes the launcher, release runner, wiring table and clean template; a stale root silently regenerates them over the old layout.',
      },
      {
        filePath: 'prompts/preflight/uni/scripts/preflight-lint.mjs',
        requiredSubstrings: ["const runDir = join(root, 'run')"],
        rationale:
          'The linter is what fails when a step loses its mate readme; pointed at the wrong folder it would pass an empty set and stop protecting anything.',
      },
      {
        filePath: 'src/domain/promptsCatalog.ts',
        requiredSubstrings: ['prompts/preflight/uni/pf-launcher-uni.md'],
        rationale:
          'The curated description is keyed by full path; a stale key means the launcher drops back to a scraped summary on the Prompts Directory.',
      },
      {
        filePath: 'src/domain/__tests__/promptsCatalog.test.ts',
        requiredSubstrings: ['prompts/preflight/uni/run/core-hygiene.md'],
        rationale:
          'The inventory test is what notices that the recursive walk stopped reaching the step prompts after a move.',
      },
    ],
    restorePlaybook: [
      'Move the whole tree back together, never a piece: `prompts/preflight/uni/*` is one kit and every script path is written against it.',
      'After any move, run `npm run preflight:gen -- --write` (regenerates launcher, release runner, wiring, clean template), then `npm run preflight:lint`, then `npm run regen:ledgers`.',
      '`package.json` preflight scripts, `.github/workflows/preflight.yml` and `AGENTS.md` each name the tree explicitly — they are the three places that break silently outside the linter.',
      'Do not turn the Prompts Directory into "everything under preflight": the exclusion rules are what keep readmes, the clean template and the JSON schema doc from being listed as prompts.',
    ],
  },
  {
    id: 'IMP-195',
    title: 'Cover the Economics Ledger, Yield and Project-Book Tabs',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The economics workspace is the money record: what a litter cost, what a harvested pen returned, and what a 4-H book owes its reader. Every one of its tables, filters and two-step deletes was unexecuted, so a filter that hid a receipt or a delete that fired without confirmation could not have been caught.',
    summary:
      'Adds economicsLedger.render.test.tsx against two ledger rows, a processed harvest, an overdue scheduled butcher date, and one 4-H book carrying a feed log. The ledger tab covers the KPI cards and category breakdown, income/expense labels with the linked animal opening through onOpenAnimal, search plus type, category and date-range filters with Clear and the empty state, the editor round-trip (blank-title error, trimmed save through the local cents parser, edit prefilled with the stored amount), and a cancelled-then-confirmed delete. The processing tab covers the overdue schedule banner, head and dress-out and pelt KPIs (50.0% from 8 kg live to 4 kg dressed), the status filter, the scheduled-date requirement, and a harvested entry that maps live and dressed weights through the species unit and derives a 50% dress-out. The youth tab covers the empty state, project creation (blank-title error, trimmed member name, starting inventory in cents), the inline feed drawer appending a ration and removing a logged one, and a confirmed project delete; the mileage tab renders its panel. EconomicsLedgerScreen goes 20.9% to 63.1% statements (lines 66.8%, branches 62.0%); components rise to 45.3/38.6/32.8/46.6, so component floors move to 44/37/31/45. Totals 66.03/56.17/53.27/67.65 stay inside the global floors.',
    files: [
      'vitest.config.ts',
      'src/components/__tests__/economicsLedger.render.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ['thresholds:', "'src/components/**'"],
        rationale:
          'The floors this entry earned are pinned by the newest entry; keeping only the shape here means the next ratchet cannot be blocked by a stale number while the economics suite still has to stay in place.',
      },
      {
        filePath: 'src/components/__tests__/economicsLedger.render.test.tsx',
        requiredSubstrings: ['General Facility Ledger (2)', 'Save Processing Log', 'Save Project Book', 'Confirm'],
        rationale:
          'The ledger table, the harvest form, the project book and the destructive confirmation are the four contracts this suite exists to protect.',
      },
    ],
    restorePlaybook: [
      'The cents parser is local to the screen, so the expected amount is the literal 4550 rather than a domain helper; the weight parser is shared and asserted through resolveSpeciesWeightUnit.',
      'The empty processing draft already carries a scheduled date, so the scheduled-date error only fires after the date input is explicitly cleared.',
      'Currency assertions stay off formatted money strings because the KPI tiles and rows format independently; the suite asserts the row labels and counts instead.',
      'The modal is only reachable with role dialog once the header button opens it; the delete confirmation renders inline in the row, not in a dialog.',
    ],
  },

  {
    id: 'IMP-196',
    title: 'Bring @types/node Up To The Installed Node Major',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The types package trailed the runtime by two majors (`@types/node` 22 while the toolchain runs Node 24), so anything touching `node:fs`, `node:path` or the ACAO/preview tooling was typed against APIs two generations old. A types-only bump is cheap to prove: the full suite either still typechecks or it does not.',
    summary:
      '`@types/node` moves from `^22.14.0` to `^26.6.11` in devDependencies, lockfile included. Nothing in `src/` changes: the app compiles to ES2018 for browsers and never imports a Node builtin at runtime, so the bump only affects `scripts/`, `vite.config.ts` and the tests that exercise them. Verified with `tsc --noEmit`, the full 167-file / 1359-test suite, `npm run build`, `verify:chunks` and every invariant gate, all green before the commit.',
    files: [
      'package.json',
      'package-lock.json',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'PROMPT_CHANGES.md',
    ],
    invariants: [
      {
        filePath: 'package.json',
        requiredSubstrings: ['"@types/node": "^26'],
        rationale:
          'The pin is the whole change; a stray downgrade would quietly re-type the tooling against Node 22 APIs and nobody would notice until a new script fails on an API the types never had.',
      },
    ],
    restorePlaybook: [
      'If the editor or `tsc` reports errors that only appear under the newer types, fix the call site; do not pin the types back below 26 unless the runtime is also downgraded.',
      'This is a devDependency only: it never ships in `dist/`, so a failed bump cannot affect the published PWA.',
      'Re-run `tsc --noEmit`, `npm test` and `npm run build` after any further types change; the suite is the brake, not the changelog.',
    ],
  },
  {
    id: 'IMP-197',
    title: 'Cover the Judge Notebook Gate, Shows, Expenses and Club Contacts',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'A judge reads this screen to know which bids are still open, which contracts are unsigned, what the weekend actually paid, and who the host club secretary is. None of those tables, filters or two-step deletes had been executed, so a filter that hid an unsigned contract or a delete that fired without confirmation could not have been caught.',
    summary:
      'Adds judgeNotebook.render.test.tsx against three shows, two expenses and one host club. The activation gate is exercised in both directions: without enableJudgeNotebook and without records the notebook offers Enable The Judge\'s Notebook and calls onUpdateSettings, and with the flag on the KPI strip, tab counts, card badges and fee line render. The shows tab covers search plus bid, contract and timeframe filters, the Mark Bid Accepted quick patch through onSaveJudgeAssignment, the assignment editor (blank-name error, end-date-before-start error, trimmed save with fee, per diem, miles and default sanctioning body, then an edit that keeps the id), and a cancelled-then-confirmed delete. The expenses tab covers search and category filters, the pending-reimbursement label, the reimbursement toggle, an edit that keeps the id, a confirmed delete, and a new expense that maps dollars to cents and carries the reimbursable and tax flags. The clubs tab covers search into the empty state, creation with a blank-name error and trimmed fields, editing the role title, and a confirmed delete. JudgeNotebookScreen goes 24.7% to 72.6% statements (lines 79.0%, branches 67.8%); components rise to 46.8/40.0/35.5/48.1, so component floors move to 45/38/34/47. Totals 66.46/56.62/54.46/68.06 stay inside the global floors.',
    files: [
      'vitest.config.ts',
      'src/components/__tests__/judgeNotebook.render.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ['thresholds:', "'src/components/**'"],
        rationale:
          'The floors this entry earned are pinned by the newest entry; keeping only the shape here means the next ratchet cannot be blocked by a stale number while the judge suite still has to stay in place.',
      },
      {
        filePath: 'src/components/__tests__/judgeNotebook.render.test.tsx',
        requiredSubstrings: ['Mark Bid Accepted', 'Save Assignment', 'Save Expense', 'Save Club Contact'],
        rationale:
          'The quick bid patch and the three editors are the contracts this suite exists to protect.',
      },
    ],
    restorePlaybook: [
      'The notebook only renders its workspace when settings.enableJudgeNotebook is true; the gate test passes the flag off with no records to see the activation card instead.',
      'The shared submit lock keeps an editor button reading Saving... during its post-settle cooldown, so the second editor in a test waits for the real button name before clicking it.',
      'Club cards render their assignment count inside the sanctioning-body line, so the count is matched as a substring rather than an exact string.',
      'The fixture keeps two shows on the same dates, but the date-conflict banner needs a pair the detector recognises; the suite does not assert that banner.',
    ],
  },

  {
    id: 'IMP-198',
    title: 'Stop Pinning The Dev Port, And Make hmr:false Actually Remove The HMR Client',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'A copy of this repository could not run beside another dev server. `npm run dev` pinned `--port=3000` in the script, which overrode `vite.config.ts`, so a busy port silently moved the listener to 3001 while the config, the docs and the Vite client all still spoke about 3000. That is the shape of a checkout locked to its original machine: not a URL in the app, but a port nobody can change without editing tracked files.',
    summary:
      'The `dev` script is plain `vite` again, so `vite.config.ts` is the single source of the dev server settings and the port comes from `PORT` (`PORT=4310 npm run dev` verified serving 4310, not 3001). Because `server.hmr` and `server.ws` are deliberately false here, a dev-only `strip-vite-hmr-client` plugin now removes the `/@vite/client` tag that Vite still injects: with HMR off, that client only opens a `vite-hmr` WebSocket against the configured port, which fails whenever the server had to take a different one. Nothing in `src/` uses `import.meta.hot`, and file watching is off too, so the tag had no job. The two console errors that survive belong to the preview harness rather than to this codebase: the served HTML contains no `WebSocket` and no `@vite/client` tag at all, and the sockets carry a harness-issued token.',
    files: [
      'package.json',
      'vite.config.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'PROMPT_CHANGES.md',
    ],
    invariants: [
      {
        filePath: 'package.json',
        requiredSubstrings: ['"dev": "vite"'],
        rationale:
          'The pinned port flag was the lock: it outranks `vite.config.ts`, so changing the port meant editing the script. Keeping the script bare is what makes the config authoritative.',
      },
      {
        filePath: 'vite.config.ts',
        requiredSubstrings: ['process.env.PORT', "name: 'strip-vite-hmr-client'"],
        rationale:
          'The env-driven port is the reusability half; the strip plugin is the only place `hmr: false` can be enforced on the page, since Vite injects the client regardless of that flag.',
      },
    ],
    restorePlaybook: [
      'Do not put `--port` or `--host` back into the `dev` script; set `PORT` instead, or change the default in `vite.config.ts` where host and port already live.',
      'If HMR is ever turned back on, the strip plugin must go in the same change, or the app will run without its client.',
      'The remaining preview WebSocket errors come from the harness bridging its own reload socket to port 3000; check that the served HTML has no `@vite/client` script before blaming the app.',
    ],
  },
  {
    id: 'IMP-199',
    title: 'Open a Backup With the App: File Handlers, Share Target and Real Install Screenshots',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The installed app could only receive a backup through its own file picker, so tapping a backup in a file manager or sharing one from another app did nothing even though the manifest already advertised shortcuts and deep links.',
    summary:
      '\`file_handlers\` now has a consumer instead of being a promise: the incoming-file port grew a browser half that installs the one \`launchQueue\` consumer, buffers a cold-launch file until the hub subscribes, and materializes it as a \`File\` so the hub reuses the inspection/restore path it already had (no second import path). \`share_target\` needed a POST, which a generated Workbox worker cannot answer, so the PWA moved to \`injectManifest\` with a hand-written \`src/sw.ts\` that reproduces the previous precache, navigation fallback and font cache, parks shared files in a Cache API inbox (\`src/domain/shareTargetInbox.ts\`, three slots, name in a header) and 303-redirects to the import hub; the port collects and deletes those entries so a reload cannot re-import. \`screenshots\` are real captures of the running app at 750x1334 and 1280x720, shipped but excluded from the precache because only the install UI fetches them.',
    files: [
      'vite.config.ts',
      'src/sw.ts',
      'src/domain/shareTargetInbox.ts',
      'src/app/ports/incomingFile.tsx',
      'src/components/ImportExportHubScreen.tsx',
      'public/screenshots/app-wide.png',
      'public/screenshots/app-narrow.png',
      'MODULES.md',
    ],
    invariants: [
      {
        filePath: 'vite.config.ts',
        requiredSubstrings: ["strategies: 'injectManifest'", 'share_target:', 'file_handlers:'],
        rationale:
          'Both ingress surfaces and the worker strategy they depend on are declared in one place; losing any of them silently removes a way into the app.',
      },
      {
        filePath: 'src/sw.ts',
        requiredSubstrings: ['self.__WB_MANIFEST', 'parkSharedFiles'],
        rationale:
          'The literal manifest injection point is what injectManifest searches for, and without it the build fails rather than shipping a worker with an empty precache.',
      },
    ],
    restorePlaybook: [
      'Never answer the share-target POST in generated mode: generateSW cannot, and the browser will show a blank page instead of the app.',
      'If the launchQueue consumer is ever removed, file_handlers must come out of the manifest in the same change, or "Open with" becomes a dead entry.',
    ],
  },
  {
    id: 'IMP-200',
    title: 'Cover the Feed Ledger: Lots, Intake Allocations and the Biosecurity Tab',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The feed ledger is the only record of which mill lot went into which pen, so a filter that hid a low-stock or recall-flagged batch, a delete that fired without confirmation, or a recall note that saved as the wrong flag would quietly break a traceback during a feed problem. None of those paths had been executed.',
    summary:
      'Adds feedLedger.render.test.tsx against three lots, two allocations, two cages and one breeding. The empty ledger is rendered first (zeroed KPIs, no export, the add-first card and the allocations prompt). With stock, the KPI strip covers units, active/finished counts, spend in cents, lots/feeds, low stock and the retained-photo footprint; the recall banner names its flagged lot and its Trace Exposed Pens button switches tabs with the lot prefilled; the cards show the low-stock and depleted badges, the recall note and the purged-photo line. Search plus all four stock filters are exercised including the no-match message, as are the inline Flag Recall note save, Clear Recall Flag, the two-step batch delete, the purchase editor (blank-name error, then bag math to total quantity, cents, protein rounding, and a refused save that keeps the draft) and an edit that keeps the batch id. The allocations tab covers the preselected batch, a cage save with the sync-linked-cage option, a litter label built from the pairing, a free-text barn group, opening an animal from an allocation row and the confirmed allocation delete. The biosecurity tab covers the purge window radio writing settings silently, the purge button and its window, a no-match lot query, the chip-driven trace with linked pens and animals, and the manufacturer directory search with its copy-phone state. FeedLedgerScreen goes 33.7% to 73.9% statements (lines 74.9%, branches 60.2%); components rise to 48.1/41.8/37.3/49.4, so component floors move to 47/40/36/48. Totals 66.8/57.15/55.2/68.42 stay inside the global floors.',
    files: [
      'vitest.config.ts',
      'src/components/__tests__/feedLedger.render.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ['thresholds:', "'src/components/**'"],
        rationale:
          'The floors this entry earned are pinned by the newest entry; keeping only the shape here means the next ratchet cannot be blocked by a stale number while the feed suite still has to stay in place.',
      },
      {
        filePath: 'src/components/__tests__/feedLedger.render.test.tsx',
        requiredSubstrings: ['Confirm Recall Flag', 'Save Feed Batch', 'Save Feed Allocation'],
        rationale:
          'The recall flag save and the two editors are the contracts this suite exists to protect.',
      },
    ],
    restorePlaybook: [
      'The allocation form preselects the first batch with stock left, so the batch select already holds b1 on mount; the empty-selection branch only renders when the species has no batches at all.',
      'The quantity input is required with min 0.01 and step 0.25, so jsdom rejects round numbers as a step mismatch and silently blocks the submit; the suite enters values like 25.01 to reach the save path.',
      'The purge button reads Purging... while its submit lock is busy, so a second purge in one test has to wait for the button name rather than click by the original label.',
      'The allocation target label for a litter uses the herd names, not the breeding record\'s cached dam/sire names.',
    ],
  },

  {
    id: 'IMP-201',
    title: 'Let Improvement Ids Skip Claimed Numbers, Up To Ten In A Row',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'Three pushes in a row landed after another writer had already taken the next improvement id, and each round cost a fetch, a merge and a renumber. The registry had no opinion about ids at all: the only rule lived in prose (`next free IMP-NNN`), so the choice was between a collision treadmill and an `IMPROVEMENTS.md` that silently held two entries under one anchor.',
    summary:
      'Makes the convention executable instead of asking authors to be lucky. `findImprovementIdViolations` in `src/domain/improvementRegistry.ts` reads every id, rejects a reused or malformed one (a ledger heading and a `supersededBy` can only name one entry), and allows the sequence to skip ahead of a number a concurrent merge already claimed — as long as no run of unused ids exceeds `IMPROVEMENT_ID_MAX_SKIP` (10). `scripts/verify-improvements.ts` runs it beside the opt-in and pin checks, so `npm run verify` fails on an eleventh skipped id with the offending range spelled out. The single historical gap (`IMP-135`) and the ten-id allowance keep the current registry passing untouched.',
    files: [
      'src/domain/improvementRegistry.ts',
      'scripts/verify-improvements.ts',
      'src/domain/__tests__/improvementRegistry.test.ts',
      'src/domain/improvements/README.md',
      'AGENTS.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/domain/improvementRegistry.ts',
        requiredSubstrings: [
          'export const IMPROVEMENT_ID_MAX_SKIP = 10;',
          'export function findImprovementIdViolations(',
        ],
        rationale:
          'The allowance is the whole point: without the exported function the rule is prose again, and without the constant nobody can see the limit without reading the loop.',
      },
      {
        filePath: 'scripts/verify-improvements.ts',
        requiredSubstrings: ['findImprovementIdViolations(IMPROVEMENTS_REGISTRY)'],
        rationale:
          'A rule the gate never calls is a comment. The call site in the verifier is what makes a duplicate or an eleven-id jump fail `npm run verify`.',
      },
      {
        filePath: 'src/domain/__tests__/improvementRegistry.test.ts',
        requiredSubstrings: ["withIds(['IMP-001', 'IMP-012'])", "withIds(['IMP-001', 'IMP-013'])"],
        rationale:
          'These two neighbouring cases pin the boundary: ten skipped ids pass, eleven fail. Widening the allowance silently would make both expectations meaningless.',
      },
      {
        filePath: 'src/domain/improvements/README.md',
        requiredSubstrings: ['IMPROVEMENT_ID_MAX_SKIP'],
        rationale:
          'Authors read this file before touching the registry, so the tolerance has to be where they look, not only in the verifier output.',
      },
    ],
    restorePlaybook: [
      'Ids stay append-only anchors: a merged entry is never renumbered, and a new one may skip a claimed number but not reuse it.',
      'If the ten-id limit ever proves too tight, change `IMPROVEMENT_ID_MAX_SKIP` and the two boundary tests in the same change — never one without the other.',
      'A gap long enough to trip the gate is visible in the message as `IMP-0NN…IMP-0MM`; fill it with backfilled work or record why it is gone rather than loosening the rule on the spot.',
    ],
  },
  {
    id: 'IMP-202',
    title: 'Cover the Animal Editor Status Transitions, Listing, Guards and Delete',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The animal editor is where a rabbit becomes sold, deceased or culled, where it is listed in the showcase, and where a pedigree link or a reused tattoo is either caught or silently written. Only the name-and-save path had been executed, so a sale price that dropped its cents, a cull reason that never reached the record, or a sex change that orphaned recorded offspring would have shipped unnoticed.',
    summary:
      'Adds animalEditor.deep.render.test.tsx against a buck, a doe, a junior kit and one single-capacity pen. Sold and Deceased status transitions open their detail blocks and carry sale price cents and buyer or death cause into the draft; the saved record then offers the OPFS archive prompt and offloads on request. The cull flag carries its reason, the sale listing carries asking price cents and description, and a Reference ownership drops the listing entirely. Registration, grand champion, legs, breed, variety, breeder, owner, notes and both parent selects all reach the draft. Guards are covered where they can fire: a sex change that would orphan recorded offspring blocks the save with its message, a reused same-sex tattoo demands the override phrase before it saves, and a save into a full pen asks for the over-capacity confirmation and only then writes the cage location. The inline delete confirmation calls onDelete with the record and closes. AnimalEditorModal goes 44.0% to 59.0% statements (lines 60.5%, branches 62.8%); components rise to 48.7/42.4/38.1/50.1, so component floors move to 47/41/37/49. Totals 66.96/57.32/55.58/68.6 stay inside the global floors.',
    files: [
      'vitest.config.ts',
      'src/components/__tests__/animalEditor.deep.render.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ['thresholds:', "'src/components/**'"],
        rationale:
          'The component floors are pinned once, by the newest registry entry; this entry only asserts the gate still declares a components area, so the editor suite cannot outlive the ratchet it earned.',
      },
      {
        filePath: 'src/components/__tests__/animalEditor.deep.render.test.tsx',
        requiredSubstrings: ['Offload to OPFS /archives', 'Confirm Over-Capacity & Save', 'Yes, Delete'],
        rationale:
          'The offload prompt, the capacity confirmation and the two-step delete are the irreversible paths this suite exists to protect.',
      },
    ],
    restorePlaybook: [
      'The tattoo field label comes from the species id labels, so for Rabbit the label is Ear Tattoo / Tag ID rather than the generic Tattoo.',
      'The retired-offload prompt only opens when onSave returns an id, opfsSupported is true and onOffloadRetiredAnimal is provided; without all three the editor just closes.',
      'A sex change is blocked only when recorded offspring already point at the animal as sire or dam, so the fixture links the kit to the buck before clicking the female option.',
      'The over-capacity guard compares the typed cage label against the occupancy summary, so the pen has to exist in speciesCages with a capacity smaller than its occupants.',
    ],
  },
  {
    id: 'IMP-203',
    title: 'Park the App Lock and the Installed-App Ingress Proof in Their Own Device Handoff',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The platform-capabilities handoff finished with one milestone nobody in this environment could run — the native app lock — plus ingress code that had only been inspected inside a build, never exercised in an installed browser. Both sat behind a handoff file that could not be deleted while they stayed [TODO], which also held back the platform-depth handoff gated on that file.',
    summary:
      'Split the two hardware-gated leftovers out of `handoff-platform-capabilities` into `docs/plans/handoff-platform-device-verification.yaml` — the splash theme plus an explicit `enableOnBackInvokedCallback`, an `androidx.biometric` lock gate with a device-credential fallback and an off-by-default preference, the `USE_BIOMETRIC` widening of the literal permission allowlist in `scripts/verify-android.ts`, and the installed-app proof of `file_handlers` / `share_target` (three file types, inbox collection, no re-import on reload, offline reload, `SKIP_WAITING` update). The split file records the two facts that make the work startable without a local SDK: `build-android-apk.yml` compiles on GitHub runners via `scripts/android-build-remote.mjs`, and the dev server answers with a stand-in worker so only a built copy can prove the worker paths. With only `[DONE]` milestones left, the capabilities handoff was deleted, which unblocks `handoff-platform-depth` under its own build-order constraint.',
    files: ['docs/plans/handoff-platform-device-verification.yaml'],
    invariants: [
      {
        filePath: 'scripts/verify-android.ts',
        requiredSubstrings: ["'android.permission.INTERNET'", "'android.permission.POST_NOTIFICATIONS'"],
        rationale:
          'The permission footprint is a literal allowlist, so the parked lock can only add USE_BIOMETRIC by editing this list deliberately — a manifest permission added without that edit fails the gate instead of shipping silently.',
      },
    ],
    restorePlaybook: [
      'Do not fold these back into a capabilities-style handoff: the gate is hardware, so the file has to stay open and deletable independently of the code milestones around it.',
      'Never land the lock without the fallback path — no enrolment, no available prompt and repeated cancellation all have to open the app, or the feature can lock a breeder out of their own herd.',
      'The ingress proof is only real on a built copy: the dev server serves a stand-in worker, so a passing click-through there proves nothing about `src/sw.ts`.',
    ],
  },
  {
    id: 'IMP-204',
    title: 'Prove the Storage Quota, Abort and Web-Lock Fallback Paths Adversarially',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'Storage recovery was the one failure area with real code and no adversarial proof: the helper that retries after QuotaExceededError was tested, but the callers that decide which cache gets purged, which write counts as primary, and whether a transaction abort is retried at all were not. A wrong choice there silently deletes the fallback snapshot or reports success over a lost write at the moment a phone is full.',
    summary:
      'Adds `src/storage/__tests__/quotaRecovery.test.ts` (17 cases) over `sqliteIdbPersistence.ts`, `opfsStorage.ts` and `withCrossTabLock`. QuotaExceededError is injected at the primary write, at the fallback-snapshot delete and at the retry, asserting exactly which cleanup runs each time: a primary write purges the temp hook and deletes the fallback snapshot, a non-primary or combined batch keeps it, a rejecting purge hook and an aborting delete are both swallowed, and a second quota surfaces the export-a-backup message instead of the raw error. A mid-transaction abort that is not a quota error must propagate without touching caches. `idbGet` is walked through its request-error and transaction-abort rejections. When the OPFS root resolver, the `backups/` directory or the target file handle rejects, the vault either degrades to null or propagates with no partial file left behind. `withCrossTabLock` is proven to retry a signal-carrying request after a TypeError, to run directly where Web Locks are absent, and to keep same-name tasks in call order — the hung-lock timeout itself is already asserted in `restrictedBrowserAndBfcache.test.ts`, so it is not duplicated here. `sqliteIdbPersistence.ts` goes 68.4% to 75.3% statements and 37.5% to 52.5% branches; totals rise to 67.02/57.36/55.65/68.66, all inside the current floors.',
    files: [
      'src/storage/__tests__/quotaRecovery.test.ts',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-platform-depth.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/storage/__tests__/quotaRecovery.test.ts',
        requiredSubstrings: [
          'purges the temp hook and the fallback snapshot before retrying a failed primary write',
          'keeps the fallback snapshot when the failed write was not the primary database',
          'propagates a mid-transaction abort that is not a quota error without touching caches',
          'retries a signal-carrying request that throws TypeError without the signal',
        ],
        rationale:
          'These four cases are the decisions this suite exists to protect — which cleanup a failed write triggers, that a non-primary write leaves the fallback alone, that a non-quota abort is not retried, and that a never-granted lock still lets the write through. Deleting or renaming one would drop the proof while the suite still passed.',
      },
    ],
    restorePlaybook: [
      'The fallback snapshot is only deleted when the failing batch contains the primary database key and not the fallback key, so a test that writes both in one call must expect no delete.',
      'The diagnostic logger persists to its own IndexedDB store through the same fake factory; the write harness has to ignore non-sqlite stores or it counts the recovery log as a retry.',
      'Web-lock timeouts are real timers bounded by the `timeoutMs` option (minimum 10ms), so the never-granted-lock case asserts a resolved task rather than faking clock advance.',
    ],
  },
  {
    id: 'IMP-205',
    title: 'Prove Every Historical SQLite user_version Migrates Forward',
    category: 'backup-safety',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The schema has grown to v9, but the migration gate had only ever been proven from v0 on a single table: no test built a database at the versions between, so a version that silently skipped the add-column pass — or a column whose default was lost on an upgraded row — would only surface as an empty field in a real breeder’s herd after an update.',
    summary:
      'Adds `src/storage/__tests__/schemaMigrations.test.ts` (13 cases) as a forward-only matrix. Version 0 through 8 each gets a fixture database whose `animals` and `barn_settings` tables are missing the columns added after that era — a seeded row included — and `applySchemaMigrations` must put every column back with its declared default, keep the row’s own values byte-for-byte, stamp v9, and then issue zero `db.run` calls on a second boot. A version without a fixture fails the suite with the version named instead of being skipped, and a guard test asserts a database stamped by a *newer* build is never downgraded or touched. A force re-stamp on a current database must not duplicate a column, and a migration that throws mid-transaction must leave the row queryable and the version unchanged, which is the pre-reset dump’s salvage path. To make the fixtures possible without a second copy of the migration, `webSqliteAdapter.ts` now exports `SQLITE_SCHEMA_VERSION` and `SQLITE_SCHEMA_ALTER_COLUMNS` (the shipped ALTER statements, parsed): the older table shape is rebuilt by dropping those exact columns, so a newly added column lands in the matrix automatically.',
    files: [
      'src/storage/__tests__/schemaMigrations.test.ts',
      'src/storage/webSqliteAdapter.ts',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-platform-depth.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/storage/webSqliteAdapter.ts',
        requiredSubstrings: [
          'export const SQLITE_SCHEMA_VERSION = 10',
          'export const SQLITE_SCHEMA_ALTER_COLUMNS',
        ],
        rationale:
          'The matrix builds its fixtures from these two exports; without them the test would have to duplicate the ALTER list, and a new migration column could ship without the suite seeing it.',
      },
      {
        filePath: 'src/storage/__tests__/schemaMigrations.test.ts',
        requiredSubstrings: [
          'migrates a user_version',
          'never downgrades a database stamped by a newer build',
          'leaves the legacy rows queryable when a migration fails',
        ],
        rationale:
          'These three cases are the contract: every historical version converges, a newer database is never downgraded, and a failed migration still leaves the rows the pre-reset dump would salvage.',
      },
    ],
    restorePlaybook: [
      'Fixture drift is expressed by dropping the tail of `SQLITE_SCHEMA_ALTER_COLUMNS`, so `LEGACY_FIXTURES` values are counts, not versions of record: bump `SQLITE_SCHEMA_VERSION` and add the new version’s entry or the first case fails by name.',
      '`ALTER TABLE … DROP COLUMN` needs SQLite 3.35+; the bundled sql.js currently reports 3.54.1, so a downgrade of that dependency would break fixture construction, not the migration itself.',
      'The suite pins `SQLITE_SCHEMA_VERSION` to 9 on purpose: a schema bump must be a deliberate edit that also extends the ladder, never a silently enlarged loop.',
    ],
  },
  {
    id: 'IMP-206',
    title: 'Pin the Native Bridge Wire Contract in One Executable Spec',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The phone and desktop bridge protocol was written down three times in prose — the Android wrapper README, the Apple bridge contract and the iOS storage contract — but nothing executed it, so a frame shape, a reply id or an origin rule could drift between the Kotlin/Swift hosts and the TypeScript side and only surface as a failed export or a hung backup on a real device. `@engine/bridge/platformBridge.ts` was the thinnest-tested platform module at 58% statements, with its entire Android export, print and external-URL path and the whole iOS correlated-reply path untested.',
    summary:
      'Adds `src/engine/bridge/__tests__/bridgeConformance.test.ts` (13 cases) as the executable copy of that contract, running the content-agnostic `PlatformBridge` against a fake native host. Android: one `BEGIN_BINARY_TRANSFER` metadata frame followed by the exact byte view as a second ArrayBuffer frame under the same request id; a pre-116 WebView that throws on ArrayBuffer gets the inline `base64Data` fallback with the identical id instead of a second transfer; a host that refuses the metadata frame produces `ANDROID_EXPORT_FAILED` with nothing posted; `REQUEST_PRINT` (title flattened and capped) and `OPEN_EXTERNAL_URL` carry correlated ids; unsafe or malformed URLs never reach the host. iOS: two concurrent `NATIVE_STORAGE_OP` reads answered out of order settle each with its own payload, an unknown id is refused, a reply arriving after the timeout is dropped instead of settling twice, a `Uint8Array` write is serialized as base64 with `dataEncoding`, a reply nested under `payload` is accepted while `null`, unparseable JSON and an id-less object are refused, and `destroy()` rejects a pending round-trip and detaches the reply receiver. Back navigation: priority descending then most-recent-first, unregistering the winner restores the order, a throwing handler records `BACK_HANDLER_ERROR` and lets a lower priority handle the press, and a fully declining stack reports nothing handled. The origin half of the same contract belongs to the receiving side, so three cases were added to `src/native/pedigreeBridge.test.ts` instead (a foreign frame runs no handler, the asset and opaque `null` origins are accepted, and `getExpectedOrigin()` falls back to the asset origin) — the engine layer may not name a domain, and its own gate now proves that. `scripts/verify-android.ts` gained a static check that fails if the spec is deleted or stops asserting the frames or the origin guard, and both `apple-wrapper/BRIDGE_CONTRACT.md` and `ios-wrapper/BRIDGE_CONTRACT.md` now point at the spec. Measured over the bridge and shell suites, `platformBridge.ts` moved 58.23% → 69.81% statements, 53.62% → 66.53% branches, 90.24% → 95.12% functions and 58.02% → 69.75% lines.',
    files: [
      'src/engine/bridge/__tests__/bridgeConformance.test.ts',
      'src/native/pedigreeBridge.test.ts',
      'scripts/verify-android.ts',
      'apple-wrapper/BRIDGE_CONTRACT.md',
      'ios-wrapper/BRIDGE_CONTRACT.md',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-platform-depth.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/engine/bridge/__tests__/bridgeConformance.test.ts',
        requiredSubstrings: [
          'sends one correlated metadata frame and then the exact byte view',
          'falls back to an inline base64 frame on a pre-116 WebView',
          'resolves each concurrent request only with the reply that carries its own id',
          'skips a handler that throws',
        ],
        rationale:
          'These four cases are the contract: the two-frame export, the legacy fallback that keeps the same request id, id-based correlation when replies arrive out of order, and a broken back handler that cannot swallow the press. Deleting one would drop the proof while the suite still passed.',
      },
      {
        filePath: 'src/native/pedigreeBridge.test.ts',
        requiredSubstrings: [
          'accepts the asset origin and the opaque "null" origin for native frames',
          'falls back to the asset origin when the document origin is opaque',
        ],
        rationale:
          'The engine layer cannot name a domain, so the receiving-side origin rules live in the shell adapter suite; these two cases are the acceptance half that the old rejection-only test never proved.',
      },
      {
        filePath: 'scripts/verify-android.ts',
        requiredSubstrings: [
          'Bridge conformance spec pins the wire protocol and the origin guard',
          'BRIDGE_CONFORMANCE_SPEC',
        ],
        rationale:
          'The gate is what makes the pointers in both wrapper contracts real: without it the spec could be deleted and the documentation would keep claiming coverage it no longer has.',
      },
    ],
    restorePlaybook: [
      'Fixtures stay neutral on purpose: `@engine` files may not contain a domain word even in a test, so a filename like `chart.pdf` is required — the layer gate fails on `pedigree`/`barn`/`herd` and friends.',
      'The spec and the shim suite move together: the engine spec covers the sending contract, the shim suite covers the origin guard, and `npm run verify:android` checks that both still assert their half.',
      'The iOS reply receiver is a global (`__platformBridgeStorageReceive`) installed lazily on the first `invokeStorageBridge` call; `destroy()` is what removes it, so a test that stubs `webkit` must destroy the bridge or the global leaks into the next case.',
      'The timeout case runs on fake timers with the timeout set to 50ms and advances past it; the reply path resolves synchronously, so there is no polling to add.',
    ],
  },
  {
    id: 'IMP-207',
    title: 'Prove the PWA Update Governor State Machine',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The update governor decides when a deployed release replaces the running app, but only the happy path was ever asserted: a waiting worker surfaced, one controllerchange reload, a pinned policy, a revoked release and a schema jump. Nothing proved the offline short-circuit, the paused status, a captive-portal response, the persisted policy, the waiting-worker fallback when no reload handle exists, or that two racing presses — the thing a second tab clicking at the same moment produces — cannot swap twice. A regression there either strands a breeder on an old shell or reloads them out of an open edit.',
    summary:
      'Adds `src/storage/__tests__/pwaUpdateManager.test.ts` (18 cases) as the governor state machine. Policy: defaults to auto, persists a choice, restores a persisted policy through a fresh module instance, falls back to auto for an unknown value and for blocked storage, keeps a dismissal only while pinned and clears it otherwise, and a pinned policy skips both the automatic check and a direct swap while `force` still checks. Gate: offline returns without a request, a paused status.json reports `blocked`/`blocked_paused`, a revoked installed version reports `blocked_revoked`, a captive HTML body and a 503 both degrade to no decision, the server Date header lands in the connectivity clock skew, and a two-version schema jump refuses to swap until `markPreUpgradeBackupVerified(true)` re-evaluates the stored manifests to `allowed`. Handshake: installing the controllerchange guard twice still adds one listener and reloads once, two racing `applyPwaUpdateNow` presses perform a single swap, a known waiting worker falls back to `SKIP_WAITING` when no reload handle exists and the no-worker case returns false with `applying` cleared, a rejecting trigger clears `applying`, the installing→installed statechange behind a controller surfaces the update, focus/visibility auto-checks only in auto policy while online and visible and the listeners come off with the teardown, and a second `initPwaUpdater` call cannot register a second worker hook. Measured over the two PWA suites, `pwaUpdateManager.ts` moved 50.3% → 87.27% statements, 42.74% → 85.48% branches, 48.38% → 74.19% functions and 52.66% → 89.33% lines.',
    files: [
      'src/storage/__tests__/pwaUpdateManager.test.ts',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-platform-depth.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/storage/__tests__/pwaUpdateManager.test.ts',
        requiredSubstrings: [
          'applies at most one swap when two presses race the same waiting update',
          'refuses a schema jump until a verified backup is recorded',
          'attaches one controllerchange listener no matter how often the guard is installed',
          'reports offline without touching the network',
        ],
        rationale:
          'These four are the failure modes that cost data or trust: a double swap, a schema jump taken without a backup, a duplicate reload, and a check that leaves the device while offline. Each maps to one guard in the governor, so deleting one would drop the proof rather than the noise.',
      },
      {
        filePath: 'src/storage/pwaUpdateManager.ts',
        requiredSubstrings: ['if (refreshing) return', 'setState({ applying: true })'],
        rationale:
          'The suite is only meaningful while those two guards exist: the per-document reload latch and the applying latch are what make the single-reload and single-swap cases true instead of incidental.',
      },
    ],
    restorePlaybook: [
      'The fixture schema version must come from `CURRENT_BACKUP_SCHEMA_VERSION`, not a literal: a hardcoded 9 silently becomes a two-version jump when the backup schema moves, and every allowed-update case starts failing as `requires_verified_backup`.',
      'The governor keeps module-level state, so every case resets it and the connectivity state; the persisted-policy case re-imports the module with `vi.resetModules()` because the policy is read once at load.',
      '`initPwaUpdater` auto-checks inside `onRegisteredSW` when the policy is auto, so a lifecycle test sets notify before init or its request counters include that first check.',
      'A stubbed `navigator.serviceWorker` needs `addEventListener`, because init installs the controllerchange guard from it by default.',
      'Two tabs cannot be simulated in one module instance — the latches are per document. The suite asserts the two properties that keep a second tab from reloading twice (one listener per install, one swap under racing presses); a real two-tab check stays device-gated.',
    ],
  },
  {
    id: 'IMP-208',
    title: 'Turn the Bundle Budgets Into Hard Measured Ratchets',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      '`verify:chunks` only failed on a new circular chunk import, so the other ways a release gets slower shipped silently: one more chunk per feature, one more static edge, a lazy chunk quietly pulled into the boot path, a fat chunk, or a precache set that grows until the first install is painful on a phone. The numbers existed in the build log and nowhere else, so nobody could see them move between releases.',
    summary:
      '`scripts/chunk-budget.json` now pins what the build in front of it measures, and `scripts/verify-chunk-graph.ts` fails when any of it grows: chunk count (106), static edges (621), the largest single chunk (549 KiB, currently the improvement registry), precache entries (143) and precache on-disk bytes (6,985 KiB, read from the manifest embedded in `dist/sw.js`), plus the boot closure — all 31 chunks reachable through static imports from the entry chunk, 1,183 KiB — held as an explicit allowlist with a byte ceiling, so a new module joining the boot path fails until it is either lazy-loaded or declared. A precache entry with no file behind it fails too. `--write-budget` re-measures, and `--budget <path>` points the gate at an alternative file so it can be proven to fail: a deliberately tightened copy of the budget produced five failures (chunk count, largest chunk, precache entries, a boot chunk that appeared, one that vanished) with exit 1. Two details the first cut got wrong and the gate now handles: the precache URL is resolved path-first with a unique-basename fallback, because `android-icons/mipmap-*` share base names across densities and a base-name lookup over-counted by 503 KiB; and the resolution is base-independent, so the Pages deploy’s `--base=/<repo>/` build measures the same 143 entries / 6,985 KiB as the root build. The ratchet then caught its own author: registering this entry grew the registry chunk by 3 KiB and the next build failed the size ceiling, which is the re-measure flow working rather than a budget to relax. Both `ci.yml` and `deploy-pages.yml` already run `verify:chunks` after their build, so the budget fails CI.',
    files: [
      'scripts/chunk-budget.json',
      'scripts/verify-chunk-graph.ts',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-platform-depth.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'scripts/verify-chunk-graph.ts',
        requiredSubstrings: [
          'boot closure gained',
          'precache size',
          '--write-budget',
        ],
        rationale:
          'The boot allowlist failure, the precache ceiling and the documented re-measure flag are the three parts a future cleanup would most plausibly drop while the visible cycle check kept passing.',
      },
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: ['"largestChunkKiB"', '"precacheEntries"', '"boot"'],
        rationale:
          'The budget file is the ratchet’s data; without the per-chunk ceiling, the precache count and the boot closure in it, the gate would only be checking counts that rarely move.',
      },
    ],
    restorePlaybook: [
      'Re-measure only from a fresh `npm run build`: the script warns when `dist/assets` is older than `src/`, and a stale build bakes the wrong numbers into the budget.',
      'The budget is exact, so a legitimate size change (a new screen, a dependency bump) needs `npm run verify:chunks -- --write-budget` in that same commit, with the diff read first — that is the point of a ratchet, not a nuisance to bypass.',
      'Precache sizes are the on-disk sum, not the plugin’s compressed estimate in the build log (which prints a smaller figure); do not mix the two when editing the file by hand.',
      'A boot-chunk addition is almost always a missing `lazy()`: check the entry chunk’s static imports before adding the name to the allowlist.',
    ],
  },
  {
    id: 'IMP-209',
    title: 'Redact the Support Bundle Before It Leaves the Device',
    category: 'backup-safety',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The support bundle is built to be e-mailed to a maintainer, but the only scrubbing on the way out was base64-image removal and truncation. A log line carrying a breeder’s e-mail, a phone number, an absolute folder path or a passphrase typed into a form went into the bundle verbatim — and the screens encourage settings-adjacent troubleshooting, which is exactly where those values are typed.',
    summary:
      '`src/domain/supportBundle.ts` now exports `redactSensitiveText` and `redactDiagnosticEntry`, and both the text report and the logs JSON are built from one `buildRedactedContext`, so the two members cannot drift apart. Rules: e-mail addresses; `file://` URLs; POSIX absolute paths under the roots a browser or Android app actually reports (`/Users`, `/home`, `/data`, `/storage`, `/var`, `/tmp`, `/private`, `/opt`, `/mnt`, `/media`, `/sdcard`, `/Volumes`); Windows drive paths; telephone numbers in their separator-bearing forms; and `passphrase|password|passcode|secret|token|api key` assignments in `key=value`, `key: value`, quoted-JSON and colon-JSON shapes. Entry fields, the route, and the barn/breeder/species names in the app-state summary are redacted; ids, levels, timing, byte sizes and the app’s own `supportEmail` are deliberately kept, so the bundle still reads as evidence. The opt-in `pedigree-backup.json` copy is the user’s own export and is left intact — the contract is about `diagnostics/`. Two defects the first cut had, both caught by the new spec: a 13-digit epoch id matched as a 3-digit “country code” plus 3+3+4 digits, so the phone rule now requires separators and plain digit runs stay untouched; and `(555) 123-4567` has only 3+4 digits after the bracketed area code, which the separator rule alone missed, so a dedicated parens rule handles it. Ten cases: five on the bundle as the recipient receives it (both ZIP members opened and scanned for every raw value, with a survivor case pinning the timestamp, route, `Errors/Fatal` header and a 13-digit id), five on ring-buffer retention (60-entry cap across 65 writes, trim-to-one when the first write is refused with exactly one retry, emergency-session fallback when every local write is refused, write-time eviction of a 9-day-old entry, and an explicit prune of a pre-seeded ring confirmed through `listDiagnosticLogs`). Measured over the five diagnostic/pwa-adjacent suites: `supportBundle.ts` 83.78% → 91.89% statements, 55.69% → 69.62% branches; `crashLogger.ts` 78.0% → 79.52% statements, 60.5% → 61.89% branches. Not asserted: the 500-entry IndexedDB cap inside `pruneExpiredDiagnosticLogs`, which needs a full fake-IndexedDB harness rather than a stub.',
    files: [
      'src/domain/supportBundle.ts',
      'src/storage/__tests__/supportBundleRedaction.test.ts',
      'src/storage/__tests__/crashLoggerRetention.test.ts',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-platform-depth.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/domain/supportBundle.ts',
        requiredSubstrings: ['[email redacted]', '[path redacted]', '[secret redacted]'],
        rationale:
          'The three markers are the visible half of the contract; deleting a rule while the bundle still builds is the failure mode this pins.',
      },
      {
        filePath: 'src/storage/__tests__/crashLoggerRetention.test.ts',
        requiredSubstrings: ['kept under pressure', 'pedigree_emergency_trace_v1'],
        rationale:
          'The trim-to-one write and the session-trace fallback are the two memory-pressure paths a cleanup would most plausibly drop, because the friendly cap test still passes without them.',
      },
    ],
    restorePlaybook: [
      'Redaction is export-only: the in-app log keeps full detail so the diagnostics screen still shows what happened. Do not move these rules into `logDiagnosticEvent`, which would make the app unhelpful to the person holding the phone.',
      'Order matters — paths are replaced before phones, so digit runs inside a path can never be read as a number to call. A new rule goes before the phone rules and needs a case that asserts both its marker and a survivor.',
      'Do not redact the app’s own `supportEmail`, ids, ISO timestamps or byte sizes: a bundle that ate the timestamp is worse than one with a stray word in it, and reviewers reject them.',
      'The retention constants live in `crashLogger.ts` (`MAX_RING_ENTRIES` 60, `MAX_IDB_ENTRIES` 500, 7-day default from `getDiagnosticConfig()`). Changing one needs the cap and prune cases updated in the same commit.',
    ],
  },
  {
    id: 'IMP-210',
    title: 'Cover the Print Preview Option Rails, Logo Upload and File-Action States',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'Every printable pedigree, binder and cage card leaves through the print preview modal, and its rails are the last place a breeder can fix an orientation, a colour preset, a barn logo or a batch layout before committing paper. Only the iframe, the zoom buttons and one doc-mode button had ever been exercised, so a preset that wrote the wrong field, a logo that silently failed to load, or an export that failed with no banner would have shipped unnoticed.',
    summary:
      'Adds printPreview.controls.render.test.tsx behind a stateful harness, so every control actually feeds its change back and the UI is asserted after the update. Pedigree: the orientation and doc-mode switch, the colour, border and layout selects, the quick style presets, Show Weights hiding the ARBA dot toggle, the ARBA toggle itself, the genotype notice, the breeder-footer toggle and its contact line. Logo: the optimiser port is handed a compact upload and the sanitised data URL reaches onUpdateBreederLogo, a rejected image shows the Could Not Load Barn Logo banner with its dismiss, and an existing logo clears back to the upload button. Binder: colour mode, archive scope with its count, 3G–6G depth, the section toggles and the transfer note that only appears with the cover page. Batch: animal/page counts, the photo hydrating line, layout switches driving the depth and paper-mode groups, cut guides disappearing for stacked pedigrees and direct 4×6 paper, and the content/footer toggles. File actions: the download and PDF busy labels with disabled buttons, a rejected download/PDF raising the sticky error banner plus its diagnostic and dismissed toast, an AbortError staying silent, a memory-like failure logged as a memory category, copy-summary success and the unavailable-clipboard banner, and printing blocked by a throwing window.print or a refusing android-webview spooler with the stage element cleaned up. PrintPreviewModal goes 33.9% to 65.1% statements (branches 59.2%, functions 68.3%, lines 67.2%); components rise to 50.0/43.5/39.2/51.5, so component floors move to 48/42/38/50. Totals 67.6/57.8/56.3/69.2 stay inside the global floors. Left uncovered on purpose: the pinch/wheel zoom geometry and iframe measurement need real layout, and the 450 ms print-dialog fallback timer is not walked. Registering the entry itself pushed the improvement-registry chunk past its measured ceiling and grew the precache, so `verify:chunks --write-budget` re-measured those two ceilings in the same commit instead of leaving them to fail.',
    files: [
      'vitest.config.ts',
      'scripts/chunk-budget.json',
      'src/components/__tests__/printPreview.controls.render.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ['thresholds:', "'src/components/**'"],
        rationale:
          'The component floors are pinned once, by the newest registry entry; this entry only asserts the gate still declares a components area, so the preview suite cannot outlive the ratchet it earned.',
      },
      {
        filePath: 'src/components/__tests__/printPreview.controls.render.test.tsx',
        requiredSubstrings: [
          'Could Not Download .HTM File',
          'Native print could not be started',
          'Upload Workspace Logo',
        ],
        rationale:
          'The failure banner, the native-print fallback and the logo entry point are the three paths this suite exists to keep from regressing into a silent no-op.',
      },
    ],
    restorePlaybook: [
      'The rails are fully controlled by props, so the suite renders a stateful harness: clicking a preset with no parent feeding the new value back leaves the UI unchanged and the assertion meaningless.',
      'The diagnostic and image-optimiser ports are swapped with setDiagnosticsPort / setImageOptimizerPort; mocking the whole modules would cut off any other surface that imports them.',
      'The platform bridge is replaced wholesale so the same modal runs as a browser whose window.print throws and as an android-webview whose native spooler refuses.',
      'Labels repeat across rails — Show Weights, Include Coat Genotypes and the breeder contact input each appear more than once — so assertions scope with within() on the owning toolbar instead of screen queries.',
      'The remove-logo button is named by its aria-label (Remove barn logo), not its visible Clear Logo text, and the hidden file input is reached by the aria-label Upload breeder logo for pedigree header.',
    ],
  },
  {
    id: 'IMP-211',
    title: 'Cover the CRM Reminder, Deposit, Waitlist and Client Write Paths',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The CRM workspace is where a buyer becomes a waitlist rank, a hold becomes a deposit, and a deposit becomes a completed sale with a printable agreement. Its read-only directory had a smoke suite, but every write path was unproven: a deposit that recorded the wrong cents, a hand-off that forgot to mark the animal sold, a reminder check-in that stamped nothing, or a delete that fired on the first click would have shipped unnoticed.',
    summary:
      'Adds clientCrm.deep.render.test.tsx on an otherwise untouched species fixture (three animals, two clients, two waitlist rows and three reservations, with a past deposit due date and a past waitlist follow-up so both reminder kinds exist). Covered: the back-to-species and reports callbacks plus the per-tab CSV export filenames/mime; the reminder cards’ Add Barn Task busy state and payload, Contacted Today stamping the waitlist last-contacted date, and the reminder quick Record Payment; reservation search across agreement, buyer, saved-client fields and notes, the pending/completed status filters and their empty state; the payment modal defaulting to the remaining deposit, writing the sum of paid + amount with the payment method and today’s date while the financial status follows; a zero-amount submit staying open without writing; completing a hand-off with the mark-sold and ledger toggles, and a refused sale keeping the dialog open; the generated sales agreement preview; reservation edit and the two-step delete; waitlist matching against unreserved stock, promoting a match into a prefilled reservation, and editing rank, budget and saved client; creating a client only once the required name is present and parsing comma tags; filtering the directory by client type, prefilling the editor and confirming a delete. ClientCrmScreen goes 35.1% to 69.4% statements (branches 52.7%, functions 54.0%, lines 72.9%); components rise to 51.2/44.6/41.2/52.7, so component floors move to 49/43/40/51. Totals 67.92/58.24/57.13/69.59 stay inside the global floors. Not walked: the active-withdrawal banner on the hand-off dialog (needs a care log with a live withdrawal), the remaining reservation status filters, and the modal backdrop/cancel branches. Registering the entry again pushed the improvement-registry chunk and the precache past their measured ceilings, so `verify:chunks --write-budget` re-measured both in the same commit.',
    files: [
      'vitest.config.ts',
      'scripts/chunk-budget.json',
      'src/components/__tests__/clientCrm.deep.render.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ['thresholds:', "'src/components/**'"],
        rationale:
          'The component floors are pinned by the newest entry to raise them (IMP-212); this entry proves the gate still declares a components area, so the CRM write-path suite cannot be deleted while the gate quietly stops checking anything.',
      },
      {
        filePath: 'src/components/__tests__/clientCrm.deep.render.test.tsx',
        requiredSubstrings: [
          "depositPaidCents: 3234",
          'markAnimalSold: false',
          'Contacted Today',
        ],
        rationale:
          'The deposit arithmetic, the hand-off toggles and the reminder check-in are the three writes whose silent regression would cost a breeder money, so the suite pins them by value.',
      },
    ],
    restorePlaybook: [
      'The reminder cards only exist when a due date is in range, so the fixture carries a deposit due date and a waitlist follow-up in the past; both reminder kinds then render and their quick actions are reachable.',
      'The payment modal opens with the deposit remainder pre-filled, and the submitted total is the existing depositPaidCents plus the parsed amount — assert the sum, not the input.',
      'The client delete button is icon-only (no accessible name), so the directory test takes the last button in the card; the waitlist and reservation deletes do have Delete/Confirm Delete text.',
      'The waitlist CSV writes the entry’s stored clientName, not the saved-client name shown in the row, so a fixture without clientName exports Buyer while the UI shows the linked contact — assert CSV content on breed/budget, not on the buyer name.',
      'The hand-off sale refuses to close on a false result but stays locked for 250 ms afterwards, so a refused-then-retried flow belongs in a separate render.',
    ],
  },
  {
    id: 'IMP-212',
    title: 'Move Every Coverage Floor Up to What the Suite Actually Holds',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The global floors were cut when the developer console and the importer panel had no tests at all, and the per-area floors were one point under the numbers of that older run. Coverage has since climbed to 67.26% statements, so four to five points of real gain sat inside the gate as slack: a whole new untested screen could have shipped without moving a single threshold.',
    summary:
      'Every floor in `vitest.config.ts` was re-cut from a full run over `src/**` (unimported files count, so a new file cannot float in untested). This landed together with a concurrent component-coverage commit, so the merged 179-file run is the measurement: global 67.92 / 58.23 / 57.11 / 69.59; domain 86.06 / 71.79 / 85.94 / 88.45; components 51.26 / 44.62 / 41.19 / 52.75; storage 61.26 / 48.10 / 55.02 / 63.05; hooks 49.19 / 38.20 / 46.78 / 50.10; engine 74.34 / 64.49 / 80.33 / 77.11. New floors, each the measured value minus one point rounded down: global 66 / 57 / 56 / 68 (was 62 / 52 / 49 / 64), domain 85 / 70 / 84 / 87 (was 84 / 69 / 84 / 86), components 50 / 43 / 40 / 51 (was 47 / 41 / 37 / 49 before that commit, 49 / 43 / 40 / 51 after it), storage 60 / 47 / 54 / 62 (was 59 / 46 / 52 / 61), hooks 48 / 37 / 45 / 49 (was 45 / 33 / 44 / 46, the largest raise), engine 73 / 63 / 79 / 76 (was 72 / 62 / 79 / 74). The per-area totals are aggregated from `coverage/coverage-summary.json`; the same run\u2019s vitest summary printed 67.92% statements, so the aggregation matches what the gate computes. A tighter variant — floors set exactly to the measured value — was tried first and passed, then rejected: two runs of the same suite differed by one covered function (55.79% vs 55.78%), which is harmless at a 55 floor but left hooks\u2019 49.19% one statement away from its own boundary. The file\u2019s existing rule (one point under measured) is stable and still raises every area that had room. Two earlier entries (IMP-174, IMP-176) used to carry the global numbers as their own invariants, which meant every raise broke both and the next hand had to edit history to get green. They now pin the gate\u2019s shape (`thresholds:`, `statements:`, `branches:`) and the numbers live in this entry alone; the same swap applied to IMP-211\u2019s component pin.',
    files: [
      'vitest.config.ts',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-platform-depth.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: [
          'src/domain/**',
          'src/components/**',
          'src/storage/**',
          'src/hooks/**',
          'src/engine/**',
        ],
        rationale:
          'Losing an area glob turns its share of the suite back into global average, which is exactly how one area\u2019s gains pay for another\u2019s gaps.',
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ['thresholds: {', 'statements: '],
        rationale:
          'The global numbers are pinned here, once, by the newest entry to raise them: an older entry that also pinned them would break on every raise and train the next hand to edit history instead of reading it.',
      },
    ],
    restorePlaybook: [
      'Measure from a full `npm run verify:coverage`, never from a filtered run: a single area looks far better than the suite it belongs to, and the floors are suite-wide.',
      'Read the per-area numbers from `coverage/coverage-summary.json` (the reporter is kept for this) rather than re-deriving them by hand from the text table.',
      'Floors sit one point under the measurement, rounded down. Never lower one to make a change pass; add the test, or register the module as deliberately uncovered in the plan that introduces it.',
      'A new top-level area needs its own glob and floor in the same commit that creates its first file, or its code silently joins the global average.',
    ],
  },
  {
    id: 'IMP-213',
    title: 'Write Down What Every Depth Gate Fails On',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The handoff added a gate per concern — bundle ceilings, coverage floors, the Android bridge spec check, and a registry invariant for every new suite — but the only place that said which gate fails on what was the handoff itself, which is deleted when it closes. The next person to touch a ceiling or a suite had to read five scripts to find out what would go red.',
    summary:
      '`docs/decisions/0002-platform-depth-gates.md` is the one-page record: a table naming each concern, the gate that enforces it, and the exact regression that fails it (a new chunk cycle, a ceiling raised past its measurement, a boot chunk appearing without the allowlist, a dropped coverage floor, a deleted or hollowed bridge spec, an invariant that no longer matches, and the behaviour each suite actually pins), plus the two rules that keep the ratchets honest — `--write-budget` in the same commit as the change, and the numeric pins living in the newest entry that moved them rather than in every historical one. Indexed from `docs/README.md` so it is reachable from the documentation map. `MODULES.md` was regenerated from the tree (62 core/non-content, 236 content-specific, 298 total) and `EXTRACTION_INVENTORY.md` was re-checked file by file: every `src/engine` and `src/domain` source file is still listed, and its heading under-counted the domain side by one (88 stated, 89 present), now corrected to 120 non-test files.',
    files: [
      'docs/decisions/0002-platform-depth-gates.md',
      'docs/README.md',
      'EXTRACTION_INVENTORY.md',
      'MODULES.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'docs/decisions/0002-platform-depth-gates.md',
        requiredSubstrings: ['--write-budget', 'verify:android', 'vitest.config.ts'],
        rationale:
          'Those three name the re-measure path, the static Android gate and the coverage floors; losing them turns the page into prose that no longer matches what CI enforces.',
      },
      {
        filePath: 'docs/README.md',
        requiredSubstrings: ['0002-platform-depth-gates.md'],
        rationale:
          'An ADR that is not on the documentation map is an ADR nobody finds.',
      },
    ],
    restorePlaybook: [
      'When a gate is added, renamed or retired, edit the table in the same commit: a stale row is worse than no row, because it promises enforcement that no longer exists.',
      '`MODULES.md` is generated — run `npx tsx scripts/list-modules.ts --write`; `npm run verify:modules` fails on a hand edit.',
      '`EXTRACTION_INVENTORY.md` is hand-kept: after adding a source file, list it in its section and update the heading count, or the classification stops being 100%.',
      'The numbers themselves live in `scripts/chunk-budget.json`, `vitest.config.ts` and the registry entries; this page explains what they mean, so do not duplicate the values.',
    ],
  },
  {
    id: 'IMP-214',
    title: 'Cover the External Importer Staging Guards and Review Queue',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    userIntent:
      'The external importer is the only door through which another app’s records enter the barn, and the review queue is where a breeder decides what to overwrite, archive or attach. Only the mount, the starter template and the happy-path merge were tested: a staging cap that stopped working, a column remap that silently dropped a field, a conflict bulk rule that applied to the wrong animal or a photo batch that merged unoptimised images would all have shipped unnoticed.',
    summary:
      'Adds externalImporterPanel.deep.render.test.tsx (23 renders) around a stubbed off-thread parser and a swapped image-optimiser port. Covered: the count, per-file and combined-byte staging caps plus the duplicate-name replacement, the unreadable-file error and the background parse banner; the species combobox arrow/Enter selection, typed custom species, Escape and outside-press close; the starter-template failure and the switch to the spreadsheet importer; the spreadsheet mapping region’s matched/unmapped counts, samples, remap, explicit ignore and reset; unresolved sire placeholders and their toggle; the deferred-media breadcrumb toggle; the active/archived lifecycle list and the archive override that reaches the merge; new-species gestation/wean/term edits and the clamp at one day; conflict bulk rules, per-animal collapse and per-field choice reaching the commit; the duplicate-tattoo integrity notice; photo optimisation into the merge, the toggle-off path and a failed batch; a failed merge keeping the staged files; the QA report copy plus its clipboard fallback textarea; clearing an OCR scan; and the tier-1 memory caution switching to the compact preset. ExternalImporterPanel goes 43.4% to 86.6% statements (branches 78.4%, functions 82.3%, lines 88.3%); components rise to 53.0/46.2/43.2/54.4, so component floors move to 52/45/42/53. Totals 68.37/58.68/57.95/70.04 sit above the global floors. Not walked: the Home/End combobox shortcuts, the blur-close path, the workload over-limit guidance for a larger tier and the copied-report timer reset. Registering the entry pushed the improvement-registry chunk and the precache past their measured ceilings, so `verify:chunks --write-budget` re-measured both in the same commit.',
    files: [
      'vitest.config.ts',
      'scripts/chunk-budget.json',
      'src/components/__tests__/externalImporterPanel.deep.render.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ['thresholds:', "'src/components/**'"],
        rationale:
          'A later entry pins the current numbers, so this one only guards the shape: the component floor must keep existing, because without it the importer review-queue suite could be deleted while the global gate still passed.',
      },
      {
        filePath: 'src/components/__tests__/externalImporterPanel.deep.render.test.tsx',
        requiredSubstrings: [
          'MAX_EXTERNAL_IMPORT_FILES',
          'csvColumnMapping',
          'createPlaceholderAncestorsForUnlinked',
        ],
        rationale:
          'The staging caps, the column remap options and the unresolved-parent toggle are the three review decisions whose silent loss would let an import write records the breeder never approved.',
      },
    ],
    restorePlaybook: [
      'Stage files with fireEvent.change on the hidden input; the panel clears the input value itself, so a second change with the same name exercises the duplicate-replacement branch.',
      'For the byte caps, define a File’s size property instead of allocating megabytes; the guard runs before any read, so the fake size is enough.',
      'Remember the species filter matches substrings — getByLabelText(/Male Term/) also matches the Female Term input, so pass the exact label string.',
      'The photo path needs setImageOptimizerPort with a typed fake returning BatchImportPhotoResult; reset it in afterEach because the port is module-level.',
      'Both the importer and the image-compression notice render role="alert", so assert on the message text when a photo batch has proven the notice rendered.',
    ],
  },
  {
    id: 'IMP-215',
    title: 'Cover the Diagnostics Panel Log Tools, Exports and Recovery Actions',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'The diagnostics panel is where a breeder recovers from a wedged database, a full disk or a lost session, and where a support bundle copies private barn data off the device. Only the health scan and one unmount race were tested: a retention switch that stopped saving, a log filter that hid the crash, a support .ZIP that shipped without asking about the quota, or a rebuild that ran without the typed phrase would all have shipped unnoticed.',
    summary:
      'Adds diagnosticsAndSupportPanel.deep.render.test.tsx (20 renders) on a swapped diagnostics port, a mocked platform bridge and a controllable quota preflight. Covered: live log metrics and heap card, the log viewer with all/errors/memory filters, row expansion (details, stack, component stack) and collapse; verbose logging plus retention switches; the manual test log and the two-step clear; the emergency-trace banner and the native-wrapper diagnostics button; native container metadata including the old-WebView fallback and vault stats; TXT and JSON error-log downloads; recipient-email rejection before any bundle work; the hydrate-and-download bundle path with the mailto link; a shared and a cancelled share sheet; the tier-1 heavy-bundle caution with both “try anyway” and “drop photos”; the tight-quota caution with continue, drop-photos and cancel; a blocked quota and both bundle failure modes; copy-report plus its selectable-box fallback; photo footprint analysis with species breakdown, orphan pruning, oversized re-optimisation and the blocked-preflight path, and the full-res compaction confirm/cancel/execute flow; the health scan with locate-conflicts and auto-repair repairs list; DB reset success/failure and cache purge with a retained backup; the rebuild phrase gate (wrong phrase disabled, exact phrase runs, cancel); the lazily loaded improvements log with milestone filters, Markdown/JSON downloads and the clipboard fallback; and the visibleSections/collapsible props. DiagnosticsAndSupportPanel goes 27.9% to 92.4% statements (branches 80.1%, functions 86.5%, lines 92.7%); components rise to 55.01/47.96/45.10/56.55, so component floors move to 54/46/44/55. Totals 68.89/59.18/58.75/70.58 sit above the global floors. Not walked: the document-hidden skip in the 15-second refresh timer, the unavailable-native-metadata fallback, and the improvements module load failure catch.',
    files: [
      'vitest.config.ts',
      'scripts/chunk-budget.json',
      'src/components/__tests__/diagnosticsAndSupportPanel.deep.render.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ['thresholds:', "'src/components/**'"],
        rationale:
          'This entry carries the current component floors; without them the diagnostics suite could be deleted while the gate still passed at the old, lower numbers.',
      },
      {
        filePath: 'src/components/__tests__/diagnosticsAndSupportPanel.deep.render.test.tsx',
        requiredSubstrings: [
          'DESTRUCTIVE_CONFIRM_PHRASES.rebuild_local_db',
          'Continue Despite Low Quota',
          'Include photos',
        ],
        rationale:
          'The rebuild phrase gate, the quota caution and the photo-inclusion checkbox are the three consent points that decide whether private data leaves the device or a destructive rebuild runs.',
      },
    ],
    restorePlaybook: [
      'Swap the port with setDiagnosticsPort({...browserDiagnosticsPort, ...overrides}) and reset it in afterEach; the panel reads config, logs and summary through that single module-level port.',
      'Quota gates come from the mocked verifyStorageQuotaForDiagnosticAction, so one mutable state field (ok/confirm/blocked) drives the blocked, caution and clean paths without real storage.',
      'The heavy-bundle caution needs deviceCapability with tier 1 and a snapshot that has at least one animal photo, because it only asks when photos would be embedded.',
      'Unchecking the photo checkbox keeps the label mounted (it is inside the barn-data toggle), so assert .checked === false instead of the label disappearing.',
      'The improvements log is a dynamic import of the real registry; wait for the All (n) milestone button rather than a fixed tick after opening it.',
    ],
  },
  {
    id: 'IMP-216',
    title: 'Rename the App to The Free Pedigree Project',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'The project was renamed, so every place the old display name appeared — app UI, page title and social metadata, About dialog, settings, exports, docs and the Android store listing — had to read The Free Pedigree Project instead.',
    summary:
      'Replaces every human-readable occurrence of the old name (and its "Project" form) with The Free Pedigree Project across 70 tracked files: `index.html` title/social tags/JSON-LD/fallback copy, `src/App.tsx` update and home-screen prompts, `AboutModal`, the settings and help copy, `appConfig.interface.ts` default `appName`, print/export document titles, ICS calendar names, `public/404.html`, `metadata.json`, `package.json`, README/ARCHITECTURE/ROADMAP/CHANGELOG/CONTRIBUTING/MODULES/EXTRACTION_INVENTORY, the fastlane description and changelogs, the archived prompt snapshots and AI Studio exports, and the release workflow title template. Persisted identifiers were left alone in this pass — IndexedDB names, Web Locks and file format tags are data contracts — and IMP-218 moved them afterwards with a copy-on-first-open migration and legacy tag acceptance. Both boot-locked files changed, so `BOOT_ENTRY_LOCK_CHECKSUMS` was regenerated for `src/App.tsx` and `index.html`, and both ledgers were re-rendered from their registries.',
    files: [
      'index.html',
      'src/App.tsx',
      'src/app/appConfig.interface.ts',
      'src/components/AboutModal.tsx',
      'public/404.html',
      'metadata.json',
      'package.json',
      'README.md',
      'AGENTS.md',
      'fastlane/metadata/android/en-US/full_description.txt',
      'src/domain/improvementRegistry.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'index.html',
        requiredSubstrings: [
          '<title>The Free Pedigree Project',
          '"name": "The Free Pedigree Project"',
          '<meta property="og:site_name" content="The Free Pedigree Project" />',
        ],
        rationale:
          'The page title and social tags are what search engines, link previews and the installed PWA show, so the new name has to be there and the old one must not creep back in a later template refresh.',
      },
      {
        filePath: 'src/app/appConfig.interface.ts',
        requiredSubstrings: ["appName: overrides?.appName ?? 'The Free Pedigree Project'"],
        rationale:
          'This is the single default every screen, export and about dialog reads the app name from; a stale default would rename the app everywhere at once.',
      },
      {
        filePath: 'src/components/AboutModal.tsx',
        requiredSubstrings: ['The Free Pedigree Project'],
        rationale:
          'The About dialog is the in-app identity statement a breeder sees when checking the version, so it must carry the current name.',
      },
      {
        filePath: 'public/404.html',
        requiredSubstrings: ['The Free Pedigree Project - GitHub Pages SPA Fallback'],
        rationale:
          'The Pages fallback page is the second surface the name appears on, and the improvement registry pins this exact banner as a drift check.',
      },
      {
        filePath: 'src/storage/sqliteIdbPersistence.ts',
        requiredSubstrings: ["IDB_DB_NAME = 'pedigree_local_db'"],
        rationale:
          'The canonical name is the only database the app opens; IMP-257 retired the pre-rename copy path once the owner confirmed no install has ever held data under the old name.',
      },
    ],
    restorePlaybook: [
      'Run `npm run verify:naming` first: it is the mechanical form of the old grep and prints every `file:line` whose spelling is not a backticked history citation. For a manual sweep, `grep -rIn` over `src/` and `index.html` for each retired word still works; a hit means the rename regressed and the owning file needs the new name again.',
      'Keep every persisted identifier declared once and read from there — `IDB_DB_NAME`, `FORMAT_TAG_PREFIX` and `PEDIGREE_VAULT_FORMAT_TAG`. IMP-257 deleted the pre-rename constants those declarations used to be paired with, so a rename is now an edit to the declaration and its consumers in the same change.',
      'If `src/App.tsx` or `index.html` is edited again, regenerate its SHA-256 in `BOOT_ENTRY_LOCK_CHECKSUMS` in the same commit or the boot-lock test fails.',
    ],
  },
  {
    id: 'IMP-217',
    title: 'Clear the Old Brand From Identifiers, Metadata and Download Names',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'A sweep for the old name turned up four places the rename missed because the string was not always written cleanly: a JSX sentence split across two lines, an iCalendar producer id with no space, the app slug, and the filenames and folder-picker ids the browser shows the user.',
    summary:
      'Fixes the Development screen probe sentence that wrapped mid-name and renames the iCalendar `prodId` to `-//The Free Pedigree Project//BarnTasks//EN` (later clipped to `-//pedigree//calendar//EN` in IMP-222). The download names a user actually sees keep the full brand (`free-pedigree-starter-template.csv`, `free-pedigree-<species>-template.csv`), while the two File System Access picker ids the browser only remembers internally are `pedigree-vet-pdfs` and `pedigree-backup-sync` (IMP-219). No persisted data format changes here: the stored format tags and IndexedDB database names still carry the old spelling so existing herds and backups keep working, and that migration is a separate decision.',
    files: [
      'src/components/DevelopmentScreen.tsx',
      'src/app/pedigreeAppWiring.ts',
      'src/app/appConfig.interface.ts',
      'src/domain/importers/csvStarterTemplate.ts',
      'src/storage/vetDocsFolder.ts',
      'src/storage/localSyncChannels.ts',
      'src/domain/__tests__/modularLayerArchitecture.test.ts',
      'src/domain/__tests__/binder.test.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/components/DevelopmentScreen.tsx',
        requiredSubstrings: ['used by The Free'],
        forbiddenSubstrings: ['APIs used by Community'],
        rationale:
          'This sentence is why the sweep was needed: the name was split over two JSX lines, so a line-based rename walked past it. The forbidden token catches the exact shape coming back.',
      },
      {
        filePath: 'src/app/pedigreeAppWiring.ts',
        requiredSubstrings: ["-//pedigree//calendar//EN"],
        forbiddenSubstrings: ['-//The Free Pedigree Project//BarnTasks//EN'],
        rationale:
          'The iCalendar producer id is the one brand string with no space in it, so both a text search and a naive replace missed it. IMP-222 clipped it the rest of the way to `pedigree`, and the old spelling stays forbidden so the content name cannot return.',
      },
      {
        filePath: 'src/app/appConfig.interface.ts',
        requiredSubstrings: ["appId: overrides?.appId ?? 'pedigree'"],
        rationale:
          'The app slug is an internal identity that no screen renders, so it is clipped to `pedigree` instead of carrying a product name (IMP-219).',
      },
      {
        filePath: 'src/domain/importers/csvStarterTemplate.ts',
        requiredSubstrings: ["'free-pedigree-starter-template.csv'"],
        rationale:
          'A starter template lands in the user downloads folder under this name, so it is public branding rather than an internal id — the class of identifier IMP-219 deliberately leaves carrying the product name.',
      },
      {
        filePath: 'src/storage/vetDocsFolder.ts',
        requiredSubstrings: ["'pedigree-vet-pdfs'"],
        rationale:
          'The File System Access picker id is only a key the browser remembers, never text on screen, so it takes the short `pedigree-` clip (IMP-219).',
      },
    ],
    restorePlaybook: [
      'Search for the old brand with `grep -rIn "community" --include=*.ts --include=*.tsx src` and classify each hit before renaming: brand strings belong to this entry, the ordinary word (community-service notes, community watch, GitHub community operations) does not.',
      'Do not rename the persisted format tags or IndexedDB database names as part of a display rename; old backups carry the old tags and old installs hold the old database names. That move is IMP-218, and it is only safe because of the legacy constants and the copy migration it added.',
      'The picker ids (`pedigree-vet-pdfs`, `pedigree-backup-sync`) are internal: changing one only makes the browser forget which folder was chosen last, because the stored directory handle is keyed separately, so existing grants keep working.',
    ],
  },
  {
    id: 'IMP-218',
    title: 'Move Persisted Storage and Export Names to the New Brand',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'The rename deliberately stopped at the display layer, so the app still opened databases under the old brand and wrote backups headed with the old tag prefix. The owner asked for those to carry the new name too, without an existing herd ever looking empty and without an old backup or sync file failing to import.',
    summary:
      'Renames the persisted storage and export contracts the old brand was still written into, with compatibility at every read path. The five IndexedDB databases (herd data, sync outbox, captured ideas, diagnostics, rolling backups) open under `pedigree_*` names after a one-shot copy in `src/storage/indexedDbMigration.ts` (both that helper and the legacy names were deleted again in IMP-257): every store is recreated with the same key path, `autoIncrement` and indexes, records move in a single all-or-nothing transaction, the legacy database stays on disk for one release as a rescue copy, a failed copy deletes the half-created target and keeps reading the legacy name for that session, and the `pedigree_idb_migration_v1` Web Lock stops two tabs copying at once. Web Locks, the cross-tab `BroadcastChannel` name and the WebRTC data-channel label are renamed outright because they are session-scoped and hold no data. Fifteen file format tags move to `pedigree-*`, and `src/domain/formatTags.ts` plus per-constant legacy aliases keep accepting the pre-rename spelling on import, so older backups, vaults, delta files, photo archives, support bundles and passphrase-encrypted envelopes still open. The iCalendar UID domain and the Google Calendar event-id salt were left alone here because they are identity keys; IMP-219 renames them in one deliberate step, which is only safe while no install has synced a calendar.',
    files: [
      'src/domain/formatTags.ts',
      'src/storage/sqliteIdbPersistence.ts',
      'src/storage/localSyncChannels.ts',
      'src/storage/capturedIdeasStore.ts',
      'src/storage/crashLogger.ts',
      'src/storage/storageProtection.ts',
      'src/storage/cloudAppFolderSync.ts',
      'src/storage/p2pLanChannel.ts',
      'src/storage/opfsStorage.ts',
      'src/domain/backupVault.ts',
      'src/domain/backupArchive.ts',
      'src/domain/encryptedExport.ts',
      'src/domain/syncAndExports.ts',
      'src/domain/syncOutbox.ts',
      'src/domain/cloudAppFolderSync.ts',
      'src/domain/supportBundle.ts',
      'src/domain/suggestionsBacklog.ts',
      'src/domain/promptRegistry.ts',
      'src/domain/improvementRegistry.ts',
      'src/domain/p2pSyncProtocol.ts',
      'src/features/backup-vault/portableVault.ts',
      'src/app/pedigreeAppWiring.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/storage/sqliteIdbPersistence.ts',
        requiredSubstrings: ["IDB_DB_NAME = 'pedigree_local_db'"],
        forbiddenSubstrings: ['LEGACY_IDB_DB_NAME'],
        rationale:
          'The herd database opens under one name only; IMP-257 removed the copy-from-legacy path because no device has ever written the pre-rename database.',
      },
      {
        filePath: 'src/domain/formatTags.ts',
        requiredSubstrings: ["FORMAT_TAG_PREFIX = 'pedigree-'", 'formatTagMatches'],
        forbiddenSubstrings: ['LEGACY_FORMAT_TAG_PREFIX'],
        rationale:
          'Writers and readers go through the canonical prefix and this one matcher; IMP-257 deleted the pre-rename prefix because no backup was ever written under it.',
      },
      {
        filePath: 'src/domain/encryptedExport.ts',
        requiredSubstrings: ["ENCRYPTED_ENVELOPE_FORMAT = 'pedigree-encrypted-v1'"],
        forbiddenSubstrings: ["LEGACY_ENCRYPTED_ENVELOPE_FORMAT = 'pedigree-encrypted-v1'"],
        rationale:
          'Passphrase-encrypted archives are the hardest files to recover by hand, so the envelope value stays declared in one place; the pre-rename spelling was deleted in IMP-229 because no encrypted file from this app has ever existed outside it.',
      },
      {
        filePath: 'src/storage/localSyncChannels.ts',
        requiredSubstrings: [
          "SYNC_IDB_NAME = 'pedigree_sync_v1'",
          "TAB_SYNC_CHANNEL_NAME = 'pedigree_tab_sync_v1'",
        ],
        rationale:
          'The sync database is renamed by copy, while the BroadcastChannel is renamed outright because two tabs of the same build only ever need to agree with each other.',
      },
      {
        filePath: 'src/domain/calendarExport.ts',
        requiredSubstrings: ['@pedigree.local', 'pedigree-task:'],
        rationale:
          'Both are identity keys: once a device or Google account has synced an event, changing them makes the next sync create a duplicate instead of updating it. They were renamed once, before any install synced a calendar (IMP-219), and must not move again.',
      },
    ],
    restorePlaybook: [
      'Never rename a `pedigree_*` database or `pedigree-*` format tag by editing its literal alone while installs exist that wrote the old spelling; IMP-257 removed the legacy constants because nothing ever shipped under the pre-rename names, and reintroducing them needs real user data behind the rename.',
      'There is no IndexedDB rename migration in the tree any more: IMP-257 deleted `src/storage/indexedDbMigration.ts` and its test together with the copy path. A genuine future rename reintroduces that helper alongside the migration, not before it.',
      'The iCalendar UID domain and the Google event-id salt are frozen at `@pedigree.local` / `pedigree-task:`: they key events, so a later rename duplicates every synced event instead of moving it.',
    ],
  },
  {
    id: 'IMP-219',
    title: 'Clip Internal Identifiers Down to the Content-Neutral Pedigree Token',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'The owner drew the line at anything a user sees: a download name keeps the full brand, but every identifier only the app or the browser reads — databases, locks, channels, format tags, the app slug, folder-picker ids, calendar identity keys — takes the short `pedigree` token instead of a product name, so the framework can later be published without content references in it.',
    summary:
      'Replaces the interim `free_*` / `free-*` spelling from IMP-217 and IMP-218 with the content-neutral `pedigree` token everywhere the value is internal. The five IndexedDB databases (`pedigree_local_db`, `pedigree_sync_v1`, `pedigree_ideas_v1`, `pedigree_diagnostics_v1`, `pedigree_rolling_backups`), the `pedigree_idb_migration_v1` migration lock, the `pedigree_db_write_v1` / `pedigree_sync_outbox_v1` / `pedigree_logical_counter_v1` / `pedigree_cloud_appfolder_sync_v1` Web Locks, the `pedigree_tab_sync_v1` BroadcastChannel, the `pedigree-sync` WebRTC data-channel label, the fifteen format tags, the `pedigree` app slug and the `pedigree-vet-pdfs` / `pedigree-backup-sync` picker ids all move together. The old-brand database constants and tag prefix are untouched, so the copy migration and old-backup import still work; nothing ever shipped under the interim `free_*` spelling, so it needs no alias of its own. Download names stay branded (`free-pedigree-starter-template.csv`, `free-pedigree-<species>-template.csv`). The iCalendar UID domain and the Google event-id salt are renamed in the same step — `@pedigree.local` and `pedigree-task:` — which is only safe now because no install has synced a calendar yet.',
    files: [
      'src/domain/formatTags.ts',
      'src/storage/sqliteIdbPersistence.ts',
      'src/storage/localSyncChannels.ts',
      'src/storage/capturedIdeasStore.ts',
      'src/storage/crashLogger.ts',
      'src/storage/storageProtection.ts',
      'src/storage/cloudAppFolderSync.ts',
      'src/storage/p2pLanChannel.ts',
      'src/storage/opfsStorage.ts',
      'src/storage/vetDocsFolder.ts',
      'src/app/appConfig.interface.ts',
      'src/app/pedigreeAppWiring.ts',
      'src/domain/calendarExport.ts',
      'src/domain/encryptedExport.ts',
      'src/domain/backupVault.ts',
      'src/domain/backupArchive.ts',
      'src/domain/syncAndExports.ts',
      'src/domain/syncOutbox.ts',
      'src/domain/cloudAppFolderSync.ts',
      'src/domain/supportBundle.ts',
      'src/domain/suggestionsBacklog.ts',
      'src/domain/promptRegistry.ts',
      'src/domain/improvementRegistry.ts',
      'src/domain/p2pSyncProtocol.ts',
      'src/features/backup-vault/portableVault.ts',
      'src/domain/improvements/registry-part-05.ts',
      'src/domain/README.md',
      'EXTRACTION_INVENTORY.md',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/domain/formatTags.ts',
        requiredSubstrings: ["FORMAT_TAG_PREFIX = 'pedigree-'"],
        rationale:
          'Writers and readers share the one short prefix, so export and import cannot drift apart; the pre-rename spelling is gone entirely (IMP-257).',
      },
      {
        filePath: 'src/storage/sqliteIdbPersistence.ts',
        requiredSubstrings: ["IDB_DB_NAME = 'pedigree_local_db'"],
        rationale:
          'The herd database has one declaration and one on-disk name; the pre-rename name it used to copy from was retired in IMP-257.',
      },
      {
        filePath: 'src/domain/importers/csvStarterTemplate.ts',
        requiredSubstrings: ["'free-pedigree-starter-template.csv'"],
        rationale:
          'This is the boundary marker: a user download keeps the product name while internal ids are clipped, so a future sweep must not clip this one too.',
      },
      {
        filePath: 'src/domain/__tests__/binder.test.ts',
        requiredSubstrings: ["'free-pedigree-archive.zip'"],
        rationale:
          'A downloaded archive filename stands for what the user sees in their downloads folder, so the test fixture keeps the branded spelling.',
      },
      {
        filePath: 'src/domain/calendarExport.ts',
        requiredSubstrings: ['@pedigree.local', 'pedigree-task:'],
        rationale:
          'The UID domain and event-id salt are identity keys, renamed once here before any install synced a calendar; the forbidden tokens stop the old keys coming back and duplicating events.',
      },
    ],
    restorePlaybook: [
      'Draw the line at the user: a string that appears in a download name, a screen or a file the user opens keeps the product name, while an id only code or the browser reads takes the `pedigree` token.',
      'The five IndexedDB names and the fifteen format tags each have one canonical declaration and no legacy constant since IMP-257; a rename edits that declaration and its consumers in the same change.',
      'Do not put a brand prefix back into the calendar UID domain or event-id salt: they key events, so a second rename duplicates every one already synced.',
    ],
  },
  {
    id: 'IMP-220',
    title: 'Take the Barn Binder Export Down to the Content-Neutral Binder',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'The owner is stripping their own content out of the codebase so the framework can eventually be published on its own. The printable export was still called the "Barn Binder", a name built from a livestock word, so it comes down to plain "Binder" in the code and on screen.',
    summary:
      'Renames `src/domain/barnBinder.ts` to `src/domain/binder.ts` with `BinderColorMode`, `BinderOptions`, `buildDefaultBinderOptions`, `buildBinderFileName` and `generateSpeciesBinderHtml`, and moves `barnBinder.test.ts` to `binder.test.ts`. The exporter id goes from `barn-binder-htm` to `binder-htm` and its label from "Printable Herd & Barn Binder" to "Printable Binder"; the printed cover and footer, automatic ZIP README lines, backup toasts, hub copy, preview titles and the default print-preview filename (`binder.htm`) say "Binder" as well. Generated files stay under the existing `binder/*.htm` archive path and the printed heading keeps its species name. The `BarnSettings` / `barnName` store, "Barn Color Picker", "Barn Section" and "Barn / Rabbitry Name" labels are deliberately untouched: those are field names from the barn store, which is still to be renamed as its own piece of work.',
    files: [
      'src/domain/binder.ts',
      'src/domain/__tests__/binder.test.ts',
      'src/domain/backupArchive.ts',
      'src/domain/syncAndExports.ts',
      'src/domain/exporters/registry.ts',
      'src/domain/pedigreeCalculator.ts',
      'src/domain/__tests__/carrierGenetics.test.ts',
      'src/domain/__tests__/exportersRegistry.test.ts',
      'src/domain/__tests__/showResults.test.ts',
      'src/components/SpeciesDashboardScreen.tsx',
      'src/components/ImportExportHubScreen.tsx',
      'src/components/PrintPreviewModal.tsx',
      'src/components/__tests__/printPreviewFileActions.test.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/domain/README.md',
      'src/domain/improvements/registry-part-05.ts',
      'EXTRACTION_INVENTORY.md',
      'fastlane/metadata/android/en-US/full_description.txt',
      'MODULES.md',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/domain/binder.ts',
        requiredSubstrings: ['generateSpeciesBinderHtml', 'BinderOptions'],
        forbiddenSubstrings: ['BarnBinder', 'barnBinder', 'Barn Binder'],
        rationale:
          'The module, its public types and its generator are the identifiers every other layer imports; the forbidden spellings are exactly what this rename exists to remove.',
      },
      {
        filePath: 'src/domain/exporters/registry.ts',
        requiredSubstrings: ["id: 'binder-htm'", "exporterId: 'binder-htm'"],
        forbiddenSubstrings: ['barn-binder-htm'],
        rationale:
          'The exporter id is what the hub runs and what every result reports back, so the descriptor and its payload return must keep the same short id.',
      },
      {
        filePath: 'src/domain/__tests__/binder.test.ts',
        requiredSubstrings: ['generateSpeciesBinderHtml', "'cedar-ridge-workspace-rabbit-binder-2026-11-16.htm'"],
        rationale:
          'The suite is the only place that pins the generated download filename and the automatic ZIP inclusion, so it moves and stays asserted with the module.',
      },
    ],
    restorePlaybook: [
      'Keep the printed document, its exporter and its module on the same word: a "Binder" that still imports `barnBinder` is the content leak this entry removes.',
      'The `barn` / `Barn` left in this area belongs to settings — `barnName`, `BarnSettings`, "Barn Section", "Barn Color Picker" — and moves only with the barn-store rename, never by a blanket search-and-replace over binder output.',
      'Build the filename through `buildBinderFileName`; the archive path stays `binder/*.htm` and takes no product or content prefix.',
    ],
  },
  {
    id: 'IMP-221',
    title: 'Clip the Bench, Journal, Scheduler and Alerts Engines Down to Bare Names',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'With the printable export renamed, the owner asked for every remaining barn-named feature module that is not the store to be clipped too, so the scary application-state rename is the only barn work left. The screen labels stay as they are for now because those are product names, not identifiers.',
    summary:
      'Renames the four self-contained engines and their screens: `barnAlerts.ts` → `alerts.ts`, `barnBench.ts` → `bench.ts`, `barnJournal.ts` → `journal.ts`, `barnScheduler.ts` → `scheduler.ts`, `BarnBenchScreen.tsx` → `BenchScreen.tsx`, `BarnJournalScreen.tsx` → `JournalScreen.tsx` and `BarnSchedulerGantt.tsx` → `SchedulerGantt.tsx`, with the six matching test files. Symbols move with them: `BARN_BENCH_*` → `BENCH_*`, `BarnBenchFocusMode` → `BenchFocusMode`, `BarnBenchBatchEntryDraft` → `BenchBatchEntryDraft`, `BarnJournalEntry` → `JournalEntry`, `BarnSchedulerSummary` → `SchedulerSummary`, `BarnGanttLane` / `BarnGanttBarItem` / `BarnGanttTimelineModel` → `Gantt*`, `BarnWorkloadEvaluation` → `WorkloadEvaluation`, and the `barnSchedulerGantt` local identifiers. `src/App.tsx` lost three imports, so `BOOT_ENTRY_LOCK_CHECKSUMS` was regenerated for it. User-facing labels ("Barn Bench", "Barn Journal", "Barn Scheduler Gantt") are deliberately unchanged. Still untouched and now covered by `docs/plans/handoff-barn-store-rename.yaml`: `BarnSettings`, `BarnDatabaseSnapshot`, `BarnTask`, `barnName`, `BarnStore*`, the `--barn-*` CSS tokens and the persisted `barn_settings` / `barn_palette` / `barnName` keys.',
    files: [
      'src/domain/alerts.ts',
      'src/domain/bench.ts',
      'src/domain/journal.ts',
      'src/domain/scheduler.ts',
      'src/components/BenchScreen.tsx',
      'src/components/JournalScreen.tsx',
      'src/components/SchedulerGantt.tsx',
      'src/domain/__tests__/alerts.test.ts',
      'src/domain/__tests__/bench.test.ts',
      'src/domain/__tests__/journal.test.ts',
      'src/domain/__tests__/scheduler.test.ts',
      'src/components/__tests__/schedulerGantt.render.test.tsx',
      'src/components/__tests__/schedulerGanttLan.render.test.tsx',
      'src/domain/models.ts',
      'src/App.tsx',
      'src/domain/improvementRegistry.ts',
      'src/domain/improvements/registry-part-05.ts',
      'src/domain/README.md',
      'src/components/README.md',
      'EXTRACTION_INVENTORY.md',
      'MODULES.md',
      'IMPROVEMENTS.md',
      'docs/plans/handoff-barn-store-rename.yaml',
    ],
    invariants: [
      {
        filePath: 'src/domain/bench.ts',
        requiredSubstrings: ['BENCH_BCS_PRESETS', 'BenchFocusMode'],
        forbiddenSubstrings: ['BARN_BENCH', 'BarnBench', 'barnBench'],
        rationale:
          'The quick-tap presets and focus modes are what the bench screen and store call, so both the module and its constants must keep the clipped names.',
      },
      {
        filePath: 'src/domain/journal.ts',
        requiredSubstrings: ['JournalEntry'],
        forbiddenSubstrings: ['BarnJournal', 'barnJournal'],
        rationale:
          'The journal engine and the entry type it reads name the same feature; a half-rename leaves the store importing a module path that no longer exists.',
      },
      {
        filePath: 'src/domain/scheduler.ts',
        requiredSubstrings: ['SchedulerSummary', 'GanttLane'],
        forbiddenSubstrings: ['BarnScheduler', 'barnScheduler'],
        rationale:
          'The Gantt timeline model and its summary are consumed by the scheduler drawer and the store; the forbidden spellings are the content names this entry removes.',
      },
      {
        filePath: 'src/domain/alerts.ts',
        requiredSubstrings: ['evaluateSpeciesCagesOccupancy'],
        forbiddenSubstrings: ['barnAlerts'],
        rationale:
          'Species alert evaluation is imported by the dashboard through this module path, so the file keeps its evaluator and loses the content prefix.',
      },
      {
        filePath: 'src/App.tsx',
        requiredSubstrings: ["'BenchScreen'", "'JournalScreen'"],
        forbiddenSubstrings: ['BarnBenchScreen', 'BarnJournalScreen'],
        rationale:
          'The lazy route boundaries are the only place the screen module names are written as strings, and the boot-lock checksum was regenerated for this file in the same change.',
      },
    ],
    restorePlaybook: [
      'Keep the module, the symbol and the test file on one word per feature: `bench`, `journal`, `scheduler`, `alerts`. A screen that still imports `barnJournal` is the leak this entry removed.',
      'The store layer still owns `BarnSettings`, `BarnTask`, `BarnDatabaseSnapshot`, `barnName`, `BarnStore*` and the persisted `barn_settings` / `barn_palette` keys; do not sweep those from a module rename — they are `handoff-barn-store-rename.yaml`.',
      'Any edit to `src/App.tsx` needs its SHA-256 regenerated in `BOOT_ENTRY_LOCK_CHECKSUMS` in the same change, or the boot-lock test fails.',
    ],
  },
  {
    id: 'IMP-222',
    title: 'Catch the Calendar Metadata and Store-Contract Filenames the Earlier Renames Missed',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'The owner spotted two leftovers the sweep had walked past: the calendar export still carried the full product name in its iCalendar metadata and a `barn-task` UID prefix, and the store-contract test, snapshot and doc still had barn in their file names. Both were asked to follow the bare naming scheme, and the miss was to be recorded so we can see what got through.',
    summary:
      'Calendar: both ICS builders emit `PRODID:-//pedigree//calendar//EN`, the `X-WR-CALNAME` fallback is `pedigree` with a `Tasks` suffix, task events use `UID:pedigree-task-<id>@pedigree.local`, the filename slug fallbacks are `pedigree-task` / `<species>-pedigree-tasks`, the Settings export hint is `open-pedigree-tasks`, the all-species ICS default filename is `all-pedigree-tasks` (was `all-barn-chores`), and `buildBarnTasksIcsFeed` is now `buildPedigreeTasksIcsFeed`. Contract artifacts: `src/hooks/__tests__/barnStoreContract.test.ts` → `storeContract.test.ts`, `barnStoreContract.keys.json` → `storeContract.keys.json`, and `docs/contracts/barn-store-contract.md` → `store-contract.md`, with the `verify:contract` gate constants, README pointers, module inventory and registry references moved in the same change. The snapshot bytes did not change, so its SHA-256 and 200-key count stay valid. Why these were missed: IMP-219 drew the line at display strings and explicitly froze the calendar identity keys, and IMP-221 renamed the bench/journal/scheduler/alerts modules but read the contract artifacts as part of the still-deferred store. Both gaps are now closed and pinned.',
    files: [
      'src/domain/calendarExport.ts',
      'src/app/pedigreeAppWiring.ts',
      'src/components/SettingsAndSyncScreen.tsx',
      'src/domain/__tests__/alpha3ModularWiring.test.ts',
      'src/domain/exporters/registry.ts',
      'src/hooks/__tests__/storeContract.test.ts',
      'src/hooks/__tests__/storeContract.keys.json',
      'docs/contracts/store-contract.md',
      'scripts/verify-contract-changelog.ts',
      'scripts/README.md',
      'src/hooks/README.md',
      'src/hooks/workspaceStore/README.md',
      'src/hooks/workspaceStore/storeFacades.ts',
      'README.md',
      'docs/README.md',
      'EXTRACTION_INVENTORY.md',
      'src/domain/improvements/registry-part-04.ts',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-barn-store-rename.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/domain/calendarExport.ts',
        requiredSubstrings: [
          'PRODID:-//pedigree//calendar//EN',
          '`UID:pedigree-task-',
          'pedigree-task:',
        ],
        forbiddenSubstrings: ['UID:barn-task-', 'PRODID:-//The Free Pedigree Project', 'barn-tasks'],
        rationale:
          'The producer id, the event UID prefix and the Google event-id salt are the calendar identity keys; all three now carry the bare `pedigree` token and the old spellings must not come back, because a second rename duplicates already-synced events.',
      },
      {
        filePath: 'src/app/pedigreeAppWiring.ts',
        requiredSubstrings: ["prodId: '-//pedigree//calendar//EN'", 'buildPedigreeTasksIcsFeed'],
        forbiddenSubstrings: ['BarnTasks', 'buildBarnTasksIcsFeed'],
        rationale:
          'The modular wiring builds the second ICS feed; it must match the calendar engine on the producer id and on the exported builder name.',
      },
      {
        filePath: 'src/domain/exporters/registry.ts',
        requiredSubstrings: ["'all-pedigree-tasks'"],
        forbiddenSubstrings: ["'all-barn-chores'"],
        rationale:
          'The hub builds the multi-task ICS filename here; it must use the same neutral token as the single-task hint, or the same calendar exports under two naming schemes.',
      },
      {
        filePath: 'scripts/verify-contract-changelog.ts',
        requiredSubstrings: ['storeContract.keys.json', 'docs/contracts/store-contract.md'],
        forbiddenSubstrings: ['barnStoreContract', 'barn-store-contract'],
        rationale:
          'The gate resolves the snapshot and the doc by literal path; renaming the artifacts without moving the constants turns the contract check into a missing-file failure.',
      },
      {
        filePath: 'docs/contracts/store-contract.md',
        requiredSubstrings: ['## Changelog', '- Keys: 200', 'commitBenchEntry'],
        rationale:
          'The renamed contract doc keeps its declared key count and the changelog line that explains the bench key rename, so the gate still proves the snapshot is intentional.',
      },
    ],
    restorePlaybook: [
      'The calendar identity keys are frozen again at `@pedigree.local`, `pedigree-task-` and `pedigree-task:`. Another rename duplicates every event that already synced, so change them only with an explicit decision and a dedupe plan.',
      'The contract is three moving parts — the test, the snapshot and the doc — plus `scripts/verify-contract-changelog.ts`. Rename them together; a partial rename fails `verify:contract` with a missing file rather than a hash mismatch.',
      '`barnName` / `BarnTask` around the calendar code belong to `handoff-barn-store-rename.yaml`; do not clip them from a calendar edit.',
    ],
  },
  {
    id: 'IMP-223',
    title: 'Sweep the Framework Layers for Livestock Terms and Close the Plural Bypass',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'Before the store work starts, the owner asked for one more pass over the non-content layers for animal and livestock vocabulary that is not the word barn — rabbitry, stable, the common species names — in case something leaked in before the content rules existed.',
    summary:
      'Audits `src/engine/`, `src/features/` and `src/utils/` — the extractable-engine, extractable-feature and pure-utility set the architecture test already scans — against a widened lexicon: species names with plurals (rabbit, bunny, goat, sheep, cattle, pig, cow, horse, lamb, chicken, poultry), housing words (rabbitry, hutch, coop, kennel, pasture, flock, herd), slaughter terms (butcher, carcass, meat, slaughter) and the existing pedigree/tattoo/sire/dam/breeding/wool set. The pass found exactly one leak: `src/engine/index.ts` said "nothing specific to animals baked in", and the plural slipped past the scanner because it only matched `\banimal\b`. The wording is now "nothing specific to one content domain baked in". The scanner itself is widened to singular and plural and to the added terms, so `src/features` (already in the audited set) cannot regress either. `does`, `ram`, `kid` and `stable` are deliberately left out of the pattern and documented in a comment, because each is an ordinary English or computing word ("this does", RAM, stable sort) and would fail innocent code. Storage and domain still carry livestock names by design — SQLite `barn_tasks` / `barn_name`, row mappers, OCR — and the store-owned ones stay in `handoff-barn-store-rename.yaml`.',
    files: [
      'src/engine/index.ts',
      'src/domain/__tests__/modularLayerArchitecture.test.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/engine/index.ts',
        requiredSubstrings: ['nothing specific to one content domain'],
        forbiddenSubstrings: ['specific to animals'],
        rationale:
          'The engine entry header is the first thing a reader or extractor sees; it must state the domain-free promise without using a domain word, and the plural is what slipped through before.',
      },
      {
        filePath: 'src/domain/__tests__/modularLayerArchitecture.test.ts',
        requiredSubstrings: ['rabbitry', 'animals?', "walkNonTestTsFiles('src/features')"],
        rationale:
          'The widened pattern and the feature-folder audit are the durable part of this sweep: without them the next plural or species word leaks in exactly as animals did.',
      },
    ],
    restorePlaybook: [
      'When adding a term to the scanner, write the stem with an explicit plural (`animals?`, `rabbits?`); a bare `\banimal\b` cannot see "animals", which is how the engine header stayed green.',
      'Never add `does`, `ram`, `kid` or `stable` to the pattern: they are ordinary code words and would fail innocent comments. Search for them by hand instead, as this pass did.',
      'Only `src/engine/`, `src/features/` and `src/utils/` must stay free of these words. `src/domain/`, `src/components/`, `src/hooks/` and the domain-coupled `src/storage/` adapters are allowed to name livestock concepts.',
    ],
  },
  {
    id: 'IMP-224',
    title: 'Give the Encrypted Envelope One Source of Truth and Bring the Never-Launched Export Formats Current',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'The owner suspected the LEGACY_ entries were tied to legacy-browser or older-device support and asked for a deep dive before deciding. If they were not, the duplicate envelope constants were to collapse to one format that becomes the source of truth, and the Evans and portable-vault formats were to be brought current because neither has ever launched.',
    summary:
      'The deep dive found no browser or device tie anywhere in the LEGACY_ family. Every LEGACY_ identifier in `src/` is data continuity for files or storage keys this app already wrote: the pre-rename encrypted envelope tag, the five older IndexedDB database names (`LEGACY_IDB_DB_NAME`, `LEGACY_IDEAS_IDB_NAME`, `LEGACY_LOG_IDB_NAME`, `LEGACY_SYNC_IDB_NAME`, `LEGACY_ROLLING_IDB_NAME`; all five retired again in IMP-257), the two older folder-handle localStorage keys (`LEGACY_BACKUP_SINK_HANDLE_KEY`, `LEGACY_BACKUP_SINK_META_LS_KEY`), and the ledger grandfathering lists (`LEGACY_IMPROVEMENT_ENTRY_IDS`, `LEGACY_PROMPT_ENTRY_IDS`, `LEGACY_ENTRY_HEADING`). The older-device support the owner remembered is real but is not named LEGACY_*: it is the low-memory ZIP fallback advice text in `src/engine/primitives/deviceCapabilityProfile.ts`, the browser-target notes in the improvement rationales, and the module fallback in `index.html` — none of which touches these constants. Because the tie turned out to be data rather than browsers, no legacy reader was deleted; what actually went away is the duplicate pair in the app layer. `src/app/pedigreeAppWiring.ts` had re-declared both envelope literals as `PEDIGREE_ENCRYPTED_ENVELOPE_FORMAT` and `PEDIGREE_LEGACY_ENCRYPTED_ENVELOPE_FORMAT`, so the same two strings existed twice with two naming schemes and could drift independently. The app now imports `ENCRYPTED_ENVELOPE_FORMAT` and `LEGACY_ENCRYPTED_ENVELOPE_FORMAT` from `src/domain/encryptedExport.ts`, which is the single source of truth for the format value. In the same pass, the Evans printable is named `generateEvansPedigreeHtml` like every other document generator in `src/domain` — it was the only `Htm` in a family of `…Html` names — and the portable vault envelope tag moved from `core-portable-vault-v1` to `engine-portable-vault-v1`, dropping the reserved word `core` from a persisted identifier while the format is still unreleased. The Evans generator was written without a real fixture set, so its output correctness is not established by this entry; only its name and the format constants changed.',
    files: [
      'src/app/pedigreeAppWiring.ts',
      'src/domain/encryptedExport.ts',
      'src/domain/syncAndExports.ts',
      'src/features/backup-vault/portableVault.ts',
      'src/domain/__tests__/modularLayerArchitecture.test.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/app/pedigreeAppWiring.ts',
        requiredSubstrings: ['ENCRYPTED_ENVELOPE_FORMAT'],
        forbiddenSubstrings: ['PEDIGREE_ENCRYPTED_ENVELOPE_FORMAT', 'PEDIGREE_LEGACY_ENCRYPTED_ENVELOPE_FORMAT', 'LEGACY_ENCRYPTED_ENVELOPE_FORMAT'],
        rationale:
          'The app must consume the domain format constant, not own a second literal; IMP-229 then deleted the pre-rename tag entirely, so the app reads exactly one value.',
      },
      {
        filePath: 'src/domain/encryptedExport.ts',
        requiredSubstrings: ["ENCRYPTED_ENVELOPE_FORMAT = 'pedigree-encrypted-v1'"],
        rationale:
          'This module is the only place the envelope value is written down; IMP-229 removed the pre-rename tag once the owner confirmed no encrypted file from this app has ever existed outside it.',
      },
      {
        filePath: 'src/domain/syncAndExports.ts',
        requiredSubstrings: ['generateEvansPedigreeHtml'],
        forbiddenSubstrings: ['generateEvansHtmPedigree'],
        rationale:
          'The Evans printable is the only generator that abbreviated the output format and reversed the noun order; keeping the rename stops the family from splitting again.',
      },
      {
        filePath: 'src/features/backup-vault/portableVault.ts',
        requiredSubstrings: ["'engine-portable-vault-v1'"],
        forbiddenSubstrings: ['core-portable-vault-v1'],
        rationale:
          'The portable-vault envelope tag is a persisted id that used the reserved word core; it was never released, so it is safe to keep on the layer vocabulary rather than the old core prefix.',
      },
    ],
    restorePlaybook: [
      'The envelope format is declared once, in `src/domain/encryptedExport.ts`. Never re-export a copy under an app prefix — the app shadowed the domain constant for exactly that reason and the legacy spelling then lived in two places.',
      'The pre-rename `LEGACY_ENCRYPTED_ENVELOPE_FORMAT` reader was deleted in IMP-229: no encrypted file from this app has ever existed outside it, so the tag had nothing to read. Add a reader only for a tag some device actually wrote.',
      'If legacy browser or device support ever needs a name, it is not this one: that work lives in the device capability advice and the module fallback, and none of the LEGACY_* constants describe a browser.',
      'The Evans printable was assembled without a real exported fixture, so treat its markup assertions as self-consistent rather than verified against a genuine external file. A real sample is still the missing proof.',
    ],
  },
  {
    id: 'IMP-225',
    title: 'Retire the Remaining "Core" Layer Vocabulary Left Over From the Core Pedigree Pivot',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'The owner explained that "core" was adopted for the framework and engine layers when modularity work began, before the possible Core Pedigree offshoot made the word a brand risk. With Core Pedigree uncertain, the stragglers have no reason to keep it, so the residual layer names were to be brought onto the engine/framework vocabulary.',
    summary:
      'Rename-only sweep of the framework vocabulary that still said core. The engine primitive `deviceCapabilityCore.ts` is now `deviceCapabilityProfile.ts` (hardware tiers, storage policy, workload evaluation, browser assessment and the heavy-ZIP gate), and the engine test `storageAndCryptoCore.test.ts` is `storageAndCrypto.test.ts`. The module catalog buckets moved from `core-non-content` / `core-foundation` to `engine-non-content` / `engine-foundation`, and its API follows: `nonContentCount`, `nonContentModules` and `verifyNoContentNamesInReusableModules` — with `MODULES.md` regenerated so the generated headings read "Reusable Framework" and "Engine Foundation". The extraction inventory now tags the engine set `extractable-engine` instead of `extractable-core`, and the LAN transport defaults moved from the `core-lan-sync` label and `core-lan-chunk-v1` frame kind to `engine-lan-sync` / `engine-lan-chunk-v1` (the production domain channel overrides both, so nothing on the wire changed). Build chunk names `core-backups` / `core-domain` became `domain-backups` / `domain-foundations`, with `scripts/chunk-cycle-allowlist.json` updated in the same pass. Header prose in `@engine`, `@app` and the engine README lost the word, `AGENTS.md` §3.1/§3.3 now say engine layer, and the help documentation tab labelled "Core Features" is "App Features". Deliberately left alone: the `cp-lan-chunk-v1` frame kind (a live device-to-device wire tag, so renaming it needs a transition plan), the `core-hygiene` preflight step (its files carry DO_NOT_REMOVE, and it is generated from the preflight manifest), `.github/workflows/reusable-triage-core.yml`, ordinary English uses ("core app", "core loci", processor `cores`, the Tauri `__TAURI__.core` API), the boot-locked entry files, and historical ledger prose that records what was true when it was written. The portable storage bundle tag became `engine-storage-bundle`, with the reader still accepting `core-storage-bundle` exactly as the format-tag layer treats pre-rename backups (writers emit the canonical tag, readers accept the old one), and the portable-vault fallback app tag became `engine-app-vault`.',
    files: [
      'src/engine/primitives/deviceCapabilityProfile.ts',
      'src/engine/primitives/index.ts',
      'src/domain/moduleCatalog.ts',
      'src/components/HelpDocumentationModal.tsx',
      'scripts/list-modules.ts',
      'vite.config.ts',
      'scripts/chunk-cycle-allowlist.json',
      'AGENTS.md',
      'MODULES.md',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/domain/moduleCatalog.ts',
        requiredSubstrings: ["'engine-non-content'", "'engine-foundation'", 'verifyNoContentNamesInReusableModules'],
        forbiddenSubstrings: ["'core-non-content'", "'core-foundation'", 'verifyNoContentNamesInCoreModules'],
        rationale:
          'The catalog bucket names render into MODULES.md and gate the framework set; leaving core in the bucket ids would put the reserved word back in generated docs on the next regeneration.',
      },
      {
        filePath: 'src/engine/primitives/index.ts',
        requiredSubstrings: ["'./deviceCapabilityProfile'"],
        forbiddenSubstrings: ["'./deviceCapabilityCore'"],
        rationale:
          'The engine barrel is the import surface every layer uses; the module must stay on the engine vocabulary or the old name returns through the barrel.',
      },
      {
        filePath: 'src/engine/README.md',
        requiredSubstrings: ['Content-Agnostic Engine'],
        forbiddenSubstrings: ['Content-Agnostic Core'],
        rationale:
          'The engine README is what an extractor reads first; its title is the one line that must not reinstate the reserved word as the layer name.',
      },
      {
        filePath: 'src/components/HelpDocumentationModal.tsx',
        requiredSubstrings: ['App Features', "'app'"],
        forbiddenSubstrings: ['Core Features'],
        rationale:
          'The help tab is user-facing, so "Core Features" could read as a Core Pedigree surface; the filter id moved with the label so the two cannot drift apart.',
      },
      {
        filePath: 'src/engine/storage/resilientStorageAdapter.ts',
        requiredSubstrings: ['PORTABLE_STORAGE_BUNDLE_FORMAT', "'engine-storage-bundle'"],
        forbiddenSubstrings: ["format: 'core-storage-bundle'"],
        rationale:
          'One bundle tag, written and read: IMP-259 deleted the pre-rename reader once the owner confirmed no export exists to restore from.',
      },
      {
        filePath: 'src/engine/storage/lanWebRtcTransport.ts',
        requiredSubstrings: ['engine-lan-chunk-v1', 'engine-lan-sync'],
        forbiddenSubstrings: ['core-lan-chunk-v1', 'core-lan-sync'],
        rationale:
          'These are the engine defaults only; the production domain channel passes its own chunk kind, so this rename is invisible on the wire and must not silently come back.',
      },
    ],
    restorePlaybook: [
      'The reserved word is core: layer code, catalogs and user-facing labels use engine, framework or feature. Ordinary English ("core app", "core loci", processor cores) and third-party APIs (`__TAURI__.core`) are not naming decisions and stay.',
      '`cp-lan-chunk-v1` in `src/storage/p2pLanChannel.ts` is a live wire tag, not a leftover: an old device emits it, so changing it needs a receive-side acceptance list and a decision about one-way compatibility first.',
      '`prompts/preflight/uni/run/core-hygiene.md` and its readme carry DO_NOT_REMOVE and are generated from `prompts/preflight/uni/manifest/preflight.manifest.json`; renaming that step means editing the manifest and regenerating, not renaming the files by hand.',
      'Build chunk names are frozen in `scripts/chunk-cycle-allowlist.json`; renaming a chunk in `vite.config.ts` without renaming its allowlist entries fails `verify:chunks` against the fresh build.',
      'Historical ledger prose keeps whatever the code was called when the entry was written. Only paths, invariants and live docs move.',
    ],
  },
  {
    id: 'IMP-226',
    title: 'Stop the Development Screen Refreshing State After It Has Gone',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'The full coverage run of the naming sweep exited non-zero on two unhandled rejections instead of a failing test, and an unhandled rejection must not be waved through as flakiness.',
    summary:
      '`DevelopmentScreen` refreshes its OPFS inspector and sync counters by awaiting IndexedDB and storage probes, then setting React state. Nothing stopped those promises from landing after the screen had unmounted, which is harmless in the running app but threw `ReferenceError: window is not defined` from React DOM when a render test tore its environment down first. A mounted ref now gates both async refreshers after their awaits, so a late resolution stops instead of dispatching into a dead environment. The two errors appeared only in the coverage run (coverage instrumentation shifts the timing); the guard fixes the cause rather than the symptom, and the suite is clean under coverage again.',
    files: [
      'src/components/DevelopmentScreen.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/components/DevelopmentScreen.tsx',
        requiredSubstrings: ['mountedRef.current = false', 'if (!mountedRef.current) return;'],
        rationale:
          'Both async refreshers set state after an await; without the guard a resolved promise can dispatch into an environment that no longer exists, which is exactly the unhandled rejection the coverage run caught.',
      },
    ],
    restorePlaybook: [
      'Any async refresh that ends in a state setter needs a liveness check after its last await, not just a dependency array. `useEffect` cleanup alone does not stop an already-queued promise.',
      'Treat an unhandled rejection with two passing test files as a real failure: coverage and instrumentation change timing, so a race that hides in `npm test` can surface in `verify:coverage` without any assertion changing.',
    ],
  },
  {
    id: 'IMP-227',
    title: 'Move the Print CSS and Internal Element Ids Onto the Workspace Vocabulary',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'With the framework sweep finished, the owner picked `workspace` as the neutral word for the application-state layer and asked to start the store rename with the slices that do not touch `useBarnStore.ts`, which another chat still owns.',
    summary:
      'First store slice, code-only, on the chosen vocabulary. The eighteen `--barn-*` design tokens are now `--workspace-*`: `--barn-border` alone had 2,040 `var()` references, and the whole set came to 5,667 references across 56 files in `src/` plus the declarations in `src/index.css`. They were literal everywhere, so no dynamic token construction had to be rewritten. The print markup moved with them: `#barn-print-stage` and its `#barn-print-stage-style` companion are `#workspace-print-stage` / `#workspace-print-stage-style` in `PrintPreviewModal.tsx` and in the scoped rules in `src/index.css`, and the generated document classes `.barn-title`, `.barn-logo` and `.barn-name` are `.workspace-title`, `.workspace-logo` and `.workspace-name` across the binder, batch print, breeder showcase, shareable card, show documents and the pedigree document builders. Two `<meta>` markers inside the exported HTML moved with their reader: `barn-preserve-accent-ink` is `workspace-preserve-accent-ink`, producer and the `PrintPreviewModal` query renamed together, while `barn-page-orientation` became `workspace-page-orientation` — it has no reader in `src/` at all, because the print path derives orientation from the `@page` rules, not from that tag. The task rows in the species dashboard switched internal DOM ids from `barn-task-<id>` to `pedigree-task-<id>`, matching the UID prefix IMP-222 froze, with the render test\'s lookups moved in the same change. `src/App.tsx` carries three of those tokens in its loading skeleton, so `BOOT_ENTRY_LOCK_CHECKSUMS` was regenerated for it in the same change (`src/main.tsx` and `index.html` are untouched). `src/storage/README.md` claimed a `BarnStorageAdapter` contract that has never existed: the interface in `storageAdapter.ts` is `StorageAdapter`, so the row now says that. Also removed the last barn wording from framework-layer markup, which the text-based layer scan never saw because it reads TypeScript, not CSS variable names. Deliberately unchanged: user-facing product labels ("Barn Bench", "Barn Settings", "My Barn", "Barn Health"), the persisted `barn_tasks` table, `barn_name` column, `barn_settings` / `barn_palette` rows and the `barnName` / `barnNameOnboarded` JSON fields, the `barn-store` slice comments, the `data-preserve-accent-ink` attribute (it carries no barn word) and every fixture string that models user data.',
    files: [
      'src/index.css',
      'src/components/PrintPreviewModal.tsx',
      'src/components/SpeciesDashboardScreen.tsx',
      'src/domain/syncAndExports.ts',
      'src/domain/shareablePedigreeCard.ts',
      'src/domain/binder.ts',
      'src/domain/batchPrint.ts',
      'src/domain/breederShowcase.ts',
      'src/domain/alternativeCertificates.ts',
      'src/domain/showDocuments.ts',
      'src/storage/README.md',
      'src/domain/improvements/registry-part-03.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/index.css',
        requiredSubstrings: ['--workspace-canvas', '--workspace-border', '#workspace-print-stage'],
        forbiddenSubstrings: ['--barn-canvas', '--barn-border', '#barn-print-stage'],
        rationale:
          'The token declarations and the print-stage rules are the anchor for 5,000-odd references; a single reverted token silently falls back to no colour, which no compiler catches.',
      },
      {
        filePath: 'src/components/PrintPreviewModal.tsx',
        requiredSubstrings: ['workspace-print-stage', 'meta[name="workspace-preserve-accent-ink"]'],
        forbiddenSubstrings: ['barn-print-stage', 'barn-preserve-accent-ink'],
        rationale:
          'This module writes the stage element and reads the accent-ink marker, so producer and reader must be renamed together or colour-accurate printing silently turns off.',
      },
      {
        filePath: 'src/domain/shareablePedigreeCard.ts',
        requiredSubstrings: ['.workspace-name'],
        forbiddenSubstrings: ['.barn-name'],
        rationale:
          'The generated card carries its own inline stylesheet and class names; a half-renamed pair renders an unstyled name line with no other symptom.',
      },
      {
        filePath: 'src/components/SpeciesDashboardScreen.tsx',
        requiredSubstrings: ['pedigree-task-'],
        forbiddenSubstrings: ['barn-task-'],
        rationale:
          'These row ids are only looked up by `getElementById` and the scroll-into-view helper, so a divergence between the id and the lookup fails silently rather than throwing.',
      },
      {
        filePath: 'src/storage/README.md',
        requiredSubstrings: ['The `StorageAdapter` contract'],
        forbiddenSubstrings: ['BarnStorageAdapter'],
        rationale:
          'The README named a contract that never existed; an extractor reading it would look for a type the tree does not export.',
      },
    ],
    restorePlaybook: [
      'The vocabulary is `workspace`. Layer code, tokens and CSS class names use it; product names ("Barn Bench", "Barn Settings", "My Barn") are labels, not identifiers, and keep their barn wording.',
      'Tokens and class names have no compatibility story because nothing outside the running document sees them: `--arm-*`, `--barn-*` and the print classes are rebuilt from source on every load. Persisted names are the opposite and are handled separately.',
      'A generated document\'s `<meta>` marker is only renamed when its reader moves too. `workspace-preserve-accent-ink` is queried by `PrintPreviewModal`; `workspace-page-orientation` has no reader, so deleting or renaming it is safe.',
      '`data-preserve-accent-ink` is a DOM attribute set at print time, not a persisted marker, and carries no content word. Do not fold it into the meta rename by pattern.',
      'Still barn-named on purpose and owned by `docs/plans/handoff-barn-store-rename.yaml`: `useBarnStore` and `src/hooks/barnStore/`, `BarnSettings` / `BarnDatabaseSnapshot` / `BarnTask` / `BarnStore*` / `BarnHealth*`, `barnName`, and the persisted `barn_tasks` / `barn_name` / `barn_settings` / `barn_palette` keys.',
    ],
  },
  {
    id: 'IMP-228',
    title: 'Give the Evans Pedigree Export Its Own File-Name Builder',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'The owner asked for the Evans naming convention to be fixed, leaving the output verification for another day.',
    summary:
      'The Evans printable was the last document export that assembled its download name inline in `src/domain/exporters/registry.ts` — a template plus a registry-local `sanitizeFileSlug` — while the printable binder and the shareable card each export `buildBinderFileName` / `buildShareablePedigreeCardFileName` from the module that owns the document. `src/domain/syncAndExports.ts` now exports `buildEvansPedigreeFileName(subject, generations, dateSlug?)` beside its generator and on the same shape: the optional date slug makes it deterministic in tests the way `buildBinderFileName` already does, the depth is normalized before it reaches the name, and the produced name is unchanged for every existing case (`pedigree-dzy-42-3gen-2026-11-16.htm`). The slug source now matches the card builder — tattoo, then name, then animal id, then `animal` — so a subject with neither tattoo nor name keeps a stable file name instead of the literal fallback. Output correctness is still unproven: there is no real Evans sample, and the owner is testing the export separately.',
    files: [
      'src/domain/syncAndExports.ts',
      'src/domain/exporters/registry.ts',
      'src/domain/__tests__/syncAndExports.test.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/domain/exporters/registry.ts',
        requiredSubstrings: ['buildEvansPedigreeFileName'],
        forbiddenSubstrings: ['${depth}gen-${'],
        rationale:
          'An exporter that builds its own template is how the Evans name drifted from the family once already; the registry should call the document module, not re-derive the name.',
      },
      {
        filePath: 'src/domain/syncAndExports.ts',
        requiredSubstrings: ['export function buildEvansPedigreeFileName('],
        rationale:
          'The builder must live with the generator it names, so a change to the document and a change to its file name land in one file.',
      },
      {
        filePath: 'src/domain/__tests__/syncAndExports.test.ts',
        requiredSubstrings: ["buildEvansPedigreeFileName(subject, 3, '2026-11-16')"],
        rationale:
          'The date slug parameter exists so the name can be asserted without freezing the clock; an untested builder is how a template rename goes unnoticed.',
      },
    ],
    restorePlaybook: [
      'Every document generator owns its own `build<Document>FileName` helper and takes an optional date slug (`buildBinderFileName`, `buildShareablePedigreeCardFileName`, and now `buildEvansPedigreeFileName`). Add the next one the same way rather than templating it inside the exporter registry.',
      'File-name slugs follow the card builder order: tattoo, then name, then id, then a literal fallback. Keep that order so the same animal produces the same name across documents.',
      'The Evans output itself is still unverified against a real exported file; its markup assertions prove self-consistency only.',
    ],
  },
  {
    id: 'IMP-229',
    title: 'Delete the Pre-Rename Encrypted Envelope Reader',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'IMP-224 kept the pre-rename envelope tag because an older encrypted backup might exist somewhere. The owner stated that nobody has ever been in possession of an encrypted file from this app, which removes that premise.',
    summary:
      'Removes `LEGACY_ENCRYPTED_ENVELOPE_FORMAT` and the retired envelope tag it held, along with every branch that accepted it. `src/domain/encryptedExport.ts` now validates, parses and unwraps the canonical `pedigree-encrypted-v1` tag only — one call per helper instead of a `??` chain — and `src/app/pedigreeAppWiring.ts` extracts ZIP envelopes against the canonical tag alone. Every other LEGACY_* identifier stays untouched: those name IndexedDB databases, folder-handle storage keys and ledger grandfathering lists that this app really did write on this user\'s devices. This one was different — a reader for a tag that no device can have written, which is untested compatibility surface rather than data continuity. If an encrypted export ever does ship and is later renamed, the rule is the one `formatTags.ts` already follows: write the new tag, keep reading the old one, and add a fixture that proves an old file still loads.',
    files: [
      'src/domain/encryptedExport.ts',
      'src/app/pedigreeAppWiring.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/domain/encryptedExport.ts',
        requiredSubstrings: ["ENCRYPTED_ENVELOPE_FORMAT = 'pedigree-encrypted-v1'"],
        forbiddenSubstrings: ['LEGACY_ENCRYPTED_ENVELOPE_FORMAT'],
        rationale:
          'The envelope value is declared once and read once; keeping a second accepted tag here is how the deletion silently reacquires a compatibility path nobody needs.',
      },
      {
        filePath: 'src/app/pedigreeAppWiring.ts',
        requiredSubstrings: ['expectedFormat: ENCRYPTED_ENVELOPE_FORMAT'],
        forbiddenSubstrings: ['LEGACY_ENCRYPTED_ENVELOPE_FORMAT'],
        rationale:
          'The app-level ZIP extractor is the path a user actually hits when restoring an encrypted backup, so it must not carry a second tag the domain layer no longer defines.',
      },
    ],
    restorePlaybook: [
      'A legacy tag earns a reader only when some device could hold a file carrying it. This one could not: the owner confirmed no encrypted file from this app exists outside it, and the tag was never the value that shipped.',
      'The five `LEGACY_IDB_*` database constants were retired in IMP-257 once the copy path went and no install could hold the pre-rename name. What remains a legacy reader is `LEGACY_BACKUP_SINK_*` and the ledger lists: those describe storage this app wrote on real devices, and deleting them would strand a user\'s data.',
      'If encrypted exports later need a rename, follow `formatTags.ts`: writers emit the canonical tag, readers accept the pre-rename spelling, and a fixture proves an old file still restores.',
    ],
  },
  {
    id: 'IMP-230',
    title: 'Cover the Breeding Logger, Litter Ledger and Outcome Workflow',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'Breeding is the screen that decides which animals are paired, when a litter is due, what gets recorded in the herd and which chores are scheduled after a birth. Its only coverage was a smoke render, so a quick-add that logged the wrong parent, a fee that rounded to the wrong cents, an outcome save that dropped the ultrasound override, a duplicate tattoo that slipped through, or a Missed status that left weeks of chores pending would all have shipped unnoticed.',
    summary:
      'Adds breedingScreen.deep.render.test.tsx (15 renders) on typed fixtures plus a deliberately stale weaning chore. Covered: logging a selected pair with a Planned status, a paid service fee, notes and the cascade flag, then the post-save form reset; a refused save keeping the draft; quick-typing an unlisted sire with the disabled-until-named gate, the unknown-lineage notice and the hand-back to the herd picker; the no-male fallback to quick-add; the Include Archived toggle switching both parent selects to the searchable picker and selecting an archived dam; the COI completeness card and the cascade preview toggle; ledger search, status filter, the empty-filter state and Reset Ledger Filter; delete plus stale-chore recalculation; the breeding certificate preview with an editable note; the outcome modal saving birth date, live/stillborn/fostered/weaned counts, ultrasound scan result, fetal count, due-date override, fee, a 21-day milestone with the average/total mode switch, notes and two generated junior drafts; duplicate litter IDs blocked until the exact override phrase is typed, then saved; a refused outcome save that keeps the dialog open; the stale post-birth chore checkbox unchecking to false in the patch (and the Missed cleanup warning); and all three close paths (Cancel, the X and the backdrop). BreedingScreen goes 40.1% to 82.3% statements (branches 66.8%, functions 73.5%, lines 84.9%); components rise to 56.61/49.69/47.00/58.18, so component floors move to 55/48/45/57. Totals 69.39/59.73/59.64/71.10 sit above the global floors. Not walked: the pairing-matrix load-into-logger callback, the custom/42-day/56-day milestone presets and milestone removal, the ledger clear-search button and Back to Top control, the species-switch reset effect, and the earned-fee direction.',
    files: [
      'vitest.config.ts',
      'scripts/chunk-budget.json',
      'src/components/__tests__/breedingScreen.deep.render.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ['thresholds:', "'src/components/**'"],
        rationale:
          'This entry carries the current component floors; without them the breeding suite could be deleted while the gate still passed at the old, lower numbers.',
      },
      {
        filePath: 'src/components/__tests__/breedingScreen.deep.render.test.tsx',
        requiredSubstrings: [
          'allow duplicate',
          'Shift 1 uncompleted post-birth chore',
          'Input: Total Litter',
        ],
        rationale:
          'The duplicate-tattoo override, the stale-chore shift flag and the average-vs-total milestone mode are the three decisions whose silent loss would write wrong herd records or leave scheduled chores on the wrong dates.',
      },
    ],
    restorePlaybook: [
      'Select parents through the labelled selects; once Include Archived is on, both become role="combobox" inputs with aria-label `Search Dam (Doe)`, so a label query works before the toggle and a combobox query after it.',
      'Quick-add toggles are two buttons with the same name, so take getAllByRole("button", { name: /Or type new/ })[0] for the sire; a successful quick-add resets the logger back to the herd select, which is what the post-save assertion checks.',
      'The stale-chore shift checkbox only appears when the candidate birth date moves a linked AFTER_BIRTH chore; fixture a Weaning task whose title starts with "Wean " and whose dueDateIso is deliberately off the profile wean interval.',
      'A tattoo conflict is produced by typing an existing female tattoo into draft row #1; saving is blocked until the override input reads exactly "override".',
      'The save-refused message renders only inside the offspring-drafts panel, so without drafts assert the dialog stays open rather than looking for the storage text.',
      'Weight milestones are entered in the species weight unit; assert totalWeightGrams as avgWeightGrams times the live count when the row is in average mode.',
    ],
  },
  {
    id: 'IMP-231',
    title: 'Rename the Application-State Model Cluster to the Workspace Vocabulary',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'With the hook released and the CSS, tokens and print names already on the workspace vocabulary, the owner greenlit the model cluster: the types and fields every screen shares still carried the barn word.',
    summary:
      'Renames the shared state types and the field they are built around: `BarnSettings` to `WorkspaceSettings`, `BarnDatabaseSnapshot` to `WorkspaceSnapshot`, `BarnTask` / `BarnTasks` to `WorkspaceTask` / `WorkspaceTasks`, `barnName` to `workspaceName`, `barnNameOnboarded` to `workspaceNameOnboarded`, plus the local `workspaceTitle` / `workspaceSlug` / `workspacePrefix` / `workspaceSummary` / `workspaceFallback` variables and the props that carried the old field name. 186 TypeScript files move. Nothing persisted was renamed: the SQLite table `barn_tasks`, the column `barn_name`, the `barn_settings` and `barn_palette` rows and the `extra_settings_json` keys keep their spelling behind the row mappers, and every reader that can meet older data accepts the pre-rename spelling - backup JSON reads `workspaceName ?? barnName ?? warrenName` and `workspaceNameOnboarded ?? barnNameOnboarded`, the sync allowlist still admits the old field names and maps them onto the current fields when a delta lands, an OPFS archive listing reads both spellings, and the prior-use sentinel writes `barnName` beside the new name so a downgraded build still detects prior use instead of treating a wiped database as a fresh install. Writers emit the canonical name and the physical column is untouched, so a stored herd, settings row or synced calendar event is unaffected. The hook itself (`useBarnStore` and `src/hooks/barnStore/`) is the remaining slice.',
    files: [
      'src/domain/models.ts',
      'src/domain/syncAndExports.ts',
      'src/domain/syncOutbox.ts',
      'src/domain/inputSanitization.ts',
      'src/storage/sqliteRowMappers.ts',
      'src/storage/sqliteRowWriters.ts',
      'src/storage/opfsStorage.ts',
      'src/components/HomeSpeciesScreen.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/domain/models.ts',
        requiredSubstrings: ['export interface WorkspaceSettings', 'export interface WorkspaceSnapshot', 'export interface WorkspaceTask'],
        forbiddenSubstrings: ['export interface BarnSettings', 'export interface BarnDatabaseSnapshot', 'export interface BarnTask'],
        rationale:
          'These three types are the shared vocabulary every screen and storage mapper names; a stray barn type re-enters through the domain barrel and pulls the old wording back with it.',
      },
      {
        filePath: 'src/domain/syncAndExports.ts',
        requiredSubstrings: ['rawSettings.workspaceName || rawSettings.warrenName', "typeof rawSettings.workspaceNameOnboarded === 'boolean'"],
        rationale:
          'A backup written before the rename carries the old keys; without the fallback the stored name silently reverts to the default on import.',
      },
      {
        filePath: 'src/domain/syncOutbox.ts',
        requiredSubstrings: ["const fieldName = op.field_name;", 'settings as unknown as Record<string, unknown>'],
        rationale:
          'A device still on the old build sends the old field names, which must land on the current property rather than create a key the store never reads.',
      },
      {
        filePath: 'src/storage/sqliteRowMappers.ts',
        requiredSubstrings: ['String(sRow.workspace_name)', 'extraSettings.workspaceNameOnboarded'],
        rationale:
          'The physical column and the extra-settings key are data contracts; the mapper is the only place allowed to know the old spelling.',
      },
      {
        filePath: 'src/storage/opfsStorage.ts',
        requiredSubstrings: ['snapSettings?.workspaceName', 'parsed.workspaceName', 'JSON.stringify(next)'],
        rationale:
          'The archive listing reads snapshots written by earlier builds, and the prior-use sentinel is the guard against mistaking a wiped database for a fresh install, so it must work in both directions.',
      },
    ],
    restorePlaybook: [
      'Rename the TypeScript layer, never the stored one: `barn_tasks`, `barn_name`, `barn_settings`, `barn_palette` and the `extra_settings_json` keys stay exactly as they are, and the row mappers translate.',
      'Every reader that can meet pre-rename data keeps both spellings: backup JSON, the sync allowlist plus its apply mapping, the OPFS archive listing, and the prior-use sentinel.',
      'The remaining barn cluster is the hook: `useBarnStore`, `src/hooks/barnStore/` and the `BarnStore*` types. Rename them together, keep `storeContract.keys.json` byte-identical, and raise its coverage rather than lowering it.',
    ],
  },
  {
    id: 'IMP-232',
    title: 'Pages Publishes Only On A Manual Press, So No Push Can Publish',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'The owner does not want a push to the development trunk to publish the half-finished build real people are served: AI Studio can only write to `main`, so `main` is always in the middle of something.',
    summary:
      '`deploy-pages.yml` triggered on `push` to both `main` and `release`, and its `guard` job only skips when the Pages API says this repository has no site or serves Pages from a branch. That is enough today - the live product is `AskKim/Pedigree` on its own `release` branch, this repository has no Pages site (`/A3-5/` answers 404) and the run at `11a3578` ended with `guard: success`, `build: skipped`, `deploy: skipped` - but it makes every push to `main` a live publish the moment this copy has a Pages site whose source is GitHub Actions. The trigger now lists `release` alone, with `workflow_dispatch` kept for a deliberate run and `paths-ignore: old/**` unchanged; `build`, `deploy`, the guard conditions, the Bun tooling and the SEO artifact assertions are untouched. Since 2026-11-30 the push trigger is gone entirely (owner decision): this copy becomes the `release` branch, `release` is deliberately kept a version and a half behind `main` while testing, and every publish is a `workflow_dispatch` press. Nothing else about hosting changes: `build`, `deploy`, the guard conditions, the Bun tooling and the SEO artifact assertions are untouched.',
    files: ['.github/workflows/deploy-pages.yml', 'docs/WORKFLOW_DEPLOYMENT.md'],
    invariants: [
      {
        filePath: '.github/workflows/deploy-pages.yml',
        requiredSubstrings: ['workflow_dispatch', 'build_type', 'needs.guard.outputs.deploy'],
        forbiddenSubstrings: ['  push:'],
        rationale:
          'Any push trigger - `main` or `release` - turns a commit into a live publish; publishing is a manual press because this copy becomes the release branch.',
      },
    ],
    restorePlaybook: [
      'Keep publishing manual: `workflow_dispatch` only, with no `push` trigger - not `main`, not `release`.',
      'Do not remove the `guard` job or its `needs.guard.outputs.deploy` conditions: they are what keeps a repository without an Actions-served Pages site green instead of permanently red.',
      'Publishing is the `release` promotion in `docs/HOW_TO_UPDATE_RELEASE_FROM_MAIN.md` followed by a manual run; never push development work to `release` to see it live.',
    ],
  },
  {
    id: 'IMP-233',
    title: 'Rename the Application-State Model Cluster to the Workspace Vocabulary',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'With the hook released and the CSS, tokens and print names already on the workspace vocabulary, the owner greenlit the model cluster: the types and fields every screen shares still carried the barn word.',
    summary:
      'Renames the shared state types and the field they are built around: `BarnSettings` to `WorkspaceSettings`, `BarnDatabaseSnapshot` to `WorkspaceSnapshot`, `BarnTask` / `BarnTasks` to `WorkspaceTask` / `WorkspaceTasks`, `barnName` to `workspaceName`, `barnNameOnboarded` to `workspaceNameOnboarded`, plus the local `workspaceTitle` / `workspaceSlug` / `workspacePrefix` / `workspaceSummary` / `workspaceFallback` variables and the props that carried the old field name. 186 TypeScript files move. Nothing persisted was renamed: the SQLite table `barn_tasks`, the column `barn_name`, the `barn_settings` and `barn_palette` rows and the `extra_settings_json` keys keep their spelling behind the row mappers, and every reader that can meet older data accepts the pre-rename spelling - backup JSON reads `workspaceName ?? barnName ?? warrenName` and `workspaceNameOnboarded ?? barnNameOnboarded`, the sync allowlist still admits the old field names and maps them onto the current fields when a delta lands, an OPFS archive listing reads both spellings, and the prior-use sentinel writes `barnName` beside the new name so a downgraded build still detects prior use instead of treating a wiped database as a fresh install. Writers emit the canonical name and the physical column is untouched, so a stored herd, settings row or synced calendar event is unaffected. The hook itself (`useBarnStore` and `src/hooks/barnStore/`) is the remaining slice.',
    files: [
      'src/domain/models.ts',
      'src/domain/syncAndExports.ts',
      'src/domain/syncOutbox.ts',
      'src/domain/inputSanitization.ts',
      'src/storage/sqliteRowMappers.ts',
      'src/storage/sqliteRowWriters.ts',
      'src/storage/opfsStorage.ts',
      'src/components/HomeSpeciesScreen.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/domain/models.ts',
        requiredSubstrings: ['export interface WorkspaceSettings', 'export interface WorkspaceSnapshot', 'export interface WorkspaceTask'],
        forbiddenSubstrings: ['export interface BarnSettings', 'export interface BarnDatabaseSnapshot', 'export interface BarnTask'],
        rationale:
          'These three types are the shared vocabulary every screen and storage mapper names; a stray barn type re-enters through the domain barrel and pulls the old wording back with it.',
      },
      {
        filePath: 'src/domain/syncAndExports.ts',
        requiredSubstrings: ['rawSettings.workspaceName || rawSettings.warrenName', "typeof rawSettings.workspaceNameOnboarded === 'boolean'"],
        rationale:
          'A backup written before the rename carries the old keys; without the fallback the stored name silently reverts to the default on import.',
      },
      {
        filePath: 'src/domain/syncOutbox.ts',
        requiredSubstrings: ["const fieldName = op.field_name;", 'settings as unknown as Record<string, unknown>'],
        rationale:
          'A device still on the old build sends the old field names, which must land on the current property rather than create a key the store never reads.',
      },
      {
        filePath: 'src/storage/sqliteRowMappers.ts',
        requiredSubstrings: ['String(sRow.workspace_name)', 'extraSettings.workspaceNameOnboarded'],
        rationale:
          'The physical column and the extra-settings key are data contracts; the mapper is the only place allowed to know the old spelling.',
      },
      {
        filePath: 'src/storage/opfsStorage.ts',
        requiredSubstrings: ['snapSettings?.workspaceName', 'parsed.workspaceName', 'JSON.stringify(next)'],
        rationale:
          'The archive listing reads snapshots written by earlier builds, and the prior-use sentinel is the guard against mistaking a wiped database for a fresh install, so it must work in both directions.',
      },
    ],
    restorePlaybook: [
      'Rename the TypeScript layer, never the stored one: `barn_tasks`, `barn_name`, `barn_settings`, `barn_palette` and the `extra_settings_json` keys stay exactly as they are, and the row mappers translate.',
      'Every reader that can meet pre-rename data keeps both spellings: backup JSON, the sync allowlist plus its apply mapping, the OPFS archive listing, and the prior-use sentinel.',
      'The remaining barn cluster is the hook: `useBarnStore`, `src/hooks/barnStore/` and the `BarnStore*` types. Rename them together, keep `storeContract.keys.json` byte-identical, and raise its coverage rather than lowering it.',
    ],
  },
  {
    id: 'IMP-234',
    title: 'Rename the State Hook and Its Slices to the Workspace Vocabulary',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'Last slice of the rename: the hook that owns every action, its 28 slice files and the types consumers annotate with were still called the barn store, and the contract gate hard-coded the old filename.',
    summary:
      'Moves `src/hooks/useBarnStore.ts` to `src/hooks/useWorkspaceStore.ts` and the `src/hooks/barnStore/` folder to `src/hooks/workspaceStore/`, renaming `useBarnStore` to `useWorkspaceStore`, the `BarnStore` type with its `BarnStore*Facade` / `WorkspaceStoreUnfacetedKeys` / `WorkspaceStoreFacadeCoverage` companions to `WorkspaceStore*`, and the `BarnHealth*` result types to `Health*`. The two store test files move to `workspaceStoreIntegration.test.tsx` and `workspaceStoreActions.test.tsx`, and the contract gate reads the new source path and function name. `storeContract.keys.json` is untouched - same bytes, same 200 keys, so the public surface did not move even though the file did - and `docs/contracts/store-contract.md` is retitled. Every registry pin, rationale key and module-catalog path that names the hook file moves with it, and `MODULES.md` is regenerated. No persisted key changed.',
    files: [
      'src/hooks/useWorkspaceStore.ts',
      'src/hooks/workspaceStore/README.md',
      'src/hooks/__tests__/storeContract.test.ts',
      'src/hooks/__tests__/storeContract.keys.json',
      'src/hooks/__tests__/workspaceStoreIntegration.test.tsx',
      'docs/contracts/store-contract.md',
      'src/domain/improvements/registry-part-05.ts',
      'MODULES.md',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['export function useWorkspaceStore(', 'export type WorkspaceStore ='],
        forbiddenSubstrings: ['useBarnStore', 'from \'./barnStore/'],
        rationale:
          'Consumers type against the exported store shape and the folder path; a leftover old import or type name re-splits the surface the contract snapshot protects.',
      },
      {
        filePath: 'src/hooks/__tests__/storeContract.test.ts',
        requiredSubstrings: ['useWorkspaceStore.ts', 'storeContract.keys.json'],
        rationale:
          'The gate parses the hook literal by path; if the path and the snapshot drift apart the gate silently compares two empty sets and stops protecting the 200 keys.',
      },
      {
        filePath: 'src/hooks/__tests__/storeContract.keys.json',
        requiredSubstrings: ['"updateSettings"', '"activeSpeciesData"'],
        rationale:
          'The snapshot is the consumer-facing half of the contract; renaming the file must never edit this content.',
      },
    ],
    restorePlaybook: [
      'Move the hook and the whole slice folder together, then the two store test files, and point the contract gate at the new path in the same change; the snapshot content is frozen.',
      'Rename the `BarnStore*` and `BarnHealth*` types with the file so no consumer annotates with a name that no longer exists.',
      'Registry pins, rationale keys and the module catalog follow the path; run `npm run regen:ledgers` and `npx tsx scripts/list-modules.ts --write` rather than editing generated files.',
    ],
  },
  {
    id: 'IMP-235',
    title: 'One Node.js Version: `.nvmrc` Feeds Every Workflow',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'Repeated attempts to move the app to Node 26 kept finding Node 22 still in place; the owner asked what was still calling 22 and why.',
    summary:
      'Nothing had slid back: Node 22 was never removed. Twenty-five separate literals declared it - eight inline `node-version: "22"` steps in `ci.yml`, `preflight.yml`, `release.yml`, `build-android-apk.yml`, `security-audit.yml`, `reusable-doc-generators.yml`, `reusable-pwa-audit.yml`, `reusable-security-data.yml` and `reusable-smoke-test.yml`, plus ten reusable-workflow inputs defaulting to `"22"` - while `package.json` had no `engines` field and the repository had no `.nvmrc`, so no file named the intended runtime and a bump had to touch every workflow at once. That is also why CI failed while local runs passed: `@types/node` is ^26.6.11, so the code compiles against Node 26 types, but the runner installed Node 22, where `incomingFilePort.test.ts` returns `[object Blob]` instead of the expected body. The version now lives in one place: `.nvmrc` holds `26` (26.13.1 Lithium is the current LTS), `package.json` declares `engines.node: ">=26"`, every `actions/setup-node` step reads `node-version-file: .nvmrc`, and the reusable workflows take a `node-version-file` input defaulting to `.nvmrc` instead of a `node-version` string, so callers pass nothing and a future bump edits one file. Verified by running the full suite under a downloaded Node 26.13.1: 183 files, 1569 tests, and the port test that failed on the runner passes.',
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
    restorePlaybook: [
      'Declare the runtime once: `.nvmrc` plus `engines.node` in `package.json`; never add a `node-version:` literal to a workflow again.',
      'Point every `actions/setup-node` step at `node-version-file: .nvmrc`, and keep the reusable workflows taking a `node-version-file` input rather than a version string.',
      'Keep the Node major equal to the `@types/node` major, or the typecheck compiles against APIs the runner does not have.',
    ],
  },
  {
    id: 'IMP-236',
    title: 'Cover the Health Wiki Sources, Vet PDF Folder and Backup Reminder',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'The health reference library is how a breeder reaches a trusted manual, opens a vet PDF that lives outside the app, and remembers that folder is not in the barn backup. Only the wiki list and the section split were mounted, so a wiki scope toggle that hid species guides, a folder that connected without listing its PDFs, a PDF preview that leaked its object URL, or a reminder cadence that never saved would all have shipped unnoticed.',
    summary:
      'Adds healthReferencePanel.deep.render.test.tsx (18 renders) on a controllable app-layer vet-docs port, a typed platform bridge and stubbed object URLs, so no real folder or storage singleton runs. Covered: the species/all wiki scope with its press state; a guide opened through the bridge and the failed-launch alert with its dismiss; restricted-source management (blank-name error, add, remove with notices) and preferred-source management (blank error, domain-suffix add, remove); the offline banner under a false navigator.onLine; the unsupported-browser folder state with a disabled picker and its explanation; connecting a folder and listing nested PDFs; a rejected and a cancelled picker; re-authorizing a lapsed folder and a refused permission; refreshing with the 250-file cap, filtering PDFs to the empty state, and disconnecting; previewing a folder PDF, saving a copy and revoking the object URL; a missing file-handle error; picking valid, non-PDF and oversized files and previewing a cached pick; saving, clearing and re-saving the cross-browser location note; marking a backup, snoozing the banner and changing the cadence, plus the disabled state without a cadence; a failed status check; and the modal with its section filter and both close paths. HealthReferencePanel goes 30.2% to 92.1% statements (branches 78.0%, functions 89.2%, lines 94.3%); components rise to 58.33/50.64/48.38/60.02, so component floors move to 57/49/47/59. Totals 69.83/60.00/60.21/71.58 sit above the global floors. Not walked: the handler branch that blocks a restricted link, because the wiki list already filters restricted domains out before it can be clicked; preferred-source matching against a listed guide; the reminder recomputation after a snooze; and a scan failure during Refresh List.',
    files: [
      'vitest.config.ts',
      'scripts/chunk-budget.json',
      'src/components/__tests__/healthReferencePanel.deep.render.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ['thresholds:', "'src/components/**'"],
        rationale:
          'This entry carries the current component floors; without them the health reference suite could be deleted while the gate still passed at the old, lower numbers.',
      },
      {
        filePath: 'src/components/__tests__/healthReferencePanel.deep.render.test.tsx',
        requiredSubstrings: ['readVetPdfFromHandle', 'capped at 250 files', 'Open PDF File(s)'],
        rationale:
          'The PDF read path, the scan cap and the direct-file picker are the three surfaces that touch a user device outside the app database; losing their tests would leave copy and delete paths unguarded.',
      },
    ],
    restorePlaybook: [
      'Mock the app-layer port (`../../app/ports/vetDocsFolder`) with importOriginal spread so type re-exports stay intact, then override every function the panel calls with a hoisted state holder; that keeps the storage singleton and the real folder out of the test.',
      'The panel reads the port status once on mount and then subscribes; a re-render is not enough to pick up a changed status fixture, so unmount and mount again for a second permission state.',
      'Wrap the object-URL APIs with defineProperty in beforeEach; jsdom has no createObjectURL, and the preview cleanup assertion depends on a stable blob URL.',
      'Restricted sources matching a guide domain are removed from the visible wiki list before any click, so the blocked-link branch cannot be reached through the UI; do not fake it by bypassing the list filter.',
      'The Mark Backed Up Today button recomputes the reminder through the real domain evaluator and can hide the snooze banner, so click Snooze before marking backed up.',
      'Wait for the initial folder status copy before asserting anything that depends on status being non-null, such as the Clear button that only renders when a saved location note exists.',
    ],
  },
  {
    id: 'IMP-237',
    title: 'Point the Architecture Docs at the Current Type and Adapter Names',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'The rename is only finished if the documents a new contributor reads first describe the code that exists now; two of them still named types that no longer exist and one named an interface that never did.',
    summary:
      '`ARCHITECTURE.md` and `EXTRACTION_INVENTORY.md` were the last live documents carrying the old vocabulary. Both described `models.ts` with `BarnSettings`, the SQLite snapshot reader with `BarnDatabaseSnapshot` and the calendar client with `BarnTask`; they now say `WorkspaceSettings`, `WorkspaceSnapshot` and `WorkspaceTask`. Both also credited `storageAdapter.ts` with a `BarnStorageAdapter` contract, which has never existed - the exported interface is `StorageAdapter` - so that invented name is gone from both. Documentation only: no code, schema, persisted key or test changed, and the archived AI Studio exports keep their original wording because they are a record of what was written at the time.',
    files: ['ARCHITECTURE.md', 'EXTRACTION_INVENTORY.md'],
    invariants: [
      {
        filePath: 'ARCHITECTURE.md',
        requiredSubstrings: ['`models.ts`: Canonical entities (`WorkspaceSettings`', 'Defines the `StorageAdapter` contract'],
        forbiddenSubstrings: ['BarnStorageAdapter', 'BarnSettings'],
        rationale:
          'These two lines are the first description of the domain models and the storage contract a contributor reads; a stale or invented type name sends them looking for a symbol that is not in the tree.',
      },
      {
        filePath: 'EXTRACTION_INVENTORY.md',
        requiredSubstrings: ['Alpha 2 `StorageAdapter` contract', '`WorkspaceSnapshot`'],
        forbiddenSubstrings: ['BarnStorageAdapter', 'BarnDatabaseSnapshot'],
        rationale:
          'The inventory is the extraction map; a contract name that does not exist makes the extraction read as if the storage boundary were already branded.',
      },
    ],
    restorePlaybook: [
      'Describe the interface that exists: `StorageAdapter` in `src/storage/storageAdapter.ts`. Never reintroduce `BarnStorageAdapter`; it was never a symbol in this tree.',
      'Keep the live docs on the current vocabulary (`WorkspaceSettings`, `WorkspaceSnapshot`, `WorkspaceTask`); `docs/archive/aistudio-exports/` is a historical record and stays as written.',
    ],
  },
  {
    id: 'IMP-238',
    title: 'Cover the HerdBoss Photo Staging and Stop Two Animals Sharing One Photo',
    category: 'backup-safety',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'Photos are the part of an import a breeder sees immediately, and the HerdBoss staging path — manifest rows, inline `Photo` columns, folder tokens, suffix matching, deferred attachments — was the last large uncovered block in `src/domain/importers/herdBossImporter.ts`. Probing it before asserting anything turned up a real defect: when two animals referenced a filename that exists in more than one archive folder (`front.jpg` under `exports/PD1/` and under `exports/TP2/`), the resolver handed the same file to both, so the second animal had the first animal picture as its primary photo. A wrong photo on a pedigree record is worse than a missing one.',
    summary:
      'Adds `herdBossPhotoStaging.test.ts` (8 cases) and fixes the shared-photo defect. The suite pins the resolution order callers depend on — an exact path, a shortened manifest path resolved as a suffix (`1/front.jpg` resolving to `export/photos/1/front.jpg`), a folder token matching an animal with no manifest at all, and an inline multi-token `Photo` column where the first token becomes primary — and pins the honest counters for everything that could not be placed: a manifest reference with no file in the archive, an inline reference that matches nothing, an unmatched orphan image, a non-image attachment counted as deferred media with the sample list capped at six, and the warning that a companion Photos `.ZIP` is missing when only references arrived. The fix is a new `claimedByOtherAnimal` guard in `resolveImageEntry`: each stage (exact, suffix, basename) skips an image another animal already claimed, and both call sites pass the animal id. The regression case asserts the two animals end up with their own folder file and that no path is staged twice. `herdBossImporter.ts` goes 70.27% to 81.62% statements (220 to 138 uncovered), 57.65% to 67.75% branches, 66.10% to 74.19% functions, 74.62% to 86.76% lines across the full suite. Domain rises to 87.45/72.86/86.65/89.95, so its floors move in the same commit to 86/71/85/88 (was 85/70/84/87); the totals are 70.31/60.39/60.39/72.07 over 186 files and 1,607 tests. Two expectations were corrected against measured behaviour rather than the code: a lone folder-matched photo does become primary, and deferred samples list non-image attachments first because they are collected while walking the archive. The id moved twice: this slice was first written as IMP-230 and then IMP-233, but the breeding-logger and health-coverage entries reached main first each time, so it lands as the remote maximum plus one.',
    files: [
      'src/domain/importers/herdBossImporter.ts',
      'src/domain/__tests__/herdBossPhotoStaging.test.ts',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'vitest.config.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/domain/__tests__/herdBossPhotoStaging.test.ts',
        requiredSubstrings: [
          'exports/PD1/front.jpg',
          'exports/TP2/front.jpg',
          'deferredMediaSampleNames',
          'companion HerdBoss Photos .ZIP',
        ],
        rationale:
          'The two folder paths are the regression for the shared-photo defect; the deferred-sample list and the missing-archive warning are the counters that stop a lost photo from being silent.',
      },
      {
        filePath: 'src/domain/importers/herdBossImporter.ts',
        requiredSubstrings: ['claimedByOtherAnimal'],
        rationale:
          'Removing this guard silently restores one image being staged onto two animals as their primary photo, which no other test notices.',
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: [
          "'src/domain/**': { statements:",
          'thresholds: {',
        ],
        rationale:
          'The domain floors this slice raised, and the global floors it measured against, pinned once in the newest entry so a later ratchet edits one place; older entries carry shape tokens.',
      },
    ],
    restorePlaybook: [
      'Probe the importer before asserting: a lone photo becomes primary even when the folder match did not ask for it, and deferred sample names list non-image attachments before orphan images because attachments are collected during the archive walk.',
      'The resolution order is exact path, then suffix path, then basename with hint tokens. A shared basename is only safe because `claimedByOtherAnimal` excludes entries another animal took; do not remove that filter to make a match succeed, or the wrong photo returns.',
      'A `Photo` column splits on `;`, `|`, newlines and commas that precede a filename-looking token; the first token of a primary column is the one that gets `isPrimary`.',
      'The importer never parses workbooks: binary spreadsheets are refused and pointed at the universal importer, so an `.xlsx` case belongs in that importer suite, not here.',
    ],
  },
  {
    id: 'IMP-239',
    title: 'Cover HerdBoss Re-Import Merges and the Breeder Vocabulary',
    category: 'backup-safety',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'Every other HerdBoss suite imports into an empty barn. The path that actually runs for a breeder who re-exports and re-imports is the merge preview: the importer must recognise the animal already in the barn, keep its id instead of duplicating it, and show every field the two disagree about before the commit. That path, the castration and status words a breeder types, the species it infers from a file name, and the three warnings that say what an archive was missing had no tests.',
    summary:
      'Adds `herdBossMergePreview.test.ts` (7 cases). The merge case seeds a barn animal with tag PD1 and imports a row that renames it, flips its sex and moves its weight: the preview matches by tag, keeps `hb-animal-rabbit-pd1` as the only animal, and reports one conflict naming `name`, `sex` and `weightGrams` while the display strings carry both sides. The agreeing case proves a re-import of identical data produces no conflict at all. `appendDeferredImageFilenamesToNotes` is followed end to end: seven staged photos become `Original HerdBoss photo files (7): p0.jpg, … (+2 more)`, five shown and the rest counted. Then the vocabulary: `wether` and `spayed` become Male/Female with a `Recorded sex/status in HerdBoss:` note, `bull` and `heifer` become plain Male/Female, `junior`/`ref`/`dead`/`sold`/blank map to Junior/Retired/Deceased/Sold/Active, `goats.csv` names the species from the file name, and `BOVINE` resolves to the Cattle preset while `Silver Fox` keeps its typed capitalization. Finally the dead ends: a lone `.xlsx` warns about binary spreadsheets, photos with no table warn about the missing data ZIP, and an unrecognised table warns that nothing matched. `herdBossImporter.ts` goes 81.62% to 85.61% statements (108 uncovered), 67.75% to 71.57% branches, 74.19% to 79.03% functions, 86.76% to 90.67% lines; domain rises to 87.63/73.02/86.78/90.13 and the totals to 70.37/60.45/60.42/72.12 over 1,614 tests, so no floor moved this time. One fixture correction is worth keeping: an existing animal cannot store `Doe` in `sex` — that field is the canonical `BiologicalSex` — and an untyped fixture made the importer report a phantom sex conflict, so the seeded animal stores `Female` and the archive row still says `Doe`.',
    files: [
      'src/domain/__tests__/herdBossMergePreview.test.ts',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/domain/__tests__/herdBossMergePreview.test.ts',
        requiredSubstrings: [
          "'Tag / Tattoo'",
          'weightGrams',
          'Original HerdBoss photo files (7)',
          'Recorded sex/status in HerdBoss: wether',
        ],
        rationale:
          'These four strings are the merge match, the contradiction naming, the photo note and the castration note; without them a re-import can duplicate or overwrite a breeder record silently.',
      },
    ],
    restorePlaybook: [
      "An existing animal stores canonical values: `sex` is `BiologicalSex`, and a fixture that stores the raw archive word (`Doe`) makes the importer report a conflict that the real barn would never have.",
      'Conflicts come from `buildAnimalContradictions` in `conflictResolver.ts`, keyed by the importer as `{ animalId, matchedBy, existingAnimal, incomingAnimal, contradictions }`; `matchedBy` carries the column family that matched (`Tag / Tattoo` here).',
      'The photo note shows five filenames and appends `(+N more)` for the rest, in staged order; it is opt-in through `appendDeferredImageFilenamesToNotes`.',
      'The three warnings are exclusive: binary-only archives get the spreadsheet message, media without tables get the companion-ZIP message, and anything else that matched nothing gets the inspect-manifest message.',
    ],
  },
  {
    id: 'IMP-240',
    title: 'Cover the Species Schedule Editor, Milestone Rules and Breed Overrides',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'This modal is the only place a breeder can change a species gestation and weaning offsets, rename the birth/sex/offspring vocabulary, edit the master task milestone rules and add per-breed overrides. Only a mount-level smoke existed, so a blank custom species that saved the wrong clamps, a preset that overwrote an existing species name, a duplicate schedule that slipped past the check, or a breed override that silently lost its milestone offsets would all have shipped unnoticed.',
    summary:
      'Adds speciesEditorModal.deep.render.test.tsx (14 renders) exercising the real form. Covered: the blank-name rejection and a full custom create whose payload was asserted (slug id, trimmed name, fallback sex/offspring vocabulary, gestation/wean/rebreed clamps, empty maturity, comma-split breeds, prefix, weight unit, default three milestones); the duplicate-name refusal; preset prefill with the colliding-name suffix and its saved payload; the blank-mode reset; adding a milestone rule with timing, category and priority and removing it, plus the empty-label no-op; an edit round-trip that keeps the id, memo and createdAt while changing the name and rebreed offset; the Rabbit name lock; a refused save that keeps the modal open; breed-override validation (blank breed, no day offsets), add with gestation/wean/maturity, edit-and-resave that drops cleared fields, removal, and milestone day offsets with the draft-clear path; the empty-species removal gate with the backup warning, its cancel and the confirmed delete; the two blocked-removal explanations; and all three close paths (X, Cancel, Escape). SpeciesEditorModal goes 23.9% to 98.2% statements (branches 87.8%, functions 98.5%, lines 99.5%); components rise to 59.70/51.59/49.81/61.36, so component floors move to 58/50/48/60. Totals 70.74/60.73/61.02/72.48 sit above the global floors. Not walked: the fifteen-rule milestone cap, the unmatched-label fallback while loading a breed override, and the close guard that waits for an in-flight save.',
    files: [
      'vitest.config.ts',
      'scripts/chunk-budget.json',
      'src/components/__tests__/speciesEditorModal.deep.render.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ['thresholds:', "'src/components/**'"],
        rationale:
          'This entry carries the current component floors; without them the species editor suite could be deleted while the gate still passed at the old, lower numbers.',
      },
      {
        filePath: 'src/components/__tests__/speciesEditorModal.deep.render.test.tsx',
        requiredSubstrings: ['Save Breed Override', 'Remove Empty Species', 'Confirm Remove Horse'],
        rationale:
          'The breed-override save, the empty-species removal gate and the confirmed delete are the three writes that change schedules or remove a species; a renamed button should fail the suite rather than let those paths go unexercised.',
      },
    ],
    restorePlaybook: [
      'The modal’s onSave is awaited behind useAsyncSubmitLock, so assert with vi.waitFor after submit; a synchronous expectation sees zero calls even though the component is working.',
      'Drive the form with fireEvent.submit on the dialog form to bypass jsdom constraint validation when testing the blank-name rejection; the real submit button stays disabled only while saving.',
      'Maturity inputs appear twice (species default and breed override), so match the full label text rather than a /Maturity Cutoff/ prefix.',
      'A milestone label appears in the rule list, in the override offset grid and in the saved summary; use getAllByText when asserting it rendered.',
      'The confirm-removal panel and the footer both carry a Cancel button, so choose the first match when dismissing the backup warning.',
      'Even a refused save (false) leaves the dialog open; assert the dialog rather than the submit label, which reads Saving… during the post-settle cooldown.',
    ],
  },
  {
    id: 'IMP-241',
    title: 'Rename the SQLite Tables, Column and Print Preset to the Workspace Vocabulary',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'Owner decision, on the record: nothing but temporary data has ever been entered and the first real herd goes in only after alpha 3 is tagged, so the persisted names can move now, in the one window where no live record exists, instead of carrying the barn spelling forever.',
    summary:
      'Schema v10 renames the storage itself: table `barn_settings` to `workspace_settings` (with its `barn_name` column to `workspace_name`) and table `barn_tasks` to `workspace_tasks`, so the writer, reader, snapshot reader, deletes, purges and the post-import hardening fixture all speak the new names. `applySchemaMigrations` renames before the DDL runs - `CREATE TABLE IF NOT EXISTS workspace_*` would otherwise leave the legacy rows in a table nothing reads, which looks exactly like a wiped herd - guarded on the legacy table existing and the new one not, and it then moves the settings row id, so a database written by an earlier build keeps every row and a second boot issues no statement at all. The column cache is cleared after the DDL because the rename pass inspects tables that may not exist yet; a stale empty set would have re-added an existing column. On the print side `barn_palette` becomes `workspace_palette` through the union, the preset, the normalizer and the colour branch, with the "My Barn Theme" label untouched because it is a product name. Compatibility deliberately stops at files, not tables: a backup JSON written before today still restores because the parser reads `barnName` / `barnNameOnboarded`, and the mapper still accepts the old `extra_settings_json` key, but nothing reads the old table names, because after this tag the first real herd is written by the new code. The forward-only matrix now builds every pre-v10 fixture with the old table and column names and proves the rename lands with the seeded row, its id and every value intact.',
    files: [
      'src/storage/sqliteSchema.ts',
      'src/storage/webSqliteAdapter.ts',
      'src/storage/sqliteRowMappers.ts',
      'src/storage/sqliteRowWriters.ts',
      'src/storage/sqliteSnapshotReaders.ts',
      'src/storage/__tests__/schemaMigrations.test.ts',
      'src/storage/__tests__/postImportHardening.test.ts',
      'src/domain/pedigreePrintStyles.ts',
      'src/domain/models.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/storage/sqliteSchema.ts',
        requiredSubstrings: ['CREATE TABLE IF NOT EXISTS workspace_settings (', 'CREATE TABLE IF NOT EXISTS workspace_tasks (', 'workspace_name TEXT NOT NULL'],
        forbiddenSubstrings: ['CREATE TABLE IF NOT EXISTS barn_settings', 'CREATE TABLE IF NOT EXISTS barn_tasks'],
        rationale:
          'This DDL is shared with the native SQLite adapters; a legacy table name reappearing here would create an empty table beside the renamed one and silently empty a herd.',
      },
      {
        filePath: 'src/storage/webSqliteAdapter.ts',
        requiredSubstrings: ['SQLITE_SCHEMA_VERSION = 10', "renameLegacyTable('barn_settings', 'workspace_settings')", 'tableColumnsCache.clear()', "UPDATE workspace_settings SET id = 'workspace_settings'"],
        rationale:
          'The rename must run before the DDL, must be existence-guarded so a second boot is a no-op, and must invalidate the column cache or the ALTER pass re-adds a column that already exists.',
      },
      {
        filePath: 'src/storage/__tests__/schemaMigrations.test.ts',
        requiredSubstrings: ['ALTER TABLE workspace_settings RENAME TO barn_settings', 'toBe(10)'],
        rationale:
          'The matrix is the only proof that a pre-rename database survives; if the fixtures stop being built with the old names the rename path is never exercised again.',
      },
    ],
    restorePlaybook: [
      'A persisted name is a data contract even in the window before real data: rename through `applySchemaMigrations` before the DDL, guard on the old table existing and the new one not, and keep the forward-only matrix building its fixtures with the old names.',
      'Never recreate the legacy table or drop the rename step while any database written by an earlier build may still open; `CREATE TABLE IF NOT EXISTS` beside an unrenamed table is silent data loss.',
      'The file formats keep their old-key readers (`barnName`, `barnNameOnboarded`); only the tables and the settings row moved.',
    ],
  },
  {
    id: 'IMP-242',
    title: 'Cover the Workspace Store Pedigree Neighborhood Load',
    category: 'backup-safety',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      '`useWorkspaceStore` is the largest uncovered file in `src/` (1,776 statements dark) and the coverage row that owns it was reassigned here when the `/engine` and use-barn chats closed. The first slice is the pedigree neighbourhood: it decides which ancestors a breeder sees when they open a pedigree, it is the only reader of the per-session ancestor cache and of the offloaded OPFS herd archives, and a wrong depth or a missed hydration paints the wrong generation or an empty parent box on a real record.',
    summary:
      'Adds `pedigreeNeighborhood.load.test.tsx` (7 cases) against a real `useWorkspaceStore` mounted with the memory adapter, so the paths run through the hook rather than a re-implementation. Depth is pinned exactly: zero returns just the root, one returns the parents, two adds the grandparent, an unclamped 99 stops at eight generations, and a negative depth falls back to the root. Blank and repeated roots are dropped, so a duplicate id cannot double-walk the same lineage. When the adapter can answer `queryPedigreeNeighborhood`, the hook delegates to it with the cleaned roots and the clamped depth, and the adapter rows are what comes back. The two archive cases are the offloaded heritage path: a stub whose parent sits in an OPFS herd archive returns the parent and records exactly one archive read, a second walk in the same session does not read it again, and an unreadable archive leaves the stub usable instead of throwing. `useWorkspaceStore.ts` goes 30.89% to 33.57% statements (1,707 dark), 22.01% to 24.93% branches, 28.57% to 29.13% functions, 31.84% to 34.36% lines, and the hooks area rises to 50.96/40.01/47.23/51.72, so the hooks floors move in the same commit to 49/39/46/50 (was 48/37/45/49). Totals are 70.52/60.55/60.45/72.27 over 1,621 tests. Probing paid off twice: the hook startup auto-repair strips a `sireId` that points at an animal missing from the snapshot, so a fixture whose parent exists only in the archive loses the link before the loader runs and the archive test needs the parent stub present; and the store reads `snapshotRef`, not the rendered snapshot, so the first assertions on a dangling link saw an empty parent.',
    files: [
      'src/hooks/__tests__/pedigreeNeighborhood.load.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'vitest.config.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/__tests__/pedigreeNeighborhood.load.test.tsx',
        requiredSubstrings: ['queryPedigreeNeighborhood', "['E', 'F']", 'clamps the requested depth to eight'],
        rationale:
          'The adapter delegation, the offloaded-parent hydration and the depth clamp are the three ways this loader can show the wrong pedigree; removing any of them is silent.',
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ["'src/hooks/**': { statements:", "'src/engine/**': { statements:"],
        rationale:
          'Shape tokens, not numbers: this slice established that the hooks area carries its own floor, and the newest entry that raises it owns the value. Deleting the block is what this catches.',
      },
    ],
    restorePlaybook: [
      'The startup health repair (`repairBarnDataHealth`) drops a `sireId` / `damId` that points at an animal absent from the snapshot, and it writes the repaired snapshot back before the loader runs. A fixture that models an offloaded parent must include the parent stub, or the link disappears and the archive is never consulted.',
      'Inside `loadPedigreeNeighborhood` the snapshot comes from `snapshotRef`, not from the rendered `snapshot` state, so assert against what the loader returns rather than what the hook renders.',
      'Offloaded archives are read once per mounted store (`loadedPedigreeArchiveKeysRef`); the ancestor cache is a 256-entry LRU keyed by animal id. A second walk must not re-read the archive, which is what the two-call assertion pins.',
      'The OPFS mock in this suite replaces only `isOpfsSupported` and `loadOpfsHerdArchive` through `importOriginal`; keep it that way so the boot path still gets the real helpers.',
    ],
  },
  {
    id: 'IMP-243',
    title: 'Exclude the Diagnostics Ledger From the Precache and Cache It on First Use',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'Owner instruction: keep the app running lean and pre-optimised in case it is ever exposed. The ledger is a developer-monitoring surface, not a livestock feature, and a slower first open of it is accepted. This reverses IMP-088, which had chosen install size over a first-offline-open edge.',
    summary:
      'The improvement registry and its rationale module are the two largest lazily-imported chunks in the build - 685 KiB of prose for the ledger alone - and every installed device was precaching them on install even though only the developer panel reads them. `globIgnores` now excludes `**/improvement-registry-*.js` and `**/rationales-*.js` from the precache manifest, and `src/sw.ts` registers a CacheFirst route for exactly those two names in a `diagnostics-chunks` cache, so the first online open stores them and every later open works offline. Measured on the built output: precache 7,180 KiB / 143 entries to 6,421 KiB / 141 entries, a 759 KiB (10.6%) cut in what an install downloads, with the ledger still present in `dist/assets/` and still reachable. The accepted cost is the one IMP-088 recorded: a device that has never opened the developer panel cannot open it for the first time with no network at all. That is a developer surface, not a herd, an import or a restore, and the owner chose it knowingly. Nothing about the app itself changed offline: every chunk the livestock features reach is still precached.',
    files: ['vite.config.ts', 'src/sw.ts', 'scripts/chunk-budget.json', 'IMPROVEMENTS.md'],
    invariants: [
      {
        filePath: 'vite.config.ts',
        requiredSubstrings: ['globIgnores', "'**/improvement-registry-*.js'", "'**/rationales-*.js'"],
        rationale:
          'The exclusion is the saving; dropping either pattern puts ~700 KiB of ledger prose back into every install.',
      },
      {
        filePath: 'src/sw.ts',
        requiredSubstrings: ['diagnostics-chunks', 'CacheFirst'],
        rationale:
          'Without the runtime route the excluded chunks would be uncacheable, so the panel would need a network on every open rather than only the first.',
      },
    ],
    restorePlaybook: [
      'Keep the exclusion and the CacheFirst route together: one without the other means either the install weight returns or the panel loses offline access entirely.',
      'Test the panel once online, then offline, before trusting either half; a first-ever offline open is expected to fail and is the accepted trade recorded here.',
      'If the ledger must be precached again, supersede this entry rather than editing the pattern quietly, and re-measure the precache budget in the same commit.',
    ],
  },
  {
    id: 'IMP-244',
    title: 'Cover the Backup Sync Folder Connect, Reauthorize and Sync-Now Outcomes',
    category: 'backup-safety',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'The Backup Sync folder is where a copy of each expiring vault backup lands before the local one is pruned, so its four actions decide whether an off-device copy exists. Every outcome has a different message and a different consequence — connected with nothing to copy yet, re-authorized and copied, permission refused, folder never configured, or a flush that threw — and none of them had a test.',
    summary:
      'Adds `backupSyncFolderActions.test.tsx` (8 cases) against the mounted store, with the folder channel in `localSyncChannels` and the OPFS flush mocked through `importOriginal`. Connecting reports the folder name and appends the `Synced N current vault backup(s) into "<folder>/pedigree-vault-archive"` sentence only when the flush actually pushed backups; a failed connect returns null and sets an error instead of throwing at the caller. Re-authorizing splits on the permission result: granted with copies pushed names the count, granted with nothing pushed falls back to the pre-prune wording, and a refused permission says so and never calls the flush. Disconnecting keeps the stored status and says it is disconnected. Sync-now is asserted across all four flush outcomes — pushed, `permission_required`, `not_configured` and nothing to do — plus a thrown flush that resolves to `{ pushed: 0, failed: 0 }` with a `Could not sync vault backups` error rather than an exception. `useWorkspaceStore.ts` goes 33.57% to 35.56% statements (1,656 dark), 24.93% to 26.33% branches, 29.13% to 30.26% functions, 34.36% to 36.47% lines, and hooks rise to 52.24/40.87/47.88/53.09, so the hooks floors move to 51/39/46/52. Totals are 71.00/60.88/61.12/72.75 over 1,644 tests. Two wiring facts the suite pins: the three folder functions come from `localSyncChannels`, not `opfsStorage`, and the store exposes them as `connectBackupSyncFolder` / `reauthorizeBackupSyncFolder` / `disconnectBackupSyncFolder` while the internal callbacks carry the `...Action` suffix — mocking or calling the wrong module silently exercises the real OPFS channel instead.',
    files: [
      'src/hooks/__tests__/backupSyncFolderActions.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'vitest.config.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/__tests__/backupSyncFolderActions.test.tsx',
        requiredSubstrings: [
          'pedigree-vault-archive',
          'Folder permission was not granted.',
          "skippedReason: 'permission_required'",
          'Could not sync vault backups',
        ],
        rationale:
          'These are the four outcomes a breeder acts on — where backups land, a refused permission, a folder needing re-authorization and a failing flush; removing any leaves a false belief that backups were copied.',
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ["'src/hooks/**': { statements:", "'src/storage/**': { statements:"],
        rationale:
          'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.',
      },
    ],
    restorePlaybook: [
      'The folder actions live in `src/storage/localSyncChannels.ts`; only `flushOpfsBackupsToSyncFolder` comes from `opfsStorage`. Mocking the wrong module leaves the real channel running and the test passes on a no-OPFS environment for the wrong reason.',
      'The store exposes `reauthorizeBackupSyncFolder` and `disconnectBackupSyncFolder`, not the internal `...Action` names; calling a non-existent key throws a TypeError that looks like a store bug.',
      'Sync-now forks on `skippedReason`: `permission_required`, `not_configured`, otherwise "already empty or up to date"; a thrown flush is caught and returned as `{ pushed: 0, failed: 0 }`.',
    ],
  },
  {
    id: 'IMP-245',
    title: 'Cover the Developer Console Telemetry, OPFS Tools and Phrase-Gated Resets',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'The developer console is the last line of defence when storage, sync or an update misbehaves, and every button on it talks to a port a real browser can refuse or throw from. Only a mount-and-tabs smoke existed, so a canary that claimed success when it skipped, a pre-upgrade verification that marked itself verified on a null result, a reset that ignored the confirmation phrase, or a thrown reset error swallowed into silence would all have shipped unnoticed.',
    summary:
      'Adds developmentScreen.deep.render.test.tsx (13 renders) that stubs the app-layer ports at their boundary and drives every workspace. Covered: host telemetry and the quota probe verdict with its refresh; the OPFS namespace inventory including switching to an empty namespace and a directory entry; the export canary’s pass, skip and failure messages; the orphan sweep and the vault flush; the prior-use sentinel, the prune notice dismissal and both pre-upgrade backup tools (verified, manual and the unverifiable null result); the collection footprint table; the update policy switch, the release-gate check result, the apply action and the gate decision; manual offline, reachability probe, hardware re-probe and idle worker reclaim; the browser matrix; the paused freeze queue with its resume; the sync outbox reload and empty native-event state; the diagnostic trigger’s short-message rejection and a validated warn/storage event; sample seeding without arming the lab; the pre-reset JSON download with its export record; and the sync-outbox, wipe and factory resets behind their exact phrases, plus a thrown reset that leaves the phrase gate closed. DevelopmentScreen goes 44.9% to 87.1% statements (branches 75.1%, functions 80.3%, lines 88.2%); components rise to 60.96/52.35/51.27/62.71, so component floors move to 59/50/50/61. Totals 71.33/61.10/61.73/73.11 sit above the global floors. Not walked: the Tier 1 lightweight canary suffix, the offline, blocked and unavailable update-check messages, a rejected update-policy value, the sync-folder callback branch of the vault flush, and the conflict badge on the runtime tab.',
    files: [
      'vitest.config.ts',
      'scripts/chunk-budget.json',
      'src/components/__tests__/developmentScreen.deep.render.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ['thresholds:', "'src/components/**'"],
        rationale:
          'This entry carries the current component floors; without them the developer console suite could be deleted while the gate still passed at the old, lower numbers.',
      },
      {
        filePath: 'src/components/__tests__/developmentScreen.deep.render.test.tsx',
        requiredSubstrings: ['Run Export Canary Probe', 'Arm Destructive Controls', 'Record Validated Event'],
        rationale:
          'The canary, the destructive arming gate and the validated diagnostic trigger are the three controls that can misreport storage health or erase data; a renamed control should fail the suite rather than silently stop being exercised.',
      },
    ],
    restorePlaybook: [
      'The console renders every panel collapsed, so click Open All Sections once at the start of a test instead of opening a dozen headers; it also switches to the combined workspace where all four tabpanels exist.',
      'Mock the app-layer ports with importOriginal spread. Replacing getDiagnosticsPort wholesale breaks DiagnosticsAndSupportPanel, which needs getDiagnosticConfig from the real port.',
      'The OPFS namespace buttons sit beside a description paragraph that mentions the same paths, so find the button by role and text prefix rather than by text.',
      'Port mocks must be re-primed in beforeEach: clearAllMocks keeps implementations, but any mockResolvedValueOnce chain is consumed by the previous test.',
      'Async handlers are wrapped in useAsyncSubmitLock and awaited, so assert with waitFor or findBy; a synchronous check sees nothing.',
      'The destructive lab renders no phrase inputs until armed, and a failed reset deliberately keeps the typed phrase so the owner can retry.',
    ],
  },
  {
    id: 'IMP-246',
    title: 'Cover the Growth, Rate of Gain and Litter Survival Lab',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'The growth lab is the only screen that charts rate of gain across animals and reports dam and sire litter survival, and it writes the species goal curve. Nothing executed it, so a selection preset that stopped preselecting, a goal-curve save that silently dropped every point, a seasonal filter that ignored its season, or a drilldown that opened the wrong litter would all have shipped unnoticed.',
    summary:
      'Adds growthAndSurvivalLab.deep.render.test.tsx (13 renders) with a real snapshot slice. Covered: the default most-weighed selection, both chart modes with the comparative table, point inspection by focus and its clear control, candidate search and sex filtering with the archived toggle, the multi-weighed and clear presets, the missing-birth-date and no-weigh-in warnings, a preselected comparison that drops ids outside the species, goal-curve editing with add/remove/save (parsed days, trimmed label, grams) and a refused save that stays open, the overlay toggles and an editor prefilled from an existing curve, the survival KPIs and seasonal point readout, season filtering with its reset, the dam ranking drilldown with milestone badges, the no-milestones fallback and the litter outcome callback, and the empty dam and sire states. GrowthAndSurvivalLab goes 49.5% to 84.9% statements (branches 78.7%, functions 79.1%, lines 85.2%); components rise to 61.96/53.76/52.80/63.69, so component floors move to 60/52/51/62. Totals 71.58/61.50/62.37/73.36 sit above the global floors. Not walked: the eight-animal selection cap rotation, the negative-ADG zero reference line, the single-point cohort and target circle variants, and the survival table’s conception-rate fallbacks.',
    files: [
      'vitest.config.ts',
      'scripts/chunk-budget.json',
      'src/components/__tests__/growthAndSurvivalLab.deep.render.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ['thresholds:', "'src/components/**'"],
        rationale:
          'This entry carries the current component floors; without them the growth lab suite could be deleted while the gate still passed at the old, lower numbers.',
      },
      {
        filePath: 'src/components/__tests__/growthAndSurvivalLab.deep.render.test.tsx',
        requiredSubstrings: ['Save Goal Curve', 'Largest Litter Cohort', 'Log / Edit Litter Weights'],
        rationale:
          'The goal-curve write, the cohort preset and the litter-outcome handoff are the three actions here that change stored data or navigate away; a renamed control should fail the suite rather than stop being exercised.',
      },
    ],
    restorePlaybook: [
      'The lab takes an ActiveSpeciesData slice, not a snapshot. Reuse the breeding screen test’s builder shape, including the herd and photo maps and the three record counts.',
      'Default selection is data-driven: only animals with a birth date and a weigh-in or profile weight are preselected, so a fixture without care logs renders an empty chart instead of failing.',
      'In ADG mode the first point of each series has a null segment and is not drawn; inspect a later point when asserting the readout.',
      'The "No … records match this filter" line splits its interpolated species name across text nodes, so match document.body.textContent rather than a single text node.',
      'Animal names repeat in the picker, the chart and the table; use getAllByText or the labelled point buttons instead of getByText.',
      'The goal-curve save is awaited behind useAsyncSubmitLock, so assert the callback with waitFor and a typed two-argument mock.',
    ],
  },
  {
    id: 'IMP-247',
    title: 'Cover the personal barn journal timeline, editor and exports',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'The journal is where a breeder records kindlings, show prep and health notes, and it is the only screen that can rewrite an entry in place from the timeline. Nothing drove it, so a tag chip that searched the wrong text, a star click that patched the wrong record, a refused save that closed the editor and lost the note, or an export that wrote an empty file would all have shipped unnoticed.',
    summary:
      'Adds journalScreen.deep.render.test.tsx (14 renders) over three dated entries across two months. Covered: the empty journal with its first-entry call to action, the KPI row (totals, active months, pins, average rating, five-star count), full-text search with its clear control and tag-chip search, category toggles with their counts, minimum-rating, pinned-only and month filters, the no-match panel and its Reset All Filters, the month and date grouping with linked-animal drilldown, entry creation with a chosen category, star rating, pin, normalized tags and a linked animal, the empty-entry guard, a refused save that keeps the editor open, editing an existing entry with its id, the formatting toolbar and emoji palette with write/preview round-trip, quick star/pin/checklist patches from a card, delete confirm and cancel, the Markdown and CSV exports with their filenames and payloads, the printable journal book, and the hub and memo navigation. JournalScreen goes 28.1% to 89.2% statements (branches 85.7%, functions 87.8%, lines 90.1%); components rise to 63.01/54.53/54.56/64.72, so component floors move to 61/53/53/63. Totals 71.86/61.73/63.09/73.62 sit above the global floors. Not walked: the requestAnimationFrame selection restore after a toolbar format, the post-settle cooldown branch of the submit lock, the emoji insertion position beyond the palette render, and the print preview’s own modal body (covered by its own slice).',
    files: [
      'vitest.config.ts',
      'scripts/chunk-budget.json',
      'src/components/__tests__/journalScreen.deep.render.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ['thresholds: {', "'src/components/**': { statements:"],
        rationale:
          'This entry carries the current component floors; without them the journal suite could be deleted while the gate still passed at the old, lower numbers.',
      },
      {
        filePath: 'src/components/__tests__/journalScreen.deep.render.test.tsx',
        requiredSubstrings: ['Create Journal Entry', 'Reset All Filters', 'Confirm'],
        rationale:
          'Creating an entry, resetting a dead-end filter and confirming a delete are the three paths here that write or destroy stored data; a renamed control should fail the suite rather than stop being exercised.',
      },
    ],
    restorePlaybook: [
      'The screen takes an ActiveSpeciesData slice; set journalEntries on it and keep herdById populated or linked-animal chips disappear.',
      'The vi.mock factories must not capture module-scope consts (hoisting), so route the download spy through a function declaration or a mockClear in beforeEach as this suite does.',
      'jsdom blocks a required-field submit, so drive the empty-entry guard with fireEvent.submit on the dialog form rather than clicking the submit button.',
      'normalizeJournalTags keeps the first spelling it sees, so a "Coat, spring, Coat" input saves as Coat and spring.',
      'Entry titles repeat as headings and in aria-labels; scope queries with within(article) via the level-3 heading.',
      'Star, pin and checklist clicks all funnel through the keyed action lock, so await waitFor on the callback count instead of asserting synchronously.',
    ],
  },
  {
    id: 'IMP-248',
    title: 'Finish the content-word sweep: Workspace, Facility and Bench everywhere',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'The storage layer had already been renamed to workspace, but the product still read like the original rabbitry: the entry screen was Barn Bench, the settings said Barn Identity, backups announced a Barn, exports and calendar events embedded the word, and fresh databases were named My Barn. The owner confirmed the project has never carried live data, so nothing had to be preserved and the vocabulary could be settled in one pass instead of piecemeal.',
    summary:
      'Replaces every remaining barn string in src, index.html and vite.config.ts: 993 occurrences across 105 phrases in about 80 files. One vocabulary now runs through the product: Workspace is the data container and identity (My Workspace, Workspace Identity, Workspace Settings, Workspace Records, Workspace Logo, Workspace Background, Replace Current Workspace, workspace state store), Facility is a physical place (Facility section, Filter by facility section, Home Facility, General Facility feed group, ARBA & Facility Biosecurity), and Bench is the entry screen (Bench, Bench Mode, Bench Weight Check, Bench Note). Stored values moved with the words because no data exists to migrate: the default workspace name is My Workspace, the default care-log titles are Bench Weight Check and Bench Note, the journal default is Journal Entry, the task category is Maintenance,. Exports followed: the ZIP readme and support bundle say Workspace, the backup scope token is workspace, printed documents fall back to The Free Pedigree Project and Workspace, filenames use workspace-report and my-workspace, and calendar events carry Workspace: <name>, Reminder: <summary> and Source: Manual chore. Deliberately left: the read-only legacy keys barnName/barnNameOnboarded, the HerdBoss column aliases barn and barnname, and the schema-v10 migration that still renames barn_settings/barn_tasks/barn_name, because those describe file formats and a prior schema, not the product. Both boot-locked files changed, so BOOT_ENTRY_LOCK_CHECKSUMS was regenerated for src/App.tsx and index.html in this commit.',
    files: [
      'src/App.tsx',
      'index.html',
      'vite.config.ts',
      'src/app/appConfig.interface.ts',
      'src/domain/models.ts',
      'src/domain/bench.ts',
      'src/domain/journal.ts',
      'src/domain/sqliteRowMappers.ts',
      'src/domain/sqliteRowWriters.ts',
      'src/domain/backupArchive.ts',
      'src/domain/syncAndExports.ts',
      'src/domain/calendarExport.ts',
      'src/domain/pedigreePrintStyles.ts',
      'src/domain/themePalette.ts',
      'src/domain/facilityBoard.ts',
      'src/domain/sampleData.ts',
      'src/storage/webSqliteAdapter.ts',
      'src/domain/improvementRegistry.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/domain/models.ts',
        requiredSubstrings: ["workspaceName: 'My Workspace'", "'Maintenance',"],
        rationale:
          'The workspace default and the task category are persisted values; if either drifts back to the old content word a fresh database starts with vocabulary the rest of the product no longer uses.',
      },
      {
        filePath: 'src/domain/bench.ts',
        requiredSubstrings: ['Bench Weight Check', 'Bench Note'],
        rationale:
          'These two titles are written into saved care logs, so they are the strings most likely to be restored by a well-meaning copy-paste from an old branch.',
      },
      {
        filePath: 'src/domain/pedigreePrintStyles.ts',
        requiredSubstrings: ['Classic Sage', 'My Theme'],
        rationale:
          'The print presets are shown in the style picker and stamped into generated documents; a rename that misses them leaves the old word on every printed pedigree.',
      },
    ],
    restorePlaybook: [
      'Treat the three vocabulary senses separately when editing copy: Workspace is the data container, Facility is a physical place, Bench is the entry screen. A blanket replace produces sentences like "your global Workspace preferences" in places that meant a building.',
      'Do not rename the legacy backup keys barnName/barnNameOnboarded, the HerdBoss aliases barn/barnname, or the v10 migration in webSqliteAdapter: they read or rewrite older formats and schemas, and renaming them breaks restores and the migration fixture in schemaMigrations.test.ts.',
      'The backup scope token is now workspace, so any fixture that still says barn in a scope field is stale; the type is a two-value union and tsc points at every site.',
      'Filename defaults compare the workspace name against "my workspace" with a space, not a hyphen. That sentinel decides whether exports are prefixed pedigree- or with the workspace slug.',
      'Both boot-locked files changed here; regenerate BOOT_ENTRY_LOCK_CHECKSUMS for src/App.tsx and index.html in the same commit or modularLayerArchitecture.test.ts fails with the old hash.',
    ],
  },
  {
    id: 'IMP-249',
    title: 'Cover Calendar Export Delivery Modes and Google Calendar Sync Fallbacks',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'A chore sent to a calendar has three possible destinations — a downloaded .ics file, the system calendar app, or the breeder\'s Google Calendar — and the consequences of getting it wrong only surface later, at the appointment the breeder thought was booked. Every branch ends in a different sentence, and every one of them was untested.',
    summary:
      'Adds `calendarExportAndGoogleSync.test.tsx` (23 cases) against the mounted store, with the Google client mocked at module level because the store imports it dynamically, and the download/share actions mocked because jsdom can neither save a file nor open a share sheet. `exportTasksToCalendar` is pinned across its delivery modes: chores with no due date report instead of exporting, plain ICS downloads a file whose content carries only the dated chores and names the alarm only when alarms are on, Google mode queues the dated chores plus the filename hint instead of writing a file, Google mode while offline writes a `Device is offline —` file and leaves nothing queued, and external-app mode forks on the share outcome into opened / cancelled / saved-file wording. The connection actions cover a successful sign-in that lists writable calendars and clears the busy flag, a refused sign-in that reports the reason and stays disconnected, the display-name fallback when Google returns no email, disconnect clearing the account and calendars, a refresh with no session token that stops claiming a connection without listing anything, a refresh that lists into a failure and drops the connection, and the startup auth listener restoring a session only when Google mode is selected. `confirmGoogleCalendarSync` is pinned across a clean push (asserting the token, calendar id, workspace name, queued chores, normalized config and app base URL it sends), a partial push that appends the `Added 1 to Google Calendar; saved offline .ICS fallback for remaining` prefix, an empty push and a thrown push that both fall back to the offline file, an expired token that stops trusting the connection while still reporting the saved events, and a vanished session that writes the file without calling Google at all; plus the external-app fallback and the plain cancel. `useWorkspaceStore.ts` goes 35.56% to 39.33% statements (1,011 covered, 1,559 dark), 26.33% to 29.92% branches, 30.26% to 32.70% functions, 36.47% to 40.54% lines, and hooks rise to 54.68/43.09/49.29/55.74, so the hooks floors move to 53/42/48/54. Totals are 72.07/61.87/63.23/73.86 over 1,707 tests in 194 files.',
    files: [
      'src/hooks/__tests__/calendarExportAndGoogleSync.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'vitest.config.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/__tests__/calendarExportAndGoogleSync.test.tsx',
        requiredSubstrings: [
          'Device is offline —',
          'Google session unavailable —',
          'Could not reach Google Calendar —',
          'Added 1 to Google Calendar; saved offline .ICS fallback for remaining',
        ],
        rationale:
          'These four are the sentences a breeder acts on when Google is unreachable, offline, or only partly saved; losing one leaves the fallback untested and the calendar silently empty.',
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ["'src/hooks/**': { statements:", "'src/components/**': { statements:"],
        rationale:
          'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.',
      },
    ],
    restorePlaybook: [
      'Offline is produced with `setManualOfflineMode(true)` from `storageProtection` and cleared with `resetConnectivityStateForTests()`. Do not partially mock that module: the store imports a dozen boot probes from it and a partial mock turns the initial load into a hang rather than a failure.',
      'The Google client is imported dynamically inside each action, so the mock is a whole-module `vi.mock`; it must still export `initGoogleCalendarAuth`, because the startup effect calls it whenever the snapshot selects Google delivery and a missing export rejects that promise silently.',
      'The per-task fallback sentence is the shipped wording, prefix and standard sentence run together: `Added 1 to Google Calendar; saved offline .ICS fallback for remaining Downloaded 2 calendar events (.ICS) with alarm.` Assert it as it reads rather than tidying it here.',
      '`confirmGoogleCalendarSync` needs a snapshot and a queued sync; queue it by calling `exportTasksToCalendar` first, then set or clear `getGoogleCalendarAccessToken` to choose the session branches. It always clears `pendingCalendarSync` before falling back.',
    ],
  },
  {
    id: 'IMP-250',
    title: 'Reword the copy the vocabulary sweep left stiff',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'A browser walk of the renamed screens showed places where Workspace had landed on a physical thing or stacked three synonyms: the Bench called a pen row a "Workspace Row / Section", the feed form offered "General Facility", onboarding asked for a "Workspace, Rabbitry, or Farm Name", Settings labelled the active species "Active Workspace", and the Bench eyebrow read "Fast Sequential Entry", which is show-order language rather than speed.',
    summary:
      'One copy pass over the wording the rename left stiff: Bench eyebrow becomes Quick Updates and its title Bench · <species>; the Bench row filter is Row / Section, matching the dashboard field; feed targets read Whole Facility and the location example says Main Feed Bins; CRM and Economics buttons lose the Workspace qualifier; the chore toast and the journal card shorten to Chore saved and Top milestones; onboarding asks only for a Workspace Name; Settings keeps Workspace Identity for the section, calls the card Farm & Breeder Details, labels the species card Active Species (it was showing a species under a workspace label) and renames the Page Background colour; the app-wide species switcher reads Species; print preset "My Workspace Theme" becomes My Theme with its description trimmed; Daily Ops becomes Daily Operations; the feed-issue watch drops the ARBA prefix; import summary says Existing Animals Matched; the report value reads Not in This Workspace; the binder heading drops the picker reference. src/App.tsx changed, so BOOT_ENTRY_LOCK_CHECKSUMS was regenerated in the same commit.',
    files: [
      'src/App.tsx',
      'src/components/BenchScreen.tsx',
      'src/components/SpeciesDashboardScreen.tsx',
      'src/components/FeedLedgerScreen.tsx',
      'src/components/SettingsAndSyncScreen.tsx',
      'src/components/HomeSpeciesScreen.tsx',
      'src/components/JournalScreen.tsx',
      'src/components/ClientCrmScreen.tsx',
      'src/components/EconomicsLedgerScreen.tsx',
      'src/hooks/useWorkspaceStore.ts',
      'src/domain/pedigreePrintStyles.ts',
      'src/domain/models.ts',
      'src/domain/reportGenerators.ts',
      'src/domain/improvementRegistry.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/components/BenchScreen.tsx',
        requiredSubstrings: ['Quick Updates', 'Row / Section'],
        rationale:
          'The eyebrow and the filter label are the two pieces of Bench copy that named a show order and a building; a revert would quietly restore both.',
      },
      {
        filePath: 'src/components/SettingsAndSyncScreen.tsx',
        requiredSubstrings: ['Active Species', 'Farm & Breeder Details'],
        rationale:
          'The status ribbon previously labelled the active species as the active workspace, which is a wrong fact rather than a style choice.',
      },
    ],
    restorePlaybook: [
      'When a label describes a pen, row, bin or building, it is Facility or plain Row / Section, never Workspace. Workspace is the records, not the place.',
      'Do not stack synonyms: one onboarding prompt, one Workspace Name field, no "Rabbitry, or Farm" tail.',
      'The Settings status ribbon shows the active species, so its label is Active Species even though the surrounding section is Workspace Identity.',
    ],
  },
  {
    id: 'IMP-251',
    title: 'Cover the Platform Import Write and the Archived Herd Bundle Restore Paths',
    category: 'backup-safety',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'Two store paths can silently lose a breeder record set. The external-import write is the only step between a reviewed preview and the barn, and the archived herd bundle actions hold the last copy of an offloaded herd — restoring, downloading or deleting one decides whether those animals come back.',
    summary:
      'Adds two suites against the mounted store, both on the memory adapter. `platformImportApply.test.tsx` (7 cases) covers `applyPlatformImportPreview`: the write lands the animals, the litters and the care history while keeping the current barn; the receipt names every count (`HerdBoss import complete: 2 animals (3 parent links), 1 breedings, 1 logs.`); imported species are re-ordered in front of the existing ones and opened; a single detected species is opened even when nothing new arrived; several detected species leave the current one alone; the photo summary appears only with photos; and a refused `replaceSnapshot` reports `Could not import HerdBoss data: …`, rethrows for the panel, and leaves the barn untouched. `archivedHerdBundles.test.tsx` (9 cases) covers the archive actions with the OPFS archive layer mocked: restore merges animals, photos and logs, deletes the archive, clears the offloaded stub and reports `Restored N animal(s), N photo(s), and N care log(s) from OPFS /archives.`; a copy-restore keeps the archive; `restoreToActiveStatus` clears `archived` and the offload keys; an unreadable bundle leaves the stored snapshot byte-identical and says so; a corrupt bundle reports and rethrows; download uses the stored file name and reports it; a missing file says the bundle is gone; delete clears the `offloadedArchiveKey` / `offloadedAtIso` stubs and says the archive is gone; and a failed delete keeps the stub link and reports the reason. `useWorkspaceStore.ts` goes 39.33% to 42.60% statements (1,095 covered, 1,475 dark), 29.92% to 31.63% branches, 32.70% to 35.90% functions, 40.54% to 43.86% lines, and hooks rise to 56.79/44.14/51.14/57.90, so the hooks floors move to 55/43/50/56. Totals are 72.26/61.94/63.40/74.05 over 1,723 tests in 196 files. Two adapter facts the suites pin: the test memory adapter declares but does not implement its `read` / `writes` accessors, so state is compared through `loadSnapshot()`, and `applyPlatformImportPreview` writes once through `replaceSnapshot` rather than per-row saves, which is why the refusal case leaves the barn exactly as it was.',
    files: [
      'src/hooks/__tests__/platformImportApply.test.tsx',
      'src/hooks/__tests__/archivedHerdBundles.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'vitest.config.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/__tests__/platformImportApply.test.tsx',
        requiredSubstrings: [
          'import complete: 2 animals (3 parent links), 1 breedings, 1 logs.',
          'Could not import HerdBoss data: disk full',
          'applyPlatformImportPreview',
        ],
        rationale:
          'The receipt is the only record of what an import took in, and the refusal path is what proves the barn is left untouched; losing either leaves the write untested.',
      },
      {
        filePath: 'src/hooks/__tests__/archivedHerdBundles.test.tsx',
        requiredSubstrings: [
          'Archived herd bundle could not be loaded or verified.',
          'Deleted archive bundle from OPFS /archives.',
          'offloadedArchiveKey',
        ],
        rationale:
          'A restore that cannot read its bundle, a deleted archive, and the stubs that point at it are the three ways an offloaded herd is lost or resurrected; all three are pinned here.',
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ["'src/hooks/**': { statements:", "'src/storage/**': { statements:"],
        rationale:
          'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.',
      },
    ],
    restorePlaybook: [
      'The memory adapter declares `seed` / `read` / `writes` but does not implement them, so `adapter.read()` is a TypeError; compare state with `await adapter.loadSnapshot()`.',
      'applyPlatformImportPreview writes once through `replaceSnapshot`, so a spy on that method is how the refusal path is exercised without a real storage failure.',
      'The archive suite mocks only `loadOpfsHerdArchive`, `deleteOpfsHerdArchive` and `readOpfsHerdArchiveBlob`; the merge in `domain/backupVault` stays real, which is what makes the restored counts meaningful.',
      'Restore reloads a fresh base through `adapter.loadSnapshot` before merging, so a test that seeds the adapter after mount must wait for the reload or it will assert on the first base.',
    ],
  },
  {
    id: 'IMP-252',
    title: 'Cover the Photo Footprint Measurement and Cleanup Actions',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'Photos are the largest thing a barn stores, and the Recovery panel offers four actions against them: measure, drop the ones no animal owns, recompress the oversized ones, and swap full-resolution payloads for their thumbnails. Every one of them either reclaims space or quietly does nothing, and the breeder is told which.',
    summary:
      'Adds `photoMaintenanceActions.test.tsx` (7 cases) against the mounted store, with the pure logic in `domain/photoMaintenance` left real so the counts and byte totals are the ones the app would produce. Measuring the barn lists the orphan photo whose animal is gone and leaves the kept photo alone; a barn with no photos still returns a report rather than null; the orphan check with nothing to remove writes nothing, leaves the stored snapshot identical and says `Photo check finished — zero orphan attachments found.`; an orphan that exists is removed and the message reports the reclaimed bytes; re-optimising photos that already fit the preset writes nothing and says they fit cleanly; a payload that is already thin is left alone with `No full-resolution photo payloads needed compacting.`; and a genuinely full-resolution payload is replaced by its thumbnail, with the stored photo carrying the thumbnail payload afterwards and the message naming the reclaim. `useWorkspaceStore.ts` goes 42.60% to 44.74% statements (1,150 covered, 1,420 dark), 31.63% to 33.09% branches, 37.40% functions, 46.17% lines, and hooks rise to 58.17/45.04/52.01/59.40, so the hooks floors move to 57/44/51/58. Totals are 72.39/62.02/63.48/74.19 over 1,730 tests in 197 files. Fixture facts worth keeping: the footprint uses the larger of `storedBytes` and the estimated data-URL size, the oversized threshold is 450 KB or any dimension past the preset, and a payload only counts as prunable above 20 KB and more than 8 KB above its thumbnail.',
    files: [
      'src/hooks/__tests__/photoMaintenanceActions.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'vitest.config.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/__tests__/photoMaintenanceActions.test.tsx',
        requiredSubstrings: [
          'Photo check finished — zero orphan attachments found.',
          'No full-resolution photo payloads needed compacting.',
          'All animal photos already fit cleanly inside the active optimization preset.',
        ],
        rationale:
          'These three are the no-op answers a breeder sees most often; if one changes the panel would claim work it did not do, so each is pinned.',
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ["'src/hooks/**': { statements:", "'src/engine/**': { statements:"],
        rationale:
          'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.',
      },
    ],
    restorePlaybook: [
      'Photo payloads are measured from the data URL when it is present, so a fixture that sets only `storedBytes` can disagree with the report; set both when the exact byte total matters.',
      'The cleanup actions run a pre-check on the in-memory snapshot before hydrating, which is why the nothing-to-do cases touch neither the adapter nor the safety backup. Assert equality on `loadSnapshot()` rather than on a writes list, which this adapter does not implement.',
    ],
  },
  {
    id: 'IMP-253',
    title: 'Register the native file ingress the shell already implements',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'Opening a backup, an import bundle or a database with Pedigree from Files, or sharing one from another app, did nothing at all: the installed APK answered only the launcher intent. IncomingFileBridge in the shell already reads ACTION_VIEW and ACTION_SEND and emits OPEN_EXTERNAL_FILE to the page, so the whole native ingress existed and was unreachable because the manifest never declared a filter for it.',
    summary:
      'Registers the two intent filters the Kotlin already handles on the exported MainActivity: an "Open with" VIEW filter for content URIs and a share-sheet SEND filter, both limited to the payload types the import path accepts (application/json, zip and its x-zip-compressed alias, the sqlite MIME types, and octet-stream for files Android has no better name for). Nothing in the bridge or the JS port changed — handleIntent was already wired in onCreate and onNewIntent. verify:android gains a static check that both filters exist for application/json so the ingress cannot silently become unreachable again. All three filter types are now proven on the installed release build: opening pedigree-full-backup-2026-11-28-225056.json, pedigree-2026-11-28-230543.sqlite and pedigree-archive-2026-11-28-230553.zip from Files each lands on 2A’s Pre-Restore Inspector with the usual impact summary rather than a second import view, and the .zip and .sqlite report identical counts because one inspector serves both. The share-sheet POST stays in handoff-platform-device-verification.',
    files: [
      'android-wrapper/app/src/main/AndroidManifest.xml',
      'scripts/verify-android.ts',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-platform-device-verification.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'android-wrapper/app/src/main/AndroidManifest.xml',
        requiredSubstrings: [
          'android.intent.action.VIEW',
          'android.intent.action.SEND',
          'application/vnd.sqlite3',
        ],
        rationale:
          'Without these filters the exported activity only answers the launcher, so IncomingFileBridge never runs no matter what the user taps in Files or the share sheet.',
      },
      {
        filePath: 'scripts/verify-android.ts',
        requiredSubstrings: ['Shell advertises the file ingress it implements'],
        rationale:
          'The static check is the thing that would have caught the missing filters; dropping it re-opens the same silent gap.',
      },
    ],
    restorePlaybook: [
      'The manifest filters restrict by mimeType only; Android may report a .sqlite as application/octet-stream, which is why that type is listed explicitly.',
      'ACTION_VIEW filters are scoped to the content scheme: IncomingFileBridge rejects file:// URIs on purpose and records INCOMING_FILE_SCHEME_REJECTED.',
      'Payloads over 4 MiB still arrive, but as metadata only (MAX_PAYLOAD_BYTES); the page decides whether to ask for the file again.',
      'The activity stays singleTop, so a second share lands in onNewIntent rather than recreating the WebView.',
      'All three file types are proven on hardware; the share-sheet POST path is the one ingress still unexercised.',
    ],
  },
  {
    id: 'IMP-254',
    title: 'Cover Chore Completion, Rescheduling and Care-Log Writes',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'The daily loop is ticking chores off, moving them to another day and writing care history. A care entry that carries a weight or a leg updates the animal in the same write, so a half-finished save would leave the chore list, the log and the animal disagreeing.',
    summary:
      'Adds `taskAndCareLogWrites.test.tsx` (10 cases) against the mounted store on the memory adapter, with the outbox on fake IndexedDB. Completion ticks a chore off and bumps its revision, unticks a completed one, and on a refused write returns false, reports `Could not update task completion: …` and leaves the chore untouched. Rescheduling trims the dates it is given, clears a blank start date while keeping the previous due date, bumps the revision and refuses to lose the old due date when the caller sends an empty one; deleting a chore removes only that row. Care-log writes cover a weight check that carries a leg: the log is stored and the animal picks up the new weight and an extra leg in the same mutation, the message is `Weight Check logged.`; an entry for an animal that is no longer in the barn still stores the log and touches no animal; a refused write returns false, keeps the log out of the snapshot and reports it; and deleting a care log leaves the animal weight alone. `useWorkspaceStore.ts` goes 44.74% to 45.60% statements (1,172 covered, 1,398 dark), 33.45% branches, 38.72% functions, 47.10% lines, and hooks rise to 58.72/45.30/52.77/60.01, so the hooks floors move to 57/44/51/59. Totals are 72.45/62.04/63.56/74.26 over 1,740 tests in 198 files. Two findings worth keeping: the memory adapter routes `save*` through a Proxy, so `vi.spyOn(adapter, \'saveTask\')` throws because the property is not on the object — assign a throwing function and restore it instead; and a thrown error whose message contains "quota" is classified as a full device, so the failure fixture must use an unrelated message to reach the generic branch.',
    files: [
      'src/hooks/__tests__/taskAndCareLogWrites.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'vitest.config.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/__tests__/taskAndCareLogWrites.test.tsx',
        requiredSubstrings: [
          'Could not update task completion: write failed',
          'Weight Check logged.',
          'Could not save Weight Check entry: write failed',
        ],
        rationale:
          'The two failure messages are what a breeder sees when a save is refused, and the receipt is what confirms the log landed; losing any of them would leave the refusal path untested.',
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ["'src/hooks/**': { statements:", "'src/storage/**': { statements:"],
        rationale:
          'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.',
      },
    ],
    restorePlaybook: [
      'The memory adapter proxies unknown methods, so methods it does not define (including `saveTask` and `saveCareLog`) are not own properties and `vi.spyOn` refuses them; assign a throwing function and put the original back afterwards.',
      'Failure messages run through quota and memory classification: an error whose text mentions quota becomes the full-device message, so use an unrelated message when the test is about the generic branch.',
      'A care log with a weight or a leg writes the animal in the same mutation; assert both records, because a check that only reads the log would pass on a half-completed save.',
    ],
  },
  {
    id: 'IMP-255',
    title: 'Cover Delta Operation Merge and the Wiped-Recovery Actions',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'Delta sync is how another device reaches this barn, and the wiped-recovery panel is what a breeder sees when the database came back empty. Applying a delta twice must not double-apply it, and starting fresh has to say plainly what it rebuilt instead of leaving a half-reset barn.',
    summary:
      'Adds `deltaMergeAndWipeRecovery.test.tsx` (7 cases) against the mounted store, with `mergeDeltaOperations` and the outbox left real. A remote field edit is applied to the task and reported as `Merged 1 field operation(s) cleanly with zero collisions.`; re-importing the same payload reports that no new operations needed applying and leaves the title alone; an empty payload writes nothing and says the same; and a refused snapshot write reports `Could not apply delta sync operations: …`, rethrows so the sync caller can retry and leaves the task untouched. The wiped-recovery actions are covered for the rebuild path — a clean database seeded with two sample animals, route back to home, the default species opened and `Initialized fresh starter herds (2 sample animals).` — for a failed rebuild that reports `Could not start fresh starter herds: …` and keeps the current barn, and for `restoreLatestOpfsOnWipedRecovery` with no backup at all. `useWorkspaceStore.ts` goes 45.60% to 46.69% statements (1,200 covered, 1,370 dark), 33.94% branches, 39.47% functions, 48.27% lines, and hooks rise to 59.43/45.60/53.21/60.77, so the hooks floors move to 58/44/52/59. Totals are 72.50/62.05/63.59/74.31 over 1,747 tests in 199 files. One behaviour worth knowing: an operation whose timestamp falls outside the outbox retention window is still applied to the snapshot but dropped from the outbox immediately, so re-importing that same payload applies it a second time and reports it as merged — the idempotency case only holds for operations the outbox keeps, which is why the fixture stamps the operation with the current time.',
    files: [
      'src/hooks/__tests__/deltaMergeAndWipeRecovery.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'vitest.config.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/__tests__/deltaMergeAndWipeRecovery.test.tsx',
        requiredSubstrings: [
          'Merged 1 field operation(s) cleanly with zero collisions.',
          'Delta sync checked — no new remote operations needed applying.',
          'No OPFS vault backup found to restore.',
        ],
        rationale:
          'The merge receipts and the empty-sync answer are what tells a breeder whether their other device reached this barn; losing them leaves delta sync untested in both directions.',
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ["'src/hooks/**': { statements:", "'src/engine/**': { statements:"],
        rationale:
          'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.',
      },
    ],
    restorePlaybook: [
      'Outbox retention drops operations older than its window before they are persisted, so an idempotency test must stamp its operation with the current time; a fixed 2026-01 timestamp makes the second import look new.',
      'The wiped-recovery rebuild only clears the barn when the adapter implements `rebuildCleanDatabase`; the memory adapter does not, so its `initialize` fallback returns the same data and the test stubs the rebuild explicitly.',
      'Restore-with-no-backup is answered from the OPFS listing, which is the only part of that action mocked here; the restore itself lives in `useOpfsVaultActions` and is not exercised by this suite.',
    ],
  },
  {
    id: 'IMP-256',
    title: 'Cover Species Removal and Animal Migration',
    category: 'species-ux',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'Removing a species profile or moving animals between species rewrites which profile every animal belongs to. The dangerous cases — a species that still holds records, the last species left — have to be refused before anything is written, and the breeder has to be moved off a screen whose species just disappeared.',
    summary:
      'Adds `speciesAdminWrites.test.tsx` (7 cases) against the mounted store on the memory adapter. Removal refuses a species that still owns records and names the count (`Only empty species can be fully removed (Goat still has 1 record).`), refuses to take the last profile, removes an empty species while switching the active species and route back home with `Rabbit removed from configured species.`, and reports a refused delete without dropping the profile. Migration moves only the chosen animals — the third animal stays — reports `Moved 2 animals to Sheep.`, returns null and writes nothing when asked to move no animals outside a whole-species migration, and on a refused snapshot write returns null, reports `Could not migrate stock to Sheep: …` and leaves every animal where it was. `useWorkspaceStore.ts` goes 46.69% to 48.83% statements (1,255 covered, 1,315 dark), 35.76% branches, 41.16% functions, 50.42% lines, and hooks rise to 60.81/46.73/54.19/62.17, so the hooks floors move to 59/45/53/61. Totals are 72.62/62.12/63.69/74.43 over 1,754 tests in 200 files. The store half of this slice is the guard order and the follow-up: the record count is checked before the last-profile rule, a permitted removal takes a safety snapshot and clears a pinned landing species, and migration takes the same snapshot before delegating the rewrite to `domain/speciesMigration`.',
    files: [
      'src/hooks/__tests__/speciesAdminWrites.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'vitest.config.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/__tests__/speciesAdminWrites.test.tsx',
        requiredSubstrings: [
          'Only empty species can be fully removed (Goat still has 1 record).',
          'At least one species must remain in your workspace.',
          'Moved 2 animals to Sheep.',
        ],
        rationale:
          'The two refusals are what protects a barn from losing a species with records and from losing its last species; the migration receipt is the only confirmation that the right animals moved.',
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ["'src/hooks/**': { statements: ", "'src/engine/**': { statements: "],
        rationale:
          'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.',
      },
    ],
    restorePlaybook: [
      'The record-count refusal runs before the last-profile rule, so a single-species barn with animals is told about the records, not the count of profiles; assert the order if either message is ever reworded.',
      'Removal only moves the active species and route when the removed profile was the one open; a test that removes a different species should assert those stay untouched.',
      'Migration returns null rather than throwing on a refused write, so the caller keeps its dialog; assert both the null and the untouched animals.',
    ],
  },
  {
    id: 'IMP-257',
    title: 'Retire the Pre-Rename Brand Spellings',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'The project used to carry an older brand name. A partial rename had already moved the display name and most internal ids onto the content-neutral `pedigree` token, but the storage databases, format tags, vault tag, OCR boilerplate list and two fixtures still carried that brand in their stored ids and file headers. The owner confirmed the app has never been public and testers know not to rely on data while the database is still moving, so the old spellings are retired outright rather than kept as compatibility readers.',
    summary:
      'Deletes the five pre-rename IndexedDB constants (`*_local_db`, `_sync_v1`, `_rolling_backups`, `_diagnostics_v1`, `_ideas_v1`) and the `resolveMigratedIndexedDbName` hop each module opened them through, so `sqliteIdbPersistence`, `localSyncChannels`, `storageProtection`, `crashLogger` and `capturedIdeasStore` each open their canonical `pedigree_*` database directly. `domain/formatTags` drops `LEGACY_FORMAT_TAG_PREFIX` and `legacyFormatTag` and matches the canonical tag only, `pedigreeAppWiring` restores vaults against `pedigree-vault-v1` alone, the OCR boilerplate list loses the retired header alternative, and the legacy v4/v5 backup fixtures carry canonical tags. The generic `resolveMigratedIndexedDbName` helper and its own test are deleted with the legacy names; boot-locked files are untouched. Rebaselines `scripts/chunk-budget.json` and groups the engine cross-tab lock with the `storage-sync` chunk in `vite.config.ts` in the same change: dropping the migration imports split that module out and rebuilt a crossTabSync ↔ offThreadWorkerClient ↔ storage-sqlite ↔ storage-sync cycle, and the registry entry adds 5 KiB to the largest chunk (740 → 745 KiB). The static-edge count and all 25 frozen cycles are unchanged; boot stays at 31 chunks and falls from 1190 to 1185 KiB.',
    files: [
      'src/domain/formatTags.ts',
      'src/app/pedigreeAppWiring.ts',
      'src/domain/p2pSyncProtocol.ts',
      'src/domain/importers/pedigreeOcrParser.ts',
      'src/domain/__tests__/backupVault.test.ts',
      'src/storage/sqliteIdbPersistence.ts',
      'src/storage/localSyncChannels.ts',
      'src/storage/storageProtection.ts',
      'src/storage/crashLogger.ts',
      'src/storage/capturedIdeasStore.ts',
      'src/domain/README.md',
      'src/domain/improvements/registry-part-05.ts',
      'vite.config.ts',
      'scripts/chunk-budget.json',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/storage/sqliteIdbPersistence.ts',
        requiredSubstrings: ["IDB_DB_NAME = 'pedigree_local_db'"],
        forbiddenSubstrings: ['LEGACY_IDB_DB_NAME'],
        rationale:
          'The main database opens under its canonical name only; a legacy constant or a copy-from hop here is what would reopen the old spelling.',
      },
      {
        filePath: 'src/storage/capturedIdeasStore.ts',
        requiredSubstrings: ["IDEAS_IDB_NAME = 'pedigree_ideas_v1'"],
        forbiddenSubstrings: ['LEGACY_IDEAS_IDB_NAME'],
        rationale:
          'Captured ideas are the one store a user writes without noticing; the old database name coming back would send new writes to a name the app no longer reads.',
      },
      {
        filePath: 'src/domain/formatTags.ts',
        requiredSubstrings: ["FORMAT_TAG_PREFIX = 'pedigree-'"],
        forbiddenSubstrings: ['LEGACY_FORMAT_TAG_PREFIX'],
        rationale:
          'One canonical prefix and one matcher is what keeps every writer and reader of backups, vaults, cohorts and canaries on the same tag.',
      },
      {
        filePath: 'src/app/pedigreeAppWiring.ts',
        requiredSubstrings: ["PEDIGREE_VAULT_FORMAT_TAG = 'pedigree-vault-v1'"],
        rationale:
          'The portable vault is the widest restore path; accepting the retired tag again would re-introduce the compatibility branch this change removed.',
      },
    ],
    restorePlaybook: [
      'Each store opens its canonical database name directly; do not reintroduce a LEGACY_*_IDB_NAME constant or a resolveMigratedIndexedDbName call unless a release with real user data actually shipped under an older name.',
      'formatTagMatches is a strict equality check on purpose: a new tag needs a writer change and a reader change in the same commit, and no tag may be silently widened again.',
      'The generic resolveMigratedIndexedDbName helper and src/storage/__tests__/indexedDbMigration.test.ts are deleted with the legacy names: nothing imported them once the copy path went, and dead code is not a foundation for the next rename.',
    ],
  },
  {
    id: 'IMP-258',
    title: 'Gate the Retired Pre-Rename Brand Spelling',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'IMP-257 removed the last of the old two-token brand from storage keys, format tags, the vault tag, OCR and sync, but nothing stopped a later edit from typing the old name back in. The owner asked for a permanent CI gate over tracked source, config and the registry, with `docs/archive/` and the forbiddenSubstrings declarations allowed.',
    summary:
      'Adds `scripts/verify-naming.ts` as `npm run verify:naming`, inside `npm run verify` and as its own step in `ci.yml`. It lists tracked files with `git ls-files`, skips binaries and `docs/archive/`, and fails on the retired spelling unless the line is a forbiddenSubstrings declaration (the guard that must hold the literal names) or the line is a declaration of a forbidden value inside the improvements registry, or it carries the explicit `naming-gate: allow` marker. The generated ledger inherits the rule because it renders the same declarations, and the rule itself lives in `src/domain/namingPolicy.ts` under unit test so it cannot be widened by accident.',
    files: [
      'scripts/verify-naming.ts',
      'package.json',
      '.github/workflows/ci.yml',
      'scripts/README.md',
    ],
    invariants: [
      {
        filePath: 'src/domain/namingPolicy.ts',
        requiredSubstrings: ['RETIRED_BRAND_PATTERN', 'ALLOW_MARKER', 'docs/archive/'],
        rationale:
          'The rule has to exist with its archive exemption and marker intact; deleting or hollowing it out would let the retired spelling return unnoticed.',
      },
      {
        filePath: 'package.json',
        requiredSubstrings: ['"verify:naming": "tsx scripts/verify-naming.ts"'],
        rationale:
          'A gate nobody runs protects nothing: the npm script is what puts it inside `npm run verify` and the CI chain.',
      },
    ],
    restorePlaybook: [
      'Do not widen the allowlist to silence a hit: a real database name, tag, host or fixture belongs on the canonical `pedigree` token, and prose that genuinely needs the phrase takes the `naming-gate: allow` marker, which shows up in review.',
      'The gate reads tracked files only, so an untracked draft is invisible to it; add the file to git to have CI check it.',
    ],
  },
  {
    id: 'IMP-260',
    title: 'Finish the Pre-Rename Cleanup and Strip It From Every Artifact',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'The owner confirmed there is no pre-existing database, print or export anywhere, so nothing needs backward compatibility. That removed the last justification for the compatibility readers left in the tree and for the retired spelling still riding along in committed artifacts and in the shipped improvement registry.',
    summary:
      'Deletes the remaining compatibility readers: the two `LEGACY_BACKUP_SINK_*` fallbacks in `localSyncChannels` and the accepted pre-rename tag in `resilientStorageAdapter`, with the tests that pinned the old behaviour inverted to prove rejection. Removes the two committed export ZIPs under `export/` (7.3 MB of build artifacts). Moves the naming rule into `src/domain/namingPolicy.ts` so it is unit-tested, and the gate now allows only three exemptions: `docs/archive/`, a `forbiddenSubstrings` declaration inside the improvements registry, and an explicit `naming-gate: allow` marker — the Markdown-and-prose citation allowance is gone. The registry stops carrying either kind of copy: its old-brand history reads as what the names were rather than retyping them, and the per-entry guard lists keep only the LEGACY_* constants, since the tree-wide gate is the stronger guard. Adds `verify:naming` to the release and Android APK workflows, and records the no-installs premise as ADR 0003.',
    files: [
      'src/domain/namingPolicy.ts',
      'src/domain/__tests__/namingPolicy.test.ts',
      'scripts/verify-naming.ts',
      'src/storage/localSyncChannels.ts',
      'src/engine/storage/resilientStorageAdapter.ts',
      'docs/decisions/0003-retire-pre-rename-storage-names.md',
      'CHANGELOG.md',
    ],
    invariants: [
      {
        filePath: 'src/storage/localSyncChannels.ts',
        requiredSubstrings: ["BACKUP_SYNC_HANDLE_KEY = 'backup_sync_folder'"],
        forbiddenSubstrings: ['backup_sink_folder'],
        rationale:
          'One folder-handle key and one meta key: a fallback reader for a build that never shipped is dead compatibility surface.',
      },
      {
        filePath: 'src/engine/storage/resilientStorageAdapter.ts',
        requiredSubstrings: ["PORTABLE_STORAGE_BUNDLE_FORMAT = 'engine-storage-bundle'"],
        forbiddenSubstrings: ['core-storage-bundle'],
        rationale:
          'The portable bundle is written and read under one tag; accepting the pre-rename tag would restore data this app never produced.',
      },
      {
        filePath: 'src/domain/namingPolicy.ts',
        requiredSubstrings: ['ALLOW_MARKER', 'ARCHIVE_DIR'],
        rationale:
          'The three exemptions live in one tested module; losing the marker or the archive path would either block history or widen the gate.',
      },
    ],
    restorePlaybook: [
      'Do not reintroduce a compatibility reader without a shipped release that actually wrote the old value; the premise is recorded in `docs/decisions/0003-retire-pre-rename-storage-names.md`.',
      'An exemption for a line of prose is the `naming-gate: allow` marker, never a new rule branch: the marker shows up in review and in `git grep`.',
    ],
  },
  {
    id: 'IMP-259',
    title: 'Cover the Diagnostics Repairs and Species Cleanup Writes',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'The repair, reconnect and cache-purge buttons are what a breeder presses when the database looks wrong, and the sample-herd and wipe buttons are what they press when the data is wrong. Each one runs unattended against their only copy of the records, so every receipt has to say what was fixed, rebuilt or deleted instead of leaving them to guess.',
    summary:
      'Adds `diagnosticsAndCleanupWrites.test.tsx` (18 cases) against the mounted store on the memory adapter. Health repair answers a clean scan without writing, then repairs a damaged snapshot seeded after boot — a negative weight and a missing sire ID — through a safety snapshot, reporting two fixes and reloading the repaired animals; a refused write reports `Could not repair database health: …` and rethrows so the caller sees it. Connection reset is covered through the `initialize` fallback and the adapter reset hook, plus a failed reset that reports without throwing. The cache purge runs with no backup and keeps the herd, with a mocked recovery ZIP that downloads `pedigree-recovery-backup-….zip` and rebuilds a clean database, and with a failed ZIP build that still purges and reports no retained backup. Species writes cover a predefined seed, a failed seed, an empty testing delete, deleting a seeded herd while clearing a selection it removed, a failed delete, clearing every record while keeping the species, restoring factory defaults across every preset with the route back home, and a failed factory reset with the barn intact. `useWorkspaceStore.ts` now measures 53.85% statements (1,384 covered, 1,186 dark), 38.56% branches, 44.17% functions and 55.84% lines, up from 48.83/35.76/41.16/50.42 on the pre-rebase base, and hooks rise to 64.05/48.46/55.93/65.69, so the hooks floors move to 63/47/55/64. Totals are 72.87/62.21/63.82/74.70 over 1,773 tests in 201 files. The upstream storage refactor landed mid-slice and moved the surrounding lines, so these are the post-rebase measurements. Two behaviours worth knowing: the health check is destructive only through `repairWorkspaceDataHealth`, so the fixture has to be damaged *after* boot or the deferred startup auto-repair consumes it, and `buildSampleDataForSpecies` synthesises a herd for any species name, so the store\'s “No predefined testing dataset” guard never runs.',
    files: [
      'src/hooks/__tests__/diagnosticsAndCleanupWrites.test.tsx',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'vitest.config.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/__tests__/diagnosticsAndCleanupWrites.test.tsx',
        requiredSubstrings: [
          'Database health repair complete (2 fix(es) applied safely with zero data loss).',
          'Purged 0 browser cache(s) & 0 service worker(s) and reset DB connection (1 animals intact).',
          'Could not restore factory defaults: disk full',
        ],
        rationale:
          'The repair receipt is the only confirmation that fixes were applied without data loss, the purge receipt is the only statement of what survived a cache wipe, and the failed-reset message is what proves a refused factory reset leaves the barn intact.',
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ["'src/hooks/**': { statements: ", "'src/engine/**': { statements: "],
        rationale:
          'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.',
      },
    ],
    restorePlaybook: [
      'The memory adapter\'s `seed`/`read`/`writes` helpers are declared on its interface but never implemented by the proxy it returns; seed through `replaceSnapshot` and read the rendered snapshot after `act`, or the test dies on `is not a function`.',
      'Damage the health fixture after boot: the deferred startup auto-repair already fixes repairable issues, so the test seeds a damaged snapshot into the adapter and pulls it in with `resetDatabaseConnection` before calling the repair.',
      'The pre-recovery ZIP builder needs OPFS and a Worker, so it is mocked; the download is mocked too, and the failed-build test asserts the purge still ran without a retained backup.',
    ],
  },
  {
    id: 'IMP-261',
    title: 'Chunk Budgets Get Measured Headroom for the Registry',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      '`verify:chunks` passed only because every budget sat exactly on its measured value: largest chunk 676 KiB against a 676 cap, precache 7,171 KiB against 7,171, boot 31 chunks / 1,189 KiB against the same. Appending one ordinary improvement-registry entry — ~1.6 KB, the normal way work is logged — pushed `improvement-registry` to 679 KiB and precache to 7,174 KiB and failed the gate, so logging work and passing the gate were in direct conflict.',
    summary:
      'Raises `largestChunkKiB` 676 → 688 (+12 KiB) and `precacheKiB` 7,171 → 7,190 (+19 KiB) in `scripts/chunk-budget.json`, leaving `chunkCount`, `staticEdges` and the boot ceilings (31 chunks / 1,189 KiB) untouched: boot weight is what every cold start pays, while the registry and its rationale prose are lazily-loaded diagnostics chunks. The headroom is sized for about eight entries at the observed ~1.5 KiB each, and the 95% warn threshold in `verify-chunk-graph.ts` still fires if the raise is left far behind, so the next widening is visible. `npm run build && npm run verify:chunks` passes at 676/688 KiB and 7,171/7,190 KiB with the boot allowlist unmodified, which keeps the rejected Q1 shortcut (engine `textFormats` import pulling `binaryEncoding` into boot) rejected.',
    files: [
      'scripts/chunk-budget.json',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'docs/code-spaghetti-audit.md',
    ],
    invariants: [
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: [
          '"chunkCount"',
          '"staticEdges"',
          '"largestChunkKiB"',
          '"precacheKiB"',
          '"maxChunks"',
          '"maxKiB"',
          '"dataChunkKiB"',
        ],
        rationale:
          'The boot ceilings must not move with the data allowance: a raise there would let a shared-sanitizer import pull `fflate` into the boot path silently, which is exactly the regression the Q1 attempt hit.',
      },
    ],
    restorePlaybook: [
      'Only `largestChunkKiB` and `precacheKiB` were widened; `chunkCount`, `staticEdges` and the boot allowlist are unchanged. Re-measure with `npm run build && npm run verify:chunks -- --write-budget` only after reading the diff, and never let a boot chunk appear without an explicit decision.',
      'Ledger prose grows the data budget (`dataChunkKiB`), never `largestChunkKiB` or `precacheKiB` — those two now measure code only (IMP-273).',
      'If the registry data chunk grows past its allowance, prefer keeping ledger prose lean over widening; the 95% warning in `verify-chunk-graph.ts` is the reminder that a budget has drifted from what the build actually needs.',
    ],
  },
  {
    id: 'IMP-275',
    title: 'Emit Each Registry Part as Its Own Lazy Data Chunk',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'The data-chunk split stopped ledger prose from moving the code budgets, but the whole ledger still arrived in one chunk when diagnostics opened. The parts should load as their own chunks so no single file carries every entry and the data allowance is spread over files that can grow independently.',
    summary:
      'Gives each `registry-part-0N` module its own lazily loaded chunk (`improvement-registry-part-01` … `-05`) while the facade, its types and `ledgerContract` stay together in the small `improvement-registry` chunk that imports them. Every part imports only the erased `ImprovementEntry` type, so the split introduces no runtime cycle; the earlier failure came from splitting the facade itself, which still stays whole. All chunk names keep the `improvement-registry` prefix the budget data-chunk list and the PWA ignore pattern already match, so the code budgets and the precache set are unchanged. Verified against the built module graph in a browser: importing the facade chunk initializes all five parts into one array of unique entries running from IMP-001 to the newest recorded entry.',
    files: ['vite.config.ts', 'scripts/chunk-budget.json'],
    invariants: [
      {
        filePath: 'vite.config.ts',
        requiredSubstrings: ["'improvement-registry-part-01'", "'improvement-registry-part-05'"],
        rationale:
          'Without the per-part rules the parts collapse back into one chunk, which puts the whole ledger on a single file again.',
      },
    ],
    restorePlaybook: [
      'A sixth part needs a matching chunk rule with the same priority and the `improvement-registry-part-06` name, so the data-chunk prefix and precache ignore still cover it.',
      'Never move the facade or `ledgerContract` into a part chunk: that was the split that failed chunk init before.',
    ],
  },
  {
    id: 'IMP-262',
    title: 'Clip Long Prose in the Two Generated Ledgers',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      '`IMPROVEMENTS.md` reached 605 KiB of rendered prose for 238 entries and `PROMPT_CHANGES.md` 24 KiB for 21, most of it multi-sentence motivation and rationale repeated on every entry, which makes the log unreadable on the device it is read on and keeps the lazily-loaded registry chunk against its budget.',
    summary:
      'Adds `LEDGER_PROSE_LIMITS` and `clipLedgerProse` to `ledgerContract.ts`: the motivation fields (`Why:` / `User Goal:`, 240 chars), the legacy `Summary:` (320) and every invariant rationale (180) are clipped at a sentence boundary, while checks and recovery steps are emitted whole — paths, required identifiers and numbered playbook steps are never cut. The registries and both recovery JSON exports keep the full text, and the generated header now says so. `IMPROVEMENTS.md` drops 619,456 → 560,629 bytes (−58,827, −9.5%) and `PROMPT_CHANGES.md` 24,005 → 21,753 (−2,252, −9.4%); a measured 400-character cap on playbook steps would have saved nothing, so they are unchanged.',
    files: [
      'src/domain/ledgerContract.ts',
      'src/domain/improvementRegistry.ts',
      'src/domain/promptRegistry.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'PROMPT_CHANGES.md',
    ],
    invariants: [
      {
        filePath: 'src/domain/ledgerContract.ts',
        requiredSubstrings: ['LEDGER_PROSE_LIMITS', 'export function clipLedgerProse'],
        rationale:
          'Both ledgers must clip through one helper; a second copy of the sentence-boundary rule is how the two generated logs drift apart again.',
      },
    ],
    restorePlaybook: [
      'Clip only motivation prose: the invariant checks and the numbered playbook steps are the recovery value of the ledger, and the header line states where the whole text still lives.',
      'Re-measure rather than guess before changing a limit: a 400-character playbook cap was simulated and saved nothing, because the steps were already under it.',
    ],
  },
  {
    id: 'IMP-263',
    title: 'Route Feed-Ledger CSV Escaping Through a Dependency-Free Cell Codec',
    category: 'backup-safety',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'The feed-inventory CSV export defined its own RFC-4180 escaper, so a supplier name, lot note or brand typed as `=HYPERLINK(...)` reached a spreadsheet as a live formula while every other export in the app neutralised it. The one-line fix — import `@engine/codecs/textFormats` like `csvExport.ts` and `mileageTaxLog.ts` do — raised the boot closure by one chunk and 1 KiB, because `textFormats` composes `primitives/sanitization`, which statically imports `fflate`.',
    summary:
      'Moves `sanitizePlainText`, `sanitizeCsvFormulaCell`, `escapeCsvCellWithLimit`, `escapeCsvCell` and the two CSV constants into `src/engine/codecs/csvCells.ts`, a leaf module with no `fflate`, DOM or Node imports. `primitives/sanitization.ts` and `codecs/textFormats.ts` re-export the same symbols, so no caller changes; `domain/feedInventory.ts` drops its local escaper and imports the leaf codec. Measured after `npm run build`: chunks 106, cycles 25 (allowlist untouched), boot closure 31 chunks / 1,189 KiB with `csvCells` replacing `textFormats`; static edges 621 → 628, raised in `scripts/chunk-budget.json` because one new leaf module necessarily adds edges. `npx tsc --noEmit`, `feedInventory.test.ts` and every `src/engine` suite pass.',
    files: [
      'src/engine/codecs/csvCells.ts',
      'src/engine/codecs/textFormats.ts',
      'src/engine/primitives/sanitization.ts',
      'src/domain/feedInventory.ts',
      'scripts/chunk-budget.json',
      'EXTRACTION_INVENTORY.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'docs/code-spaghetti-audit.md',
    ],
    invariants: [
      {
        filePath: 'src/domain/feedInventory.ts',
        requiredSubstrings: ["from '@engine/codecs/csvCells'", 'escapeCsvCell'],
        forbiddenSubstrings: ['function escapeCsvCell('],
        rationale:
          'The import is the fix and the local definition is the regression: a private escaper here silently drops the formula-injection guard from the feed ledger again.',
      },
      {
        filePath: 'src/engine/codecs/csvCells.ts',
        requiredSubstrings: ['sanitizeCsvFormulaCell', 'escapeCsvCellWithLimit'],
        forbiddenSubstrings: ["from 'fflate'", "from 'node:", 'document.', 'window.'],
        rationale:
          'This module exists because it has no dependencies: adding a ZIP, DOM or Node import here re-inflates the boot closure that made the original one-line fix impossible.',
      },
    ],
    restorePlaybook: [
      '`@engine/codecs/csvCells` is the single source of truth for cell escaping; `textFormats` and `primitives/sanitization` re-export it, so importers keep working but new boot-path code should import the leaf module directly.',
      'If the boot closure gains a chunk again, check whether the importer reaches `fflate` through `primitives/sanitization`; the fix is to keep cell escaping dependency-free, not to widen the boot allowlist.',
      'The static-edge budget was widened 621 → 632 for the new leaf module; cycles stayed at 25, so a rise there is a different problem.',
    ],
  },
  {
    id: 'IMP-264',
    title: 'Give the App Shell One Spelling per Route Name',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      '`src/App.tsx` spelled each of the 18 screen ids as a bare string at every navigation site: 53 `setRoute(...)` calls, 56 `route ===`/`!==` comparisons, the keyboard-shortcut map, both navigation tables and three species shortcuts. A typo in any one of them type-checked into a screen that renders nothing, and nothing tied a route id to its label.',
    summary:
      'Adds `const ROUTES = { … } as const satisfies Record<WorkspaceRoute, WorkspaceRoute>` directly under `ROUTE_LABELS` and reads every navigation site through it, so route ids at runtime call sites in `src/App.tsx` fall 143 → 0; only the map definition and the two-branch `\'settings\' | \'development\'` type union still spell a name. Behaviour-neutral: `npx tsc --noEmit` passes and `npm run build` + `npm run verify:chunks` hold 106 chunks, 628 static edges, 25 cycles and the boot closure at 31 chunks / 1,189 KiB. `src/App.tsx` is boot-locked, so `BOOT_ENTRY_LOCK_CHECKSUMS` was regenerated in the same change.',
    files: [
      'src/App.tsx',
      'src/domain/improvementRegistry.ts',
      'src/domain/improvements/registry-part-02.ts',
      'src/domain/improvements/registry-part-03.ts',
      'src/domain/improvements/registry-part-04.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'docs/code-spaghetti-audit.md',
    ],
    invariants: [
      {
        filePath: 'src/App.tsx',
        requiredSubstrings: ['const ROUTES = {', 'ROUTES.herd'],
        forbiddenSubstrings: ["setRoute('home')", "setRoute('settings')", "route === 'importExport'"],
        rationale:
          'The map is the fix and a bare route id at a call site is the regression: one entry plus one constant is what keeps a renamed screen from type-checking into an empty page.',
      },
    ],
    restorePlaybook: [
      '`ROUTES` is the only place `src/App.tsx` spells a route id. Adding a screen means adding it to `WorkspaceRoute`, `ROUTE_LABELS` and `ROUTES`, then using `ROUTES.<name>` everywhere else.',
      'The `satisfies Record<WorkspaceRoute, WorkspaceRoute>` clause is the guard: it fails the typecheck when a route is missing from the map, so do not loosen it to `Record<string, string>`.',
      '`src/App.tsx` is boot-locked — regenerate its SHA-256 in `BOOT_ENTRY_LOCK_CHECKSUMS` in the same change and re-run `npm run build && npm run verify:chunks`, because it sits in the boot closure.',
    ],
  },
  {
    id: 'IMP-265',
    title: 'Unify the Three Drifted ISO Date Parsers',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      '`parseIsoUtcMs` existed three times — growth analytics, pedigree analytics and report generators — with three validations; the report copy skipped `.trim()`, so a padded date parsed in analytics but not in reports.',
    summary:
      'Adds one exported `parseIsoUtcMs` to `src/domain/models.ts`, the module all three already import, so the refactor adds no static edge: it trims, requires a strict `YYYY-MM-DD`, and returns UTC-midnight milliseconds or `null` for impossible dates. The three local copies are deleted and `modelsDateParsing.test.ts` pins valid, padded, malformed and `2025-02-29` input. Measured: 106 chunks, 628 edges, 25 cycles, largest 687 KiB, precache 7,182 KiB; boot closure 31 chunks / 1,190 KiB, so the boot ceiling moved 1,189 → 1,190 — the shared parser sits in the eager domain chunk while the three deleted copies sat in lazy ones (precache net −1 KiB).',
    files: [
      'src/domain/models.ts',
      'src/domain/growthAnalytics.ts',
      'src/domain/pedigreeAnalytics.ts',
      'src/domain/reportGenerators.ts',
      'src/domain/__tests__/modelsDateParsing.test.ts',
      'scripts/chunk-budget.json',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'docs/code-spaghetti-audit.md',
    ],
    invariants: [
      {
        filePath: 'src/domain/models.ts',
        requiredSubstrings: ['export function parseIsoUtcMs', 'Number.isFinite(ms) ? ms : null'],
        rationale: 'One parser, one contract: `null` for anything that is not a real calendar date.',
      },
      {
        filePath: 'src/domain/reportGenerators.ts',
        requiredSubstrings: ['parseIsoUtcMs'],
        forbiddenSubstrings: ['function parseIsoUtcMs('],
        rationale: 'A local copy here is what dropped `.trim()` and split report ranges from analytics.',
      },
      {
        filePath: 'src/domain/growthAnalytics.ts',
        requiredSubstrings: ['parseIsoUtcMs'],
        forbiddenSubstrings: ['function parseIsoUtcMs('],
        rationale: 'Growth charts must read the same date contract as reports, not a copy.',
      },
      {
        filePath: 'src/domain/pedigreeAnalytics.ts',
        requiredSubstrings: ['parseIsoUtcMs'],
        forbiddenSubstrings: ['function parseIsoUtcMs('],
        rationale: 'Pedigree age maths must read the same date contract as reports, not a copy.',
      },
    ],
    restorePlaybook: [
      '`parseIsoUtcMs` lives in `src/domain/models.ts` beside `addDaysIso`; the three consumers import it, so a "fix" that adds a local copy is the regression.',
      'The boot ceiling is 31 chunks / 1,190 KiB after IMP-244; a rise there means something new became eager, not that the budget needs another KiB.',
    ],
  },
  {
    id: 'IMP-266',
    title: 'Collapse Ten Species-Switch Reset Effects Into One Hook',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'Ten screens hand-copied the same "reset local state when the active species changes" effect, each resetting a different field set, and three carried `eslint-disable-line react-hooks/exhaustive-deps` because their reset read values it never declared — so a species switch could keep a stale filter, selection or anchor.',
    summary:
      'Adds `src/utils/useSpeciesReset.ts`: `useSpeciesReset(speciesName, reset)` runs the caller\'s reset once per species change and on mount, as the copies did, reading the callback through a ref so an inline closure needs no dependency entry and no suppression. The ten effects in BenchScreen, FacilityPenBoard, CoatExplorerSandbox (×2), GrowthAndSurvivalLab, FeedLedgerScreen, BreedingScreen, PairingComparisonMatrix, HerdScreen and SpeciesDashboardScreen call it now, and suppressions fall 3 → 0. Measured: 107 chunks, 635 static edges, 25 cycles, precache 144 entries / 7,185 KiB, boot unchanged at 31 chunks / 1,190 KiB — the shared hook is its own chunk, so `chunkCount` 106 → 107, `staticEdges` 632 → 635 and `precacheEntries` 143 → 144 are recorded raises. `npx tsc --noEmit` and the six screen render suites (66 tests) pass.',
    files: [
      'src/utils/useSpeciesReset.ts',
      'src/components/BenchScreen.tsx',
      'src/components/FacilityPenBoard.tsx',
      'src/components/CoatExplorerSandbox.tsx',
      'src/components/GrowthAndSurvivalLab.tsx',
      'src/components/FeedLedgerScreen.tsx',
      'src/components/BreedingScreen.tsx',
      'src/components/PairingComparisonMatrix.tsx',
      'src/components/HerdScreen.tsx',
      'src/components/SpeciesDashboardScreen.tsx',
      'scripts/chunk-budget.json',
      'EXTRACTION_INVENTORY.md',
      'MODULES.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'docs/code-spaghetti-audit.md',
    ],
    invariants: [
      {
        filePath: 'src/utils/useSpeciesReset.ts',
        requiredSubstrings: ['export function useSpeciesReset', 'resetRef.current = reset', '[speciesName]'],
        forbiddenSubstrings: ['[speciesName, reset]'],
        rationale:
          'The ref is why no caller needs a suppression: listing `reset` instead would re-run the reset on every render.',
      },
      {
        filePath: 'src/components/GrowthAndSurvivalLab.tsx',
        requiredSubstrings: ['useSpeciesReset('],
        forbiddenSubstrings: ['eslint-disable-line react-hooks/exhaustive-deps'],
        rationale: 'The suppressed-dependency reset is the bug this hook removed; a re-added disable is a regression.',
      },
    ],
    restorePlaybook: [
      '`useSpeciesReset(speciesName, reset)` is the only species-switch trigger; a new screen passes its own reset closure rather than copying an effect and its dependency array.',
      'The hook must stay a leaf React module — importing store or domain code into it pulls the species-reset chunk into every screen that resets anything.',
    ],
  },
  {
    id: 'IMP-267',
    title: 'Classify the Comment-Only Catches That Stated No Reason',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'The audit counted 245 comment-only `catch` blocks in the persistence and diagnostics layer; the ones whose comment did not say why swallowing was safe were the short list nobody had read. Ten of them only named the next branch ("Fall through", "Rebuild below"), which is a switch leftover, not a reason.',
    summary:
      'Read every re-measured site (35 with the broader rule, the audit\'s 24 with its narrower one) and classified it in `docs/code-spaghetti-audit.md` §6.2: each has an explicit fallback, rebuild, or upward reject immediately below, so none hides a live failure and none needed a behaviour change. The ten comments that only named the next branch now state the swallowed failure and its safe continuation (archive BOM decode, WebRTC chunk reassembly, OPFS blob accessors ×2, both vault/archive index rebuilds, recovery dump, WebP→JPEG, FileReader→ArrayBuffer, clipboard→textarea). Ratchet R5: 24 unclassified → 0. Comment-only change: tsc, `npm run build` and `verify:chunks` stay at 107 chunks / 635 edges / 25 cycles / boot 31 chunks / 1,190 KiB.',
    files: [
      'src/engine/codecs/archiveAndCsvUtils.ts',
      'src/engine/storage/lanWebRtcTransport.ts',
      'src/engine/storage/opfsStream.ts',
      'src/storage/opfsStorage.ts',
      'src/storage/webImageOptimizer.ts',
      'src/utils/webFileActions.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'docs/code-spaghetti-audit.md',
    ],
    invariants: [
      {
        filePath: 'src/storage/opfsStorage.ts',
        requiredSubstrings: ['treat it as absent and rebuild it from the archive directory below'],
        forbiddenSubstrings: ['// Rebuild below if index JSON corrupted'],
        rationale:
          'A corrupt index must read as "rebuild me", not as an empty archive list — the comment is the only place that distinction is written down.',
      },
    ],
    restorePlaybook: [
      'A comment-only `catch` must name both halves: what was swallowed and where the safe continuation lives. "Fall through" is not a reason and hides which branch protects the data.',
      'Classification, not deletion: the audit §6.2 table is the record of why each site is safe. Re-read the code before changing a comment that claims a fallback exists.',
    ],
  },
  {
    id: 'IMP-268',
    title: 'Gate Every Optional Storage Member Behind a Capability Flag',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      '`IStorageAdapter` declared `batch`, `beginTransaction`, `flush` and `close` as optional, so OPFS and the native bridge simply lacked them and the next caller would get a silent no-op instead of an error. The audit proved no caller hits that today, which is exactly the kind of trap that only fails later.',
    summary:
      'Chose the capability contract over no-op methods: `StorageCapabilities` gains `supportsFlush` and `supportsClose` beside the existing `supportsTransactions` (which already covered both `batch` and `beginTransaction`), `hasStorageOperation(adapter, op)` requires the flag and the method so a half-wired adapter still reports false, and `assertStorageOperation` throws naming the driver where skipping would be wrong. The four `flush` guards (webSqliteAdapter, sqliteWasm, resilientStorageAdapter, pedigreeAppWiring) and both sqliteWasm backing guards read the helper; `storageOperationParity.test.ts` pins all five backends × four operations to method presence and asserts the SQLite image and native-bridge bundle round-trip byte-identically. Ratchet R13: 4 unreachable members on 2 backends → 0.',
    files: [
      'src/engine/storage/storageAdapter.interface.ts',
      'src/engine/storage/browserStorageAdapters.ts',
      'src/engine/storage/nativeBridgeStorageAdapter.ts',
      'src/engine/storage/sqliteWasmStorageAdapter.ts',
      'src/engine/storage/resilientStorageAdapter.ts',
      'src/engine/storage/__tests__/storageOperationParity.test.ts',
      'src/storage/webSqliteAdapter.ts',
      'src/app/pedigreeAppWiring.ts',
      'src/domain/__tests__/modularLayerArchitecture.test.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'docs/code-spaghetti-audit.md',
    ],
    invariants: [
      {
        filePath: 'src/engine/storage/storageAdapter.interface.ts',
        requiredSubstrings: [
          'supportsFlush: boolean',
          'supportsClose: boolean',
          'export function hasStorageOperation',
          'export function assertStorageOperation',
        ],
        rationale:
          'A flag without the helper invites a direct `adapter.flush` probe again; the pair is what makes the absence loud.',
      },
      {
        filePath: 'src/engine/storage/nativeBridgeStorageAdapter.ts',
        requiredSubstrings: ['supportsFlush: false', 'supportsClose: false'],
        rationale:
          'The native bridge has no flush or close, and the iOS path must say so rather than appear to buffer.',
      },
    ],
    restorePlaybook: [
      'Never add a no-op `batch`/`flush`/`close` to a backend to "achieve parity": a no-op that looks implemented is the failure this change removes.',
      'Gate optional members with `hasStorageOperation(adapter, op)` and use `assertStorageOperation` where a skipped write is a correctness bug; never probe `adapter.flush` directly.',
      '`storageOperationParity.test.ts` is the ratchet — a new backend that implements `flush` must set `supportsFlush: true` or the suite fails.',
    ],
  },
  {
    id: 'IMP-269',
    title: 'One Engine Page Shell for 21 Export Documents',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'The audit found `return \`<!DOCTYPE html>` 21 times across 12 domain modules: every printable export re-typed the doctype, head, charset/color-scheme meta, title, style and body wrapper by hand, so charset spelling, meta order and print-safety lines drifted module by module with nothing to catch it.',
    summary:
      'Adds `@engine/render/htmlDocument` (`renderHtmlDocument({ title, styles, body, language?, charset?, metaTags? })`) and moves all 21 builders onto it: doctype/head wrapper occurrences 21 → 1. Styles and body are inserted verbatim, so each exporter keeps its own ~1,000 lines of bespoke CSS and the output is byte-identical — the migration codemod aborted unless its reconstruction through the shell equalled the original template byte for byte, which it verified for all 21 sites before writing. `htmlDocument.test.ts` pins the three head shapes (default, `en-US`/`utf-8`/ordered metas, and the blank conditional meta line the binder relies on). Measured: 107 chunks / 635 edges / 25 cycles, largest 701 KiB, precache 144 / 7,197 KiB, boot 31 chunks / 1,190 KiB — unchanged, because the shell is shared by two boot-resident exporters (`judgeNotebook`, `mileageTaxLog`) and is grouped into the existing `domain-foundations` chunk in `vite.config.ts` instead of becoming its own boot chunk; a standalone module would have added 1 boot chunk and 1 KiB for a 700-byte string builder. Ratchet R6: 21 → 1.',
    files: [
      'src/engine/render/htmlDocument.ts',
      'src/engine/render/__tests__/htmlDocument.test.ts',
      'src/domain/showDocuments.ts',
      'src/domain/syncAndExports.ts',
      'src/domain/reportGenerators.ts',
      'src/domain/batchPrint.ts',
      'src/domain/judgeNotebook.ts',
      'src/domain/journal.ts',
      'src/domain/mileageTaxLog.ts',
      'src/domain/breederShowcase.ts',
      'src/domain/shareablePedigreeCard.ts',
      'src/domain/alternativeCertificates.ts',
      'src/domain/binder.ts',
      'src/domain/economicsLedger.ts',
      'EXTRACTION_INVENTORY.md',
      'MODULES.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'docs/code-spaghetti-audit.md',
    ],
    invariants: [
      {
        filePath: 'src/engine/render/htmlDocument.ts',
        requiredSubstrings: ['export function renderHtmlDocument', '<style>${styles}</style>', '<body>${body}</body>'],
        forbiddenSubstrings: ["from '"],
        rationale:
          'The shell must keep inserting styles and body verbatim and stay import-free: a dependency here is pulled into boot through the two boot-resident exporters.',
      },
      {
        filePath: 'vite.config.ts',
        requiredSubstrings: ['engine[\\\\/]render[\\\\/]htmlDocument'],
        rationale:
          'The shell must stay grouped into the existing boot chunk: as a standalone shared module it adds a boot chunk and 1 KiB, which is what the guardrail exists to prevent.',
      },
      {
        filePath: 'src/domain/batchPrint.ts',
        requiredSubstrings: ["from '@engine/render/htmlDocument'"],
        forbiddenSubstrings: ['<!DOCTYPE html>'],
        rationale:
          'Five of the 21 builders live here; an inlined doctype means one pipeline quietly left the shared shell.',
      },
      {
        filePath: 'src/domain/binder.ts',
        requiredSubstrings: ["from '@engine/render/htmlDocument'"],
        forbiddenSubstrings: ['<!DOCTYPE html>'],
        rationale:
          'The binder carries the largest CSS block and the conditional accent-ink meta line; both must go through the shell unchanged.',
      },
    ],
    restorePlaybook: [
      'Every printable document renders through `renderHtmlDocument`; a new exporter passes `title`, `styles`, `body` and only the head lines that actually differ (`language`, `charset`, `metaTags`).',
      'Do not reformat the `styles`/`body` template literals inside a builder: they are inserted verbatim and their whitespace is part of the exported bytes.',
      'If an exporter needs a head element the shell cannot express, extend the shell rather than inlining a doctype again — `grep -rn "<!DOCTYPE html>" src` must stay at one hit.',
    ],
  },
  {
    id: 'IMP-270',
    title: 'Split the Care-Log Mutations Out of the Workspace Store',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      '`useWorkspaceStore` is a 6,101-line function returning 187 keys, and every fix around it is risky because one edit can move any of them. The care-log block is the clearest first seam: three mutations that share one animal weight/leg cascade, read only the snapshot and the adapter, and touch nothing else in the store.',
    summary:
      'Slice 1 of Q7: `addCareLog`, `commitBenchEntry` and `deleteCareLog` move to `src/hooks/workspaceStore/useCareLogActions.ts` as plain action functions plus a `useCallback` sub-hook, following the `useAlertDismissals` shape. The slice takes a four-method `CareLogAdapterPort` instead of the 86-member `StorageAdapter`, so a test supplies plain functions; the store passes its ref, which is structurally compatible, and the `adapterRef.current!` assertions become explicit guards (a null adapter is reported as a failure rather than thrown). `useWorkspaceStore.ts` 6,533 → 6,350 lines and the function 6,101 → 5,915, with the key set untouched (`verify:contract` PASS) and the new `careLogActions.test.ts` covering cascade, no-cascade, rejected write, missing snapshot and delete (5/5). Measured: 107 chunks / 635 edges / 25 cycles, largest 704 KiB, precache 144 / 7,201 KiB, boot 31 chunks / 1,191 KiB — the split adds ~1 KiB to boot (a port bundle plus factory call per action) and that byte cost is inherent to extracting from a boot-imported hook, not a chunk-placement choice; later Q7 slices will carry a similar cost. Ratchet R7 partial: −186 function lines.',
    files: [
      'src/hooks/workspaceStore/useCareLogActions.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/hooks/__tests__/careLogActions.test.ts',
      'src/hooks/workspaceStore/README.md',
      'EXTRACTION_INVENTORY.md',
      'MODULES.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'docs/code-spaghetti-audit.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/useCareLogActions.ts',
        requiredSubstrings: [
          'export function useCareLogActions',
          'addCareLogAction',
          'commitBenchEntryAction',
          'deleteCareLogAction',
        ],
        rationale:
          'The weight/leg cascade lives beside the care-log write only because these three actions are the only writers of both.',
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['useCareLogActions({'],
        forbiddenSubstrings: ['const addCareLog = useCallback('],
        rationale:
          'A reintroduced inline `addCareLog` copy would silently diverge from the cascade the slice tests pin.',
      },
    ],
    restorePlaybook: [
      'Care-log writes go through `useCareLogActions`; the store owns the queue, revisions, outbox and reload, the slice owns the cascade.',
      'Keep the adapter dependency narrow (`CareLogAdapterPort`). Widening it back to `StorageAdapter` makes the slice untestable without the 86-member double.',
      'Q7 continues one section at a time: run `npm run verify:contract` plus the hook suites after each slice, and never move the frozen return literal.',
    ],
  },
  {
    id: 'IMP-271',
    title: 'One Move Rule for Species Cards and Species-Hub Blocks',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'Reordering a species card and reordering a block on the species hub were two copies of the same eight-line up/down/top computation, living two hundred lines apart inside the 5,900-line store function. A boundary bug fixed in one copy would leave the other one broken.',
    summary:
      'Q7 slice 2: `reorderSpeciesCards`, `moveSpeciesCard`, `reorderSpeciesHubBlocks` and `moveSpeciesHubBlock` move to `src/hooks/workspaceStore/useSpeciesOrdering.ts`, and both move directions now come from one pure `moveItemInOrder` helper that returns `null` when the move would change nothing — so a no-op move cannot write a byte-identical list. Card order persists as one `saveSpeciesProfilesBatch` through a narrow `SpeciesOrderingAdapterPort`; hub order stays in `settings.speciesHubBlockOrder` keyed by the trimmed, lower-cased species name. `useWorkspaceStore.ts` 6,350 → 6,230 lines and the function 5,915 → 5,794, key set unchanged (`verify:contract` PASS), `speciesOrdering.test.ts` 8/8 (pure rule, batch rewrite, rejected write, boundary no-op, hub normalisation). Ratchet R7 partial: −307 function lines across slices 1–2.',
    files: [
      'src/hooks/workspaceStore/useSpeciesOrdering.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/hooks/__tests__/speciesOrdering.test.ts',
      'src/hooks/workspaceStore/README.md',
      'EXTRACTION_INVENTORY.md',
      'MODULES.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'docs/code-spaghetti-audit.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/useSpeciesOrdering.ts',
        requiredSubstrings: [
          'export function moveItemInOrder',
          'reorderSpeciesCardsUnqueued',
          'moveSpeciesHubBlockAction',
        ],
        rationale:
          'One move rule only: `moveItemInOrder` is the only place the boundary math may live, and its no-op return stays `null` so a boundary move writes nothing.',
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['useSpeciesOrdering({'],
        forbiddenSubstrings: ['const moveSpeciesCard = useCallback('],
        rationale:
          'An inline card-mover again would bypass the shared boundary check that keeps no-op moves from writing.',
      },
    ],
    restorePlaybook: [
      'Both orderings go through `moveItemInOrder`; a `null` result means "skip the write", and that is what stops a boundary move from rewriting the whole profile list.',
      'Card order is one batched profile write plus a reload; hub order is a settings patch — do not merge the two storage paths.',
      'Keep the hub-block map key trimmed and lower-cased; `normalizeSpeciesHubBlockOrder` re-adds every missing block.',
    ],
  },
  {
    id: 'IMP-272',
    title: 'Settings Writes Leave the Store Function',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'Every settings toggle in the app ran through one callback that carried the whole write protocol inline: revision bump, adapter write, outbox diff, pedigree-depth mirror, snapshot ref update, render-state update and toast. None of that was testable without mounting the 5,700-line store hook.',
    summary:
      'Q7 slice 3: `updateSettingsInternal`, `updateSettings` and `togglePinSpeciesLanding` move to `src/hooks/workspaceStore/useSettingsActions.ts` behind a narrow `saveSettings` port. The render-state update (`setSnapshot`) travels with the ref update inside the slice — dropping either half silently freezes the UI, so both are pinned by an invariant. `useWorkspaceStore.ts` 6,230 → 6,174 lines and the function 5,794 → 5,736; key set unchanged (`verify:contract` PASS); `settingsActions.test.ts` 9/9 (revision bump + outbox diff + render update, silent mode, `defaultGenerations` mirror, failed write leaves the snapshot untouched, no snapshot, queued path, pin/unpin-other-case/no-snapshot). Ratchet R7 partial: −365 function lines across slices 1–3.',
    files: [
      'src/hooks/workspaceStore/useSettingsActions.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/hooks/__tests__/settingsActions.test.ts',
      'src/hooks/workspaceStore/README.md',
      'EXTRACTION_INVENTORY.md',
      'MODULES.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'docs/code-spaghetti-audit.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/useSettingsActions.ts',
        requiredSubstrings: [
          'export async function updateSettingsInternalAction',
          'togglePinSpeciesLandingAction',
          'setSnapshot((prev) => (prev ? { ...prev, settings: updated } : prev))',
        ],
        rationale:
          'The ref alone is not enough: settings must also reach the rendered tree, and the one line that does it is easy to lose in a rewrite.',
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['useSettingsActions({'],
        forbiddenSubstrings: ['const updateSettingsInternal = useCallback('],
        rationale:
          'A second inline settings-writer would drift from the tested protocol (rev bump, outbox diff, both snapshot copies).',
      },
    ],
    restorePlaybook: [
      'Settings writes always: bump `_rev`, write the adapter, record the field diff, mirror `defaultGenerations`, update ref AND render state, then toast unless silent.',
      '`updateSettingsInternal` is the queue-already-held variant; `updateSettings` wraps it in `enqueueStoreMutation`. Callers inside another queued task must use the internal one.',
      'The landing pin is just a settings patch plus a message; the pinned comparison is case-insensitive via `isSameSpecies`.',
    ],
  },
  {
    id: 'IMP-273',
    title: 'Species Profile Writes Get Their Own Slice',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'Saving a target-weight curve, saving a memo pad and deleting a species were three near-identical inline write protocols in the store, and the delete path mixed user-facing guards with cleanup that is easy to forget (clearing a landing pin that points at the removed species).',
    summary:
      'Q7 slice 4: `updateSpeciesTargetWeightCurve`, `saveSpeciesMemo` and `deleteSpeciesProfile` move to `src/hooks/workspaceStore/useSpeciesProfileWrites.ts` behind a narrow save/delete port. The route reset became `goHome()` rather than the store\'s `WorkspaceRoute` union — importing that type from the store would make a type-level cycle, and the slice only ever navigates home. `useWorkspaceStore.ts` 6,174 → 6,030 lines and the function 5,736 → 5,592; key set unchanged (`verify:contract` PASS); `speciesProfileWrites.test.ts` 11/11 (curve normalised and sorted, cleared curve, unknown species, rejected write, memo sanitised and unchanged-memo no-op, silent memo, records guard, last-species guard, full removal with pin clear + active-species fallback, removal of an inactive species). Ratchet R7 partial: −509 function lines across slices 1–4.',
    files: [
      'src/hooks/workspaceStore/useSpeciesProfileWrites.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/hooks/__tests__/speciesProfileWrites.test.ts',
      'src/hooks/workspaceStore/README.md',
      'EXTRACTION_INVENTORY.md',
      'MODULES.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'docs/code-spaghetti-audit.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/useSpeciesProfileWrites.ts',
        requiredSubstrings: [
          'export async function deleteSpeciesProfileAction',
          'countAllSpeciesRecords',
          'goHome',
        ],
        forbiddenSubstrings: ["from '../../hooks/useWorkspaceStore'"],
        rationale:
          'Removal must keep its records guard, and the slice may never import from the store it is split out of — that is the cycle the narrowed `goHome` port exists to avoid.',
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['useSpeciesProfileWrites({'],
        forbiddenSubstrings: ['const deleteSpeciesProfile = useCallback('],
        rationale:
          'A second inline delete would bypass the safety snapshot and the pin cleanup that the removal path owns.',
      },
    ],
    restorePlaybook: [
      'Species writes always bump the revision, record the field diff and reload; the delete path uses `__delete__` outbox ops instead.',
      'Never remove a species with records or the last one; always take `saveSafetyRollingBackup` first.',
      'After a removal: clear the landing pin when it named this species, and fall back to another species plus `home` when the active one was removed.',
    ],
  },
  {
    id: 'IMP-274',
    title: 'Ledger Prose Stops Moving the Code Budgets',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    userIntent:
      'Every recorded fix adds its prose to the improvement registry, and because that chunk counted as code, every fix also needed a measured raise of `largestChunkKiB` and `precacheKiB`. Four raises in four slices made the two guardrails a rubber stamp: they recorded what the build did instead of noticing a regression.',
    summary:
      '`scripts/chunk-budget.json` gained `dataChunks`, `dataChunkKiB` and an optional `dataPrecacheKiB`, and `verify-chunk-graph.ts` now excludes the named data chunks from the largest-chunk and precache measurements and caps them separately '+
      '(the precache ceiling only applies when a data chunk is actually precached — since IMP-243 the registry is cached on first use, so it is 0 KiB here). '+
      'Measured on the merged tree: largest **code** chunk 350 KiB (`index`), precache 142 entries / 6,423 KiB of code, registry data 788 KiB '+
      'against an 829 KiB allowance, boot 31 chunks / 1,191 KiB. The data allowance is measured plus ~40 KiB of documented headroom so prose stops '+
      'forcing a cap change on every entry; the code budgets are exact measured values.',
    files: [
      'scripts/chunk-budget.json',
      'scripts/verify-chunk-graph.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'docs/code-spaghetti-audit.md',
    ],
    invariants: [
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: [
          '"dataChunks"',
          '"improvement-registry"',
          '"dataChunkKiB"',
          '"dataChunkKiB"',
        ],
        rationale:
          'Without the declaration the registry prose silently re-enters the code budgets and the per-entry raise treadmill returns.',
      },
      {
        filePath: 'scripts/verify-chunk-graph.ts',
        requiredSubstrings: ['isDataChunk', 'dataChunkKiB', 'no data chunks declared'],
        rationale:
          'The exclusion must stay implemented — and declaring no data chunk is an error, not a default — or the split is cosmetic.',
      },
    ],
    restorePlaybook: [
      'Data chunks are named by base name (hash stripped) in `dataChunks`; a chunk listed there is excluded from `largestChunkKiB` and `precacheKiB` and measured by `dataChunkKiB` (plus `dataPrecacheKiB` when it is precached) instead.',
      'The registry is cached on first use, not precached (IMP-243); never put it back into the precache to make these numbers move, and never count it as code again.',
      'Code caps stay at exact measured values; only the data allowance carries headroom, and it is the one to widen when prose genuinely grows.',
    ],
  },
  {
    id: 'IMP-277',
    title: 'The Crash Log Stays Capped While the App Is Open',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'The 500-entry and 3/7/14-day crash-log caps looked enforced, but only at boot and on a settings change, so an app left open for days kept appending to IndexedDB with nothing pruning it. A "bounded" log was bounded by the next restart.',
    summary:
      '`logDiagnosticEvent` now counts verbose-store writes and runs `pruneExpiredDiagnosticLogs` every 25 of them, so the entry cap and the retention window are applied within a few dozen writes instead of a restart. An in-flight prune suppresses a second one.',
    files: [
      'src/storage/crashLogger.ts',
      'src/storage/__tests__/crashLoggerWritePruning.test.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/storage/crashLogger.ts',
        requiredSubstrings: [
          'RETENTION_PRUNE_EVERY_N_WRITES',
          'scheduleRetentionPrune()',
          'retentionPruneInFlight',
        ],
        rationale:
          'Without the write counter the prune runs only at boot and on a config change, so a long session grows past the cap again.',
      },
      {
        filePath: 'src/storage/__tests__/crashLoggerWritePruning.test.ts',
        requiredSubstrings: [
          'prunes the IndexedDB store back to the 500-entry cap',
          'drops entries older than the retention window without waiting for a restart',
        ],
        rationale:
          'Both limits need a test that keeps logging inside one session — a boot-time prune passes a weaker test.',
      },
    ],
    restorePlaybook: [
      'Every verbose-store write calls `scheduleRetentionPrune()`, which prunes once the counter reaches `RETENTION_PRUNE_EVERY_N_WRITES` (25) and no prune is already in flight.',
      'Keep the boot prune in `installGlobalCrashHandlers` and the config-change prune in `updateDiagnosticConfig`; the write counter supplements them, it does not replace them.',
      'The ring buffer already trims itself on every write; this counter is about the IndexedDB store, which is where a long session accumulates entries.',
    ],
  },
  {
    id: 'IMP-276',
    title: 'The Suggestions Backlog Protection Is Now a Checked Invariant',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'The backlog was marked never-delete with a line-1 flag and a prose note, but nothing failed if a sync or cleanup pass dropped them; `verify:plans` only ever saw an empty backlog. The protection was a comment, not a check.',
    summary:
      'Logged the backlog\'s protection flag and prose note as a drift invariant on `docs/plans/suggestions-backlog.md`, so `verify:improvements` — and therefore `npm run verify` and CI — now fails with a restore playbook if either disappears.',
    files: [
      'docs/plans/suggestions-backlog.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'docs/plans/suggestions-backlog.md',
        requiredSubstrings: [
          '<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->',
          'this file is permanent project documentation',
        ],
        rationale:
          'The line-1 marker is what keeps an automated sync from deleting the file; the note is what keeps a human from clearing it.',
      },
    ],
    restorePlaybook: [
      'Put `<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->` back on line 1 of `docs/plans/suggestions-backlog.md`.',
      'Restore the **Protection Flag** note: this file is permanent project documentation, never a finished `handoff-*` / `plan-*` file to delete, and an empty list is its correct resting state.',
      'Removing completed items from the list below is still the only edit that empties it; never delete, move, rename or clear the file itself.',
    ],
  },
  {
    id: 'IMP-278',
    title: 'Species Backups and Migration Leave the Store Function',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'Downloading one species as a dated ZIP and moving animals to another species were the last two species-wide actions still inline in the 5,900-line store hook, so the only way to test either without a mounted React store was an end-to-end screen test.',
    summary:
      'Q7 slice 5: `exportTimestampedSpeciesBackup` and `migrateAnimalsSpecies` move to `src/hooks/workspaceStore/useSpeciesBackupAndMigration.ts` behind one narrow `replaceSnapshot` port. The export still reads the rendered snapshot (not the ref) so the archive matches the screen, and the ZIP builder plus the migration engine keep their dynamic imports, so the boot chunk graph does not move. `useWorkspaceStore.ts` 6,030 → 5,943 lines and the function 5,592 → 5,511; key set unchanged (`verify:contract` PASS); `speciesBackupAndMigration.test.ts` 6/6 (unloaded workspace no-op, filename/hydrate/zip/download/record/toast order, empty-selection guard, full migration with safety snapshot and outbox delta, selection cleared only for moved animals, rejected write reported without a success toast). Ratchet R7: −590 function lines across slices 1–5. Measured after the merge with the per-part registry chunks: 112 chunks / 640 static edges / 25 cycles, largest 351 KiB, precache 142 / 6,425 KiB, registry data 797 KiB against the 830 KiB allowance, boot 31 chunks / 1,192 KiB — `largestChunkKiB` 350 → 351, `precacheKiB` 6,424 → 6,425 and `boot.maxKiB` 1,191 → 1,192 are the measured cost of one more eagerly loaded slice module, not prose.',
    files: [
      'src/hooks/workspaceStore/useSpeciesBackupAndMigration.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/hooks/__tests__/speciesBackupAndMigration.test.ts',
      'src/hooks/workspaceStore/README.md',
      'EXTRACTION_INVENTORY.md',
      'MODULES.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'docs/code-spaghetti-audit.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/useSpeciesBackupAndMigration.ts',
        requiredSubstrings: [
          'export async function migrateAnimalsSpeciesAction',
          'saveSafetyRollingBackup(currentSnapshot)',
          'replaceSnapshot(result.snapshot)',
        ],
        forbiddenSubstrings: ["from '../../hooks/useWorkspaceStore'"],
        rationale:
          'A whole-species rewrite must take the safety snapshot first and never import the store it was split out of.',
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['useSpeciesBackupAndMigration({'],
        forbiddenSubstrings: ['const migrateAnimalsSpecies = useCallback('],
        rationale:
          'A second inline migration would skip the safety snapshot and the selection cleanup the slice owns.',
      },
    ],
    restorePlaybook: [
      'Species export hydrates the rendered snapshot with its photos, builds the ZIP off-thread and downloads it; it must never write to the workspace.',
      'Migration is one queued task: safety snapshot, `migrateAnimalsToSpecies`, `replaceSnapshot`, snapshot-level outbox delta, then clear any selection that changed species, reload and toast.',
      'The ZIP builder and `speciesMigration` stay on dynamic imports; making either static changes the boot chunk graph.',
    ],
  },
  {
    id: 'IMP-279',
    title: 'Entity Adapters and Their CRUD Calls Leave the Store Function',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'The animal, photo and cage write paths were still wired by hand inside the 5,700-line store hook: three adapter facades, the two animal CRUD sub-hooks and the conflict-alert acknowledgements sat between the species migration block and the breeding block, so exercising the conflict handling meant mounting the whole store.',
    summary:
      'Q7 slice 6: `src/hooks/workspaceStore/useEntityAdapters.ts` takes the shared ports, the adapter ref and the render snapshot, builds `animalsCrudAdapter`, `photoMutationAdapter` and `entityCrudPorts`, calls `useAnimalsCrud` and `usePhotoMutations` and returns their eight actions, and owns the conflict-alert acknowledgements, cage save/delete and `assignAnimalToCage`. The three actions with logic of their own (`ignoreAnimalConflictsAction`, `restoreAnimalConflictAlertAction`, `assignAnimalToCageAction`) are plain functions over a narrow nine-method `EntityAdaptersStoragePort`, so `entityAdapters.test.ts` covers them 10/10 without a React renderer (merge an ignored kind and clear attention, keep it while a second kind is active, empty list and unknown animal no-ops, drop one kind and re-raise attention, clear all kinds, missing adapter reported, trimmed cage label with revision and outbox, cleared label, unchanged label short-circuit, offloaded animal refused). `useWorkspaceStore.ts` 5,943 → 5,721 lines and the function 5,511 → 5,290; key set unchanged (`verify:contract` PASS). Measured: 112 chunks / 640 static edges / 25 cycles, largest 354 KiB, precache 142 / 6,427 KiB, registry data 804 KiB against the 830 KiB allowance, boot 31 chunks / 1,195 KiB — `largestChunkKiB` 351 → 354, `precacheKiB` 6,425 → 6,427 and `boot.maxKiB` 1,192 → 1,195 are the measured cost of the slice module, which the store imports eagerly, not prose.',
    files: [
      'src/hooks/workspaceStore/useEntityAdapters.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/hooks/__tests__/entityAdapters.test.ts',
      'src/hooks/__tests__/slicePorts.test.ts',
      'src/hooks/workspaceStore/README.md',
      'EXTRACTION_INVENTORY.md',
      'MODULES.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'docs/code-spaghetti-audit.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/useEntityAdapters.ts',
        requiredSubstrings: [
          'export async function ignoreAnimalConflictsAction',
          'export async function restoreAnimalConflictAlertAction',
          'export async function assignAnimalToCageAction',
        ],
        forbiddenSubstrings: ["from '../../hooks/useWorkspaceStore'"],
        rationale:
          'The conflict and location writes must stay plain port-driven functions that never import the store they were split out of, or the test path and the store path drift apart again.',
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['useEntityAdapters({'],
        forbiddenSubstrings: ['const ignoreAnimalConflicts = useCallback('],
        rationale:
          'A second inline conflict handler would write the animal without the summary recomputation the slice owns.',
      },
    ],
    restorePlaybook: [
      'Conflict acknowledgements merge or drop kinds, recompute the conflict summary for the row, then write, record the outbox diff, reload and toast; never skip the summary or the reload.',
      'The three adapter facades stay `useMemo` with only `adapterRef` in the dependency list: their identity must not move when the adapter instance is replaced on a reload.',
      'Cage save/delete stay on `entityCrudController`; anything with cross-entity effects (feed batches, show legs) belongs in its own controller, not here.',
    ],
  },
  {
    id: 'IMP-280',
    title: 'Breeding Writes and the Task Save Leave the Store Function',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'The breeding section of the store hook still wired the six-method breeding adapter by hand, called `useBreeding`, and carried the task save with its calendar hand-off, so the one place a new chore is offered to Google Calendar was only reachable through a mounted store.',
    summary:
      'Q7 slice 7: `src/hooks/workspaceStore/useBreedingAndTasks.ts` takes the shared ports, the render snapshot, the active species, the adapter ref and the entity CRUD ports, builds the `BreedingAdapter` facade, calls `useBreeding` and returns its five cascade actions plus `saveTask` and `downloadOfflineIcsForTasks`. `saveTaskAction` keeps the new-chore calendar hand-off inside `entityCrudController`\'s `afterSave` (Google Calendar when online and configured, otherwise the `.ICS` download with its offline fallback copy), and `downloadOfflineIcsForTasksAction` keeps the export path shared by the calendar screen and the task lists; both are plain functions over a six-method `BreedingStoragePort`, covered 7/7 by `breedingAndTasks.test.ts` (queued Google hand-off, `.ICS` download, existing chore untouched, disabled auto-add, missing snapshot, undated chores refused, event count and fallback prefix). `useWorkspaceStore.ts` 5,721 → 5,575 lines and the function 5,290 → 5,150; key set unchanged (`verify:contract` PASS). Measured: 112 chunks / 640 static edges / 25 cycles, largest 355 KiB, precache 142 / 6,428 KiB, registry data 808 KiB against the 830 KiB allowance, boot 31 chunks / 1,196 KiB — `largestChunkKiB` 354 → 355, `precacheKiB` 6,427 → 6,428 and `boot.maxKiB` 1,195 → 1,196 are the measured cost of the slice module, which the store imports eagerly, not prose.',
    files: [
      'src/hooks/workspaceStore/useBreedingAndTasks.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/hooks/__tests__/breedingAndTasks.test.ts',
      'src/hooks/__tests__/slicePorts.test.ts',
      'src/hooks/workspaceStore/README.md',
      'EXTRACTION_INVENTORY.md',
      'MODULES.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
      'docs/code-spaghetti-audit.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/useBreedingAndTasks.ts',
        requiredSubstrings: [
          'export async function saveTaskAction',
          'afterSave: async ({ row: task, prev, snapshot: currentSnapshot })',
          'export function downloadOfflineIcsForTasksAction',
        ],
        rationale:
          'The calendar hand-off only exists on a new dated chore; loosening that condition would re-offer every saved chore to the calendar, and the export path must stay one shared function.',
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['useBreedingAndTasks({'],
        forbiddenSubstrings: ['const saveTask = useCallback('],
        rationale:
          'A second inline task save would drop the calendar hand-off or the queue/revision/outbox order the controller guarantees.',
      },
    ],
    restorePlaybook: [
      'A new chore with a due date is offered to the calendar only when `autoAddNewTasks` and `includeManualTasks` are both on: Google Calendar queues a confirmation when online, everything else downloads the `.ICS` with the offline fallback copy.',
      'Breeding cascades stay in `useBreeding`; this slice only supplies the adapter facade, the species and the pending-calendar setter, so a cascade change belongs there, not here.',
      '`downloadOfflineIcsForTasks` is shared with the calendar screen: keep it one function and keep its `cancelled` branch silent apart from the cancel notice.',
    ],
  },
  {
    id: 'IMP-281',
    title: 'Workspace Store Split: Species Purges and Task Calendar Surface',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'Q7 of the code-spaghetti audit left `useWorkspaceStore` as one 6,030-line function, and the coverage handoff still had three species-purge actions no test file named. Moving the seeding/purge/factory-reset group out gives those actions a testable seam without mounting the store.',
    summary:
      '`useSpeciesDataActions.ts` takes the whole-snapshot species group that stayed in the store after the backup/migration slice: per-species and all-species seeding, the three purges (all records, testing only, non-testing only), clear-keeping-species and factory reset, with a narrow `replaceSnapshot` port and shared cleanup for removed photos and selections. '+
      '`useTaskCalendarActions.ts` takes the calendar half of the chore surface — .ICS export, Google Calendar connect, refresh, confirm and fallback, the app-link copy and the completion/reschedule/escalation/delete writes — with a three-method task adapter port. '+
      'The store keeps state, persistence and the frozen return literal. `speciesDataActions.test.ts` adds 7 cases for the three previously unnamed purges plus the all-species seed, including the refused-write path.',
    files: [
      'src/hooks/workspaceStore/useSpeciesDataActions.ts',
      'src/hooks/workspaceStore/useTaskCalendarActions.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/hooks/__tests__/speciesDataActions.test.ts',
      'src/hooks/workspaceStore/README.md',
      'MODULES.md',
      'IMPROVEMENTS.md',
      'PROMPT_CHANGES.md',
      'EXTRACTION_INVENTORY.md',
      'docs/README.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/useSpeciesDataActions.ts',
        requiredSubstrings: [
          'seedAllPredefinedSpeciesAction',
          'deleteSpeciesNonTestingDataAction',
          'deleteAllSpeciesRecordsAction',
        ],
        rationale:
          'The three purges must stay named exports so the coverage suite can drive them without mounting the store.',
      },
      {
        filePath: 'src/hooks/workspaceStore/useTaskCalendarActions.ts',
        requiredSubstrings: ['confirmGoogleCalendarSyncAction', 'rescheduleTaskAction'],
        rationale:
          'Splitting the calendar surface must not move delivery back into the store.',
      },
    ],
    restorePlaybook: [
      'A slice takes the shared `SliceCorePorts` bundle and adds only its own narrow adapter port; never pass the 86-member `StorageAdapter` into a slice.',
      'Whole-snapshot actions keep using `replaceSnapshot` and share the removed-photo and cleared-selection cleanup helpers; record-level actions keep the revision → outbox → reload order.',
      'Keep the dynamic imports for sample data, scheduler and the Google client so the store’s eager graph does not grow.',
      'After any slice, run `npm run verify:contract` plus the affected hook suites; the frozen return literal is never edited.',
    ],
  },
  {
    id: 'IMP-282',
    title: 'Workspace Store Split: Shows, Collections and Sync Surface',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'The last three groups still inside `useWorkspaceStore` were the show/feed writes, the dozen record collections that all share one save/delete shape, and every device-transfer action. Splitting them leaves the store as state, persistence and the frozen return literal, so each group can be read and tested on its own.',
    summary:
      '`useShowAndFeedActions.ts` takes the show placement (with its leg deltas) and the feed batch/allocation writes plus the feed-tag biosecurity auto-purge. '+
      '`useCollectionActions.ts` takes the collections that all repeat the same save/delete shape — ledgers, processing logs, project books, contacts, waitlists, reservations, wool, mileage, journal, judges — together with JSON/ZIP backup import and the reservation-sale hand-off, behind the `SliceCorePorts` bundle. '+
      '`useSyncActions.ts` takes the delta import and P2P outbox reconcile, cloud app-folder sync with its manual/retry controls, the pre-upgrade verified backup, backup-folder connect/reauthorize/disconnect, the archived herd bundles and the wiped-storage recovery; the one effect that publishes the background scheduler stays beside the call. The store keeps state, the write queue and the frozen return literal.',
    files: [
      'src/hooks/workspaceStore/useShowAndFeedActions.ts',
      'src/hooks/workspaceStore/useCollectionActions.ts',
      'src/hooks/workspaceStore/useSyncActions.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/hooks/workspaceStore/README.md',
      'MODULES.md',
      'IMPROVEMENTS.md',
      'PROMPT_CHANGES.md',
      'EXTRACTION_INVENTORY.md',
      'docs/README.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/workspaceStore/useShowAndFeedActions.ts',
        requiredSubstrings: ['saveShowAction', 'applyShowLegDeltasAction'],
        rationale:
          'A show placement and its leg deltas must stay one action, so a save can never publish legs that disagree with the placement.',
      },
      {
        filePath: 'src/hooks/workspaceStore/useCollectionActions.ts',
        requiredSubstrings: ['saveLedgerEntry', 'importBackupArchiveBytes'],
        rationale:
          'Every collection save still goes through the same revision → outbox → reload order; backup import must stay in this slice so it keeps using the same queue.',
      },
      {
        filePath: 'src/hooks/workspaceStore/useSyncActions.ts',
        requiredSubstrings: ['importDeltaOperations', 'createAndVerifyPreUpgradeBackup'],
        rationale:
          'The delta import is the only writer of remote operations and the pre-upgrade backup is the only path that verifies before it promises safety.',
      },
    ],
    restorePlaybook: [
      'Slices take the shared `SliceCorePorts` bundle and add only their own narrow ports; never pass the 86-member `StorageAdapter`.',
      'The sync slice never owns the write queue: `enqueueStoreMutation` and the outbox helpers arrive through `SliceCorePorts`, so retry policy has one home.',
      'The background scheduler ref is published by one effect; keep it next to the `useSyncActions` call so it cannot read the scheduler before the call runs.',
      'After any slice, run `npm run verify:contract` plus the affected hook suites; the frozen return literal is never edited.',
    ],
  },
  {
    id: 'IMP-283',
    title: 'Module Status Is the Single Visibility Gate for Screens, Routes and Chunks',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'The module registry listed which modules ship, but nothing read it: flipping a module to `hidden` left its navigation item, keyboard shortcut, shortcut-help row, footer hint, dashboard card, hub block and lazy route chunk all reachable.',
    summary:
      '`isAppRouteEnabled` in `@app/appConfig` is now the one visibility check: a module-backed screen is open only while its registration is `active`, and the shell screens (home, settings, development, prompts, suggestions) always are. `src/App.tsx` filters its navigation, keyboard shortcuts, shortcut help, footer hints and mobile bar through it, mounts a hidden route as All Species before any screen renders so the lazy chunk is never requested, and reconciles the stored route back to home. `?route=` deep links pass the same check inside `resolveDeepLinkableRouteName`, and `SpeciesDashboardScreen` gates its quick-action cards and reorderable hub blocks. Modules with no route needed explicit launcher gates: the wiki / local library (`healthReference`) lost its animal-page launcher, both Settings entry points, its reminder banner and its lazy modal, and its hub cards in all three layouts — the first pass missed those because a modal never passes through route resolution. Registry simplification in the same pass: three unused metadata getters, `getActiveModules` and the unused `label` / `config` registration fields are gone; app identity stays on the guarded `createDefaultAppMetadata` defaults (IMP-216/217). The IMP-158 boot-lock token and the IMP-261 chunk ceiling are re-pinned to what this run ships.',
    files: [
      'src/app/appConfig.ts',
      'src/app/README.md',
      'src/engine/primitives/appConfig.ts',
      'src/domain/deepLinkRoutes.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/App.tsx',
      'src/components/SpeciesDashboardScreen.tsx',
      'src/components/HerdScreen.tsx',
      'src/components/SettingsAndSyncScreen.tsx',
      'src/components/__tests__/moduleGating.render.test.tsx',
      'src/domain/improvementRegistry.ts',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/hydrogen_module_gating.md',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/app/ModuleHider.ts',
        requiredSubstrings: ['export function isAppRouteEnabled', 'isModuleEnabled(config, routeId)'],
        rationale:
          'One predicate is what makes a hidden module disappear everywhere; a second route list in the shell is how a card and a shortcut end up disagreeing.',
      },
      {
        filePath: 'src/App.tsx',
        requiredSubstrings: ['isAppRouteEnabled(store.route) ? store.route : ROUTES.home', 'isAppRouteEnabled(entry.route)'],
        rationale:
          'The guarded `route` is what stops a hidden screen rendering (and fetching its chunk); without it the store route wins the first render.',
      },
      {
        filePath: 'src/components/SpeciesDashboardScreen.tsx',
        requiredSubstrings: ['isAppRouteEnabled(moduleId)', 'HUB_BLOCK_MODULE_IDS'],
        rationale:
          'Cards and hub blocks are the loudest surface: a hidden module that still shows a card sends the owner to a screen the app will bounce back from.',
      },
      {
        filePath: 'src/components/HerdScreen.tsx',
        requiredSubstrings: ["isAppRouteEnabled('healthReference')"],
        rationale:
          'The animal page is the second place a vet asks for a care guide; a hidden library must not leave a launcher that opens nothing.',
      },
      {
        filePath: 'src/components/SettingsAndSyncScreen.tsx',
        requiredSubstrings: ["isAppRouteEnabled('healthReference') && onOpenHealthReference", 'Health Library'],
        rationale:
          'Settings exposes the library twice (header action and backup section); gating only one leaves a second door into a hidden module.',
      },
      {
        filePath: 'src/domain/deepLinkRoutes.ts',
        requiredSubstrings: ['isRouteEnabled?: (route: DeepLinkableRouteName) => boolean'],
        rationale:
          'A `?route=` link to a shelved screen must be rejected at resolution, before the shell has a route to normalise.',
      },
    ],
    restorePlaybook: [
      'Keep `isAppRouteEnabled` as the only route-visibility check; add a new screen by registering its module id in `src/app/appConfig.ts` instead of branching in `App.tsx`.',
      'A module id doubles as its workspace route id, so `isAppRouteEnabled(\'bench\')` and `moduleEnabled(\'bench\')` answer the same question.',
      'A module with no route (the wiki library, the binder print modal) needs a launcher gate wherever it opens; the route guard cannot see it.',
      'Recompute the `src/App.tsx` SHA-256 in `BOOT_ENTRY_LOCK_CHECKSUMS` after any edit to the shell.',
    ],
  },
  {
    id: 'IMP-284',
    title: 'The Pages Publication Pipeline Is a Gated Invariant, Not Prose',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'In the home repository this code publishes the live Pages site on `release`, and `deploy-pages.yml` is Bun-only because an npm/Node switch broke Pages builds before. The rule existed only as a comment in the workflow and as prose in `AGENTS.md`, so a tidy-up could drop the Bun step or swap the toolchain with every other gate still green.',
    summary:
      '`npm run verify:pages-publication` reads `.github/workflows/deploy-pages.yml` and fails when it loses `oven-sh/setup-bun@v2`, the Bun install/build/site-identity commands, `actions/configure-pages@v5`, `actions/upload-pages-artifact@v3`, `actions/deploy-pages@v4`, the `pages: write` permission or the manual `workflow_dispatch` trigger; when any automatic push trigger appears (AI Studio codes on `main`; `release` publishes only on a manual press), or `actions/setup-node`, npm/npx, yarn/pnpm or the site-identity gate through bare Node replaces Bun; or when a `bun run <script>` names a script `package.json` no longer defines. It runs in the `npm run verify` umbrella and as its own `ci.yml` step, so a rename or cleanup that would break the live deploy fails before merge.',
    files: [
      'scripts/verify-pages-publication.ts',
      'package.json',
      '.github/workflows/ci.yml',
      'scripts/README.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'scripts/verify-pages-publication.ts',
        requiredSubstrings: ['oven-sh/setup-bun@v2', 'actions/deploy-pages@v4', 'workflow_dispatch'],
      },
      {
        filePath: '.github/workflows/deploy-pages.yml',
        requiredSubstrings: ['oven-sh/setup-bun@v2', 'bun install', 'bun scripts/verify-site-identity.ts'],
      },
    ],
    restorePlaybook: [
      'Keep Bun and the three Pages actions in `deploy-pages.yml`; if Pages ever moves to Actions-only permanently, change the workflow and this gate together in a request that names them.',
      'Never modernise the Pages path to npm/Node - that switch is what broke Pages builds before.',
    ],
  },
  {
    id: 'IMP-285',
    title: 'Storage Housekeeping Is Its Own Store Slice',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'The photo-footprint, health-repair and database-reset actions are the most destructive code in `useWorkspaceStore`, each writing behind a safety backup, yet they sat inline in the god hook and only the diagnostics panel calls them. The Q7 split had already moved seven sections out, so these 297 lines were the largest remaining coherent block.',
    summary:
      'The eight maintenance actions move to `useDiagnosticsMaintenance.ts` behind a narrow `DiagnosticsMaintenanceStoragePort` (replaceSnapshot, saveAnimalPhotosBatch, the batch photo read, reset/initialize and clean rebuild). The store keeps the snapshot state and the write queue and drops from 3,299 to 3,002 lines. The photo-maintenance and image-optimizer modules stay dynamic imports, so the boot chunk graph is unchanged.',
    files: [
      'src/hooks/useWorkspaceStore.ts',
      'src/hooks/workspaceStore/useDiagnosticsMaintenance.ts',
      'src/hooks/__tests__/diagnosticsMaintenance.test.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['useDiagnosticsMaintenance({', 'resetSelections: () => {'],
        forbiddenSubstrings: ['const analyzePhotoStorageFootprint = useCallback('],
      },
      {
        filePath: 'src/hooks/workspaceStore/useDiagnosticsMaintenance.ts',
        requiredSubstrings: [
          'export interface DiagnosticsMaintenanceStoragePort',
          'purgeCorruptedCachesAndRecoverAction',
          'rebuildCleanDatabase',
          'saveSafetyRollingBackup',
        ],
      },
      {
        filePath: 'src/hooks/__tests__/diagnosticsMaintenance.test.ts',
        requiredSubstrings: ['pruneOrphanAnimalPhotosAction', 'purgeCorruptedCachesAndRecoverAction'],
      },
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: [
          '"chunkCount"',
          '"staticEdges"',
          '"largestChunkKiB"',
          '"precacheKiB"',
          '"maxKiB"',
          '"dataChunkKiB"',
        ],
      },
    ],
    restorePlaybook: [
      'Keep the store delegating to `useDiagnosticsMaintenance`; if a maintenance action grows state of its own, add it to the slice and widen the port, not the store.',
      'Every action here must keep taking a safety rolling backup before a destructive write, and the photo modules must stay dynamically imported so the boot chunk graph does not grow.',
    ],
  },
  {
    id: 'IMP-286',
    title: 'Species Selection Is a Derived, Tested Slice',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'The species view every screen consumes was derived inline in `useWorkspaceStore` across two banner sections, so the isolation rules — which route counts as outside a species, which records belong to it, which animal gets a COI figure — could only be checked by mounting the store.',
    summary:
      '`useSpeciesSelection.ts` now owns the derivation: `buildSpeciesBaseData` runs the selector pass and the non-species short-circuit, `buildSpeciesConflictSummary` counts the herd badges and `buildSpeciesCoiMap` evaluates only the shown animal. `WorkspaceRoute` and `NON_SPECIES_ROUTES` move to a leaf `workspaceRoutes.ts` (re-exported by the store) so no slice imports the store back.',
    files: [
      'src/hooks/useWorkspaceStore.ts',
      'src/hooks/workspaceStore/useSpeciesSelection.ts',
      'src/hooks/workspaceStore/workspaceRoutes.ts',
      'src/hooks/__tests__/speciesSelection.test.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['useSpeciesSelection({', 'extends SpeciesBaseData', 'export type { WorkspaceRoute } from'],
        forbiddenSubstrings: ['const isNonSpeciesRoute = NON_SPECIES_ROUTES.has(route);'],
      },
      {
        filePath: 'src/hooks/workspaceStore/useSpeciesSelection.ts',
        requiredSubstrings: [
          'buildSpeciesBaseData',
          'buildSpeciesConflictSummary',
          'buildSpeciesCoiMap',
          'NON_SPECIES_ROUTES',
        ],
      },
      {
        filePath: 'src/hooks/workspaceStore/workspaceRoutes.ts',
        requiredSubstrings: ['export type WorkspaceRoute', 'export const NON_SPECIES_ROUTES'],
      },
      {
        filePath: 'src/hooks/__tests__/speciesSelection.test.ts',
        requiredSubstrings: ['buildSpeciesBaseData', 'buildSpeciesConflictSummary', 'buildSpeciesCoiMap'],
      },
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: [
          '"chunkCount"',
          '"staticEdges"',
          '"largestChunkKiB"',
          '"precacheKiB"',
          '"maxKiB"',
          '"dataChunkKiB"',
        ],
      },
    ],
    restorePlaybook: [
      'Keep the three builders pure and port-free; if the store needs a new derived collection, add it to `SpeciesBaseData` and its selector here rather than in the store.',
      'Never import `useWorkspaceStore` from a slice: shared route vocabulary belongs in `workspaceRoutes.ts`, because a slice-to-store import closes a cycle the layer gate rejects.',
    ],
  },
  {
    id: 'IMP-287',
    title: 'Any Registered Module Can Be Hidden, Framework or Content',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'The owner needs to ship a build with half-finished modules switched off while the code stays in place, so the hiding unit cannot reserve some ids — every registration, framework or content, route-backed or not, has to answer to `status: hidden` and lose its entry points.',
    summary:
      'Two places still escaped the registry. The pre-registry feature list (`features`) hardcoded `enabled: true` for the six `@features/*` ids, so hiding `csv-importer` or `backup-vault` left a second switch reporting the module on; it is now a view of `APP_MODULES`, reading each legacy id back through the registry, and an invariant test keeps the two answers equal. The import/export hub is a module too, but hiding it only unmounted its route: five banners and the shell\u2019s child screens still called `openImportExportHub`, which set a hidden route and bounced home, leaving dead buttons. `src/App.tsx` now derives `openHubDoor` (undefined while the hub module is hidden) and hands that single opener to the banner buttons, `AsyncErrorToastHost`, All Species, the species hub, Settings and Development; every consumer already renders no door when the opener is absent. The gating suite also sweeps every id in `APP_MODULES`, flips it to `hidden` in a real registration list and proves the real predicate answers false for that id only, so no future registration can be exempt by category.',
    files: [
      'src/app/appConfig.ts',
      'src/App.tsx',
      'src/components/__tests__/moduleGating.render.test.tsx',
      'src/domain/improvementRegistry.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/app/ModuleHider.ts',
        requiredSubstrings: [
          'APP_MODULES.some(',
          "module.status === 'active'",
          'LEGACY_FEATURE_MODULE_IDS.map',
        ],
        rationale:
          'The legacy switches must stay a render of the registry; a second hardcoded `enabled: true` is how a hidden module keeps answering on.',
      },
      {
        filePath: 'src/App.tsx',
        requiredSubstrings: [
          'const openHubDoor = isAppRouteEnabled(ROUTES.importExport) ? openImportExportHub : undefined',
          'onOpenImportExportHub={openHubDoor}',
        ],
        rationale:
          'One derived opener is what removes every import/export door at once; calling the raw callback from a banner leaves a button that navigates nowhere.',
      },
      {
        filePath: 'src/components/__tests__/moduleGating.render.test.tsx',
        requiredSubstrings: ['isModuleEnabled(config, moduleId)', 'pre-registry feature switches'],
        rationale:
          'The sweep is the proof that hiding is category-blind; it fails the moment a registration is exempted or the two switches drift apart.',
      },
    ],
    restorePlaybook: [
      'Never add a `hideable` flag, an always-on list or a category exception: a module the owner cannot hide is a module that cannot ship half-finished.',
      'Read every new module-owned launcher through `isAppRouteEnabled` or an opener derived from it, and pass `undefined` instead of a callback that no-ops.',
      'Keep `features` derived from `APP_MODULES`; if a legacy caller needs a new switch, register the module instead of adding a fourth list.',
      'Recompute the `src/App.tsx` SHA-256 in `BOOT_ENTRY_LOCK_CHECKSUMS` after any edit to the shell.',
    ],
  },
  {
    id: 'IMP-288',
    title: 'Backup Hydration Is Its Own Tested Slice',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'Backup status, export hydration, the native-vault mirror and the pre-destructive safety snapshot sat in the store between the species derivation and the pedigree lookup. Every export and every destructive action depends on them, yet the blank-target and no-bridge fallbacks could only be checked through a mounted store.',
    summary:
      '`useBackupExports.ts` owns the derivation and the two functions the rest of the store depends on: `hydrateSnapshotForExport` (write-queue wait, blank-target fallback, photo hydration through the adapter or cache) and `saveSafetyRollingBackup` (rolling IDB, OPFS vault and native mirror settled together). The builders are plain port-driven functions; the native bridge is optional, so an absent bridge means not mirrored rather than a failed backup.',
    files: [
      'src/hooks/useWorkspaceStore.ts',
      'src/hooks/workspaceStore/useBackupExports.ts',
      'src/hooks/__tests__/backupExports.test.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['useBackupExports({', 'Pedigree neighbourhood lookup'],
        forbiddenSubstrings: ['const hydrateSnapshotForExport = useCallback('],
      },
      {
        filePath: 'src/hooks/workspaceStore/useBackupExports.ts',
        requiredSubstrings: [
          'hydrateSnapshotForExportAction',
          'saveSafetyRollingBackupAction',
          'mirrorSnapshotToNativeVaultIfWrappedAction',
        ],
      },
      {
        filePath: 'src/hooks/__tests__/backupExports.test.ts',
        requiredSubstrings: ['hydrateSnapshotForExportAction', 'saveSafetyRollingBackupAction'],
      },
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: [
          '"chunkCount"',
          '"staticEdges"',
          '"largestChunkKiB"',
          '"precacheKiB"',
          '"maxKiB"',
          '"dataChunkKiB"',
        ],
      },
    ],
    restorePlaybook: [
      'Keep both backup writers in this slice: an export that skips `hydrateSnapshotForExport` loses full-res photos, and a destructive action that skips `saveSafetyRollingBackup` has no undo.',
      'A missing native bridge must stay a soft no-op; only the rolling and OPFS copies decide whether a backup succeeded.',
    ],
  },
  {
    id: 'IMP-289',
    title: 'Pedigree Lookup Is Its Own Slice',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'Loading a pedigree walked three storage tiers inline in the store — the adapter recursion, the bounded LRU of ancestors and the OPFS archive bundles — and the same function also drove the branch-ancestor check. The archive-once-per-session rule was only provable through a mounted store.',
    summary:
      '`usePedigreeLookup.ts` owns `loadPedigreeNeighborhood` (adapter recursion, snapshot breadth-first fallback, LRU parents, OPFS archive fill with one read per key per session) and `checkPedigreeBranchesHaveAncestors`. The cache refs stay in the store so a reload clears them; the functions are plain port-driven builders, and the existing store-level pedigree test still runs the real hook.',
    files: [
      'src/hooks/useWorkspaceStore.ts',
      'src/hooks/workspaceStore/usePedigreeLookup.ts',
      'src/hooks/__tests__/pedigreeLookup.test.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['usePedigreeLookup({', 'Snapshot reload'],
        forbiddenSubstrings: ['const loadPedigreeNeighborhood = useCallback('],
      },
      {
        filePath: 'src/hooks/workspaceStore/usePedigreeLookup.ts',
        requiredSubstrings: [
          'loadPedigreeNeighborhoodAction',
          'checkPedigreeBranchesHaveAncestorsAction',
          'loadedArchiveKeysRef',
        ],
      },
      {
        filePath: 'src/hooks/__tests__/pedigreeLookup.test.ts',
        requiredSubstrings: ['loadPedigreeNeighborhoodAction', 'checkPedigreeBranchesHaveAncestorsAction'],
      },
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: [
          '"chunkCount"',
          '"staticEdges"',
          '"largestChunkKiB"',
          '"precacheKiB"',
          '"maxKiB"',
          '"dataChunkKiB"',
        ],
      },
    ],
    restorePlaybook: [
      'Keep the adapter recursion first and the snapshot walk as its fallback; removing either breaks offline pedigrees.',
      'Keep the archive-key set in the store: reading the same OPFS bundle twice per session is the regression this slice exists to prevent.',
    ],
  },
  {
    id: 'IMP-290',
    title: 'Pressure Samples and Verbose Heartbeats Stop Eating the Crash-Log Window',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'The diagnostics store promised 3/7/14-day retention while two of its own writers filled it: the 30-second heap sampler logged a fresh warning on every tick above 75%, and the 5-minute verbose heartbeat was persisted as a `memory` entry, so 288 heartbeats a day consumed the 500-entry cap in under two days and flushed the 60-slot ring in five hours. The support draft also never explained why the recipient field was blank.',
    summary:
      'Sustained pressure is reported once per condition per 10-minute cooldown (a band change still logs immediately, and a quiet sample never resets the band), and verbose `debug` samples stay in a 30-entry in-memory ring that `listDiagnosticLogs()` merges back in, so they no longer spend persisted slots. The prune walks the `timestampMs` index cursor from the expiry end and then from the newest end instead of materialising every stored row with `getAll()`, reusing the 25-write scheduler introduced by IMP-277 and adding a sweep on every foreground resume. The mail draft is explicitly allowed to open unaddressed, with a body line naming what to do when no support address exists. Measured after merging the write-counter prune: `precacheKiB` 6,446 → 6,447 for the new storage-chunk code, and the prose of this entry moved `dataChunkKiB` 833 → 836; chunks (112), static edges (641), largest chunk (372 KiB), precache entries (142) and the boot ceilings (31 / 1,214 KiB) stayed put.',
    files: [
      'src/storage/crashLogger.ts',
      'src/domain/supportBundle.ts',
      'src/components/DiagnosticsAndSupportPanel.tsx',
      'src/components/CrashErrorBoundary.tsx',
      'src/storage/__tests__/crashLoggerRetention.test.ts',
      'src/storage/__tests__/crashLoggerGlobals.test.ts',
      'src/domain/__tests__/supportBundle.test.ts',
      'src/domain/improvements/registry-part-05.ts',
      'scripts/chunk-budget.json',
      'docs/code-spaghetti-audit.md',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/storage/crashLogger.ts',
        requiredSubstrings: [
          'PRESSURE_LOG_COOLDOWN_MS',
          'shouldLogPressureSample',
          'MAX_IN_MEMORY_DEBUG_ENTRIES',
          'RETENTION_PRUNE_EVERY_N_WRITES',
          "store.index('timestampMs')",
        ],
        rationale:
          'Removing any one of these puts the heartbeat and the 30-second sampler back in front of real errors in a 500-entry window, or returns the prune to a full-store read.',
      },
      {
        filePath: 'src/domain/supportBundle.ts',
        requiredSubstrings: [
          "mailto:${email ? encodeURIComponent(email) : ''}",
          'none configured',
        ],
        rationale:
          'The draft must keep opening with an empty To field while no support address exists, and must say so in the body.',
      },
    ],
    restorePlaybook: [
      'Pressure logs are edge-triggered: a band change logs immediately, a repeat waits out the 10-minute cooldown, and a quiet sample never resets the band (that would flap around the 75% threshold).',
      'Debug-level entries are memory-only by design; `listDiagnosticLogs()` merges the 30-entry buffer back in, so the diagnostics screen and the support bundle still show the trend without spending a persisted slot.',
      'The entry cap is enforced by an index cursor walk from the newest end on every prune; never reintroduce `getAll()` pruning, which reads megabytes at the cap.',
      'No support address is configured yet: the draft is intentionally unaddressed (the address is a framework/hosting concern, not an app constant), and the body tells the user to add the one they were given.',
    ],
  },
  {
    id: 'IMP-291',
    title: 'Framework Capabilities Are Gated Inside the Hub and Settings',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'The owner ships builds with half-finished import/export, sync and calendar capabilities switched off, so hiding one of those modules has to remove its panels, tabs and buttons — not just its route — or a shelved feature stays runnable from the surfaces that never pass through route resolution.',
    summary:
      'Routing the framework modules through `isAppRouteEnabled` painted the doors but left the rooms open: `ImportExportHubScreen` rendered every framework capability with no predicate at all, so hiding `csv-importer`, `ocr-parser`, `backup-vault`, `p2p-sync`, `cloud-sync`, `csv-exporter`, `document-export` or `ics-calendar` changed nothing on screen. The hub now derives one flag per capability: the peer-delta workspace, encryption card and conflict review sit behind `p2p-sync`, the cloud app-folder panel behind `cloud-sync`, the OPFS vault panel and its telemetry tile behind `backup-vault`, the external importer behind `csv-importer`, and the OCR scanner behind `ocr-parser` plus the review queue it stages into. External exporters carry a module map (`EXPORTER_MODULE_IDS`), so each format card disappears with its owner and the exporters tab and workspace vanish once no format module is active; a `?section=` deep link to a hidden workspace falls back to the unified view instead of rendering empty. Settings loses the Calendar Integration subunit, its jump link, the cloud quota alert and the peer/cloud preview notice with the same flags, and `src/App.tsx` derives `calendarModuleEnabled` so the `.ICS` hand-off buttons on the species hub and in Settings, and the online confirmation modal, disappear together with `ics-calendar`. The backup workspace keeps its native JSON/ZIP/SQLite export and restore: that is the app\u2019s own disaster recovery, not an optional format. The hub render test flips each framework id and asserts the surface leaves without breaking the rest. Reading the registry from the hub also splits the shared `appConfig` module into its own chunk, so the measured budgets were re-recorded (113 chunks, 646 static edges, boot 32 chunks / 1,215 KiB, data 841 KiB) and the split is noted in `docs/code-spaghetti-audit.md`. The All Species Gantt was the last `p2p-sync` surface: `SpeciesDashboardScreen` now derives a `p2pSyncEnabled` flag from `isAppRouteEnabled` and `SchedulerGantt` hides its LAN outbox trigger and drawer when the module is off.',
    files: [
      'src/components/ImportExportHubScreen.tsx',
      'src/components/SettingsAndSyncScreen.tsx',
      'src/App.tsx',
      'src/components/SchedulerGantt.tsx',
      'src/components/SpeciesDashboardScreen.tsx',
      'src/components/__tests__/backupExportSurfaces.render.test.tsx',
      'src/components/__tests__/schedulerGantt.render.test.tsx',
      'docs/code-spaghetti-audit.md',
      'src/domain/improvementRegistry.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/components/ImportExportHubScreen.tsx',
        requiredSubstrings: [
          'const EXPORTER_MODULE_IDS',
          "const csvImportEnabled = isAppRouteEnabled('csv-importer')",
          "const peerSyncEnabled = isAppRouteEnabled('p2p-sync')",
        ],
        rationale:
          'The hub is where every framework capability becomes a button; a predicate missing here leaves a hidden module fully usable.',
      },
      {
        filePath: 'src/components/SettingsAndSyncScreen.tsx',
        requiredSubstrings: [
          "const calendarModuleEnabled = isAppRouteEnabled('ics-calendar')",
          "const peerSyncModuleEnabled = isAppRouteEnabled('p2p-sync')",
        ],
        rationale:
          'Settings holds the second door into the calendar and sync modules; gating only the hub would leave its subunit and preview notice behind.',
      },
      {
        filePath: 'src/components/SchedulerGantt.tsx',
        requiredSubstrings: ['p2pSyncEnabled?: boolean', 'p2pSyncEnabled && showP2pDrawer'],
        rationale:
          'The scheduler drawer pairs devices over the LAN; leaving it ungated keeps the peer-sync module reachable from a content screen.',
      },
      {
        filePath: 'src/components/__tests__/backupExportSurfaces.render.test.tsx',
        requiredSubstrings: [
          'ImportExportHubScreen framework-module gating',
          "HIDDEN_MODULES.add('csv-exporter')",
        ],
        rationale:
          'The test is what proves a framework flip reaches the hub instead of only unmounting its route.',
      },
    ],
    restorePlaybook: [
      'Gate a new framework capability at the surface that renders it, not only at its route: the hub and Settings never pass through route resolution.',
      'Map a new external exporter to its owning module in `EXPORTER_MODULE_IDS`; an unmapped card falls back to `importExport` and survives its module being hidden.',
      'Keep native JSON/ZIP/SQLite backup and restore ungated: hiding a format module must never remove the owner\u2019s disaster recovery.',
      'Recompute the `src/App.tsx` SHA-256 in `BOOT_ENTRY_LOCK_CHECKSUMS` after any edit to the shell.',
    ],
  },
  {
    id: 'IMP-292',
    title: 'Store Facades Get Their First Consumer',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'The nine store facades covered the whole store surface and were imported by nothing, so App.tsx still wired the species dashboard field by field and the only record of which store key feeds which callback lived in that boot-locked file. The .ICS download was simultaneously maintained as two near-identical functions in two slices.',
    summary:
      'Q7 follow-through. `src/components/speciesDashboardStoreProps.ts` is the first real consumer of `src/hooks/workspaceStore/storeFacades.ts`: `buildSpeciesDashboardScreenProps` takes the facade `Pick` intersection (shell minus the two keys the shell already narrows, plus animal, photo, backup, sync, species, calendar and husbandry) and returns `ComponentProps<typeof SpeciesDashboardScreen>`, so the prop type of the screen stays the single source of truth and a prop added there fails to compile in the builder. It lives in `src/components/` because `verify:layers` rejects app -> hooks and app -> components and a builder needs both. The wiring moved out of `src/App.tsx` verbatim: the same `void` prefixes, the same `activeSpeciesName` first argument, the same async wrapper, so the screen and its three render suites (screensSmoke, speciesDashboardHub, moduleGating) are untouched. `src/App.tsx` 2,496 -> 2,430 lines, with its SHA-256 regenerated in `BOOT_ENTRY_LOCK_CHECKSUMS` in this commit. The cloned `downloadOfflineIcsForTasksAction` in `useTaskCalendarActions.ts` is deleted: the one in `useBreedingAndTasks.ts` (pinned by IMP-280) is imported by the calendar slice, so the offline copy, the share-sheet fallback and the alarm note have one owner and cannot drift apart. `useTaskCalendarActions.ts` 555 -> 485 lines. Measured: 113 chunks / 646 static edges / 25 cycles, largest chunk 372 KiB, precache 143 entries / 6,448 KiB, boot 32 chunks / 1,214 KiB of the 1,215 KiB ceiling, so every code budget held. The only raise is prose: `dataChunkKiB` 841 -> 845 KiB, which is this entry being rendered into the registry data chunk, and the older numeric pin for that budget is now a shape token so the next entry does not break it.',
    files: [
      'src/components/speciesDashboardStoreProps.ts',
      'src/App.tsx',
      'src/hooks/workspaceStore/useTaskCalendarActions.ts',
      'src/components/README.md',
      'src/domain/improvementRegistry.ts',
      'src/domain/improvements/registry-part-05.ts',
      'scripts/chunk-budget.json',
      'MODULES.md',
      'IMPROVEMENTS.md',
      'docs/plans/handoff-store-facade-adoption.yaml',
    ],
    invariants: [
      {
        filePath: 'src/components/speciesDashboardStoreProps.ts',
        requiredSubstrings: [
          'export function buildSpeciesDashboardScreenProps',
          "from '../hooks/workspaceStore/storeFacades'",
        ],
        rationale:
          'The mapping must stay typed against the facade Picks; accepting the whole store would put every key back in reach of the dashboard.',
      },
      {
        filePath: 'src/App.tsx',
        requiredSubstrings: ['buildSpeciesDashboardScreenProps({'],
        forbiddenSubstrings: ['onCompleteBreedingTask={store.completeBreedingTaskWithOutcome}'],
        rationale:
          'The shell passes the builder its sources, not the 46 dashboard attributes; a hand-wired block coming back is the state this entry replaces.',
      },
      {
        filePath: 'src/hooks/workspaceStore/useTaskCalendarActions.ts',
        requiredSubstrings: ["from './useBreedingAndTasks'"],
        forbiddenSubstrings: ['function downloadOfflineIcsForTasksAction'],
        rationale:
          'One .ICS implementation only: the calendar slice imports the shared function instead of carrying its own copy.',
      },
    ],
    restorePlaybook: [
      'A screen props builder lives in `src/components/` and takes the facade Picks plus the shell callbacks; `src/app/` cannot host it because app may not import hooks or components.',
      '`downloadOfflineIcsForTasksAction` lives in `useBreedingAndTasks.ts`; the calendar slice and the task lists both import it, so a message change happens once.',
      'Regenerate the `src/App.tsx` SHA-256 in `BOOT_ENTRY_LOCK_CHECKSUMS` whenever the dashboard block changes, then re-run `npm run build` and `npm run verify:chunks`.',
    ],
  },
  {
    id: 'IMP-293',
    title: 'Backup File Transfers Are Their Own Slice',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'The last four backup entry points — platform import apply, SQLite export, pre-restore inspection and SQLite import — were inline in a store that already delegated every backup meta, rolling copy and sync action. Two rules lived only in those bodies: a zero-animal serialized file must never leave the browser while the herd is loaded, and a file that replaces the workspace must write a safety rolling backup first.',
    summary:
      '`useBackupFileTransfers.ts` owns `exportSqliteBytes`, `inspectSqliteRestoreBytes`, `importSqliteBytes` and `applyPlatformImportPreview`, as `…Action` functions over ports plus the `useBackupFileTransfers` adapter the store spreads its shared bundle into. The empty-export guard, the pre-restore inspection and the pre-import safety snapshot are each pinned by a unit test, and the adapter port keeps `saveSettings`, `importRawSqliteBytes` and `inspectRawSqliteBytes` optional so a browser without SQLite still fails with its own message instead of a crash. `useWorkspaceStore.ts` 2,529 → 2,340 lines, with no change to the 200-key contract.',
    files: [
      'src/hooks/useWorkspaceStore.ts',
      'src/hooks/workspaceStore/useBackupFileTransfers.ts',
      'src/hooks/__tests__/backupFileTransfers.test.ts',
      'src/hooks/workspaceStore/README.md',
      'src/domain/improvements/registry-part-05.ts',
      'scripts/chunk-budget.json',
      'MODULES.md',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['useBackupFileTransfers({', 'Backups, restores and wipe recovery'],
        forbiddenSubstrings: ['const exportSqliteBytes = useCallback('],
      },
      {
        filePath: 'src/hooks/workspaceStore/useBackupFileTransfers.ts',
        requiredSubstrings: [
          'exportSqliteBytesAction',
          'inspectSqliteRestoreBytesAction',
          'importSqliteBytesAction',
          'Pre-SQLite-import safety snapshot',
        ],
      },
      {
        filePath: 'src/hooks/__tests__/backupFileTransfers.test.ts',
        requiredSubstrings: ['Blocked empty SQLite export', 'saveSafetyRollingBackup'],
      },
      {
        filePath: 'scripts/chunk-budget.json',
        // Shape tokens, not measurements: the bundle moved with the icon re-render and this
        // entry's own rationale says the next slice that moves it turns these keys back into
        // shapes, so the numbers no longer churn here.
        requiredSubstrings: [
          '"chunkCount"',
          '"staticEdges"',
          '"largestChunkKiB"',
          '"precacheKiB"',
          '"maxKiB"',
          '"dataChunkKiB"',
        ],
      },
    ],
    restorePlaybook: [
      'The empty-export guard compares the serialized animal count with the live snapshot; dropping it ships a blank database over a full herd when a save is still in flight.',
      'A SQLite import replaces the workspace, so the safety rolling backup must be written before the adapter is asked to accept the bytes; a platform import is a merge and relies on the conflict resolver instead.',
      '`exportSqliteBytes` waits for the write queue first — that wait is the reason the empty-export guard rarely fires in practice, not an alternative to it.',
    ],
  },
  {
    id: 'IMP-294',
    title: 'Admin Page: The Hide List Read Back as a Chart',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'Before publishing a Pages release the owner flips modules to `hidden` in `src/app/ModuleHider.ts` so half-finished work ships dark, but nothing showed what the registry actually contained: the id list, what each module does, whether it is backed by tests, and — the question that matters at release time — what flipping one to `hidden` really removes. Four ids turned out to gate nothing at all, which is invisible from the file alone.',
    summary:
      'Adds an Admin screen (`src/components/AdminScreen.tsx`, lazy route `admin`) reached from a Quick Launcher at the top of Settings, hosting the existing Prompts Directory and Suggestion Backlog as cards plus the module reference. The chart is read-only and derived: `buildAdminModuleChart()` joins `APP_MODULES` to `ADMIN_MODULE_REFERENCE`, grouped framework-then-content and alphabetical inside each group, and shows registration state, a one-line description, the hide consequence (`Hides the screen` / `Hides its launchers` / `Is this even a thing?`) and the test evidence with the suite file named. `@app/ModuleHider` now exports `FRAMEWORK_MODULE_IDS`, `CONTENT_MODULE_IDS` and `AppModuleId`, and the reference table is a `Record<AppModuleId, ModuleReference>`, so a module added without a row fails `tsc`. Admin itself is registered as a framework module so it appears in its own hide list; hiding it hides the page and its Settings launcher together. The chart module and the shell are two importers of the registry, which made rolldown hoist `app/appConfig`, `app/appConfig.interface` and `@engine/primitives/appConfig` into their own chunks and push boot to 32 chunks — grouping all three into `domain-foundations` in `vite.config.ts` put those bytes back in a chunk boot already loads, keeping boot at 31 chunks / 1,209 KiB. That left `animalConflicts <-> domain-foundations` unreachable, so the ratchet lost one row (25 cycles → 24) instead of gaining one. Writing the `memo` row also found its home-panel reminder ungated: with `memo` hidden the “Memo Pad Notes” alert still rendered and its Open Pad button landed on All Species, so `HomeSpeciesScreen` now suppresses that alert through `isAppRouteEnabled(\'memo\')`.',
    files: [
      'src/components/AdminScreen.tsx',
      'src/components/HomeSpeciesScreen.tsx',
      'src/components/__tests__/adminScreen.render.test.tsx',
      'src/app/adminModuleReference.ts',
      'src/app/__tests__/adminModuleReference.test.ts',
      'src/app/ModuleHider.ts',
      'src/app/README.md',
      'src/components/README.md',
      'src/components/SettingsAndSyncScreen.tsx',
      'src/hooks/useWorkspaceStore.ts',
      'src/App.tsx',
      'src/domain/improvementRegistry.ts',
      'EXTRACTION_INVENTORY.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/app/adminModuleReference.ts',
        requiredSubstrings: ['ADMIN_MODULE_REFERENCE', 'buildAdminModuleChart', 'Is this even a thing?'],
      },
      {
        filePath: 'src/app/ModuleHider.ts',
        requiredSubstrings: ['export type AppModuleId', "'admin',"],
      },
      {
        filePath: 'src/App.tsx',
        requiredSubstrings: ['ROUTES.admin', 'AdminScreen'],
      },
    ],
    restorePlaybook: [
      'The chart is a view of the registry, never a second list: add or remove a module in `FRAMEWORK_MODULE_IDS` / `CONTENT_MODULE_IDS` and `tsc` fails until `ADMIN_MODULE_REFERENCE` has exactly one matching row.',
      'The Admin page must stay read-only. It documents the hide list so a release review can see it; a toggle that writes visibility would split the one-word edit the workflow depends on and desynchronise it from the reviewed diff.',
      'New admin tools are cards on this screen with their own route, not new tabs inside Settings; the Settings launcher is gated on `isAppRouteEnabled(\'admin\')` so hiding the module removes both.',
      'Recompute the `src/App.tsx` SHA-256 in `BOOT_ENTRY_LOCK_CHECKSUMS` after any edit to the shell.',
    ],
  },
  {
    id: 'IMP-295',
    title: 'The Hide List Becomes the Module Hider, With a Written Contract',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'One concept had four names — `appConfig.ts`, `APP_MODULES` with `status: hidden`, `isModuleEnabled` / `isAppRouteEnabled`, and “the hide list” in the new Admin copy — so the owner could not recall what it was called and a second hide mechanism nearly got built. The old name also promised more than it does: hiding cannot block a module\'s code from the runtime, and that difference needs to be written where it is read.',
    summary:
      'Renames `src/app/appConfig.ts` to `src/app/ModuleHider.ts` (imports, vite grouping regex, extraction inventory, both READMEs, registry paths and rationale keys) and states the contract once: `MODULE_HIDER_BEHAVIOUR` lists what hiding removes — the route and its lazy chunk request, navigation, shortcuts, dashboard cards, launchers, and reminders that only open the module — and what it leaves alone: the module code and its precached chunk, storage and migration paths, engines other screens use, and ids nothing reads. The Admin chart renders both lists, so the page and `src/app/README.md` quote one source; `@engine/primitives/appConfig` keeps its content-agnostic `ModuleStatus` unchanged.',
    files: [
      'src/app/ModuleHider.ts',
      'src/app/README.md',
      'src/app/adminModuleReference.ts',
      'src/app/index.ts',
      'src/app/pedigreeAppConfig.ts',
      'src/app/pedigreeAppWiring.ts',
      'src/App.tsx',
      'src/components/AdminScreen.tsx',
      'src/components/HerdScreen.tsx',
      'src/components/HomeSpeciesScreen.tsx',
      'src/components/SettingsAndSyncScreen.tsx',
      'src/components/SpeciesDashboardScreen.tsx',
      'vite.config.ts',
      'EXTRACTION_INVENTORY.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/app/ModuleHider.ts',
        requiredSubstrings: ['MODULE_HIDER_BEHAVIOUR', 'Hiding is a **surface** switch'],
      },
      {
        filePath: 'src/components/ModuleReferenceScreen.tsx',
        requiredSubstrings: ['MODULE_HIDER_BEHAVIOUR', 'Hiding removes', 'Hiding leaves alone'],
      },
      {
        filePath: 'src/app/README.md',
        requiredSubstrings: ['## The Module Hider', '**Hides:**', '**Keeps:**'],
      },
      {
        filePath: 'src/app/adminModuleReference.ts',
        requiredSubstrings: ['MODULE_HIDER_BEHAVIOUR', 'chunk still ships'],
      },
    ],
    restorePlaybook: [
      'Keep the two-sided contract in `MODULE_HIDER_BEHAVIOUR`: if a later change starts dropping a hidden module\'s chunk from the build, the `keeps` list changes in that commit or the README becomes a lie.',
      'The Admin page and the README are a read-back of the Module Hider, never a second switch — hiding stays one word in `src/app/ModuleHider.ts` so the release diff reviews it.',
      '`@engine/primitives/appConfig` stays content-agnostic; the Module Hider is an app-layer name, not an engine contract.',
    ],
  },
  {
    id: 'IMP-296',
    title: 'Admin Owns the Prompts Directory and the Suggestion Backlog',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'The owner wants the admin surfaces to be one switch: with the module that holds the Admin pages hidden, the Prompts Directory and the Suggestion Backlog should go with it, together with anything else that is only for their own use or a coder\'s. They should no longer be launched from Settings.',
    summary:
      'Moves the owner toolkit under Admin: the Prompts and Suggestion Backlog quick launchers are gone from Settings, both screens are registered as framework modules, and `MODULE_OWNERS` makes them follow `admin` — `isRouteVisibleIn` returns false for an owned screen whenever its owner is hidden, whatever the child\'s own status says. `prompts` and `suggestions` leave `SHELL_ROUTE_IDS`, so `?route=` deep links bounce them too, and Developer no longer offers either screen, so an owned screen has exactly one entry point and hiding the cluster cannot leave a button that lands on All Species. The Admin page says the cluster follows one switch, its chart notes “Follows Admin” on both rows, and `moduleHider.test.ts` exercises the rule against a configuration with `admin` hidden because the shipped registry is all `active`.',
    files: [
      'src/app/ModuleHider.ts',
      'src/app/adminModuleReference.ts',
      'src/app/README.md',
      'src/app/__tests__/moduleHider.test.ts',
      'src/App.tsx',
      'src/components/AdminScreen.tsx',
      'src/components/SettingsAndSyncScreen.tsx',
      'src/components/README.md',
      'src/domain/improvementRegistry.ts',
      'src/domain/improvements/registry-part-05.ts',
      'EXTRACTION_INVENTORY.md',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/app/ModuleHider.ts',
        requiredSubstrings: ["MODULE_OWNERS", "prompts: 'admin',", "suggestions: 'admin',"],
      },
      {
        filePath: 'src/app/adminModuleReference.ts',
        requiredSubstrings: ['Follows Admin', 'Suggestion Backlog it owns'],
      },
      {
        filePath: 'src/components/AdminScreen.tsx',
        requiredSubstrings: ['all three screens and their shortcuts together'],
      },
    ],
    restorePlaybook: [
      'Ownership lives in `MODULE_OWNERS`, not in the engine contract: a child is open only while its owner is, so one word in `FRAMEWORK_MODULE_IDS` closes the whole cluster.',
      'Do not re-add a Settings launcher for an owned screen — Admin is the one entry point, which is what makes the single switch true.',
      'Any surface that can open an owned screen must read `isAppRouteEnabled` for it (Developer does), or hiding the owner leaves a dead button behind.',
    ],
  },
  {
    id: 'IMP-297',
    title: 'Herd Registry Props Builder, and Tests for the Facade Seam',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'The herd registry was the second screen wired field by field in `src/App.tsx` — 37 attributes, three of them adapters and a settings patch — and the first builder had no test, so the two things a type cannot catch there (which species name an adapter forwards, and whether a `void` wrapper really returns nothing) were unverified.',
    summary:
      '`src/components/herdScreenStoreProps.ts` is the second consumer of `src/hooks/workspaceStore/storeFacades.ts`: `buildHerdScreenProps` takes the animal, photo, backup, sync, species and husbandry facades and returns `ComponentProps<typeof HerdScreen>`. The herd registry reads no shell key, so the shell facade is deliberately not in its input type; the narrowed snapshot and active species arrive as arguments, and the shell callbacks are the five that belong to `App` (pedigree, withdrawal focus, bench, health reference, constrained device). The wiring moved verbatim, including the `undefined` second argument of `saveAnimal` and every `void` prefix: `src/App.tsx` 2,447 -> 2,403 lines, SHA-256 re-pinned in `BOOT_ENTRY_LOCK_CHECKSUMS` in this commit. `src/components/__tests__/speciesDashboardStoreProps.test.tsx` (3 cases) pins the first builder against a real store on the in-memory adapter rather than a hand-made stub: the species adapters forward the active species name to `moveSpeciesHubBlock`, `reorderSpeciesHubBlocks`, `locateConflictsInHerd` and `migrateAnimalsSpecies`; `onTogglePinSpecies`, the three species deletes, both highlight clears and `onHideSummaryGrid` return `undefined` while the last one still sends `{ showHomeSummaryGrid: false }` with `{ silent: true }`; and unmodified hand-offs stay the same function reference. Measured: 113 chunks / 644 static edges / 24 cycles, `largestChunkKiB` 374 and `precacheEntries` 143 are unchanged, and `precacheKiB` stays 6,472. Two measured raises come from this change: the builder module joins the entry chunk, so `boot.maxKiB` 1,216 -> 1,217, and the entry prose moves `dataChunkKiB` 857 -> 861. The numeric pins in the previous entry are now shape tokens so the next entry does not break them.',
    files: [
      'src/components/herdScreenStoreProps.ts',
      'src/components/__tests__/speciesDashboardStoreProps.test.tsx',
      'src/App.tsx',
      'src/components/README.md',
      'src/domain/improvementRegistry.ts',
      'src/domain/improvements/registry-part-05.ts',
      'scripts/chunk-budget.json',
      'MODULES.md',
      'IMPROVEMENTS.md',
      'docs/plans/handoff-store-facade-adoption.yaml',
    ],
    invariants: [
      {
        filePath: 'src/components/herdScreenStoreProps.ts',
        requiredSubstrings: [
          'export function buildHerdScreenProps',
          "from '../hooks/workspaceStore/storeFacades'",
        ],
        rationale:
          'The mapping must stay typed against the facade Picks; accepting the whole store would put every key back in reach of the herd registry.',
      },
      {
        filePath: 'src/App.tsx',
        requiredSubstrings: ['buildHerdScreenProps({'],
        forbiddenSubstrings: ['requestedConflictFocusNonce={store.requestedHerdConflictNonce}'],
        rationale:
          'The shell passes the builder its sources, not the herd registry attributes; the hand-wired block coming back is the state this entry replaces.',
      },
      {
        filePath: 'src/components/__tests__/speciesDashboardStoreProps.test.tsx',
        requiredSubstrings: [
          'toHaveBeenCalledWith(SPECIES',
          'showHomeSummaryGrid: false }, { silent: true }',
        ],
        rationale:
          'The species forwarding and the silent settings patch are the two wrappers a type cannot protect; the test is what stops them drifting.',
      },
    ],
    restorePlaybook: [
      'Screen props builders live in `src/components/` and take only the facades that screen reads; a screen that reads no shell key leaves the shell facade out of its input type.',
      'Pin adapter behaviour with spies typed through `vi.fn<SpeciesDashboardStore[\'key\']>()` against a mounted store, never against a cast stub.',
      'Regenerate the `src/App.tsx` SHA-256 in `BOOT_ENTRY_LOCK_CHECKSUMS` whenever a route block changes, then re-run `npm run build` and `npm run verify:chunks`.',
    ],
  },
  {
    id: 'IMP-298',
    title: 'The OPFS Leaf Helpers Skip the App Facade',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'The structural-debt handoff names `opfsTempStream` as the single module behind most of the circular chunk edges, because every storage consumer that only wanted `isOpfsSupported` or the safe close/flush helpers imported the Pedigree facade, which imports `@domain/models`. Consumers should reach the engine leaf directly and keep only the temp-file API on the facade.',
    summary:
      '`safeAwaitOpfsClose`, `safeAwaitOpfsFlush` and `isOpfsSupported` are exported by `@engine/storage/opfsStream` already; `opfsTempStream.ts` only re-exported them while also importing `generateUuid` from `@domain/models` for its temp-file names. `localSyncChannels`, `storageProtection`, `capturedIdeasStore`, `offThreadWorkerClient` and `archiveAndImport.worker` now import those three helpers from the engine leaf and keep `getOpfsRoot` / `purgeOpfsTmp` / `writeFileToOpfsDir` / `markTempOpfsFileActive` / `writeTempOpfsFileStreamed` on the facade, so the facade no longer stands between storage and the entry chunk. This is the first slice of `docs/plans/handoff-structural-debt.yaml` row 2: 24 -> 22 allowlisted cycles, 644 -> 642 static edges, same 113 chunks and same boot 31 chunks / 1,216 KiB. The two rows that lost their cycle (`storage-sqlite <-> storage-sync`, `storage-sqlite <-> storage-sync <-> storageProtection`) are deleted from the ratchet rather than kept as accepted debt.',
    files: [
      'src/storage/localSyncChannels.ts',
      'src/storage/storageProtection.ts',
      'src/storage/capturedIdeasStore.ts',
      'src/storage/offThreadWorkerClient.ts',
      'src/storage/archiveAndImport.worker.ts',
      'scripts/chunk-cycle-allowlist.json',
      'scripts/chunk-budget.json',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/storage/localSyncChannels.ts',
        requiredSubstrings: ["safeAwaitOpfsClose, safeAwaitOpfsFlush } from '@engine/storage/opfsStream'"],
      },
      {
        filePath: 'src/storage/storageProtection.ts',
        requiredSubstrings: ["import { isOpfsSupported } from '@engine/storage/opfsStream'"],
      },
      {
        filePath: 'scripts/chunk-cycle-allowlist.json',
        requiredSubstrings: ['"index <-> offThreadWorkerClient <-> storage-sqlite <-> storage-sync"'],
        forbiddenSubstrings: ['"storage-sqlite <-> storage-sync"', '"storage-sqlite <-> storage-sync <-> storageProtection"'],
      },
    ],
    restorePlaybook: [
      'Leaf helpers live in `@engine/storage/opfsStream`; the app facade `src/storage/opfsTempStream.ts` is for the temp-file API that needs pedigree UUIDs, so a consumer that needs only capability or handle hygiene imports the engine directly.',
      'A ratchet row is deleted in the same change that removes its cycle; never re-add one because a later edit made the facade look convenient again.',
      'Boot is untouched by this slice: re-run `npm run build && npm run verify:chunks` after a repoint and compare 31 chunks / 1,216 KiB before touching `scripts/chunk-budget.json`.',
    ],
  },
  {
    id: 'IMP-299',
    title: 'The Verify Sweep Runs the Suite Once, Locally and in CI',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      '`npm run verify` ran the whole vitest suite as `npm test` and then again inside `verify:coverage`, and `ci.yml` repeated the same pair, so every sweep spent about half its time executing the same files twice for one coverage number.',
    summary:
      '`verify:coverage` is `vitest run --coverage` — the same files under the same config, instrumented, with the per-area floors attached — so the bare pass bought nothing. `npm run verify` now runs `lint`, the invariant gates and then `verify:coverage` once, and `ci.yml` runs the coverage step alone. The merge-blocking property is unchanged because the coverage run is the test run: a failing test still fails the job. IMP-008 pinned the literal `npm test` token in `ci.yml`, and superseded entries are still evaluated, so its invariant is re-pinned to `npm run verify:coverage` rather than replaced; this entry forbids the duplicate from returning in either file.',
    files: [
      '.github/workflows/ci.yml',
      'package.json',
      'AGENTS.md',
      'src/domain/improvements/registry-part-01.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'package.json',
        requiredSubstrings: ['npm run lint && npm run verify:improvements', 'npm run verify:coverage'],
        forbiddenSubstrings: ['npm run lint && npm test &&'],
        rationale:
          'One test execution per sweep: the coverage gate already runs every test file, so the verify chain must not call the bare test script again.',
      },
      {
        filePath: '.github/workflows/ci.yml',
        requiredSubstrings: ['npm run verify:coverage', 'npm run verify:improvements'],
        forbiddenSubstrings: ['run: npm test'],
        rationale:
          'CI still has to run the suite and block a merge on a failing test; the coverage step does both in one execution.',
      },
      {
        filePath: 'AGENTS.md',
        requiredSubstrings: ['folded into the coverage step so it runs once'],
        rationale:
          'The documented shortcut has to describe what the sweep actually runs, or the next reader reintroduces the second run.',
      },
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: [
          '"chunkCount"',
          '"staticEdges"',
          '"largestChunkKiB"',
          '"precacheKiB"',
          '"maxKiB"',
          '"dataChunkKiB"',
        ],
        rationale:
          'Every registry entry grows the data chunk, so the ceiling is re-measured here whenever an entry lands; the numbers stay shapes so the next entry does not break them.',
      },
    ],
    restorePlaybook: [
      'Keep one test execution per sweep. A plain suite run is `verify:coverage`; do not reintroduce a bare `npm test` beside it in either the verify chain or `ci.yml`.',
      'A new gate belongs in the verify chain and as its own `ci.yml` step, but never as a second full suite run — the coverage gate already executes every test file.',
    ],
  },
  {
    id: 'IMP-300',
    title: 'The Plan Status Is One Line, Not a Name List',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'The owner reads the chat title and the first lines on a phone, half a screen wide. The startup status listed every open plan filename on every reply, which cost tokens each turn and still left one question unanswered: which handoff is this chat working, and which are another chat holding.',
    summary:
      '`scripts/verify-plans.ts` now prints one line — `PLANS: mine=<topic|none> held=<n> open=<n>` — replacing the old `PENDING:` / `HELD:` / `EXISTING INCOMPLETE:` filename lists. `--mine <label>` matches this chat against the top-level `held_by` markers, so `mine` names the plan this chat holds and `held` counts the plans other chats claimed; `--verbose` prints the names when they are actually wanted. `GEMINI.md` carries the same single-line rule plus a label convention (`c` + six hex of the chat id, or a plain kebab slug), and keeps the deletion rule: a file with no open steps is deleted in the run that finds it, which the gate still fails on.',
    files: [
      'scripts/verify-plans.ts',
      'GEMINI.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'scripts/verify-plans.ts',
        requiredSubstrings: ['PLANS mine=', '--mine', '--verbose'],
      },
      {
        filePath: 'GEMINI.md',
        requiredSubstrings: ['PLANS:', 'held_by:'],
      },
    ],
    restorePlaybook: [
      'The status line stays one line: it is rendered on every reply, so a filename list belongs behind `--verbose`, never in the default output.',
      '`mine` is derived from `held_by` alone; a chat that works a plan without claiming it will read `none`, so claim on the first edit and drop the hold when the plan finishes or is handed off.',
    ],
  },
  {
    id: 'IMP-301',
    title: 'Diagnostics Show Their Retention and Honor a Saved Support Address',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'The capability existed but nothing surfaced it: the panel showed a stored-log count with no cap or window beside it, the support address field was discarded on every panel reload, a cleared pressure band left the last warning dangling, and a support bundle shipped every stored row.',
    summary:
      'The panel now prints the 500-entry cap and the active window under the stored-log count, and the recipient field is persisted through `updateDiagnosticConfig` (empty by default, invalid values stored as empty) so the draft is addressed next time. A quiet sample after pressure logs one memory-cleared line, bundles keep only the newest 200 entries (`MAX_BUNDLE_LOG_ENTRIES`), and `listDiagnosticLogs` reads newest-first through the `timestampMs` index instead of `getAll()`.',
    files: [
      'src/storage/crashLogger.ts',
      'src/domain/supportBundle.ts',
      'src/components/DiagnosticsAndSupportPanel.tsx',
      'src/storage/__tests__/crashLogger.test.ts',
      'src/domain/__tests__/supportBundle.test.ts',
      'src/domain/improvements/registry-part-05.ts',
      'scripts/chunk-budget.json',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/storage/crashLogger.ts',
        requiredSubstrings: ['normalizeSupportEmail', "openCursor(null, 'prev')", 'MAX_IDB_ENTRIES'],
        rationale:
          'Dropping the address normalizer or the capped cursor read brings back a discarded recipient and a full-store read.',
      },
      {
        filePath: 'src/domain/supportBundle.ts',
        requiredSubstrings: ['MAX_BUNDLE_LOG_ENTRIES'],
        rationale:
          'Without the cap a mail bundle grows with the store; 200 newest entries explain a failure without shipping everything.',
      },
    ],
    restorePlaybook: [
      'The recipient is the address the user was given, never a constant: empty stays valid and must keep opening an unaddressed draft.',
      'The bundle cap belongs in `buildRedactedContext`, so text, JSON and ZIP output cannot disagree about how many rows they carry.',
      'Pressure recovery is logged once per cleared band, next to the verbose heartbeat, so an episode has an end line.',
    ],
  },
  {
    id: 'IMP-302',
    title: 'The Sync Outbox and Conflict Log Can No Longer Grow Forever',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'Both IndexedDB stores in the zero-cloud sync path were append-only with no ceiling: a device that kept syncing collected every operation and every conflict, and each append or read materialised the whole store.',
    summary:
      '`sync_outbox` is held to 5000 pending operations and `sync_conflicts` to the newest 200, trimmed inside the same write transaction as the append. The outbox trim is not oldest-first: `buildDeltaFilePayload` records the highest logical counter each written delta file carried, and only local operations at or below that counter may be dropped, so peer rows and unexported work always survive. A shortfall is not a quiet log line: when nothing can be trimmed the append raises a sticky `Sync Outbox Is Full` toast that says sync has stopped draining. Any shortfall is also reported as a warning naming the dropped and kept counts.',
    files: [
      'src/storage/localSyncChannels.ts',
      'src/storage/__tests__/localSyncChannelsCaps.test.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/storage/localSyncChannels.ts',
        requiredSubstrings: [
          'MAX_SYNC_OUTBOX_OPERATIONS',
          'MAX_SYNC_CONFLICT_ENTRIES',
          'selectExportedOperationsToTrim',
          'recordExportedSyncOperations',
          'Sync Outbox Is Full',
        ],
        rationale:
          'Removing either constant returns the store to unbounded growth, and losing the exported proof or the selector turns the trim back into data loss.',
      },
    ],
    restorePlaybook: [
      'The conflict log is a review record, not user data: keep the newest 200 and drop the oldest inside the append transaction.',
      'The outbox trim may only drop local operations whose logical counter a written delta file already carried; an over-cap outbox with nothing proven exported keeps everything and warns.',
      'Do not raise either cap to hide a trim: a store at the ceiling means the outbox is not draining, which is the real fault.',
    ],
  },
  {
    id: 'IMP-303',
    title: 'Milestones Are Progress Notes, Not Stopping Points',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'The handoff policy read as a checkpoint: agents paused at each milestone to run the full gates and commit, and the backlog gate was being read as a project-wide lock instead of the owner intake rule.',
    summary:
      'The handoff execution policy now states that progress updates are note edits, gates and the commit are batched to the end of the run, and no milestone is a stopping point. The backlog gate says in its own file and in both backlog prompts that it governs the owner intake of new ideas and is not a global rule for agents.',
    files: [
      'GEMINI.md',
      'prompts/resume_backlog_plan_prompt.md',
      'prompts/start_new_backlog_prompt.md',
      'docs/plans/suggestions-backlog.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'GEMINI.md',
        requiredSubstrings: ['not a stopping point'],
        rationale:
          'Without this the execution policy reads as permission to halt at every milestone again.',
      },
      {
        filePath: 'prompts/resume_backlog_plan_prompt.md',
        requiredSubstrings: ['not a stopping point'],
        rationale:
          'The resume workflow is where the checkpoint wording used to make a green milestone end the run.',
      },
      {
        filePath: 'docs/plans/suggestions-backlog.md',
        requiredSubstrings: ['not a global rule'],
        rationale:
          'The gate must say it is the owner intake rule, or agents keep treating an open handoff as a lock on unrelated repair work.',
      },
    ],
    restorePlaybook: [
      'Keep the gate one-at-a-time for the owner intake of new ideas; it never blocks maintenance, tests or repairs.',
      'A milestone writes progress into the handoff and the next one starts immediately; gates, registry entry and commit land once per run.',
    ],
  },
  {
    id: 'IMP-304',
    title: 'Developer Console Props Builder',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'The developer console is the one screen that can overwrite, repair and purge the whole workspace, and its wiring was the longest block left in `src/App.tsx`: 36 attributes spanning six facets of the store. A shell that owns that map is exactly where a repair button can be wired to the wrong store key without any type noticing.',
    summary:
      '`src/components/developmentScreenStoreProps.ts` is the third consumer of `src/hooks/workspaceStore/storeFacades.ts`: `buildDevelopmentScreenProps` takes the shell (minus the narrowed snapshot), backup, sync, photo, species and data facades and returns `ComponentProps<typeof DevelopmentScreen>`. The shell keeps only what belongs to it — the snapshot it already holds, the active species name for `locateConflictsInHerd`, the device capability controller, back-to-settings and the import/export hub. The prompts directory and suggestions backlog stay out of the block because Admin owns both (IMP-296). The wiring moved verbatim, every `void` prefix and the three whole-workspace reset wrappers included: `src/App.tsx` 2,403 -> 2,371 lines, SHA-256 re-pinned in `BOOT_ENTRY_LOCK_CHECKSUMS` in this commit. Measured: 113 chunks / 642 static edges / 22 cycles, `largestChunkKiB` 375, `precacheEntries` 128 and `precacheKiB` 5,203 are unchanged. Two measured raises: the builder joins the entry chunk, so `boot.maxKiB` 1,218 -> 1,219, and this entry prose moves `dataChunkKiB` 874 -> 877.',
    files: [
      'src/components/developmentScreenStoreProps.ts',
      'src/App.tsx',
      'src/components/README.md',
      'src/domain/improvementRegistry.ts',
      'src/domain/improvements/registry-part-05.ts',
      'scripts/chunk-budget.json',
      'MODULES.md',
      'IMPROVEMENTS.md',
      'docs/plans/handoff-store-facade-adoption.yaml',
    ],
    invariants: [
      {
        filePath: 'src/components/developmentScreenStoreProps.ts',
        requiredSubstrings: [
          'export function buildDevelopmentScreenProps',
          "from '../hooks/workspaceStore/storeFacades'",
        ],
        rationale:
          'The mapping must stay typed against the facade Picks; accepting the whole store would put every key back in reach of the developer console.',
      },
      {
        filePath: 'src/App.tsx',
        requiredSubstrings: ['buildDevelopmentScreenProps({'],
        forbiddenSubstrings: ['onRepairDatabaseHealth={store.runHealthCheckAndRepair}'],
        rationale:
          'The shell passes the builder its sources; the repair, purge and reset buttons must keep their one mapping, not a second hand-wired block.',
      },
    ],
    restorePlaybook: [
      'Screen props builders live in `src/components/` and take only the facades that screen reads; the shell keeps the snapshot, the active species and its own navigation callbacks.',
      'The developer console writes workspace-wide state: keep `runHealthCheckAndRepair`, `purgeCorruptedCachesAndRecover` and the three reset actions in the data and species facades, never inline in the shell.',
      'Regenerate the `src/App.tsx` SHA-256 in `BOOT_ENTRY_LOCK_CHECKSUMS` whenever a route block changes, then re-run `npm run build` and `npm run verify:chunks`.',
    ],
  },
  {
    id: 'IMP-305',
    title: 'Screens Reach the Store Only Through the Facades',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'The store facades were advice, not a rule: a component could still import `useWorkspaceStore` for a type or a key no facade claimed, so the seam depended on reviewers noticing. The owner asked for it to be enforceable.',
    summary:
      '`storeFacades.ts` now also exports the shapes screens render (`ActiveSpeciesData`, `BreedingTaskCheckoffAction`, `WorkspaceRoute`), so naming a type no longer means importing the 2,500-line store module. Thirty component files (screens, panels, render suites) and both store-props builders were repointed at the facade door. `scripts/verify-facades.ts` is the rule itself: any file under `src/components/` outside `__tests__` that imports the store fails, and a `*StoreProps.ts` builder that reads no facade fails, wired into `npm run verify` as `verify:facades`. Suites keep the real store on purpose — they build one to render against.',
    files: [
      'src/hooks/workspaceStore/storeFacades.ts',
      'scripts/verify-facades.ts',
      'package.json',
      'src/components/SpeciesDashboardScreen.tsx',
      'src/components/speciesDashboardStoreProps.ts',
      'src/components/herdScreenStoreProps.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'scripts/verify-facades.ts',
        requiredSubstrings: ['STORE_IMPORT', 'workspaceStore/storeFacades', 'verify:facades'],
      },
      {
        filePath: 'src/hooks/workspaceStore/storeFacades.ts',
        requiredSubstrings: ['ActiveSpeciesData', 'WorkspaceRoute'],
      },
      {
        filePath: 'package.json',
        requiredSubstrings: ['verify:facades'],
      },
    ],
    restorePlaybook: [
      'A component takes its data from the facades; a shape it merely names is exported from the facade module too, never imported from the store.',
      'A new screen adds a `*StoreProps.ts` builder that reads the facade Picks and returns `ComponentProps<typeof Screen>`, which is the only place the store key to prop mapping belongs.',
      'Tests stay exempt: they build a real store to render against, which is the opposite direction from a component reaching into one.',
    ],
  },
  {
    id: 'IMP-306',
    title: 'The Last App Config Compat Shim Is Gone',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      '`src/app/pedigreeAppConfig.ts` was a 22-line re-export of `@app/ModuleHider` kept for pre-registry importers; after the Module Hider rename it was the only remaining double name for the same registry.',
    summary:
      'Deletes the shim and points its three importers (`useWorkspaceStore`, `SettingsAndSyncScreen`, `alpha3ModularWiring.test`) at `@app/ModuleHider`, which exports the same `PEDIGREE_APP_CONFIG`, `APP_MODULES` and `isAppRouteEnabled`. The registry entries and rationale that tracked the shim now track the module that owns the registry, and the `src/app/README.md` row is gone so `verify:readmes` stays honest.',
    files: [
      'src/app/ModuleHider.ts',
      'src/hooks/useWorkspaceStore.ts',
      'src/components/SettingsAndSyncScreen.tsx',
      'src/app/README.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ["'../app/ModuleHider'"],
      },
      {
        filePath: 'src/app/README.md',
        requiredSubstrings: ['ModuleHider.ts'],
        forbiddenSubstrings: ['pedigreeAppConfig.ts'],
      },
    ],
    restorePlaybook: [
      'One name per registry: an importer reads `@app/ModuleHider`, and a compat re-export is not re-added to spare an import edit.',
      'If an external consumer needs the old path, it needs a deprecation note and a removal date — not a silent second door.',
    ],
  },
  {
    id: 'IMP-307',
    title: 'Import and Export Formats Are Separate Modules',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'The owner hides half-finished formats one at a time. A single document-export or csv-exporter switch took five unrelated formats with it, so a broken Evans import could only be shelved by hiding every spreadsheet and JSON import too.',
    summary:
      'Import and export now carry one framework module per logical format family instead of three coarse groups. HerdBoss is one module on purpose (`herdboss`), because its importer and its transfer-table bundle are the same round trip; Evans charts are their own importer (`evans-importer`) and their own export (`evans-export`); pedigree cards (`pedigree-cards`), the printable binder (`binder-export`) and the normalized report DTO (`report-dto`) each leave alone. `csv-exporter` keeps the two spreadsheet formats and `ics-calendar` the calendar feed. `EXPORTER_MODULE_IDS` maps every card to its module, and `IMPORTER_MODULE_FLAGS` filters the Source Platform selector, so hiding HerdBoss leaves the Evans and spreadsheet entries selectable and vice versa. The universal importer became two registered descriptors over one shared parser: `UniversalPedigreeImporter` reads spreadsheets and JSON only and `EvansPedigreeImporter` reads Evans `.HTM` charts only, each warning when handed the other family, so a hidden format cannot be imported through its sibling. The hub renders the external importer while any of the three importer modules is active, and the OCR scanner with the queue it stages into. The Admin module chart gains a row per new id and its csv-importer, csv-exporter, backup-vault, ics-calendar, ocr-parser, p2p-sync and cloud-sync rows now read `Hides its launchers` instead of `Is this even a thing?`, because the earlier gating pass made those switches real. The hub test flips every id and asserts only that family leaves, and the importer suite proves the two descriptors do not import each other\u2019s files.',
    files: [
      'src/app/ModuleHider.ts',
      'src/app/adminModuleReference.ts',
      'src/app/README.md',
      'src/components/ImportExportHubScreen.tsx',
      'src/components/ExternalImporterPanel.tsx',
      'src/components/__tests__/backupExportSurfaces.render.test.tsx',
      'src/components/__tests__/adminScreen.render.test.tsx',
      'src/domain/importers/registry.ts',
      'src/domain/importers/universalPedigreeImporter.ts',
      'src/domain/__tests__/resilienceAndUniversalImport.test.ts',
      'docs/code-spaghetti-audit.md',
      'src/domain/improvements/registry-part-05.ts',
      'scripts/chunk-budget.json',
      'MODULES.md',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/app/ModuleHider.ts',
        requiredSubstrings: ["'herdboss'", "'evans-importer'", "'evans-export'"],
        rationale:
          'A coarse module re-added here would collapse the per-format switches again.',
      },
      {
        filePath: 'src/app/adminModuleReference.ts',
        requiredSubstrings: ["id: 'herdboss'", "id: 'report-dto'"],
        rationale:
          'The Admin chart is a Record over AppModuleId, so every format module must stay described with its real hide effect.',
      },
      {
        filePath: 'src/components/ImportExportHubScreen.tsx',
        requiredSubstrings: ['const EXPORTER_MODULE_IDS', 'const IMPORTER_MODULE_FLAGS'],
        rationale:
          'Every format card and every importer entry must resolve its owning module through these lists.',
      },
      {
        filePath: 'src/domain/importers/registry.ts',
        requiredSubstrings: ['EvansPedigreeImporter', 'UniversalPedigreeImporter'],
        rationale:
          'Two importers share one parser but stay separately registered, which is what lets each be hidden on its own.',
      },
      {
        filePath: 'src/components/__tests__/backupExportSurfaces.render.test.tsx',
        requiredSubstrings: [
          "HIDDEN_MODULES.add('herdboss')",
          "HIDDEN_MODULES.add('evans-importer')",
        ],
        rationale:
          'The test is what proves a per-format flip reaches the hub and the importer selector.',
      },
    ],
    restorePlaybook: [
      'Keep HerdBoss one module: its importer and transfer bundle are a single round trip.',
      'Give each new format its own module id, map it in `EXPORTER_MODULE_IDS` or `IMPORTER_MODULE_FLAGS`, and add its row to `ADMIN_MODULE_REFERENCE` with the real hide effect.',
      'The shared pedigree parser takes a scope argument. Add a format branch behind that scope, not a runtime module lookup in `src/domain/`.',
      'Render the external importer while any importer module is active, and keep the OCR scanner tied to the queue it stages into.',
    ],
  },
  {
    id: 'IMP-308',
    title: 'The Two Static Audits Are Preflight Steps, Not Pasted Text',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'The structural and low-RAM audits existed only as prompt text pasted into a chat, so every run invented its own scope, output path and wording — and a read-only audit is exactly the kind of step that must not start from scratch each time.',
    summary:
      '`spaghetti-audit` and `memory-audit` are `REUSABLE` Phase A steps with prompt files, mate readmes and manifest entries, rendered into the launcher and wiring table by the generator. Both are read-only by contract: the only writes are `prompts/preflight/uni/reports/<name>.md` (capped at 60 lines) and one appended `_triage.md` line, both committed in the step\'s own commit so the launcher\'s clean-tree rollback never sees an untracked report. Scope, exclusions (`import/`, `old/`, `docs/archive/`) and the known-intentional pattern lists — crash-logger one-shot handlers, storage-protection connectivity pair, popup-template listeners, capped ideas store, tesseract worker, full-snapshot hydration, Kotlin `removeCallbacks` — are written into the prompts, so a re-run reports new drift instead of re-litigating settled decisions. The Prompts Directory treats `reports/` as output rather than prompts, and the launcher readme no longer copies module counts by hand.',
    files: [
      'prompts/preflight/uni/run/spaghetti-audit.md',
      'prompts/preflight/uni/run/memory-audit.md',
      'prompts/preflight/uni/run/read/spaghetti-audit-readme.md',
      'prompts/preflight/uni/run/read/memory-audit-readme.md',
      'prompts/preflight/uni/manifest/preflight.manifest.json',
      'prompts/preflight/uni/pf-launcher-uni.md',
      'prompts/preflight/uni/pf-launcher-uni-wiring.md',
      'prompts/preflight/uni/pf-launcher-uni-readme.md',
      'src/domain/promptsCatalog.ts',
      'src/domain/__tests__/promptsCatalog.test.ts',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'prompts/preflight/uni/manifest/preflight.manifest.json',
        requiredSubstrings: ['"id": "spaghetti-audit"', '"id": "memory-audit"'],
        rationale:
          'The manifest is the single source of truth for the launcher: dropping either id removes the step from every generated file at once.',
      },
      {
        filePath: 'prompts/preflight/uni/run/spaghetti-audit.md',
        requiredSubstrings: ['Read-Only Lock', 'SPAGHETTI: FLAG', 'reports/spaghetti-audit.md'],
        rationale:
          'The lock line and the report path are the whole contract: without them the step starts editing source or writes nowhere reproducible.',
      },
      {
        filePath: 'prompts/preflight/uni/run/memory-audit.md',
        requiredSubstrings: ['Read-Only Lock', 'MEMORY: FLAG', 'reports/memory-audit.md'],
        rationale:
          'Same contract for the memory audit, plus its own triage wording so the two audits cannot overwrite each other\'s status line.',
      },
      {
        filePath: 'src/domain/promptsCatalog.ts',
        requiredSubstrings: ["'reports'"],
        rationale:
          'Audit output is not a prompt: without the exclusion the Prompts Directory lists reports as executable instructions and the inventory test fails.',
      },
    ],
    restorePlaybook: [
      'Keep both steps read-only. A finding is reported and returned; fixing it is a separate request with its own diff and gates.',
      'Commit the two report files with the step. The launcher halts a run whose tree starts dirty, so an untracked report blocks every later step.',
      'Never copy module or step counts into `pf-launcher-uni-readme.md` by hand: `gen-preflight.mjs` renders them, and a hand-copied number goes stale the next time a step is added.',
    ],
  },
  {
    id: 'IMP-309',
    title: 'The Module Unit Has Its Own Page',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'The owner asked for the module chart to leave the Admin page and become a page of its own, linked from the Admin tool list, with a quick jump to the framework and content halves — the Admin page was carrying a full registry table it could not read as a tool list.',
    summary:
      'The chart moves to `ModuleReferenceScreen` on its own `modules` route, opened from a third Admin tool card; Admin drops the two module tables plus the hide-behaviour and legend blocks and keeps only its doors. The new page prints the same chart from `buildAdminModuleChart()` and adds a jump bar that scrolls to either group in place, so the summary line keeps counting the whole registry instead of a filtered view. `modules` is registered as a framework module owned by `admin` (`MODULE_OWNERS`), so hiding the owner toolkit still takes every screen at once, and the Admin copy names the third screen it owns. `src/App.tsx` gained one lazy route and lost a footer hint, so `BOOT_ENTRY_LOCK_CHECKSUMS` was regenerated in the same change. The new lazy chunk re-rolled placement around `domain/animalConflicts` and produced an `animalConflicts <-> domain-foundations` cycle the ratchet rejected; grouping that file into `domain-foundations` where `dataHealthCheck` already sits fixed it, and the ratchet tightened: 113 chunks, 642 → 637 static edges, 22 → 21 cycles, boot 31 → 30 chunks at 1,219 KiB, with the stale `animalConflicts <-> domain-foundations <-> index` allowlist row and its boot-list entry deleted.',
    files: [
      'src/components/ModuleReferenceScreen.tsx',
      'src/components/AdminScreen.tsx',
      'src/app/ModuleHider.ts',
      'src/app/adminModuleReference.ts',
      'src/hooks/workspaceStore/workspaceRoutes.ts',
      'src/App.tsx',
      'vite.config.ts',
      'scripts/chunk-cycle-allowlist.json',
      'scripts/chunk-budget.json',
      'src/domain/improvementRegistry.ts',
      'src/components/README.md',
      'src/domain/improvements/registry-part-05.ts',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/app/ModuleHider.ts',
        requiredSubstrings: ['modules: \'admin\'', '\'modules\','],
      },
      {
        filePath: 'vite.config.ts',
        requiredSubstrings: ['dataHealthCheck|animalConflicts'],
      },
      {
        filePath: 'src/components/ModuleReferenceScreen.tsx',
        requiredSubstrings: ['buildAdminModuleChart', 'aria-controls', 'scrollIntoView'],
      },
      {
        filePath: 'src/components/AdminScreen.tsx',
        requiredSubstrings: ['onOpenModules', 'Module reference'],
      },
      {
        filePath: 'src/App.tsx',
        requiredSubstrings: ['ModuleReferenceScreen', 'modules: \'Module Reference\''],
      },
    ],
    restorePlaybook: [
      'Admin stays a list of doors: a new operator surface is a card that opens an existing screen, never a table rendered in place.',
      'A page owned by the admin cluster is registered in `FRAMEWORK_MODULE_IDS` and listed in `MODULE_OWNERS` as `admin`, so one word still hides the whole toolkit.',
      'The module chart reads `buildAdminModuleChart()` only; the copy for a module lives in `@app/adminModuleReference`, where the compiler requires an entry per registered id.',
    ],
  },

  {
    id: 'IMP-314',
    title: 'Shows, Feed Lots and the Biosecurity Purge Are Tested Where They Cascade',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'A show result edits the animal that earned the legs, a feed allocation consumes the lot it was charged to and can top up the cage, and the biosecurity purge deletes tag photos while keeping the lot numbers. `useShowAndFeedActions` was the last workspace-store slice with almost no coverage — 6.75% of statements — so a cascade that half-saved would only show up in a barn.',
    summary:
      'Adds `showAndFeedActions.test.ts` (20 cases) driving the slice through its real ports and a recording adapter. Shows: a saved show is trimmed, empty result rows are dropped, the roster merges entered ids with result ids, and leg deltas land on each animal in the same mutation; an edit takes legs back without dropping below zero and skips an animal that is missing from the snapshot or already at zero; a refused save returns false and reports `save show "…"`; deleting a show reverses every leg. Feed lots: blanks trim, negatives clamp, a blank purchase date defaults to today, a blank unit to lbs, edits keep `id`/`createdAt`, and a refused save reports `save feed batch …`; deleting a lot tombstones each allocation charged to it. Allocations: a missing lot aborts with `Selected feed batch no longer exists.`, a new one deducts `remainingQuantity`, fills the unit/date/label defaults and syncs a cage lot name and stock, while an edit re-deducts nothing and a non-cage target is never written; deleting restores stock capped at the lot total, and a zero-quantity row leaves it alone. Purge: no snapshot, the manual-only window (and its silent form), the no-expired-photos answer, the refusal to purge a lot before its number is indexed, the real purge with a bumped revision and recorded diff, and a failed write that reports and returns zeros. `src/hooks/workspaceStore/useShowAndFeedActions.ts` goes 6.75% to 91.89 statements, 74.21 branches, 84.90 functions, 95.41 lines. Hooks rise 69.89/53.37/60.39/71.32 to 72.91/56.91/64.63/74.34, so the hooks floors move to 71/55/63/73 and the global floors to 73/62/64/75; components (63.08/54.92/54.67/64.79) and storage (62.05/48.59/56.38/63.85) also had a whole point of headroom and move to 62/53/53/63 and 61/47/55/62. Totals are 74.17/63.20/65.22/76.01 over 1,897 tests in 217 files. The prose this entry adds is what grows the registry data chunk, so this commit records the measured ceiling (`--write-budget`): `dataChunkKiB` 826 to 831, with every code budget unchanged. Three findings worth keeping: outbox operations are snake_case (`entity_type`, `field_name`) even though the write APIs take camelCase, so an assertion written against the API names silently reads `undefined`; the purge refuses any lot without a trimmed `lotNumber`, so an “expired” fixture that never set one tests the skip, not the window; and the cage top-up only runs for `targetType: “cage”` with `syncLinkedCageFeed`, so an allocation edit must not be read as a second deduction.',
    files: [
      'src/hooks/__tests__/showAndFeedActions.test.ts',
      'vitest.config.ts',
      'scripts/chunk-budget.json',
      'src/domain/improvements/registry-part-05.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/__tests__/showAndFeedActions.test.ts',
        requiredSubstrings: [
          'Selected feed batch no longer exists.',
          'Biosecurity auto-purge is set to Manual Only (0 days).',
          'Feed allocation removed and batch stock restored.',
        ],
        rationale:
          'These are the refusals and receipts a breeder sees around feed stock; losing them would leave the abort, the manual-only window and the restore path untested.',
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: [
          "'src/hooks/**': { statements:",
          "'src/storage/**': { statements:",
          "'src/components/**': { statements:",
        ],
        rationale:
          'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.',
      },
      {
        filePath: 'src/hooks/workspaceStore/useShowAndFeedActions.ts',
        requiredSubstrings: ['export async function saveShowAction', 'purgeExpiredFeedTagPhotosPure'],
        rationale:
          'The suite drives these two entry points; a rename that leaves the tests pointing at nothing must fail the ledger gate rather than pass silently.',
      },
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: ['"dataChunkKiB":'],
        rationale:
          'Shape token, not a number: IMP-315 owns the current ceiling, so the next ratchet edits one place rather than history.',
      },
    ],
    restorePlaybook: [
      'Outbox operations persist snake_case keys (`entity_type`, `entity_uuid`, `field_name`); assert on those, not on the camelCase names `createOutboxOperation` accepts.',
      'The biosecurity purge needs a photo payload, an indexed lot number and a capture date past the window; a fixture missing any of those exercises a skip branch instead of the purge.',
      'An allocation edit never re-deducts stock, and the cage top-up is gated on `syncLinkedCageFeed` plus a cage target; assert the batch and cage writes separately so a half-applied cascade is visible.',
      'Keep raising a floor only in the commit that adds the test which earned it, and leave an area\'s floor alone when nothing in that area moved.',
    ],
  },
  {
    id: 'IMP-315',
    title: 'The Flat Collections Are Tested Where They Normalise and Tombstone',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'Every breeder record outside the animal/litter core — money, clients, reservations, wool, mileage, journal, judges and CRM reminders — is saved through the same `saveEntityRecord` path with its own normaliser. Those normalisers decide what a blank title, a negative weight or a stale status becomes, and a delete that stops sending `__delete__` leaves other devices showing a record that no longer exists, so the flat collections need the same coverage as the cascading slices.',
    summary:
      'Adds `collectionActions.test.ts` (22 cases) covering the flat collections through the real controller and a recording adapter. Ledger: a new income entry trims its title, vendor and notes, defaults a blank date to today, clamps a negative amount to zero, resolves `revenue`/`Feed & Hay` to income/feed, and its receipt payload never reaches the outbox; a refused save returns false and reports `save ledger entry …`; deleting records a `ledgerEntry` tombstone. Processing: live 4,000 g dressed 2,000 g derives a 50% dress-out, a blank title becomes `Processing Batch`, `harvested` normalises to `Processed`, a zero animal count clamps to one and a negative pelt count to zero, while an entered percentage survives when the weights cannot derive one. Project books default the year and start date to today, keep only `Active`/`Completed`, coerce `ffa` to `FFA` and normalise feed logs. Clients dedupe trimmed tags case-sensitively and fall back to `Buyer`/`sms`/`pet_buyer`; a waitlist row takes the linked client name, clamps rank 0 to 1 and drops a zero budget. Reservations number `SA-0004` after an existing `SA-0003`, resolve the buyer, suggest `Deposit Paid` below the full price, and advance a linked Active waitlist entry to `Fulfilled` on pickup while a cancelled reservation leaves its entry untouched. Wool, mileage and journal rows fall back to the active species, replace an invalid date with today, default the IRS rate and clamp ratings and negative weights; the judge notebook defaults `ARBA`, normalises `accepted` to `Bid Accepted`, drops an end date before the show and rounds money, miles and the default rate. The CRM reminder becomes a task named after its linked animal and reports its outbox diff, and a refused task write returns false. `useCollectionActions.ts` goes 42.47% to 78.37 statements, 73.02 branches, 82.81 functions, 79.52 lines. Hooks rise 72.91/56.91/64.63/74.34 to 75.11/60.75/70.94/76.76, so their floors move to 74/59/69/75; totals are 74.36/63.47/65.86/76.23 over 1,919 tests in 218 files. Global, domain, components, storage and engine floors stay put because no whole point was earned outside hooks.',
    files: [
      'src/hooks/__tests__/collectionActions.test.tsx',
      'vitest.config.ts',
      'src/domain/improvements/registry-part-05.ts',
      'scripts/chunk-budget.json',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/__tests__/collectionActions.test.tsx',
        requiredSubstrings: [
          'Saved waitlist entry #1 for Ada Lovelace.',
          'Saved reservation SA-0004 (Ada Lovelace).',
          'Added Master Task: Call about deposit',
        ],
        rationale:
          'These receipts prove the normalisers, the agreement numbering and the CRM task name are still asserted, not just the row shape.',
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: [
          "'src/hooks/**': { statements:",
          "'src/storage/**': { statements:",
          "'src/components/**': { statements:",
        ],
        rationale:
          'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet.',
      },
      {
        filePath: 'src/hooks/workspaceStore/useCollectionActions.ts',
        requiredSubstrings: ['export function useCollectionActions', 'createCrmReminderTask'],
        rationale:
          'The suite drives these entry points; a rename that leaves the tests pointing at nothing must fail the ledger gate rather than pass silently.',
      },
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: ["\"dataChunkKiB\":"],
        rationale:
          'Shape token, not a number: IMP-316 owns the current ceiling, so the next ratchet edits one place rather than history.',
      },
    ],
    restorePlaybook: [
      'Assert the persisted row, not the draft: builders trim, default and clamp, so a fixture that already looks clean proves nothing. Keep the blank and invalid inputs in the test.',
      'Outbox operations persist snake_case keys (`entity_type`, `entity_uuid`, `field_name`) even though `createOutboxOperation` accepts camelCase.',
      'A reservation save only cascades to its waitlist entry for an Active/Matched row and a status other than Cancelled/Inquiry Hold; test both sides or the skip branch stays dark.',
      'Keep raising a floor only in the commit that adds the test which earned it, and leave an area floor alone when nothing in that area moved.',
    ],
  },
  {
    id: 'IMP-316',
    title: 'Sync Orchestration Is Tested Where It Moves a Barn Between Devices',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'LAN reconciliation, cloud app-folder sync, the verified pre-upgrade backup and the archive/restore actions are the paths a breeder trusts with the only copy of a herd. A merge that silently drops a peer edit, a background tick that surfaces an unhandled rejection or a backup that reports success without a download leaves the barn in a state nobody chose, so the orchestration slice needs its branches pinned.',
    summary:
      'Adds `syncOrchestration.test.ts` (17 cases) rendering `useSyncActions` directly, with the real `mergeDeltaOperations` and only the cloud, OPFS and file boundaries stubbed. P2P: no snapshot answers an empty summary without a toast, a clean peer edit writes the merged snapshot and records retention/max-rev/index/state with `LAN P2P merged 1 op(s) cleanly.`, a real due-date collision still applies the peer start date while logging one task conflict through `appendSyncConflictsToIdb`, and a refused write reports `reconcile LAN P2P outbox` and rethrows. Delta payload: the file is `delta_<deviceId>.json`, carries `pedigree-delta-v1` and only the exporting device’s operations. Cloud: manual sync toggles busy, reports 3 uploads across 2 tight-storage chunks and 1 pull, names the HTTP 403/507 pause, falls back to a skip reason, and a background tick neither toasts nor claims a rolling backup; the scheduler refuses a disabled, non-automatic or token-less state and fires the 1,800 ms timer when all three hold; reset-before-retry and warning acknowledgement publish the persisted states. Pre-upgrade backup: downloads the verified JSON, keeps the OPFS copy, mirrors the native vault, records the export and the verification flag and reports the animal count, returning null without a snapshot or on a failed download. Recovery: prune-warning dismissal, missing-archive notice, archive download, stub-clearing delete, and the last/latest-vault restore and clean-rebuild paths with their failures. `useSyncActions.ts` goes 61.80% to 93.56 statements, 75.45 branches, 88.57 functions, 94.29 lines. Hooks rise 75.11/60.75/70.94/76.76 to 76.90/62.47/72.02/78.64, so their floors move to 75/61/71/77; totals are 74.53/63.57/65.99/76.40 over 1,936 tests in 219 files. Global, domain, components, storage and engine floors stay put because no whole point was earned outside hooks.',
    files: [
      'src/hooks/__tests__/syncOrchestration.test.tsx',
      'vitest.config.ts',
      'src/domain/improvements/registry-part-05.ts',
      'scripts/chunk-budget.json',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/__tests__/syncOrchestration.test.tsx',
        requiredSubstrings: [
          'LAN P2P merged 1 op(s) cleanly.',
          'Verified Pre-Upgrade Safety Backup saved (1 animals',
          'Deleted archive bundle from OPFS /archives.',
        ],
        rationale:
          'These receipts prove the peer merge, the verified backup and the archive cleanup are still asserted instead of only their returned values.',
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: [
          "'src/hooks/**': { statements:",
          "'src/storage/**': { statements:",
          "'src/components/**': { statements:",
        ],
        rationale:
          'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet.',
      },
      {
        filePath: 'src/hooks/workspaceStore/useSyncActions.ts',
        requiredSubstrings: ['export function useSyncActions', 'reconcileP2pOutboxOps'],
        rationale:
          'The suite drives these entry points; a rename that leaves the tests pointing at nothing must fail the ledger gate rather than pass silently.',
      },
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: ["\"dataChunkKiB\":"],
        rationale:
          'Shape token, not a number: IMP-317 owns the current ceiling, so the next ratchet edits one place rather than history.',
      },
    ],
    restorePlaybook: [
      'Keep `mergeDeltaOperations` real in these tests: the applied counts and conflict rows are the guarantee, and stubbing the merge would only test the stub.',
      'The background cloud tick must never toast or report an error; if a test needs to observe the failure, observe the returned result, not the UI setters.',
      '`buildDeltaFilePayload` is snake_case (`device_id`) and filters to the exporting device, so a peer-authored op in the fixture proves the filter rather than padding the count.',
      'Keep raising a floor only in the commit that adds the test which earned it, and leave an area floor alone when nothing in that area moved.',
    ],
  },
  {
    id: 'IMP-317',
    title: 'Every SQLite Collection Is Saved and Read Back, Not Just Mapped',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'The browser SQLite file is the only copy of a breeder’s herd, and the adapter writes every table through its own SQL and row mapper. A column that stops being written, a batch writer that mislabels a row or a delete that leaves the row behind is invisible until a backup is opened, so each collection needs a real write-then-read round trip instead of a mock that agrees with itself.',
    summary:
      'Adds `webSqliteAdapterCollections.test.ts` (11 cases) running real sql.js in memory against a stubbed IndexedDB/locks layer. Each collection group saves one row through the single-row writer and one through the batch writer, reads the snapshot back and deletes through the single delete (plus the animal and task batch deletes), asserting the row is present and then gone: settings/species, animals and photos with data-URL hydration, breedings, tasks and care logs, cages, shows, feed lots with tag-photo hydration and allocations, ledger entries with receipt hydration, processing logs, project books, CRM clients, waitlist and reservations, wool, mileage, journal, and the judge clubs, assignments and expenses. `replaceSnapshot` is checked in one write, and `exportRawSqliteBytes` must produce a real file whose first five bytes are `SQLit`, inspect cleanly through `inspectRawSqliteBytes`, and import into a second adapter through `importRawSqliteBytes`. `webSqliteAdapter.ts` goes 44.66% to 62.81 statements, 43.57 branches, 56.22 functions, 67.06 lines. Storage rises 62.08/48.59/56.55/63.89 to 66.46/58.52/67.99/68.44, so the global floors move to 74/63/66/76 and storage to 65/57/66/67; totals are 75.12/64.66/67.39/77.03 over 1,947 tests in 220 files. The hooks floor set by IMP-316 holds, and domain, components and engine stay put. A settings round trip must reuse the id it loaded: `loadSnapshot` reads `workspace_settings LIMIT 1`, so saving an object with a new id appends a second row that the reader never returns.',
    files: [
      'src/storage/__tests__/webSqliteAdapterCollections.test.ts',
      'vitest.config.ts',
      'src/domain/improvements/registry-part-05.ts',
      'scripts/chunk-budget.json',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/storage/__tests__/webSqliteAdapterCollections.test.ts',
        requiredSubstrings: [
          'round-trips animals, photos and both delete paths',
          'inspectRawSqliteBytes',
          'importRawSqliteBytes',
        ],
        rationale:
          'The photo/delete round trip and the raw-byte export-inspect-import path are the two places a regression would silently lose herd data.',
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: [
          "'src/hooks/**': { statements:",
          "'src/storage/**': { statements:",
          "'src/components/**': { statements:",
        ],
        rationale:
          'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet.',
      },
      {
        filePath: 'src/storage/webSqliteAdapter.ts',
        requiredSubstrings: ['export class WebSqliteAdapter', 'async importRawSqliteBytes'],
        rationale:
          'These are the class and the raw-import entry point the suite drives; a rename must fail the ledger gate rather than leave the tests pointing at nothing.',
      },
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: ["\"dataChunkKiB\":"],
        rationale:
          'Shape token, not a number: IMP-318 owns the current ceiling, so the next ratchet edits one place rather than history.',
      },
    ],
    restorePlaybook: [
      'Keep the sql.js database real: the stubbed IndexedDB layer only holds the bytes, so the SQL, row mappers and snapshot readers are what the assertions exercise.',
      'Read the settings row before saving and reuse its id; a fresh id appends a second `workspace_settings` row and `LIMIT 1` keeps returning the original.',
      'Assert the row after a load, not the value passed to the writer — the mappers normalise dates, photo payloads and defaults on the way back out.',
      'Keep raising a floor only in the commit that adds the test which earned it, and leave an area floor alone when nothing in that area moved.',
    ],
  },
  {
    id: 'IMP-318',
    title: 'A SQLite Backup Can Never Be Empty, and a Scanned Link Lands Right',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'Two silent failures sit in the store. An export can serialise before the last writes land and hand back a database with no animals, which a breeder then trusts as their backup. A restore can accept the file yet keep the herd already on screen, or a QR code or back button can open the wrong screen, and nobody finds out until the data they expected is missing.',
    summary:
      'Adds `sqliteRestoreAndBootRouting.test.tsx` (16 cases) mounting the real store on the in-memory adapter. Export returns the bytes only after the inspector confirms the serialized database still holds the loaded animals, and refuses with the blocked-empty message otherwise; inspection rejects when the engine cannot inspect and otherwise describes the incoming file against the herd on screen; import saves a pre-import safety snapshot, swaps the herd, clears another device’s backup reminder marker through `saveSettings`, reports the animal and photo counts, and a thrown import keeps the old herd and surfaces the error. Boot honours animal, cage, task and route-only deep links (with the corrective URL clean-up), notices a scanned animal that no longer exists, steps back on popstate, reloads from the adapter on a cross-tab commit and drops the selection whose animal vanished, and surfaces wiped-storage and corruption notices. `useWorkspaceStore.ts` goes 66.7% to 69.88 statements, 53.87 branches, 63.09 functions, 71.50 lines. Hooks rise 76.90/62.47/72.02/78.64 to 79.32/64.59/73.79/81.08, so the hooks floor moves to 78/63/72/80; totals are 75.34/64.78/67.57/77.25 over 1,963 tests in 221 files, and global and storage keep the floors IMP-317 set. The in-memory adapter declared `seed`, `read` and `writes` but never implemented them, so a silent reload could not have been observed; all three now behave as documented.',
    files: [
      'src/hooks/__tests__/sqliteRestoreAndBootRouting.test.tsx',
      'src/hooks/__tests__/support/memoryStorageAdapter.ts',
      'vitest.config.ts',
      'src/domain/improvements/registry-part-05.ts',
      'scripts/chunk-budget.json',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/__tests__/sqliteRestoreAndBootRouting.test.tsx',
        requiredSubstrings: [
          'swaps in the imported herd, clears backup markers',
          'reloads from the adapter when another tab commits',
          'opens the scanned animal profile from a QR deep link',
        ],
        rationale:
          'These are the three silent failures: an untrusted backup, a restore that did not take, and a scan that landed on the wrong screen.',
      },
      {
        filePath: 'src/hooks/workspaceStore/useBackupFileTransfers.ts',
        requiredSubstrings: [
          'const exportSqliteBytes = useCallback',
          'const importSqliteBytes = useCallback',
        ],
        rationale:
          'The suite drives these exact seams; a rename must fail the ledger gate instead of leaving the tests pointing at nothing.',
      },
      {
        filePath: 'src/hooks/useWorkspaceStore.ts',
        requiredSubstrings: ['subscribeCrossTabDbCommits'],
        rationale:
          'The store still subscribes to cross-tab commits and the suite drives that subscription, so a rename must fail the ledger gate.',
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: [
          "'src/hooks/**': { statements:",
          "'src/storage/**': { statements:",
        ],
        rationale:
          'Shape tokens, not numbers: IMP-317 owns the current floors, so an older pin would break the next ratchet.',
      },
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: ["\"dataChunkKiB\":"],
        rationale:
          'Shape token, not a number: IMP-319 owns the current ceiling, so the next ratchet edits one place rather than history.',
      },
    ],
    restorePlaybook: [
      'Keep the store mounting for real: only the raw byte boundary is stubbed, so the safety backup, settings clean-up and selection pruning run as shipped.',
      'Assert the message a breeder sees, not an internal flag — a silently swallowed restore failure is exactly the bug this slice exists to catch.',
      'Set the deep link with history.replaceState before mounting; the store reads location.search once during boot and then cleans the query away.',
      'Keep raising a floor only in the commit that adds the test which earned it, and leave an area floor alone when nothing in that area moved.',
    ],
  },
  {
    id: 'IMP-319',
    title: 'Private Browsing Keeps Working Instead of Failing Every Save',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'With IndexedDB blocked — Private Browsing, Lockdown Mode, a refused permission — the app must still open the herd and accept a record for this session. Every save and delete in the SQLite adapter has a persistence step that has to notice there is no disk, and the export button still has to produce a real file. A missed branch there turns a temporary session into a broken screen.',
    summary:
      'Adds `webSqliteAdapterEphemeral.test.ts` (8 cases) running the real adapter with IndexedDB stubbed away. `initialize` takes the ephemeral path, seeds the sample herd in memory, reports `isEphemeralMode()` and an epoch of 1 from the seed write, and offers no wipe or corruption context. Writes and deletes land for the session without a persistence step, `syncFromPersistedStorageIfStale()` resolves false, `replaceSnapshot` swaps the in-memory dataset in one write, an export still produces bytes starting with `SQLit` that inspect back with the saved animal, those bytes import into a second ephemeral adapter, empty and missing photo/feed/receipt lookups resolve empty, and two ephemeral adapters never see each other. `webSqliteAdapter.ts` goes 63.70% to 64.31 statements, 44.76 branches, 68.25 lines; storage rises 66.58/58.56/67.91/68.57 to 66.69/58.69/67.91/68.61 and totals to 75.37/64.80/67.56/77.28 over 1,971 tests in 222 files. No floor moves with this step: storage needs a later slice to cross 67 statements before its own floor can rise, and the hooks/global floors set by IMP-318 still hold. 405 adapter statements remain dark, mostly the disk-persistence and recovery clusters that this suite deliberately avoids.',
    files: [
      'src/storage/__tests__/webSqliteAdapterEphemeral.test.ts',
      'vitest.config.ts',
      'src/domain/improvements/registry-part-05.ts',
      'scripts/chunk-budget.json',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/storage/__tests__/webSqliteAdapterEphemeral.test.ts',
        requiredSubstrings: [
          'boots the sample herd in memory and says the session is ephemeral',
          'still exports a real SQLite file from memory',
          'imports raw SQLite bytes into a second ephemeral tab',
        ],
        rationale:
          'Mode detection, a usable export and a working restore are the three promises Private Browsing makes to a breeder.',
      },
      {
        filePath: 'src/storage/webSqliteAdapter.ts',
        requiredSubstrings: ['isEphemeralMode()', 'ephemeralMode = true'],
        rationale:
          'The suite exists to pin the ephemeral branch; if the flag or its setter disappears the tests would silently exercise the disk path instead.',
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ["'src/storage/**': { statements:", "'src/hooks/**': { statements:"],
        rationale:
          'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet.',
      },
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: ["\"dataChunkKiB\":"],
        rationale:
          'Shape token, not a number: IMP-320 owns the current ceiling, so the next ratchet edits one place rather than history.',
      },
    ],
    restorePlaybook: [
      'Stub `indexedDB` to undefined rather than deleting it: the adapter probes the global and jsdom keeps its own window reference.',
      'Assert the mode flag and the epoch together; the in-memory seed counts as the first write, so an epoch of 0 would mean the seed never happened.',
      'Keep the export assertion on the real `SQLit` header — a JSON fallback dressed up as a database is exactly the bug this guards.',
      'Keep raising a floor only in the commit that adds the test which earned it, and leave an area floor alone when nothing in that area moved.',
    ],
  },
  {
    id: 'IMP-320',
    title: 'The Chat Title Names The Topic, Then The Plan',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'The owner keeps the chat title in step from a phone, and a free-form `STATUS:` line made that a rewrite every turn: the topic of the work was buried inside a step description, and the plan file the chat was working through sat on the line above it instead of in the title.',
    summary:
      'Changes `AGENTS.md` §7 so the chat-title line is the topic of the work followed immediately by the plan or handoff that carries it, its dashes spaced out — `STATUS: Coverage ratchet (handoff - coverage - ratchet)`. The parenthetical is a fixed suffix and the topic keeps the 45-character budget, so the line no longer drifts into step prose; it still follows `ALIGNED` and the `GEMINI.md` pending/held line, and is still omitted wherever those lines are.',
    files: [
      'AGENTS.md',
      'src/domain/improvements/registry-part-05.ts',
      'scripts/chunk-budget.json',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'AGENTS.md',
        requiredSubstrings: [
          'STATUS: Coverage ratchet (handoff - coverage - ratchet)',
          'Topic part ≤ 45 characters',
        ],
        rationale:
          'The worked example and the topic budget are the rule; without them the title drifts back to free-form step prose or grows until the plan name is what the phone truncates.',
      },
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: ["\"dataChunkKiB\":"],
        rationale:
          'Shape token, not a number: IMP-321 owns the current ceiling, so the next ratchet edits one place rather than history.',
      },
    ],
    restorePlaybook: [
      'Keep the plan name a fixed suffix: the topic carries the budget, so trimming `handoff - coverage - ratchet` to fit breaks the paste-ready title the owner relies on.',
      'Write the file name with its dashes spaced, not a prose description — `handoff - coverage - ratchet`, never `the coverage work`.',
    ],
  },
  {
    id: 'IMP-321',
    title: 'A Wiped or Corrupted Herd Comes Back Instead of Vanishing',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'The browser SQLite file is the only copy of a breeder’s herd, and the ways it can go wrong all look the same on screen: a missing blob, a corrupted header, another tab’s newer write, or the browser having wiped the site’s storage. A silent empty herd or a stale screen looks like a working app right up until the breeder saves over the herd they still had.',
    summary:
      'Adds `webSqliteAdapterRecovery.test.ts` (9 cases) booting the real adapter on a fake IndexedDB store. A missing primary blob rebuilds a real SQLite file from the JSON mirror and leaves `SQLit` bytes on disk; a corrupted primary with a mirror recovers and sets the corruption notice; corruption with no mirror pauses auto-seed and reports `corrupted_sqlite` instead of returning a fresh sample herd as if nothing happened; `allowSeedFresh` seeds a working fallback and writes the mirror; an emptied store with prior-use evidence pauses with the `sentinel` reason; a second tab’s commit is reloaded by `syncFromPersistedStorageIfStale` (a repeat returns false), and a corrupted newer blob falls back to the JSON mirror; `resetConnection` reconnects to the persisted file and drops the mirror; `rebuildCleanDatabase` drops the herd, reseeds and leaves a loadable file. `webSqliteAdapter.ts` goes 64.31% to 69.60 statements, 49.27 branches, 57.91 functions, 74.12 lines. Storage rises 66.69/58.69/67.91/68.61 to 67.67/59.34/68.41/69.64, so its floor moves to 66/58/67/68; totals are 75.50/64.87/67.62/77.42 over 1,980 tests in 223 files. The global floor (74/63/66/76) and the hooks, domain, components and engine floors hold. Three findings worth keeping: the empty-store recovery branch only runs when animals and species profiles are both empty, so an “empty” fixture that keeps the default species never reaches the seed guard; the JSON mirror is written fire-and-forget and at most every 15 seconds, so a recovery test must seed the mirror directly or read the app’s own copy; and a corrupted primary stays on disk while the session runs from the mirror, which is exactly the state the next launch has to recover from.',
    files: [
      'src/storage/__tests__/webSqliteAdapterRecovery.test.ts',
      'vitest.config.ts',
      'src/domain/improvements/registry-part-05.ts',
      'scripts/chunk-budget.json',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/storage/__tests__/webSqliteAdapterRecovery.test.ts',
        requiredSubstrings: [
          'rebuilds a real SQLite file from the JSON mirror',
          'pauses auto-seed on a corrupt file with no mirror',
          'rebuildCleanDatabase drops the herd, reseeds',
        ],
        rationale:
          'These are the three silent failures: a herd that never came back, a seed that overwrote the last copy, and a reset that left an unreadable file.',
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ["'src/storage/**': { statements:"],
        rationale:
          'Shape token, not a number: this is the newest entry that raises a floor, so an older pin would break the next ratchet.',
      },
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: ["\"dataChunkKiB\":"],
        rationale:
          'Shape token, not a number: IMP-322 owns the current ceiling, so the next ratchet edits one place rather than history.',
      },
    ],
    restorePlaybook: [
      'Seed the mirror or the corrupt bytes directly in the fake IndexedDB map: the adapter’s own mirror write is fire-and-forget and rate-limited, so a test that races it is flaky for the wrong reason.',
      'Assert the reason on `getWipedRecoveryContext()` and the exact bytes left on disk, not just the returned snapshot — a shell returned without the context hides the pause from the recovery UI.',
      'For an “empty” store, clear the species profiles too: the recovery branch is guarded on animals and species being empty together, so the default fixture never reaches it.',
      'Keep raising a floor only in the commit that adds the test which earned it, and leave an area floor alone when nothing in that area moved.',
    ],
  },
  {
    id: 'IMP-322',
    title: 'The Silent Startup Repairs Reach The Disk',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'After the first screen paints the store keeps working on the herd: it repairs a parent link that points at an animal that is gone, trims old resolved sync conflicts, asks the browser for a permanent storage lock and reloads the herd when another tab saves. All of it is invisible, so a repair that only reached memory, a conflict log that never shrank or a stale screen after a second tab save would go unnoticed.',
    summary:
      'Adds `deferredMaintenanceEffects.test.tsx` (4 cases) mounting the real store on the in-memory adapter with `fake-indexeddb` behind the sync log: the deferred startup pass strips a `sireId` that names a missing animal and the repaired snapshot is what the adapter now holds; a resolved conflict older than the 30-day window is deleted from IndexedDB while an open one is kept and rendered; the persistent-storage verdict lands in `storageStatus` after boot; and a cross-tab commit swaps in the other tab’s herd, falls back to the species that still exists, and leaves `isLoading` false. Two boot-routing cases join `sqliteRestoreAndBootRouting.test.tsx`: an unknown species on a scanned-animal link still says the animal was not found, and a pinned landing species opens its dashboard instead of the home page. `useWorkspaceStore.ts` goes 69.88% to 72.43 statements, 56.50 branches, 65.47 functions, 74.16 lines. Hooks rise 79.32/64.59/73.79/81.08 to 79.91/65.19/74.19/81.71, so the hooks branches and functions floors move to 64/73 while statements and lines stay at 78/80; totals are 75.59/64.91/67.71/77.51 over 1,986 tests in 224 files. Storage, domain, components, engine and the global floor keep the values IMP-321 set. Three findings worth keeping: the health repair reads `snapshotRef`, so the adapter’s stored copy is what proves the repair was persisted; only conflicts with `resolved === true` expire, and the clock is `resolved_at` falling back to `detected_at`; and the cross-tab handler enqueues its reload through the mutation queue, so the snapshot swap lands after the handler has already returned.',
    files: [
      'src/hooks/__tests__/deferredMaintenanceEffects.test.tsx',
      'src/hooks/__tests__/sqliteRestoreAndBootRouting.test.tsx',
      'vitest.config.ts',
      'src/domain/improvements/registry-part-05.ts',
      'scripts/chunk-budget.json',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/__tests__/deferredMaintenanceEffects.test.tsx',
        requiredSubstrings: [
          'repairs a parent link that points at a missing animal and persists the repair',
          'prunes resolved sync conflicts past the window and keeps an open one',
          'swaps in another tab’s herd and falls back to a species that still exists',
        ],
        rationale:
          'These are the three silent failures: a repair that never reached the disk, a review log that never shrank, and a screen that stayed stale after another tab saved.',
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ["'src/hooks/**': { statements:"],
        rationale:
          'Shape token, not a number: this is the newest entry that raises a floor, so an older pin would break the next ratchet.',
      },
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: ["\"dataChunkKiB\":"],
        rationale:
          'This is the newest measurement; the next slice that moves the registry prose updates these numbers here and turns them back into shape tokens.',
      },
    ],
    restorePlaybook: [
      'Seed the conflict rows into `fake-indexeddb` through `saveSyncConflictInIdb` before mounting: the deferred pass only runs after the first paint, so rows written after boot are never read by it.',
      'Assert the adapter’s stored snapshot for a repair, not the rendered one — the store repairs `snapshotRef` and the UI copy would still look right if the write had been skipped.',
      'Fire the captured cross-tab handlers inside `act` and wait for the snapshot swap: the reload is queued, so the handler returning is not the reload finishing.',
      'Keep raising a floor only in the commit that adds the test which earned it, and leave an area floor alone when nothing in that area moved.',
    ],
  },
  {
    id: 'IMP-323',
    title: 'The Herd Survives a SQLite That Will Not Start',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'Sometimes the SQLite engine itself will not start: a blocked WASM fetch, a truncated download, a machine too short of memory to compile the module. The app then keeps the whole workspace as a plain JSON snapshot, and nothing on screen says so. A write that went nowhere, a photo whose bytes a list refresh dropped, or a pedigree that came back empty would only surface later as lost work.',
    summary:
      'Adds `webSqliteAdapterJsonFallback.test.ts` (7 cases) with `sql.js` mocked to refuse to initialise: the adapter boots its seeded herd on the JSON snapshot, reports the in-memory store by name, saves, batches and deletes animals, keeps the stored photo bytes when a later save only carries a thumbnail, treats an empty batch as a no-op, rehydrates dehydrated photos during a whole-snapshot replace, keeps species ordered by sort order and then name, and answers pedigree neighbourhood and parent-presence questions from the snapshot. Extends `webSqliteAdapterCollections.test.ts` with 6 cases for the SQL pedigree traversal: depth 0, deduped shared grandparents, dangling parents, a parent cycle that must terminate, the eight-generation clamp, the 512-animal cap with 64-row batching, and more than 64 candidate parents. `src/storage/webSqliteAdapter.ts` goes 794/1135 to 879/1135 statements (branch 457/755). Storage rises 68.43/60.03/69.30/70.39 to 69.72/61.49/71.17/71.53, so its floors move to 68/60/70/70 and the global statements floor to 75. Totals are 76.04/65.34/68.40/77.95 over 2,106 tests in 236 files. Two findings: the JSON fallback is reached by making the engine unloadable, not by hiding IndexedDB (that path still gets in-memory SQLite), and a metadata-only photo refresh must never blank `dataUrl`, which is exactly what `mergeFallbackPhoto` protects.',
    files: [
      'src/storage/__tests__/webSqliteAdapterJsonFallback.test.ts',
      'src/storage/__tests__/webSqliteAdapterCollections.test.ts',
      'src/storage/webSqliteAdapter.ts',
      'vitest.config.ts',
      'src/domain/improvements/registry-part-05.ts',
      'scripts/chunk-budget.json',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/storage/__tests__/webSqliteAdapterJsonFallback.test.ts',
        requiredSubstrings: [
          'sql.js refused to initialise in this session',
          'Ephemeral In-Memory Store (Private/Restricted Mode)',
          'keeps the original photo bytes when a later save only carries the thumbnail',
        ],
        rationale:
          'The engine mock is what reaches the fallback at all, the engine name is what the About screen shows, and the photo merge is the one write that can silently destroy bytes the user cannot retype.',
      },
      {
        filePath: 'src/storage/__tests__/webSqliteAdapterCollections.test.ts',
        requiredSubstrings: [
          'pedigree graph queries',
          'terminates on a parent cycle and clamps an oversized depth to eight generations',
          'refuses to grow past the record cap',
        ],
        rationale:
          'A pedigree walk that loops on corrupt parent links or grows without a cap freezes the tab; these three cases are the guards, so renaming them must fail the ledger gate.',
      },
      {
        filePath: 'src/storage/webSqliteAdapter.ts',
        requiredSubstrings: [
          'else if (this.fallbackSnapshot) {',
          'const MAX_RECORDS = 512;',
        ],
        rationale:
          'Dropping the fallback branch turns every save in a session without SQLite into a no-op, and dropping the cap lets a wide pedigree request read the table forever.',
      },
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: ["\"dataChunkKiB\":"],
        rationale:
          'This entry pins the measured data-chunk ceiling; older entries carry the shape token, so the next ratchet edits one place rather than history.',
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ["'src/storage/**': { statements:", 'thresholds: {'],
        rationale:
          'Shape tokens, not numbers: this entry owns the current floors, so the next ratchet edits one place rather than history.',
      },
    ],
    restorePlaybook: [
      'Mock the engine, not the browser: hiding IndexedDB still boots in-memory SQLite, so only a refusing sql.js reaches the JSON fallback.',
      'Assert what the user gets back (the photo bytes, the loaded snapshot, the pedigree answer), never an internal fallback field.',
      'Seed at least 513 animals for the record cap and 70 distinct parents for the chunking: the interesting branch only opens past those bounds.',
      'Keep raising a floor only in the commit that adds the test which earned it, and leave an area floor alone when nothing in that area moved.',
    ],
  },
  {
    id: 'IMP-324',
    title: 'The Backup Sync Folder Answers Before It Writes',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'The Backup Sync folder is the one place the app writes outside its own sandbox, and the status around it is easy to get wrong: a folder that was never picked, a permission the browser took back after a restart, and a write that failed all read as a sync that simply did nothing. Only the background-pause paths had ever been driven, because the handle they need cannot be stored in fake IndexedDB.',
    summary:
      'Adds `localSyncChannelsFolderSync.test.ts` (13 cases) around the real channel with `fake-indexeddb` behind it and `setBackupSyncHandleForTest` for the handle-carrying paths. A sync reads only peer `delta_*.json` files (own delta, corrupt JSON, a handle with no `getFile`, a directory named like a delta and a plain text file are each skipped), writes its own delta plus the master snapshot and clears the checkpoint; the peer scan stops at the 50-file batch limit; an encrypted peer is counted as skipped without a passphrase and decrypted with one, with both written files encrypted. A sync with no picker refuses with the message the screen shows, and a pause after the first peer queues that peer with phase, count and queued operations in the checkpoint. Configure stores the folder and its name, re-authorize asks the handle for `readwrite`, disconnect clears the record and the metadata, a refused permission aborts before anything is stored, and status reports the unsupported, not-configured and granted states. Push covers the `pedigree-vault-archive` subfolder, a flat handle written in place, a handle without `createWritable()` recorded as `write_failed` with its message kept, and the unsupported / not-configured / permission-required skips with the re-authorization error saved. Resume returns `no_handle`, `permission_required` and a granted run that writes the master snapshot; named handles round-trip through storage. `src/storage/localSyncChannels.ts` goes 460/730 to 589/730 statements (branch 283/399, functions 115/153). Storage rises 69.72/61.49/71.17/71.53 to 71.68/62.71/72.88/73.59, so its floors move to 70/61/71/72 and the global lines floor to 77. Totals are 76.31/65.48/68.61/78.24 over 2,119 tests in 237 files. One finding worth keeping: `disconnectBackupSyncFolder` recomputes and returns the status, so a live test handle still in place at that moment makes it report configured; production has no such override, which is why the case drops it before asserting.',
    files: [
      'src/storage/__tests__/localSyncChannelsFolderSync.test.ts',
      'vitest.config.ts',
      'src/domain/improvements/registry-part-05.ts',
      'scripts/chunk-budget.json',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/storage/__tests__/localSyncChannelsFolderSync.test.ts',
        requiredSubstrings: [
          'reads only peer deltas and writes its own delta plus the master snapshot',
          'stops scanning after the peer-file batch limit',
          'skips encrypted peers without a passphrase and decrypts them when it matches',
        ],
        rationale:
          'These three cases are the whole point of the folder channel: peer-only reads, a bounded scan, and encrypted deltas that stay locked without the passphrase.',
      },
      {
        filePath: 'src/storage/__tests__/localSyncChannelsFolderSync.test.ts',
        requiredSubstrings: [
          "'pedigree-vault-archive:true'",
          'Archive sync file handle does not support createWritable().',
        ],
        rationale:
          'The archive subfolder is where expiring backups are offloaded, and the failed write is the one path that must never look like a successful push.',
      },
      {
        filePath: 'src/storage/__tests__/localSyncChannelsFolderSync.test.ts',
        requiredSubstrings: [
          'resumes a persisted folder sync only while permission is granted',
          "reason: 'permission_required', folderName: 'Farm Sync'",
        ],
        rationale:
          'A resume that ignores a revoked permission would write into a folder the user has taken away; the reason and folder name are what the screen shows.',
      },
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: ["\"dataChunkKiB\": 949"],
        rationale:
          'This entry pins the measured data-chunk ceiling; older entries carry the shape token, so the next ratchet edits one place rather than history.',
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ["'src/storage/**': { statements:", 'thresholds: {'],
        rationale:
          'Shape tokens, not numbers: this entry owns the current floors, so the next ratchet edits one place rather than history.',
      },
    ],
    restorePlaybook: [
      'Reach the handle paths through `setBackupSyncHandleForTest`: fake IndexedDB refuses to clone a handle that carries functions, so a stored one silently falls back to no record.',
      'Assert the user-visible outcome (files written, status fields, skip reasons) rather than internal flags, and drop the test override before checking what disconnect left behind.',
      'Build directory handles from plain objects with `kind`, `entries()` and `getFileHandle()`; that is the whole File System Access surface these paths touch.',
      'Keep the archive push and the flat-handle push as separate cases: a handle without `getDirectoryHandle` writes in place, which is a different file path from the archive subfolder.',
    ],
  },
];
