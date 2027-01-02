// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Browser file action, route, keyboard inset, module hider and reload selection residual arms.
 */
import { cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  canShareHtmlDocument,
  configureWebFileBridge,
  configureWebFileRuntime,
  copyTextWithFallback,
  downloadBlobDirect,
  downloadTempOpfsExport,
  downloadTextChunks,
  downloadTextFile,
  isFileShareAbortError,
  isInstalledIosPwa,
  resetWebFileConfiguration,
  shareBinaryFileOrDownload,
  shareTextFileOrDownload,
  shouldBypassOpfsForIosGesture,
} from '@utils/webFileActions';
import {
  LAST_ROUTE_STORAGE_KEY,
  readRememberedRoute,
  rememberRoute,
  restoreRememberedRouteFor,
  shouldRestoreRememberedRoute,
  useLastRouteMemory,
} from '../useLastRouteMemory';
import { routeDocumentTitle, useRouteChrome } from '../useRouteChrome';
import { keyboardInsetFor, useKeyboardInset } from '@utils/useKeyboardInset';
import {
  clearSandboxModuleOverrides,
  getEffectiveModuleStatus,
  getSandboxModuleOverrides,
  hiddenBuildPayloads,
  hiddenBuildStubs,
  isModulePanelOn,
  isRouteVisibleWithHidden,
  MODULE_STATUS,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
  subscribeSandboxModuleOverrides,
} from '@app/moduleHiderIds';
import { reconcileReloadSelections } from '../workspaceStore/useSnapshotReload';
import type { WorkspaceRoute } from '../workspaceStore/workspaceRoutes';
import {
  SANDBOX_MODULE_OVERRIDES_STORAGE_KEY,
  freshSampleSnapshot,
} from './utilsFeaturesAppResiduals.helper';

/* -------------------------------------------------------------------------------------------- *
 * webFileActions
 * -------------------------------------------------------------------------------------------- */

type OpfsHooks = NonNullable<Parameters<typeof configureWebFileRuntime>[0]['opfsTemp']>;

function makeOpfsHooks(overrides: Partial<OpfsHooks> = {}): OpfsHooks {
  return {
    isSupported: () => true,
    markActive: vi.fn(),
    unmarkActive: vi.fn(),
    readAsBlob: vi.fn(async () => new Blob(['x'])),
    remove: vi.fn(async () => {}),
    write: vi.fn(async () => ({ fileName: 'tmp-1' })),
    writeStreamed: vi.fn(async () => ({ fileName: 'tmp-2', blob: new Blob(['y']) })),
    ...overrides,
  };
}

