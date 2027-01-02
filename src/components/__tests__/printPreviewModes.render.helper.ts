/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Shared mocks, fixtures and ports for the print preview mode render tests.
 * No jsdom directive and no render setup.
 */

import { vi } from 'vitest';
import type { IPlatformBridge, PlatformCapabilities, PlatformShellType } from '@engine/bridge/index';
import type { BinderOptions } from '../../domain/binder';
import type { BatchPrintOptions } from '../../domain/batchPrint';
import type { PedigreePrintOptions } from '../../domain/syncAndExports';
import {
  browserDiagnosticsPort,
  resetDiagnosticsPort,
  setDiagnosticsPort,
  type AsyncErrorNotice,
  type DiagnosticsPort,
} from '../../app/ports/diagnostics';
import {
  browserImageOptimizerPort,
  resetImageOptimizerPort,
  setImageOptimizerPort,
  type ImageOptimizerPort,
} from '../../app/ports/imageOptimizer';
import { PrintPreviewModal, SHARE_ANSWER_TIMEOUT_MS } from '../PrintPreviewModal';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';

// `pedigree-cards` (share card & breeder showcase) is off in the shipped build, so this suite forces
// it back on to drive the format button it owns.
const { FORCED_MODULES } = vi.hoisted(() => ({ FORCED_MODULES: new Set<string>(['pedigree-cards']) }));

vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  return {
    ...actual,
    isModuleEnabled: (config: Parameters<typeof actual.isModuleEnabled>[0], id: string) =>
      FORCED_MODULES.has(id) || actual.isModuleEnabled(config, id),
  };
});

const BASE_HTML =
  '<html><head><title>Willow Docs</title><style>@page { size: letter landscape; } #workspace-print-stage h1 { color: #234; }</style></head><body><h1>Willow</h1></body></html>';

const UNSAFE_HTML =
  '<html><head><title>Willow Docs</title><meta name="workspace-preserve-accent-ink" content="true" /><style>@page { size: A4 portrait; }</style></head><body><h1>Willow</h1><script>window.evil = 1;</script><iframe src="https://example.test"></iframe><a href="javascript:alert(1)" onclick="window.evil = 2">open</a></body></html>';

const LOGO_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==';

type ShareTextFileParams = Parameters<
  (typeof import('@utils/webFileActions'))['shareTextFileOrDownload']
>[0];

const mocks = vi.hoisted(() => {
  const state: { shellType: PlatformShellType; nativeBridge: boolean; printDispatched: boolean } = {
    shellType: 'web-browser',
    nativeBridge: false,
    printDispatched: true,
  };

  const capabilities: PlatformCapabilities = {
    shell: 'web-browser',
    hasNativeBridge: false,
    hasPersistentStorage: true,
    requiresIosStorageBridge: false,
    supportsOpfs: true,
    supportsIndexedDb: true,
    supportsWebSqlite: true,
    supportsWebWorkers: true,
    canPrintDirect: true,
    canShareBinary: false,
    canAccessFileSystem: true,
    hasHardwareBackNavigation: false,
    hasNfc: false,
  };

  const printDocument = vi.fn(async () => state.printDispatched);

  const bridge: IPlatformBridge = {
    get shellType() {
      return state.shellType;
    },
    detectCapabilities: async () => ({
      ...capabilities,
      shell: state.shellType,
      hasNativeBridge: state.nativeBridge,
    }),
    getCapabilities: () => ({
      ...capabilities,
      shell: state.shellType,
      hasNativeBridge: state.nativeBridge,
    }),
    exportBinary: async () => ({ ok: true, handledBy: 'web-download' }),
    printDocument,
    registerBackHandler: () => () => undefined,
    logDiagnostic: () => undefined,
  };

  return {
    state,
    bridge,
    printDocument,
    canShareHtmlDocument: vi.fn(() => false),
    downloadTextFile: vi.fn(async (): Promise<void> => undefined),
    shareTextFileOrDownload: vi.fn(
      async (_params?: ShareTextFileParams): Promise<{ ok: boolean }> => ({ ok: true })
    ),
    copyTextWithFallback: vi.fn(
      async (): Promise<'clipboard' | 'execCommand' | 'unsupported'> => 'clipboard'
    ),
  };
});

