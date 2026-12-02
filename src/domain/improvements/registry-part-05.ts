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
  },
  {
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
  },
  {
    id: 'IMP-071',
    title: 'Engine Extraction Readiness: Core→Domain Rename, Engine Dependency Direction, Layer Audit Ratchet & Shared Text Encoders',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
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
  },
  {
    id: 'IMP-072',
    title: 'Isolated Engine Extraction Rehearsal Gate & Shared Text-Format Codec Tests',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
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
  },
  {
    id: 'IMP-073',
    title: 'Shared Canvas/OCR Decoding, SQLite Statement Cleanup & Workflow Modularity Gates',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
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
  },
  {
    id: 'IMP-074',
    title: 'Settings UI/UX Modernization, Logical Subunits, Title Header & System Links',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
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
        filePath: 'src/components/settingsScreenStoreProps.ts',
        requiredSubstrings: ['onOpenAdmin'],
        rationale:
          'The Admin entry point moved from the shell\'s settings block into the builder (IMP-393); the prop-level pin follows it so a builder that forgets it cannot compile as if Admin were reached from somewhere else.',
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
        requiredSubstrings: ['returnRouteFromPrompts'],
      },
    ],
  },
  {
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
  },
  {
    id: 'IMP-076',
    title: 'Older-Browser Performance, Zero-Dep ES2018+ Shims & Graceful CSS/API Fallbacks',
    category: 'stability-pwa',
    source: 'session',
    release: 'alpha-3',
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
  },
  {
    id: 'IMP-077',
    title: 'Settings Consolidation, Collapsible Subunits, Open All Control & Jump Navigation',
    category: 'workflow-polish',
    source: 'session',
    release: 'alpha-3',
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
  },
  {
    id: 'IMP-078',
    title: 'Multi-Platform & Multi-Model Agent Rules, NO PENDING WORK Notice & Preflight Tooling Repair',
    category: 'ci-tooling',
    source: 'session',
    release: 'alpha-3',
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
        requiredSubstrings: ['src/domain/improvements/'],
        forbiddenSubstrings: [
          'src/core/improvementRegistry.ts',
          'src/domain/improvementRegistry.ts',
        ],
      },
    ],
  },
  {
    id: 'IMP-079',
    title: 'Reusable Modularity Check & Reusability Check Prompts + Two-Pass Boundary & Utility Consolidation',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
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
  },
  {
    id: 'IMP-080',
    title: 'Dev Lucide ESM Resolution, Boot Graph Decoupling & Parallel SQLite Startup Hydration',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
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
  },
  {
    id: 'IMP-081',
    title: 'Prompt Changelog Registry, Core Hygiene/PII Prompt & Split Module Catalog System',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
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
  },
  {
    id: 'IMP-082',
    title: 'Three-Phase Full-Sweep Routine, Catalog/Inventory Sync & Typed Memory Probe',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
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
  },
  {
    id: 'IMP-083',
    title: 'Complete Gradle Wrapper, Static Android Gate & Remote APK Dispatch',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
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
  },
  {
    id: 'IMP-084',
    title: 'Preflight Workflow Validation Fix (Never-Starting CI Job)',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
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
  },
  {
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
  },
  {
    id: 'IMP-086',
    title: 'Registry Maintainability: Five Part Modules & On-Demand Rationale Prose',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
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
  },
  {
    id: 'IMP-087',
    title: 'Production Chunk-Cycle Gate (Dev-Passes/Prod-Breaks Guard)',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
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
  },
  {
    id: 'IMP-088',
    title: 'Diagnostics Chunks Stay Precached (Offline-First Beats Install Size)',
    supersededBy: 'IMP-243',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    files: ['vite.config.ts'],
    invariants: [
      {
        filePath: 'vite.config.ts',
        requiredSubstrings: ['globPatterns: ['],
        rationale:
          'Superseded by IMP-243 on the owner instruction; that entry pins the exclusion and the runtime cache that replaced it.',
      },
    ],
  },
  {
    id: 'IMP-089',
    title: 'Barn Store Surface Contract (Prerequisite for the Slice Decomposition)',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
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
  },
  {
    id: 'IMP-090',
    title: 'Barn Store Decomposition Begins: Pure Policy Leaves First',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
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
  },
  {
    id: 'IMP-091',
    title: 'Backup-Reminder Policy Extracted From the Barn Store',
    category: 'backup-safety',
    release: 'alpha-3',
    source: 'session',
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
  },
  {
    id: 'IMP-092',
    title: 'Backup-Reminder Callbacks Moved Into a Sub-Hook',
    category: 'backup-safety',
    release: 'alpha-3',
    source: 'session',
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
  },
  {
    id: 'IMP-093',
    title: 'Photo Cache Cluster Moved Into a Sub-Hook',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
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
  },
  {
    id: 'IMP-094',
    title: 'Task & Memo Alert Dismissals Moved Into a Sub-Hook',
    category: 'alerts-home',
    release: 'alpha-3',
    source: 'session',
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
  },
  {
    id: 'IMP-095',
    title: 'Cloud-Sync Settings & PKCE Actions Moved Into a Sub-Hook',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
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
  },
  {
    id: 'IMP-096',
    title: 'OPFS Vault Save/Describe/Delete/Restore Moved Into a Sub-Hook',
    category: 'backup-safety',
    release: 'alpha-3',
    source: 'session',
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
  },
  {
    id: 'IMP-097',
    title: 'Sync-Conflict Dismissal Moved Into a Sub-Hook',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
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
  },
  {
    id: 'IMP-098',
    title: 'Sync-Conflict Resolution Moved Into a Sub-Hook',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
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
  },
  {
    id: 'IMP-099',
    title: 'Rolling IndexedDB Backup Actions Moved Into a Sub-Hook',
    category: 'backup-safety',
    release: 'alpha-3',
    source: 'session',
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
  },
  {
    id: 'IMP-100',
    title: 'OPFS /archives Offload Moved Into a Sub-Hook',
    category: 'backup-safety',
    release: 'alpha-3',
    source: 'session',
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
  },
  {
    id: 'IMP-101',
    title: 'Typed Facades Over the Barn Store Surface',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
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
  },
  {
    id: 'IMP-102',
    title: 'Animal CRUD Moved Into `useAnimalsCrud`',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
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
  },
  {
    id: 'IMP-103',
    title: 'One Destructive-Restore Orchestrator With Verified Rollback',
    category: 'backup-safety',
    release: 'alpha-3',
    source: 'session',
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
  },
  {
    id: 'IMP-104',
    title: 'Sweep Hardening: Quota Tests, Import A11y, No Blanket Host Allow',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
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
  },
  {
    id: 'IMP-105',
    title: 'Backlog Workflow Gate Now Covers Open Handoffs, Not Just Plans',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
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
  },
  {
    id: 'IMP-106',
    title: 'Photo Mutations Moved Into `usePhotoMutations`',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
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
  },
  {
    id: 'IMP-107',
    title: 'Breeding Lifecycle Moved Into `useBreeding`',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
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
  },
  {
    id: 'IMP-108',
    title: 'React-Free Store Ports Factory (`createStorePorts`)',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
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
  },
  {
    id: 'IMP-109',
    title: 'Milestone Closure Is Not a Turn Boundary',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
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
  },
  {
    id: 'IMP-110',
    title: 'Sync Outbox Retention (Age Window Plus Hard Cap)',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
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
        filePath: 'src/hooks/workspaceStore/useSyncOutbox.ts',
        requiredSubstrings: ['planSyncOperationRetention', 'replaceSyncOperationsWithRetention'],
        rationale:
          'Without the prune on the rewrite path the outbox silently returns to unbounded growth, which is exactly the regression this entry exists to prevent — and the policy stays in the hooks chunk, never the storage chunk.',
      },
    ],
  },
  {
    id: 'IMP-111',
    title: 'Bulk Sync-Conflict Resolution in One Merge',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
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
  },
  {
    id: 'IMP-112',
    title: 'Seeded Property Tests for `mergeDeltaOperations`',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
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
  },
  {
    id: 'IMP-113',
    title: 'Bulk Conflict Resolution Is Reachable From the Review Log',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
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
  },
  {
    id: 'IMP-114',
    title: 'Contract-Change Gate Requires a Recorded Reason',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    files: [
      'scripts/verify-contract-changelog.ts',
      'docs/contracts/store-contract.md',
      'package.json',
    ],
    invariants: [
      {
        filePath: 'docs/contracts/store-contract.md',
        requiredSubstrings: ['## Changelog', '- Keys: 201', '- SHA-256:'],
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
  },
  {
    id: 'IMP-115',
    title: 'Coverage Provider With a Ratcheted Floor',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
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
  },
  {
    id: 'IMP-116',
    title: 'Timing Instrumentation for Restores',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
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
  },
  {
    id: 'IMP-117',
    title: 'Conflicts Can Be Cleared by Expiry Without a Delete Path',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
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
  },
  {
    id: 'IMP-118',
    title: 'Development Page Is Called Development Again',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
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
        filePath: 'src/components/routes/development.tsx',
        requiredSubstrings: ["label: 'Development'"],
        forbiddenSubstrings: ['The Development'],
        rationale:
          'The old settings-section title was the page name by accident; keeping it out of the route table is the point of this entry. The route label moved out of the boot shell with IMP-410.',
      },
      {
        filePath: 'src/components/DevelopmentScreen.tsx',
        requiredSubstrings: ['Development'],
        forbiddenSubstrings: ['The Development'],
        rationale:
          'User-visible copy must not reintroduce the section title as a page name.',
      },
    ],
  },
  {
    id: 'IMP-119',
    title: 'Build-Time Site Identity: One Authored URL Instead of Hardcoded /Pedigree/ Paths',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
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
  },
  {
    id: 'IMP-120',
    title: 'Development Rename Reaches Files, Symbols and the Route Key',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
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
        filePath: 'src/components/routes/development.tsx',
        requiredSubstrings: ['DevelopmentScreen'],
        forbiddenSubstrings: ['techyStuff'],
        rationale:
          'The route key was the last place the old section title survived in code.',
      },
    ],
  },
  {
    id: 'IMP-121',
    title: 'Sync-Conflict Slice Leaves Prop Drilling',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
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
  },
  {
    id: 'IMP-123',
    title: 'Vault State Moves to Its Own Slice',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-124',
    title: 'Sync State Moves to Its Own Slice',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-125',
    title: 'Rev-Keyed Memoised Species Selectors',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-126',
    title: 'Selector Cache Flushed on Dataset Replacement',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-127',
    title: 'Render-Level Store Harness',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-128',
    title: 'Checksum-Level Restore Verification',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-131',
    title: 'Documentation Pass: Layer READMEs, Gate Map and Corrected Doc Paths',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-132',
    title: 'Storage Adapters Exercised Through Their Failure Arms',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-133',
    title: 'Ledger Opt-In Gates for New Entries & Prompt Verification in CI',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-134',
    title: 'Tier A Screens and the Backup/Export Surfaces Render-Tested',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-136',
    title: 'SQLite Snapshot Readers and Mutation Helpers Split Out of the Adapter',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-137',
    title: 'Handoff Closure Must Scan Every Handoff File',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-138',
    title: 'Coverage Ratchet Raised and the CSV Exporter Executed End to End',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-139',
    title: 'Ratchet Tests That Freeze the Pinned Legacy ID Lists',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-140',
    title: 'Store Entity CRUD and Backup Import Controllers',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-141',
    title: 'Barn Store Cascade Controllers and One Shared Slice-Port Bundle',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-142',
    title: 'Retire the Domain Binary/Archive Compatibility Shims',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-143',
    title: 'Ledger Gates Reject Impossible Dates and Dangling Replacements',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-144',
    title: 'Diagnostics Panel Drops In-Flight Refreshes After Unmount',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-145',
    title: 'Measure Component→Storage Coupling and Move the Install Prompt Behind an @app Port',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-146',
    title: 'Coverage Expansion: Domain Normalizers, Workspace Screens and Store Actions',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-147',
    title: 'Move the Offline Ideas Backlog Behind an @app Port',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-148',
    title: 'Coverage Ratchet Raised Again With Feed, Judge, Editor and Importer Tests',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-149',
    title: 'Lift the Species Profile Save Out of useBarnStore',
    category: 'species-ux',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-150',
    title: 'Give useBarnStore Section Banners and Move the Inline Return Closures Out',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
        requiredSubstrings: ['createStoreNoticeActions', 'completeReservationSale'],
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
  },
  {
    id: 'IMP-151',
    title: 'Route the Crash Surfaces Through an Injectable Diagnostics Port',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-152',
    title: 'Developer Console and External Importer Render Coverage',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-153',
    title: 'Fail the Verify Suite on a Finished Handoff or Plan File',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-154',
    title: 'Drain the Diagnostics Panel and Photo Compression Through @app Ports',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-155',
    title: 'Move the Remaining Screen Crash-Logger Calls Onto the Diagnostics Port',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-156',
    title: 'Close the Component→Storage Coupling Ledger at Zero',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-157',
    title: 'Mount the Memo, Wool, Mileage and Founder Species Panels',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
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
  },
  {
    id: 'IMP-159',
    title: 'Prove the Framework Layers Stand Alone Before Any /engine Extraction',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-160',
    title: 'Mount the Health Reference and Settings Screens',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-161',
    title: 'Load the SQLite WASM Build On First Storage Call, Not in the Boot Graph',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-162',
    title: 'Mount the Reports, Journal and Bench Screens',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-163',
    title: 'Mount the Photo Gallery, Home Hub and Migration Modal, and Guard the OCR Scanner',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-164',
    title: 'Cover the Weather Client and the LAN WebRTC Transport',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-165',
    title: 'Protect Live Hosting From Any Dev Copy, Not Just This One',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-166',
    title: 'Say “Could Not Reach Open-Meteo” Instead of “Failed to Fetch”',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-167',
    title: 'Render the Weather Drawer\'s Failed Refresh',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-168',
    title: 'Move the Print-Stage Presenters Into the Document-Export Feature',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-169',
    title: 'Cover the Barn Scheduler Gantt Timeline',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-170',
    title: 'Add a Pure Reminder Schedule Builder for On-Device Delivery',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-171',
    title: 'Cover Gantt Drag, Resize and Keyboard Rescheduling',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-172',
    title: 'Cover the Gantt LAN Handshake Wiring',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-173',
    title: 'Add the Web Reminder Delivery Port and Persisted Opt-In',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-174',
    title: 'Cover the Crash Logger Config, Toasts and Retention',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-175',
    title: 'Carry Reminders and Shared Files Across the Android Boundary',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-176',
    title: 'Cover the Crash Logger Boot Wiring and Memory Sampler',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-177',
    title: 'Folder READMEs Are Gated, Starting With `src/utils`',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-178',
    title: 'Every Layer Ships a README',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-179',
    title: 'Honour ?route= Deep Links and Ship Matching App Shortcuts',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-180',
    title: 'Cover the Import & Export Hub Backup and Restore Paths',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-181',
    title: 'Say Which Plan a Chat Is Actually Working On',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-182',
    title: 'Cover the Species Hub Blocks, Chore Views and Breeding Shortcuts',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-183',
    title: 'Cover the Pedigree Explorer Depth, Zoom and Parent Assignment',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-184',
    title: 'Leave the Standalone Engine Package Unbuilt Until a Project Needs It',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-185',
    title: 'Pin A One-Line Chat Status In AGENTS.md',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
          'STATUS: <state of the work now>',
          'One line, ≤ 45 characters in total',
        ],
        rationale:
          'Without the heading, the length cap and the topic-then-plan shape, the line degrades back to long, stale, unlabelled prose that cannot be pasted into a chat title.',
      },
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
  },
  {
    id: 'IMP-187',
    title: 'Cover the Herd Registry Toolbar, Bulk Actions and Cage-Side Care Log',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },

  {
    id: 'IMP-188',
    title: 'Exempt the Identity the Repository Declares for Itself From the PII Scan',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },

  {
    id: 'IMP-189',
    title: 'Scan for Real Addresses and Contributor Identity, Not Just Names',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },

  {
    id: 'IMP-190',
    title: 'One Hygiene List, With Preflight Pointing at It',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },

  {
    id: 'IMP-191',
    title: 'Keep the PII Scan on Committed Content, Not User Records',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },

  {
    id: 'IMP-192',
    title: 'Move the Hygiene Rules Into the Sweep as a Step, and Take the Audit Off the Release Track',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },

  {
    id: 'IMP-193',
    title: 'List Every Prompt in the Directory, Including the Preflight Step Library',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },

  {
    id: 'IMP-194',
    title: 'Nest the Whole Preflight Under prompts/preflight/uni and Rename run-uni to run',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-195',
    title: 'Cover the Economics Ledger, Yield and Project-Book Tabs',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },

  {
    id: 'IMP-196',
    title: 'Bring @types/node Up To The Installed Node Major',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-197',
    title: 'Cover the Judge Notebook Gate, Shows, Expenses and Club Contacts',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },

  {
    id: 'IMP-198',
    title: 'Stop Pinning The Dev Port, And Make hmr:false Actually Remove The HMR Client',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-199',
    title: 'Open a Backup With the App: File Handlers, Share Target and Real Install Screenshots',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-200',
    title: 'Cover the Feed Ledger: Lots, Intake Allocations and the Biosecurity Tab',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },

  {
    id: 'IMP-201',
    title: 'Let Improvement Ids Skip Claimed Numbers, Up To Ten In A Row',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-202',
    title: 'Cover the Animal Editor Status Transitions, Listing, Guards and Delete',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-203',
    title: 'Park the App Lock and the Installed-App Ingress Proof in Their Own Device Handoff',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
    files: ['docs/plans/handoff-platform-device-verification.yaml'],
    invariants: [
      {
        filePath: 'scripts/verify-android.ts',
        requiredSubstrings: ["'android.permission.INTERNET'", "'android.permission.POST_NOTIFICATIONS'"],
        rationale:
          'The permission footprint is a literal allowlist, so the parked lock can only add USE_BIOMETRIC by editing this list deliberately — a manifest permission added without that edit fails the gate instead of shipping silently.',
      },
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
  },
  {
    id: 'IMP-205',
    title: 'Prove Every Historical SQLite user_version Migrates Forward',
    category: 'backup-safety',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-206',
    title: 'Pin the Native Bridge Wire Contract in One Executable Spec',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-207',
    title: 'Prove the PWA Update Governor State Machine',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-208',
    title: 'Turn the Bundle Budgets Into Hard Measured Ratchets',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-209',
    title: 'Redact the Support Bundle Before It Leaves the Device',
    category: 'backup-safety',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-210',
    title: 'Cover the Print Preview Option Rails, Logo Upload and File-Action States',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-211',
    title: 'Cover the CRM Reminder, Deposit, Waitlist and Client Write Paths',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-212',
    title: 'Move Every Coverage Floor Up to What the Suite Actually Holds',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-213',
    title: 'Write Down What Every Depth Gate Fails On',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-214',
    title: 'Cover the External Importer Staging Guards and Review Queue',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-28',
    status: 'active',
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
  },
  {
    id: 'IMP-215',
    title: 'Cover the Diagnostics Panel Log Tools, Exports and Recovery Actions',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-216',
    title: 'Rename the App to The Free Pedigree Project',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-217',
    title: 'Clear the Old Brand From Identifiers, Metadata and Download Names',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-218',
    title: 'Move Persisted Storage and Export Names to the New Brand',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-219',
    title: 'Clip Internal Identifiers Down to the Content-Neutral Pedigree Token',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-220',
    title: 'Take the Barn Binder Export Down to the Content-Neutral Binder',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-221',
    title: 'Clip the Bench, Journal, Scheduler and Alerts Engines Down to Bare Names',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
        filePath: 'src/components/routes/bench.tsx',
        requiredSubstrings: ['BenchScreen'],
        forbiddenSubstrings: ['BarnBenchScreen', 'BarnJournalScreen'],
        rationale:
          'The lazy route boundaries are the only place the screen module names are written as strings, and the boot-lock checksum was regenerated for this file in the same change.',
      },
      {
        filePath: 'src/components/routes/journal.tsx',
        requiredSubstrings: ['JournalScreen'],
        forbiddenSubstrings: ['BarnBenchScreen', 'BarnJournalScreen'],
        rationale:
          'The lazy route boundaries are the only place the screen module names are written as strings, and the boot-lock checksum was regenerated for this file in the same change.',
      },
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
        requiredSubstrings: ['## Changelog', '- Keys: 201', 'commitBenchEntry'],
        rationale:
          'The renamed contract doc keeps its declared key count and the changelog line that explains the bench key rename, so the gate still proves the snapshot is intentional.',
      },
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
  },
  {
    id: 'IMP-224',
    title: 'Give the Encrypted Envelope One Source of Truth and Bring the Never-Launched Export Formats Current',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-225',
    title: 'Retire the Remaining "Core" Layer Vocabulary Left Over From the Core Pedigree Pivot',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-226',
    title: 'Stop the Development Screen Refreshing State After It Has Gone',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-227',
    title: 'Move the Print CSS and Internal Element Ids Onto the Workspace Vocabulary',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-228',
    title: 'Give the Evans Pedigree Export Its Own File-Name Builder',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-229',
    title: 'Delete the Pre-Rename Encrypted Envelope Reader',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-230',
    title: 'Cover the Breeding Logger, Litter Ledger and Outcome Workflow',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-231',
    title: 'Rename the Application-State Model Cluster to the Workspace Vocabulary',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-232',
    title: 'Pages Publishes Only On A Manual Press, So No Push Can Publish',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-233',
    title: 'Rename the Application-State Model Cluster to the Workspace Vocabulary',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-234',
    title: 'Rename the State Hook and Its Slices to the Workspace Vocabulary',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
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
  },
  {
    id: 'IMP-236',
    title: 'Cover the Health Wiki Sources, Vet PDF Folder and Backup Reminder',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-237',
    title: 'Point the Architecture Docs at the Current Type and Adapter Names',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-238',
    title: 'Cover the HerdBoss Photo Staging and Stop Two Animals Sharing One Photo',
    category: 'backup-safety',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-239',
    title: 'Cover HerdBoss Re-Import Merges and the Breeder Vocabulary',
    category: 'backup-safety',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-240',
    title: 'Cover the Species Schedule Editor, Milestone Rules and Breed Overrides',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-241',
    title: 'Rename the SQLite Tables, Column and Print Preset to the Workspace Vocabulary',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-242',
    title: 'Cover the Workspace Store Pedigree Neighborhood Load',
    category: 'backup-safety',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-243',
    title: 'Exclude the Diagnostics Ledger From the Precache and Cache It on First Use',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-244',
    title: 'Cover the Backup Sync Folder Connect, Reauthorize and Sync-Now Outcomes',
    category: 'backup-safety',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-245',
    title: 'Cover the Developer Console Telemetry, OPFS Tools and Phrase-Gated Resets',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-246',
    title: 'Cover the Growth, Rate of Gain and Litter Survival Lab',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-247',
    title: 'Cover the personal barn journal timeline, editor and exports',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-248',
    title: 'Finish the content-word sweep: Workspace, Facility and Bench everywhere',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-249',
    title: 'Cover Calendar Export Delivery Modes and Google Calendar Sync Fallbacks',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-250',
    title: 'Reword the copy the vocabulary sweep left stiff',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-251',
    title: 'Cover the Platform Import Write and the Archived Herd Bundle Restore Paths',
    category: 'backup-safety',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-252',
    title: 'Cover the Photo Footprint Measurement and Cleanup Actions',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-253',
    title: 'Register the native file ingress the shell already implements',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-254',
    title: 'Cover Chore Completion, Rescheduling and Care-Log Writes',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-255',
    title: 'Cover Delta Operation Merge and the Wiped-Recovery Actions',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-256',
    title: 'Cover Species Removal and Animal Migration',
    category: 'species-ux',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-257',
    title: 'Retire the Pre-Rename Brand Spellings',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-258',
    title: 'Gate the Retired Pre-Rename Brand Spelling',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-260',
    title: 'Finish the Pre-Rename Cleanup and Strip It From Every Artifact',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-259',
    title: 'Cover the Diagnostics Repairs and Species Cleanup Writes',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-261',
    title: 'Chunk Budgets Get Measured Headroom for the Registry',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-275',
    title: 'Emit Each Registry Part as Its Own Lazy Data Chunk',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
    files: ['vite.config.ts', 'scripts/chunk-budget.json'],
    invariants: [
      {
        filePath: 'vite.config.ts',
        requiredSubstrings: ["'improvement-registry-part-01'", "'improvement-registry-part-05'"],
        rationale:
          'Without the per-part rules the parts collapse back into one chunk, which puts the whole ledger on a single file again.',
      },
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
  },
  {
    id: 'IMP-263',
    title: 'Route Feed-Ledger CSV Escaping Through a Dependency-Free Cell Codec',
    category: 'backup-safety',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-264',
    title: 'Give the App Shell One Spelling per Route Name',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
        requiredSubstrings: ['ROUTES.herd'],
        forbiddenSubstrings: ["setRoute('home')", "setRoute('settings')", "route === 'importExport'"],
        rationale:
          'The map is the fix and a bare route id at a call site is the regression: one entry plus one constant is what keeps a renamed screen from type-checking into an empty page.',
      },
      {
        filePath: 'src/components/routes/index.tsx',
        requiredSubstrings: ['export const ROUTES = {'],
        forbiddenSubstrings: ["setRoute('home')", "setRoute('settings')", "route === 'importExport'"],
        rationale:
          'The map is the fix and a bare route id at a call site is the regression: one entry plus one constant is what keeps a renamed screen from type-checking into an empty page.',
      },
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
  },
  {
    id: 'IMP-266',
    title: 'Collapse Ten Species-Switch Reset Effects Into One Hook',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-267',
    title: 'Classify the Comment-Only Catches That Stated No Reason',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-268',
    title: 'Gate Every Optional Storage Member Behind a Capability Flag',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-269',
    title: 'One Engine Page Shell for 21 Export Documents',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-270',
    title: 'Split the Care-Log Mutations Out of the Workspace Store',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-271',
    title: 'One Move Rule for Species Cards and Species-Hub Blocks',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-272',
    title: 'Settings Writes Leave the Store Function',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-273',
    title: 'Species Profile Writes Get Their Own Slice',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-274',
    title: 'Ledger Prose Stops Moving the Code Budgets',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-29',
    status: 'active',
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
  },
  {
    id: 'IMP-277',
    title: 'The Crash Log Stays Capped While the App Is Open',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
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
  },
  {
    id: 'IMP-276',
    title: 'The Suggestions Backlog Protection Is Now a Checked Invariant',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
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
  },
  {
    id: 'IMP-278',
    title: 'Species Backups and Migration Leave the Store Function',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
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
  },
  {
    id: 'IMP-279',
    title: 'Entity Adapters and Their CRUD Calls Leave the Store Function',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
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
  },
  {
    id: 'IMP-280',
    title: 'Breeding Writes and the Task Save Leave the Store Function',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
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
  },
  {
    id: 'IMP-281',
    title: 'Workspace Store Split: Species Purges and Task Calendar Surface',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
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
  },
  {
    id: 'IMP-282',
    title: 'Workspace Store Split: Shows, Collections and Sync Surface',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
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
  },
  {
    id: 'IMP-283',
    title: 'Module Status Is the Single Visibility Gate for Screens, Routes and Chunks',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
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
  },
  {
    id: 'IMP-284',
    title: 'The Pages Publication Pipeline Is a Gated Invariant, Not Prose',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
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
  },
  {
    id: 'IMP-285',
    title: 'Storage Housekeeping Is Its Own Store Slice',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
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
  },
  {
    id: 'IMP-286',
    title: 'Species Selection Is a Derived, Tested Slice',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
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
  },
  {
    id: 'IMP-287',
    title: 'Any Registered Module Can Be Hidden, Framework or Content',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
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
        ],
        rationale:
          'One derived opener is what removes every import/export door at once; calling the raw callback from a banner leaves a button that navigates nowhere.',
      },
      {
        filePath: 'src/components/routes/home.tsx',
        requiredSubstrings: ['onOpenImportExportHub={openHubDoor}'],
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
  },
  {
    id: 'IMP-288',
    title: 'Backup Hydration Is Its Own Tested Slice',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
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
  },
  {
    id: 'IMP-289',
    title: 'Pedigree Lookup Is Its Own Slice',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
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
  },
  {
    id: 'IMP-290',
    title: 'Pressure Samples and Verbose Heartbeats Stop Eating the Crash-Log Window',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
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
  },
  {
    id: 'IMP-291',
    title: 'Framework Capabilities Are Gated Inside the Hub and Settings',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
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
  },
  {
    id: 'IMP-292',
    title: 'Store Facades Get Their First Consumer',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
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
        filePath: 'src/components/routes/dashboard.tsx',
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
  },
  {
    id: 'IMP-293',
    title: 'Backup File Transfers Are Their Own Slice',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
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
  },
  {
    id: 'IMP-294',
    title: 'Admin Page: The Hide List Read Back as a Chart',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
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
        filePath: 'src/app/moduleHiderIds.ts',
        requiredSubstrings: ['export type AppModuleId', "'admin',"],
      },
      {
        filePath: 'src/components/routes/index.tsx',
        requiredSubstrings: ['admin: adminRoute'],
      },
      {
        filePath: 'src/components/routes/admin.tsx',
        requiredSubstrings: ['AdminScreen'],
      },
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
        requiredSubstrings: ['MODULE_HIDER_BEHAVIOUR', 'neither served nor precached'],
      },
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
        filePath: 'src/app/moduleHiderIds.ts',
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
  },
  {
    id: 'IMP-297',
    title: 'Herd Registry Props Builder, and Tests for the Facade Seam',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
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
        filePath: 'src/components/routes/index.tsx',
        requiredSubstrings: ['ROUTE_VIEWS'],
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
  },
  {
    id: 'IMP-298',
    title: 'The OPFS Leaf Helpers Skip the App Facade',
    category: 'stability-pwa',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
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
        requiredSubstrings: ['"offThreadWorkerClient <-> storage-sqlite <-> storage-sync"'],
        forbiddenSubstrings: ['"storage-sqlite <-> storage-sync"', '"storage-sqlite <-> storage-sync <-> storageProtection"'],
      },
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
        requiredSubstrings: ['with the full suite running once inside `verify:coverage`'],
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
  },
  {
    id: 'IMP-300',
    title: 'The Plan Status Is One Line, Not a Name List',
    category: 'ci-tooling',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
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
  },
  {
    id: 'IMP-301',
    title: 'Diagnostics Show Their Retention and Honor a Saved Support Address',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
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
  },
  {
    id: 'IMP-302',
    title: 'The Sync Outbox and Conflict Log Can No Longer Grow Forever',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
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
  },
  {
    id: 'IMP-303',
    title: 'Milestones Are Progress Notes, Not Stopping Points',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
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
  },
  {
    id: 'IMP-304',
    title: 'Developer Console Props Builder',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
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
        filePath: 'src/components/routes/development.tsx',
        requiredSubstrings: ['buildDevelopmentScreenProps({'],
        forbiddenSubstrings: ['onRepairDatabaseHealth={store.runHealthCheckAndRepair}'],
        rationale:
          'The shell passes the builder its sources; the repair, purge and reset buttons must keep their one mapping, not a second hand-wired block.',
      },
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
  },
  {
    id: 'IMP-306',
    title: 'The Last App Config Compat Shim Is Gone',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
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
  },
  {
    id: 'IMP-307',
    title: 'Import and Export Formats Are Separate Modules',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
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
        filePath: 'src/app/moduleHiderIds.ts',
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
  },
  {
    id: 'IMP-308',
    title: 'The Two Static Audits Are Preflight Steps, Not Pasted Text',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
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
  },
  {
    id: 'IMP-309',
    title: 'The Module Unit Has Its Own Page',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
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
        filePath: 'src/app/moduleHiderIds.ts',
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
        filePath: 'src/components/routes/modules.tsx',
        requiredSubstrings: ['ModuleReferenceScreen = lazyNamedRoute', "id: 'modules'"],
      },
    ],
  },
];