describe('webFileActions', () => {
  let clickSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    resetWebFileConfiguration();
    vi.stubGlobal('URL', Object.assign(URL, {
      createObjectURL: vi.fn(() => 'blob:test'),
      revokeObjectURL: vi.fn(),
    }));
    clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    resetWebFileConfiguration();
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true });
  });

  it('sends a text file through the native bridge and reports its failure', async () => {
    const exportOrShareBinary = vi.fn(async () => ({ ok: true }));
    configureWebFileBridge({ isNativeWrapper: () => true, exportOrShareBinary });
    await downloadTextFile('a.txt', 'hello', 'text/plain');
    expect(exportOrShareBinary).toHaveBeenCalledWith(
      expect.objectContaining({ filename: 'a.txt', mode: 'save' })
    );

    configureWebFileBridge({
      isNativeWrapper: () => true,
      exportOrShareBinary: async () => ({ ok: false, error: 'disk full' }),
    });
    await expect(downloadTextFile('a.txt', 'hello', 'text/plain')).rejects.toThrow(
      'Export did not finish. Try saving again.'
    );
  });

  it('downloads through an anchor and revokes the object URL after the cleanup delay', async () => {
    vi.useFakeTimers();
    try {
      await downloadBlobDirect('a.bin', new Blob(['x']));
      expect(clickSpy).toHaveBeenCalledTimes(1);
      vi.advanceTimersByTime(35000);
      expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:test');
    } finally {
      vi.useRealTimers();
    }
  });

  it('shares a text file when the share sheet accepts it', async () => {
    const share = vi.fn(async () => {});
    Object.defineProperty(navigator, 'share', { value: share, configurable: true });
    Object.defineProperty(navigator, 'canShare', { value: () => true, configurable: true });
    await expect(
      shareTextFileOrDownload({ filename: 'a.txt', content: 'x', mimeType: 'text/plain', title: 't' })
    ).resolves.toBe('shared');
    expect(share).toHaveBeenCalledTimes(1);
  });

  it('reports a cancelled share and downloads after a share error', async () => {
    Object.defineProperty(navigator, 'share', {
      value: vi.fn(async () => {
        throw Object.assign(new Error('cancelled'), { name: 'AbortError' });
      }),
      configurable: true,
    });
    Object.defineProperty(navigator, 'canShare', { value: () => true, configurable: true });
    await expect(
      shareTextFileOrDownload({ filename: 'a.txt', content: 'x', mimeType: 'text/plain', title: 't' })
    ).resolves.toBe('cancelled');

    const diagnostic = vi.fn();
    configureWebFileRuntime({ onDiagnosticEvent: diagnostic });
    Object.defineProperty(navigator, 'share', {
      value: vi.fn(async () => {
        throw new Error('boom');
      }),
      configurable: true,
    });
    await expect(
      shareTextFileOrDownload({ filename: 'a.txt', content: 'x', mimeType: 'text/plain', title: 't' })
    ).resolves.toBe('downloaded');
    expect(diagnostic).toHaveBeenCalledTimes(1);
  });

  it('downloads when the share API is missing', async () => {
    await expect(
      shareBinaryFileOrDownload({
        filename: 'a.bin',
        bytes: new Uint8Array([1]),
        mimeType: 'application/octet-stream',
        title: 't',
      })
    ).resolves.toBe('downloaded');
    expect(clickSpy).toHaveBeenCalled();
  });

  it('refuses to share from an iOS Home Screen app without a share sheet', async () => {
    configureWebFileRuntime({ isIosBrowser: () => true, isStandalonePwa: () => true });
    await expect(
      shareTextFileOrDownload({ filename: 'a.txt', content: 'x', mimeType: 'text/plain', title: 't' })
    ).rejects.toThrow('Native file sharing is unavailable in this iOS Home Screen context');
  });

  it('refuses a failed share from an iOS Home Screen app', async () => {
    configureWebFileRuntime({ isIosBrowser: () => true, isStandalonePwa: () => true });
    Object.defineProperty(navigator, 'share', {
      value: vi.fn(async () => {
        throw new Error('boom');
      }),
      configurable: true,
    });
    Object.defineProperty(navigator, 'canShare', { value: () => true, configurable: true });
    await expect(
      shareTextFileOrDownload({ filename: 'a.txt', content: 'x', mimeType: 'text/plain', title: 't' })
    ).rejects.toThrow(
      'Could not share "a.txt" from the iOS Home Screen app. Open this page in Safari and try again.'
    );
  });

  it('shares and saves through the native bridge', async () => {
    const exportOrShareBinary = vi
      .fn()
      .mockResolvedValueOnce({ ok: true })
      .mockResolvedValueOnce({ ok: false })
      .mockResolvedValueOnce({ ok: true });
    configureWebFileBridge({ isNativeWrapper: () => true, exportOrShareBinary });
    await expect(
      shareTextFileOrDownload({ filename: 'a.txt', content: 'x', mimeType: 'text/plain', title: 't' })
    ).resolves.toBe('shared');
    await expect(
      shareTextFileOrDownload({ filename: 'a.txt', content: 'x', mimeType: 'text/plain', title: 't' })
    ).resolves.toBe('downloaded');

    configureWebFileBridge({
      isNativeWrapper: () => true,
      exportOrShareBinary: async () => ({ ok: false, error: 'no share' }),
    });
    await expect(
      shareTextFileOrDownload({ filename: 'a.txt', content: 'x', mimeType: 'text/plain', title: 't' })
    ).rejects.toThrow('Export did not finish. Try saving again.');
  });

  it('downloads a staged OPFS export and cleans up a missing one', async () => {
    const opfs = makeOpfsHooks();
    configureWebFileRuntime({ opfsTemp: opfs });
    await downloadTempOpfsExport('a.bin', { opfsTempFileName: 'tmp-1' });
    expect(opfs.markActive).toHaveBeenCalledWith('tmp-1');

    const missing = makeOpfsHooks({ readAsBlob: vi.fn(async () => null) });
    configureWebFileRuntime({ opfsTemp: missing });
    await downloadTempOpfsExport('a.bin', {
      opfsTempFileName: 'tmp-1',
      bytes: new Uint8Array([1]),
    });
    expect(missing.remove).toHaveBeenCalledWith('tmp-1');
    expect(clickSpy).toHaveBeenCalled();

    await expect(downloadTempOpfsExport('a.bin', { opfsTempFileName: null })).rejects.toThrow(
      'Could not read staged export file "a.bin" for download.'
    );
  });

  it('streams chunks into OPFS and falls back to an in-memory blob', async () => {
    const opfs = makeOpfsHooks();
    configureWebFileRuntime({ opfsTemp: opfs });
    await downloadTextChunks('a.txt', ['one', 'two'], 'text/plain');
    expect(opfs.writeStreamed).toHaveBeenCalledTimes(1);

    const failing = makeOpfsHooks({
      writeStreamed: vi.fn(async () => {
        throw new Error('no opfs');
      }),
    });
    configureWebFileRuntime({ opfsTemp: failing });
    await downloadTextChunks('a.txt', ['one'], 'text/plain');
    expect(clickSpy).toHaveBeenCalled();
  });

  it('copies text through the clipboard, the textarea fallback or neither', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn(async () => {}) },
      configurable: true,
    });
    await expect(copyTextWithFallback('x')).resolves.toBe('clipboard');

    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: vi.fn(async () => {
          throw new Error('denied');
        }),
      },
      configurable: true,
    });
    const execCommand = vi.fn(() => true);
    Object.defineProperty(document, 'execCommand', { value: execCommand, configurable: true });
    await expect(copyTextWithFallback('x')).resolves.toBe('execCommand');

    Object.defineProperty(document, 'execCommand', {
      value: vi.fn(() => false),
      configurable: true,
    });
    await expect(copyTextWithFallback('x')).resolves.toBe('unsupported');

    Object.defineProperty(document, 'execCommand', { value: undefined, configurable: true });
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
    await expect(copyTextWithFallback('x')).resolves.toBe('unsupported');
  });

  it('decides whether an HTML document can be shared', () => {
    expect(canShareHtmlDocument('a.htm', true)).toBe(true);
    expect(canShareHtmlDocument('a.htm', false)).toBe(false);

    Object.defineProperty(navigator, 'share', { value: () => {}, configurable: true });
    Object.defineProperty(navigator, 'canShare', { value: () => false, configurable: true });
    expect(canShareHtmlDocument('a.htm', false)).toBe(true);

    Object.defineProperty(navigator, 'canShare', {
      value: () => {
        throw new Error('nope');
      },
      configurable: true,
    });
    expect(canShareHtmlDocument('a.htm', false)).toBe(true);
  });

  it('detects an installed iOS PWA and the small-payload bypass', () => {
    expect(isInstalledIosPwa()).toBe(false);
    configureWebFileRuntime({ isIosBrowser: () => true, isStandalonePwa: () => true });
    expect(isInstalledIosPwa()).toBe(true);
    expect(shouldBypassOpfsForIosGesture('small')).toBe(true);
    expect(shouldBypassOpfsForIosGesture(new Uint8Array(600 * 1024))).toBe(false);
  });

  it('recognises a cancelled share only by name', () => {
    expect(isFileShareAbortError({ name: 'AbortError' })).toBe(true);
    expect(isFileShareAbortError(new Error('x'))).toBe(false);
    expect(isFileShareAbortError(null)).toBe(false);
  });
});

