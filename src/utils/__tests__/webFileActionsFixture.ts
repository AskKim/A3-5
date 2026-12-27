// Shared test-only fixture for the web-file tests: browser globals, share sheet and OPFS hooks.
import { vi } from 'vitest';
import { configureWebFileRuntime, resetWebFileConfiguration } from '../webFileActions';

type OpfsHooks = NonNullable<Parameters<typeof configureWebFileRuntime>[0]['opfsTemp']>;

export function buildOpfs(overrides: Partial<OpfsHooks> = {}): NonNullable<OpfsHooks> {
  return {
    isSupported: vi.fn(() => true),
    markActive: vi.fn(),
    unmarkActive: vi.fn(),
    readAsBlob: vi.fn(async () => new Blob(['staged'])),
    remove: vi.fn(async () => undefined),
    write: vi.fn(async () => ({ fileName: 'export-staged.txt' })),
    writeStreamed: vi.fn(async (_prefix, _ext, writer) => {
      await writer(async () => undefined);
      return { fileName: 'export-streamed.txt', blob: new Blob(['streamed']) };
    }),
    ...overrides,
  };
}

type ShareImpl = (...args: unknown[]) => Promise<void>;
interface ShareOptions {
  canShare?: boolean | (() => never);
  share?: ShareImpl;
}

export function installShareApi(config: ShareImpl | ShareOptions = {}) {
  const options: ShareOptions = typeof config === 'function' ? { share: config } : config;
  const share = vi.fn(async (...args: unknown[]) => {
    await options.share?.(...args);
  });
  const canShare = vi.fn(() => {
    if (typeof options.canShare === 'function') return options.canShare();
    return options.canShare ?? true;
  });
  Object.defineProperty(navigator, 'share', { value: share, configurable: true });
  Object.defineProperty(navigator, 'canShare', { value: canShare, configurable: true });
  return { share, canShare };
}

export function removeShareApi(): void {
  Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
  Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true });
}

interface BrowserSetupOptions {
  createObjectUrl?: string;
  platform?: string;
  maxTouchPoints?: number;
  clearClipboard?: boolean;
}

export function setupWebFileBrowser(options: BrowserSetupOptions = {}) {
  resetWebFileConfiguration();
  removeShareApi();
  const createObjectURL = vi.fn(() => options.createObjectUrl ?? 'blob:mock-url');
  const revokeObjectURL = vi.fn();
  Object.defineProperty(URL, 'createObjectURL', { value: createObjectURL, configurable: true });
  Object.defineProperty(URL, 'revokeObjectURL', { value: revokeObjectURL, configurable: true });
  const anchorClick = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
  Object.defineProperty(window, 'matchMedia', { value: undefined, configurable: true });
  Object.defineProperty(navigator, 'userAgent', { value: 'Mozilla/5.0 (X11; Linux x86_64)', configurable: true });
  Object.defineProperty(navigator, 'standalone', { value: undefined, configurable: true });
  if (options.platform !== undefined) {
    Object.defineProperty(navigator, 'platform', { value: options.platform, configurable: true });
  }
  if (options.maxTouchPoints !== undefined) {
    Object.defineProperty(navigator, 'maxTouchPoints', { value: options.maxTouchPoints, configurable: true });
  }
  if (options.clearClipboard) {
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
  }
  vi.useFakeTimers();
  return { createObjectURL, revokeObjectURL, anchorClick };
}

interface TeardownOptions {
  clearBody?: boolean;
}

export function teardownWebFileBrowser(
  anchorClick: { mockRestore: () => void },
  options: TeardownOptions = {},
): void {
  vi.useRealTimers();
  anchorClick.mockRestore();
  resetWebFileConfiguration();
  removeShareApi();
  if (options.clearBody) document.body.innerHTML = '';
}