vi.mock('@app/PlatformBridgeContext', () => ({
  usePlatformBridge: () => mocks.bridge,
}));

vi.mock('@utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/webFileActions')>();
  return {
    ...actual,
    canShareHtmlDocument: mocks.canShareHtmlDocument,
    downloadTextFile: mocks.downloadTextFile,
    shareTextFileOrDownload: mocks.shareTextFileOrDownload,
    copyTextWithFallback: mocks.copyTextWithFallback,
  };
});

const logDiagnosticEvent = vi.fn();
const isMemoryLikeError = vi.fn(() => false);
const dismissAsyncErrorToast = vi.fn();
const emitAsyncErrorToast = vi.fn(
  (params: Parameters<DiagnosticsPort['emitAsyncErrorToast']>[0]): AsyncErrorNotice => ({
    ...params,
    category: params.category ?? 'storage',
    sticky: params.sticky ?? false,
    id: 'toast-modes',
    timestampMs: 0,
  })
);

const diagnosticsPort: DiagnosticsPort = {
  ...browserDiagnosticsPort,
  logDiagnosticEvent,
  isMemoryLikeError,
  emitAsyncErrorToast,
  dismissAsyncErrorToast,
};

const makeOptimizedLogo = (file: File) => ({
  originalFileName: file.name,
  mimeType: 'image/png',
  width: 120,
  height: 80,
  originalBytes: 1200,
  storedBytes: 600,
  savingsPercent: 50,
  thumbnailDataUrl: LOGO_URL,
  dataUrl: LOGO_URL,
});

const optimizeImageFile = vi.fn(async (file: File) => makeOptimizedLogo(file));

const optimizerPort: ImageOptimizerPort = {
  ...browserImageOptimizerPort,
  optimizeImageFile,
};

const DEFAULT_BINDER: BinderOptions = {
  colorMode: 'color',
  includeArchived: false,
  generations: 3,
  includePhotos: true,
  includeCoverAndSignature: false,
  includeSpeciesOverview: true,
  includeHealthAndLitters: true,
  includeShowsAndKinship: true,
  breederTransferNote: '',
};

const DEFAULT_BATCH: BatchPrintOptions = {
  layout: 'cage_cards',
  generations: 3,
  includePhotos: true,
  showWeights: true,
  showGenotypes: false,
  showBreederFooter: false,
  breederContactLine: '',
  includeCutLines: true,
  includeQrCodes: false,
  photoCardPaperMode: 'letter_2up',
};

export {
  AsyncErrorNotice,
  BASE_HTML,
  DEFAULT_BATCH,
  DEFAULT_BINDER,
  DiagnosticsPort,
  ImageOptimizerPort,
  LOGO_URL,
  PrintPreviewModal,
  SHARE_ANSWER_TIMEOUT_MS,
  UNSAFE_HTML,
  browserDiagnosticsPort,
  browserImageOptimizerPort,
  clearSandboxModuleOverrides,
  diagnosticsPort,
  dismissAsyncErrorToast,
  emitAsyncErrorToast,
  isMemoryLikeError,
  logDiagnosticEvent,
  makeOptimizedLogo,
  mocks,
  optimizeImageFile,
  optimizerPort,
  resetDiagnosticsPort,
  resetImageOptimizerPort,
  resetSandboxModuleOverridesCache,
  setDiagnosticsPort,
  setImageOptimizerPort,
  setSandboxModuleOverride,
};
export type { BatchPrintOptions, BinderOptions, IPlatformBridge, PedigreePrintOptions, PlatformCapabilities, PlatformShellType };