/* -------------------------------------------------------------------------------------------- *
 * hooks: last route memory, route chrome and the keyboard inset
 * -------------------------------------------------------------------------------------------- */


describe('useLastRouteMemory', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('resumes only on a reload, a Back/Forward return or an installed app', () => {
    expect(restoreRememberedRouteFor({ standalone: true, navigationType: 'navigate' })).toBe(true);
    expect(restoreRememberedRouteFor({ standalone: false, navigationType: 'reload' })).toBe(true);
    expect(restoreRememberedRouteFor({ standalone: false, navigationType: 'back_forward' })).toBe(
      true
    );
    expect(restoreRememberedRouteFor({ standalone: false, navigationType: 'navigate' })).toBe(false);
  });

  it('reads a remembered route and ignores an unshipped or unreadable one', () => {
    const storage = { getItem: vi.fn(() => 'herd'), setItem: vi.fn() };
    expect(readRememberedRoute(storage)).toBe('herd');
    expect(readRememberedRoute(null)).toBeNull();
    expect(readRememberedRoute({ getItem: () => 'not-a-route', setItem: vi.fn() })).toBeNull();
    expect(
      readRememberedRoute({
        getItem: () => {
          throw new Error('blocked');
        },
        setItem: vi.fn(),
      })
    ).toBeNull();
  });

  it('returns no storage when localStorage itself throws', () => {
    const descriptor = Object.getOwnPropertyDescriptor(window, 'localStorage');
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('blocked');
      },
      configurable: true,
    });
    expect(readRememberedRoute()).toBeNull();
    if (descriptor) Object.defineProperty(window, 'localStorage', descriptor);
  });

  it('records a deep-linkable route and swallows a storage failure', () => {
    const storage = { getItem: vi.fn(), setItem: vi.fn() };
    rememberRoute('herd', storage);
    expect(storage.setItem).toHaveBeenCalledWith(LAST_ROUTE_STORAGE_KEY, 'herd');

    const ignoring = { getItem: vi.fn(), setItem: vi.fn() };
    rememberRoute('not-a-route' as never, ignoring);
    expect(ignoring.setItem).not.toHaveBeenCalled();

    rememberRoute('herd', null);
    expect(() =>
      rememberRoute('herd', {
        getItem: vi.fn(),
        setItem: () => {
          throw new Error('quota');
        },
      })
    ).not.toThrow();
  });

  it('answers the launch question when the browser probes throw', () => {
    vi.stubGlobal('performance', { getEntriesByType: () => { throw new Error('no timing'); } });
    Object.defineProperty(window, 'matchMedia', {
      value: () => {
        throw new Error('no matchMedia');
      },
      configurable: true,
    });
    expect(shouldRestoreRememberedRoute()).toBe(false);
  });

  it('writes the rendered route to storage', () => {
    window.localStorage.clear();
    renderHook(() => useLastRouteMemory('herd'));
    expect(window.localStorage.getItem(LAST_ROUTE_STORAGE_KEY)).toBe('herd');
  });
});

