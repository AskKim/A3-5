// Shared test-only DOM and window stubs for the native bridge tests.
import { vi } from 'vitest';
import { ANDROID_ASSET_ORIGIN } from '../pedigreeBridge';

export interface FakeAnchor {
  href: string;
  target: string;
  rel: string;
  download: string;
  style: { display: string };
  click: ReturnType<typeof vi.fn>;
}

export interface AndroidHost {
  postMessage: ReturnType<typeof vi.fn>;
  addEventListener?: ReturnType<typeof vi.fn>;
  removeEventListener?: ReturnType<typeof vi.fn>;
  onmessage?: ((event: unknown) => void) | null;
}

export interface FakeWindow {
  location: { origin: string; href: string };
  print?: ReturnType<typeof vi.fn>;
  pedigreeNative?: AndroidHost;
  webkit?: { messageHandlers: { pedigreeNative: { postMessage: ReturnType<typeof vi.fn> } } };
  __pedigreeBridgeReceive?: (message: unknown) => void;
}

export function webWindow(origin = 'https://example.test'): FakeWindow {
  return { location: { origin, href: origin + '/' }, print: vi.fn() };
}

export function androidWindow(
  postMessage: ReturnType<typeof vi.fn>,
  origin = ANDROID_ASSET_ORIGIN,
): FakeWindow {
  const win = webWindow(origin);
  win.pedigreeNative = { postMessage, addEventListener: vi.fn(), removeEventListener: vi.fn() };
  return win;
}

export function iosWindow(
  postMessage: ReturnType<typeof vi.fn>,
  origin = 'capacitor://localhost',
): FakeWindow {
  const win = webWindow(origin);
  win.webkit = { messageHandlers: { pedigreeNative: { postMessage } } };
  return win;
}

interface InstallDomOptions {
  document?: unknown;
  withUrl?: boolean;
  anchorTagsOnly?: boolean;
}

export function installDom(win: FakeWindow, options: InstallDomOptions = {}) {
  const anchors: FakeAnchor[] = [];
  const revoke = vi.fn();
  const doc = {
    body: { appendChild: vi.fn(), removeChild: vi.fn() },
    createElement: vi.fn((tag?: string) => {
      const anchor: FakeAnchor = {
        href: '',
        target: '',
        rel: '',
        download: '',
        style: { display: '' },
        click: vi.fn(),
      };
      if (!options.anchorTagsOnly || tag === 'a') anchors.push(anchor);
      return anchor;
    }),
  };
  vi.stubGlobal('window', win);
  vi.stubGlobal('document', 'document' in options ? options.document : doc);
  if (options.withUrl) {
    vi.stubGlobal('URL', {
      createObjectURL: vi.fn(() => 'blob:pedigree'),
      revokeObjectURL: revoke,
    });
  }
  return {
    win,
    doc: ('document' in options ? options.document : doc) as Record<string, unknown> | undefined,
    anchors,
    revoke,
  };
}