describe('useRouteChrome', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('names the document after the route', () => {
    expect(routeDocumentTitle('herd')).toContain('The Free Pedigree Project');
  });

  it('sets the title, scrolls and focuses the heading only after the first route', () => {
    const scrollTo = vi.fn();
    Object.defineProperty(window, 'scrollTo', { value: scrollTo, configurable: true });
    const frameCallbacks: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      frameCallbacks.push(cb);
      return frameCallbacks.length;
    });
    const cancel = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
    const heading = document.createElement('h1');
    const main = document.createElement('main');
    main.appendChild(heading);
    document.body.appendChild(main);

    const { rerender, unmount } = renderHook(
      ({ route }: { route: Parameters<typeof useRouteChrome>[0] }) => useRouteChrome(route),
      { initialProps: { route: 'herd' as Parameters<typeof useRouteChrome>[0] } }
    );
    expect(document.title).toContain('The Free Pedigree Project');
    expect(scrollTo).not.toHaveBeenCalled();

    rerender({ route: 'bench' as const });
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'auto' });
    frameCallbacks.forEach((cb) => cb(0));
    expect(heading.getAttribute('tabindex')).toBe('-1');

    unmount();
    expect(cancel).toHaveBeenCalled();
    main.remove();
  });
});

describe('useKeyboardInset', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    delete document.documentElement.dataset.kbOpen;
    document.documentElement.style.removeProperty('--kb-inset');
  });

  it('floors small movements and ignores non-finite metrics', () => {
    expect(keyboardInsetFor({ layoutHeight: 800, viewportHeight: 790 })).toBe(0);
    expect(keyboardInsetFor({ layoutHeight: 800, viewportHeight: 400 })).toBe(400);
    expect(keyboardInsetFor({ layoutHeight: Number.NaN, viewportHeight: 400 })).toBe(0);
  });

  it('publishes the covered height, reveals a focused field and cleans up', () => {
    const listeners = new Map<string, () => void>();
    const viewport = {
      height: 400,
      offsetTop: 0,
      addEventListener: vi.fn((name: string, cb: () => void) => listeners.set(name, cb)),
      removeEventListener: vi.fn(),
    };
    Object.defineProperty(window, 'visualViewport', { value: viewport, configurable: true });
    Object.defineProperty(window, 'innerHeight', { value: 800, configurable: true });
    const scrollIntoView = vi.fn();
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      value: scrollIntoView,
      configurable: true,
    });
    const input = document.createElement('input');
    document.body.appendChild(input);
    input.focus();

    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      frames.push(cb);
      return frames.length;
    });
    const cancel = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});

    const { unmount } = renderHook(() => useKeyboardInset());
    expect(document.documentElement.style.getPropertyValue('--kb-inset')).toBe('400px');
    expect(document.documentElement.dataset.kbOpen).toBe('true');
    expect(scrollIntoView).toHaveBeenCalled();

    listeners.get('resize')?.();
    listeners.get('resize')?.();
    expect(frames).toHaveLength(1);

    unmount();
    expect(cancel).toHaveBeenCalled();
    expect(document.documentElement.style.getPropertyValue('--kb-inset')).toBe('');
    input.remove();
  });
});

/* -------------------------------------------------------------------------------------------- *
 * moduleHiderIds
 * -------------------------------------------------------------------------------------------- */

describe('moduleHiderIds', () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetSandboxModuleOverridesCache();
  });

  afterEach(() => {
    clearSandboxModuleOverrides();
    resetSandboxModuleOverridesCache();
    window.localStorage.clear();
  });

  it('hides a route, keeps shell routes and honours an active override', () => {
    expect(isRouteVisibleWithHidden(['herd'], 'herd')).toBe(false);
    expect(isRouteVisibleWithHidden([], 'herd')).toBe(true);
    expect(isRouteVisibleWithHidden(['settings'], 'settings')).toBe(true);
    expect(isRouteVisibleWithHidden(['herd'], ['herd'], 'herd')).toBe(true);
  });

  it('hides a child route when its owner is hidden', () => {
    expect(isRouteVisibleWithHidden(['admin'], 'prompts')).toBe(false);
    expect(isRouteVisibleWithHidden(['prompts'], 'prompts')).toBe(false);
    expect(isRouteVisibleWithHidden([], 'prompts')).toBe(true);
  });

  it('reads, writes, clears and broadcasts sandbox overrides', () => {
    const listener = vi.fn();
    const unsubscribe = subscribeSandboxModuleOverrides(listener);
    setSandboxModuleOverride('herdboss', 'active');
    expect(getEffectiveModuleStatus('herdboss')).toBe('active');
    expect(listener).toHaveBeenCalledTimes(1);
    expect(window.localStorage.getItem(SANDBOX_MODULE_OVERRIDES_STORAGE_KEY)).toContain('herdboss');

    setSandboxModuleOverride('herdboss', null);
    expect(getEffectiveModuleStatus('herdboss')).toBe(MODULE_STATUS.herdboss);
    expect(window.localStorage.getItem(SANDBOX_MODULE_OVERRIDES_STORAGE_KEY)).toBeNull();

    unsubscribe();
    setSandboxModuleOverride('herdboss', 'active');
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('ignores malformed stored overrides and unknown ids', () => {
    window.localStorage.setItem(SANDBOX_MODULE_OVERRIDES_STORAGE_KEY, '{bad');
    resetSandboxModuleOverridesCache();
    expect(getSandboxModuleOverrides()).toEqual({});

    window.localStorage.setItem(
      SANDBOX_MODULE_OVERRIDES_STORAGE_KEY,
      JSON.stringify({ herd: 'active', nope: 'hidden', bench: 'weird' })
    );
    resetSandboxModuleOverridesCache();
    expect(getSandboxModuleOverrides()).toEqual({ herd: 'active' });
  });

  it('reports a panel as on only when its module and owner are active', () => {
    expect(isModulePanelOn('herdboss')).toBe(false);
    setSandboxModuleOverride('herdboss', 'active');
    expect(isModulePanelOn('herdboss')).toBe(true);
  });

  it('lists the payloads and stubs a hidden build must drop', () => {
    expect(hiddenBuildPayloads([])).toEqual([]);
    expect(hiddenBuildPayloads(['ocr-parser']).some((p) => p.moduleId === 'ocr-parser')).toBe(true);
    expect(hiddenBuildStubs([])).toEqual([]);
    expect(hiddenBuildStubs(['herdboss']).length).toBeGreaterThan(0);
  });
});

// ---------------------------------------------------------------------------------------------
// Second pass: the hooks half of row C8. The small helpers are driven directly; the store arms use
// the same in-memory adapter and compact fixture as the hook suites, so no IndexedDB or OPFS runs.
// ---------------------------------------------------------------------------------------------

describe('last-route memory residual arms', () => {
  const originalLocalStorage = Object.getOwnPropertyDescriptor(window, 'localStorage');
  const restoreLocalStorage = (): void => {
    if (originalLocalStorage) {
      Object.defineProperty(window, 'localStorage', originalLocalStorage);
      return;
    }
    Reflect.deleteProperty(window, 'localStorage');
  };

  afterEach(() => {
    restoreLocalStorage();
    Reflect.deleteProperty(window, 'matchMedia');
  });

  it('returns null when the browser exposes no localStorage at all', () => {
    Object.defineProperty(window, 'localStorage', { configurable: true, get: () => undefined });
    expect(readRememberedRoute()).toBeNull();
  });

  it('returns null when reading localStorage throws', () => {
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('storage blocked');
      },
    });
    expect(readRememberedRoute()).toBeNull();
  });

  it('swallows a write failure instead of failing the screen', () => {
    const storage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('quota');
      },
    };
    expect(() => rememberRoute('herd', storage)).not.toThrow();
  });

  it('skips a route this build does not ship', () => {
    const setItem = vi.fn();
    rememberRoute('not-a-route' as WorkspaceRoute, { getItem: () => null, setItem });
    expect(setItem).not.toHaveBeenCalled();
  });

  it('does not restore when the launch probe throws', () => {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: () => {
        throw new Error('no media queries');
      },
    });
    expect(shouldRestoreRememberedRoute()).toBe(false);
  });

  it('restores for an installed app', () => {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: () => ({ matches: true }),
    });
    expect(shouldRestoreRememberedRoute()).toBe(true);
  });

  it('restores after a reload but not after a plain navigation', () => {
    const original = performance.getEntriesByType;
    Object.defineProperty(performance, 'getEntriesByType', {
      configurable: true,
      value: () => [{ type: 'reload' }],
    });
    try {
      expect(shouldRestoreRememberedRoute()).toBe(true);
    } finally {
      Object.defineProperty(performance, 'getEntriesByType', {
        configurable: true,
        value: original,
      });
    }
  });

  it('records the route the shell renders', () => {
    window.localStorage.removeItem(LAST_ROUTE_STORAGE_KEY);
    renderHook(() => useLastRouteMemory('herd'));
    expect(window.localStorage.getItem(LAST_ROUTE_STORAGE_KEY)).toBe('herd');
  });
});

describe('keyboard inset residual arms', () => {
  const viewport = {
    height: 544,
    offsetTop: 0,
    listeners: new Map<string, () => void>(),
    addEventListener(type: string, listener: () => void) {
      this.listeners.set(type, listener);
    },
    removeEventListener() {
      // The hook only removes what it added; the fake keeps the map for the next test.
    },
  };

  beforeEach(() => {
    viewport.listeners.clear();
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 844 });
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport });
  });

  afterEach(() => {
    document.documentElement.style.removeProperty('--kb-inset');
    Reflect.deleteProperty(window, 'visualViewport');
  });

  it('leaves a focused element that is not an HTML control alone', async () => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('tabindex', '0');
    document.body.append(svg);
    svg.focus();

    renderHook(() => useKeyboardInset());
    viewport.listeners.get('resize')?.();
    await new Promise((resolve) => window.requestAnimationFrame(() => resolve(null)));

    expect(document.documentElement.style.getPropertyValue('--kb-inset')).toBe('300px');
    svg.remove();
  });

  it('cancels a frame that is still pending when the shell unmounts', () => {
    const cancel = vi.spyOn(window, 'cancelAnimationFrame');
    const { unmount } = renderHook(() => useKeyboardInset());

    viewport.listeners.get('resize')?.();
    unmount();

    expect(cancel).toHaveBeenCalled();
    cancel.mockRestore();
  });
});


describe('reload selection residual arms', () => {
  it('keeps the previous species when the fresh snapshot has no profile and no default', () => {
    const fresh = freshSampleSnapshot();
    fresh.speciesProfiles = [];
    fresh.settings.defaultSpecies = '';

    const next = reconcileReloadSelections(fresh, {
      selectedAnimalId: 'gone',
      pedigreeAnimalId: 'gone',
      highlightedTaskId: 'gone',
      activeSpeciesName: 'Rabbit',
    });

    expect(next.activeSpeciesName).toBe('Rabbit');
    expect(next.selectedAnimalId).toBeNull();
    expect(next.pedigreeAnimalId).toBeNull();
    expect(next.highlightedTaskId).toBeNull();
  });
});

