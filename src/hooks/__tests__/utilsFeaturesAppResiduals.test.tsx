// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The residual arms of the small shared helpers — the old-browser shims, the
 * Google Calendar client, the CSV reader, the print-stage rules, the browser file actions and the
 * module-hider tables — checked without a network or a real browser download.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row C8 of `workorder-coverage-repo-sweep-1`. Every test drives a public export; the dark lines it
 * closes are the fallback and refusal arms the older suites left. No module is mocked except the
 * browser globals each helper already reads (`fetch`, `FileReader`, `Response`, `navigator.share`,
 * `URL.createObjectURL`), so the assertions describe what a phone would actually see.
 */
import 'fake-indexeddb/auto';
import { act, cleanup, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import type { AnimalPhoto, WorkspaceSnapshot } from '../../domain/models';
import { DEFAULT_CALENDAR_SYNC_SETTINGS } from '../../domain/models/settingsAndSpecies';
import { createMemoryStorageAdapter } from '../../hooks/__tests__/support/memoryStorageAdapter';
import { useWorkspaceStore } from '../../hooks/useWorkspaceStore';
import { reconcileReloadSelections } from '../../hooks/workspaceStore/useSnapshotReload';
import type { WorkspaceRoute } from '../../hooks/workspaceStore/workspaceRoutes';

const calendarMock = vi.hoisted(() => ({
  storeMode: false,
  callback: { handled: false } as { handled: boolean; user?: { email?: string; displayName?: string } },
}));

vi.mock('../../app/pedigreeCalendarClient', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../app/pedigreeCalendarClient')>();
  return {
    ...actual,
    getGoogleCalendarAccessToken: () =>
      calendarMock.storeMode ? 'test-token' : actual.getGoogleCalendarAccessToken(),
    listWritableGoogleCalendars: async (...args: Parameters<typeof actual.listWritableGoogleCalendars>) =>
      calendarMock.storeMode
        ? ([{ id: 'cal-1', summary: 'Farm' }] as unknown as Awaited<
            ReturnType<typeof actual.listWritableGoogleCalendars>
          >)
        : actual.listWritableGoogleCalendars(...args),
    consumeGoogleCalendarOAuthCallback: async (
      ...args: Parameters<typeof actual.consumeGoogleCalendarOAuthCallback>
    ) =>
      calendarMock.storeMode
        ? calendarMock.callback
        : actual.consumeGoogleCalendarOAuthCallback(...args),
  };
});
import {
  ensureEs2018Globals,
  isFileReaderSupported,
  readBlobAsArrayBuffer,
  readBlobAsText,
} from '@utils/es2018Shims';
import {
  configureGoogleCalendarClient,
  consumeGoogleCalendarOAuthCallback,
  fetchUpcomingGoogleCalendarEvents,
  getCurrentGoogleCalendarUser,
  getGoogleCalendarAccessToken,
  getGoogleCalendarRedirectUri,
  getShippedGoogleCalendarClientId,
  hasShippedGoogleCalendarClientId,
  initGoogleCalendarAuth,
  listWritableGoogleCalendars,
  pushGenericTasksToGoogleCalendar,
  resetGoogleCalendarClientConfiguration,
  resolveGoogleCalendarClientId,
  setGoogleCalendarAccessToken,
  shouldTrySilentGoogleCalendarAuth,
  signInGoogleCalendar,
  signOutGoogleCalendar,
  startGoogleCalendarOAuthRedirect,
} from '@app/pedigreeCalendarClient';
import { normalizeColumnKey } from '@engine/codecs/archiveAndCsvUtils';
import {
  decodeCsvInput,
  isSafeHeaderKey,
  normalizeDateStringIso,
  parseCsvNumber,
  parseCsvTable,
} from '@features/csv-importer/csvParser';
import {
  clampPreviewZoom,
  detectDocumentPrintOrientation,
  extractScopedPrintCssFromRawCss,
  extractScopedPrintCssFromRules,
  isPrintPreviewAbortError,
  isUnsafePrintStageUrlAttribute,
  sanitizePrintStageHtml,
  scopePrintSelectorList,
} from '@features/document-export/printStagePresenters';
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
import { renderHook } from '@testing-library/react';
import {
  getRecordedClockSkewMs,
  recordServerDateHeaderSkew,
  resetConnectivityStateForTests,
} from '../../storage/storageProtection';
import {
  LAST_ROUTE_STORAGE_KEY,
  readRememberedRoute,
  rememberRoute,
  restoreRememberedRouteFor,
  shouldRestoreRememberedRoute,
  useLastRouteMemory,
} from '../../hooks/useLastRouteMemory';
import { routeDocumentTitle, useRouteChrome } from '../../hooks/useRouteChrome';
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
  SANDBOX_MODULE_OVERRIDES_STORAGE_KEY,
  setSandboxModuleOverride,
  subscribeSandboxModuleOverrides,
} from '@app/moduleHiderIds';

type AnyFn = (...args: unknown[]) => unknown;
const asFn = (value: unknown): AnyFn => value as AnyFn;

/* -------------------------------------------------------------------------------------------- *
 * es2018Shims
 * -------------------------------------------------------------------------------------------- */

function makeLegacyHost(): Record<string, unknown> {
  const promise = {
    all: (values: Iterable<unknown>) => Promise.all(Array.from(values)),
    resolve: (value: unknown) => Promise.resolve(value),
  };
  const objectCtor = Object.assign(function legacyObject() {}, {});
  const blobCtor = { prototype: {} as Record<string, unknown> };
  const stringCtor = { prototype: {} as Record<string, unknown> };
  const arrayCtor = { prototype: {} as Record<string, unknown> };
  return {
    Promise: promise,
    Object: objectCtor,
    Blob: blobCtor,
    String: stringCtor,
    Array: arrayCtor,
  };
}

describe('es2018Shims', () => {
  it('installs globalThis on a host that has none', () => {
    const host: Record<string, unknown> = {};
    ensureEs2018Globals(host);
    expect(host.globalThis).toBe(host);
  });

  it('leaves an existing globalThis alone', () => {
    const host: Record<string, unknown> = { globalThis: 'kept' };
    ensureEs2018Globals(host);
    expect(host.globalThis).toBe('kept');
  });

  it('installs every missing method on a legacy host and keeps them on a second call', () => {
    const host = makeLegacyHost();
    ensureEs2018Globals(host);
    const promise = host.Promise as Record<string, unknown>;
    const objectCtor = host.Object as Record<string, unknown>;
    const blobProto = (host.Blob as { prototype: Record<string, unknown> }).prototype;
    const stringProto = (host.String as { prototype: Record<string, unknown> }).prototype;
    const arrayProto = (host.Array as { prototype: Record<string, unknown> }).prototype;
    expect(typeof promise.allSettled).toBe('function');
    expect(typeof objectCtor.fromEntries).toBe('function');
    expect(typeof objectCtor.hasOwn).toBe('function');
    expect(typeof blobProto.arrayBuffer).toBe('function');
    expect(typeof blobProto.text).toBe('function');
    expect(typeof stringProto.trimStart).toBe('function');
    expect(typeof stringProto.trimEnd).toBe('function');
    expect(typeof stringProto.replaceAll).toBe('function');
    expect(typeof stringProto.at).toBe('function');
    expect(typeof arrayProto.flat).toBe('function');
    expect(typeof arrayProto.flatMap).toBe('function');
    expect(typeof arrayProto.at).toBe('function');
    expect(typeof host.queueMicrotask).toBe('function');

    const firstTrimStart = stringProto.trimStart;
    ensureEs2018Globals(host);
    expect(stringProto.trimStart).toBe(firstTrimStart);
  });

  it('settles fulfilled and rejected values through the allSettled shim', async () => {
    const host = makeLegacyHost();
    ensureEs2018Globals(host);
    const allSettled = asFn((host.Promise as Record<string, unknown>).allSettled);
    const results = (await allSettled([1, Promise.reject(new Error('no'))])) as Array<{
      status: string;
    }>;
    expect(results[0].status).toBe('fulfilled');
    expect(results[1].status).toBe('rejected');
  });

  it('builds an object from entries and skips a null pair', () => {
    const host = makeLegacyHost();
    ensureEs2018Globals(host);
    const fromEntries = asFn((host.Object as Record<string, unknown>).fromEntries);
    expect(fromEntries([['a', 1], null, ['b', 2]])).toEqual({ a: 1, b: 2 });
    expect(fromEntries(undefined)).toEqual({});
  });

  it('answers hasOwn for an own property and refuses null', () => {
    const host = makeLegacyHost();
    ensureEs2018Globals(host);
    const hasOwn = asFn((host.Object as Record<string, unknown>).hasOwn);
    expect(hasOwn({ a: 1 }, 'a')).toBe(true);
    expect(hasOwn({ a: 1 }, 'b')).toBe(false);
    expect(() => hasOwn(null, 'a')).toThrow(TypeError);
  });

  it('reads a Blob through the installed arrayBuffer and text shims', async () => {
    const host = makeLegacyHost();
    ensureEs2018Globals(host);
    const blobProto = (host.Blob as { prototype: Record<string, unknown> }).prototype;
    const blob = new Blob(['hello']);
    const buffer = (await Reflect.apply(asFn(blobProto.arrayBuffer), blob, [])) as ArrayBuffer;
    expect(new TextDecoder().decode(new Uint8Array(buffer))).toBe('hello');
    const text = await Reflect.apply(asFn(blobProto.text), blob, []);
    expect(text).toBe('hello');
  });

  it('trims through the legacy trimLeft/trimRight names and the regex fallback', () => {
    const host = makeLegacyHost();
    ensureEs2018Globals(host);
    const stringProto = (host.String as { prototype: Record<string, unknown> }).prototype;
    const trimStart = asFn(stringProto.trimStart);
    const trimEnd = asFn(stringProto.trimEnd);
    expect(Reflect.apply(trimStart, '  x ', [])).toBe('x ');
    expect(Reflect.apply(trimEnd, ' x  ', [])).toBe(' x');
    const legacy = { trimLeft: () => 'L', trimRight: () => 'R' };
    expect(Reflect.apply(trimStart, legacy, [])).toBe('L');
    expect(Reflect.apply(trimEnd, legacy, [])).toBe('R');
    // A string-like object without either legacy name takes the regex path.
    const plain = { toString: () => '\uFEFF  x  \u00A0' };
    expect(Reflect.apply(trimStart, plain, [])).toBe('x  \u00A0');
    expect(Reflect.apply(trimEnd, plain, [])).toBe('\uFEFF  x');
  });

  it('flattens arrays to the default depth, a given depth and skips holes', () => {
    const host = makeLegacyHost();
    ensureEs2018Globals(host);
    const flat = asFn((host.Array as { prototype: Record<string, unknown> }).prototype.flat);
    expect(Reflect.apply(flat, [1, [2, [3]]], [])).toEqual([1, 2, [3]]);
    expect(Reflect.apply(flat, [1, [2, [3]]], [2])).toEqual([1, 2, 3]);
    expect(Reflect.apply(flat, [1, , 3], [])).toEqual([1, 3]);
  });

  it('maps and flattens through flatMap, skips holes, and refuses a non-function callback', () => {
    const host = makeLegacyHost();
    ensureEs2018Globals(host);
    const flatMap = asFn((host.Array as { prototype: Record<string, unknown> }).prototype.flatMap);
    expect(Reflect.apply(flatMap, [1, 2], [(v: number) => [v, v]])).toEqual([1, 1, 2, 2]);
    expect(Reflect.apply(flatMap, [1], [(v: number) => v + 1])).toEqual([2]);
    expect(Reflect.apply(flatMap, [1, , 3], [(v: number) => v * 2])).toEqual([2, 6]);
    expect(() => Reflect.apply(flatMap, [1], ['nope'])).toThrow(TypeError);
  });

  it('reads array and string at() with negative and out-of-range indexes', () => {
    const host = makeLegacyHost();
    ensureEs2018Globals(host);
    const arrayAt = asFn((host.Array as { prototype: Record<string, unknown> }).prototype.at);
    const stringAt = asFn((host.String as { prototype: Record<string, unknown> }).prototype.at);
    expect(Reflect.apply(arrayAt, [1, 2, 3], [-1])).toBe(3);
    expect(Reflect.apply(arrayAt, [1, 2, 3], [9])).toBeUndefined();
    expect(Reflect.apply(arrayAt, [1, 2, 3], ['x'])).toBe(1);
    expect(Reflect.apply(stringAt, 'abc', [-1])).toBe('c');
    expect(Reflect.apply(stringAt, 'abc', [9])).toBeUndefined();
    expect(Reflect.apply(stringAt, 'abc', [Number.NaN])).toBe('a');
  });

  it('replaces every match, supports a replacer and refuses a non-global RegExp', () => {
    const host = makeLegacyHost();
    ensureEs2018Globals(host);
    const replaceAll = asFn((host.String as { prototype: Record<string, unknown> }).prototype.replaceAll);
    expect(Reflect.apply(replaceAll, 'a-b-a', ['a', 'c'])).toBe('c-b-c');
    expect(Reflect.apply(replaceAll, 'ab', ['a', (m: string, i: number) => `${m}${i}`])).toBe('a0b');
    expect(Reflect.apply(replaceAll, 'a-a', ['a', (m: string, i: number) => `${m}${i}`])).toBe('a0-a2');
    expect(Reflect.apply(replaceAll, 'ab', ['', '-'])).toBe('-a-b-');
    expect(Reflect.apply(replaceAll, 'a-a', [/a/g, 'x'])).toBe('x-x');
    expect(() => Reflect.apply(replaceAll, 'a', [/a/, 'x'])).toThrow(TypeError);
  });

  it('runs queueMicrotask and refuses a non-function', async () => {
    const host = makeLegacyHost();
    ensureEs2018Globals(host);
    const queueMicrotask = asFn(host.queueMicrotask);
    expect(() => queueMicrotask('nope')).toThrow(TypeError);
    let ran = false;
    queueMicrotask(() => {
      ran = true;
    });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(ran).toBe(true);
  });

  it('falls back to setTimeout for queueMicrotask when the host Promise has no resolve', async () => {
    const host = makeLegacyHost();
    delete (host.Promise as Record<string, unknown>).resolve;
    ensureEs2018Globals(host);
    const queueMicrotask = asFn(host.queueMicrotask);
    let ran = false;
    queueMicrotask(() => {
      ran = true;
    });
    expect(ran).toBe(false);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(ran).toBe(true);
  });

  it('skips installing a shim when a host constructor has no prototype', () => {
    const host: Record<string, unknown> = { String: {}, Array: {}, Blob: {} };
    expect(() => ensureEs2018Globals(host)).not.toThrow();
    expect(typeof host.queueMicrotask).toBe('function');
  });

  it('survives a frozen prototype and a host with no writable globalThis', () => {
    const frozenProto = Object.freeze({});
    const host: Record<string, unknown> = {
      String: { prototype: frozenProto },
      Array: { prototype: frozenProto },
      Blob: { prototype: frozenProto },
    };
    expect(() => ensureEs2018Globals(host)).not.toThrow();
  });
});

describe('es2018Shims blob readers', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('prefers the native arrayBuffer and text methods', async () => {
    const blob = {
      arrayBuffer: async () => new TextEncoder().encode('native').buffer,
      text: async () => 'native-text',
    } as unknown as Blob;
    expect(new TextDecoder().decode(await readBlobAsArrayBuffer(blob))).toBe('native');
    expect(await readBlobAsText(blob)).toBe('native-text');
  });

  it('falls back to FileReader when the native method rejects', async () => {
    class FakeFileReader {
      result: ArrayBuffer | string | null = null;
      error: Error | null = null;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      onabort: (() => void) | null = null;
      readAsArrayBuffer() {
        this.result = new ArrayBuffer(6);
        this.onload?.();
      }
      readAsText() {
        this.result = 'reader-text';
        this.onload?.();
      }
    }
    vi.stubGlobal('FileReader', FakeFileReader);
    const blob = {
      arrayBuffer: async () => {
        throw new Error('blocked');
      },
      text: async () => {
        throw new Error('blocked');
      },
    } as unknown as Blob;
    expect(isFileReaderSupported()).toBe(true);
    expect((await readBlobAsArrayBuffer(blob)).byteLength).toBe(6);
    expect(await readBlobAsText(blob)).toBe('reader-text');
  });

  it('treats a non-string FileReader text result as empty and falls back on a text read error or abort', async () => {
    class NullResultReader {
      result: ArrayBuffer | string | null = null;
      error: Error | null = null;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      onabort: (() => void) | null = null;
      readAsArrayBuffer() {}
      readAsText() {
        this.result = null;
        this.onload?.();
      }
    }
    vi.stubGlobal('FileReader', NullResultReader);
    expect(await readBlobAsText({} as Blob)).toBe('');

    class ErrorTextReader {
      result: ArrayBuffer | string | null = null;
      error: Error | null = null;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      onabort: (() => void) | null = null;
      readAsArrayBuffer() {}
      readAsText() {
        this.onerror?.();
      }
    }
    vi.stubGlobal('FileReader', ErrorTextReader);
    class FallbackResponse {
      async text() {
        return 'fallback-text';
      }
    }
    vi.stubGlobal('Response', FallbackResponse);
    expect(await readBlobAsText({} as Blob)).toBe('fallback-text');

    class AbortTextReader {
      result: ArrayBuffer | string | null = null;
      error: Error | null = null;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      onabort: (() => void) | null = null;
      readAsArrayBuffer() {}
      readAsText() {
        this.onabort?.();
      }
    }
    vi.stubGlobal('FileReader', AbortTextReader);
    expect(await readBlobAsText({} as Blob)).toBe('fallback-text');
  });

  it('falls through to the structured refusal when the Response reader itself throws', async () => {
    vi.stubGlobal('FileReader', undefined);
    class FailingResponse {
      async arrayBuffer(): Promise<ArrayBuffer> {
        throw new Error('blocked');
      }
    }
    vi.stubGlobal('Response', FailingResponse);
    await expect(readBlobAsArrayBuffer({} as Blob)).rejects.toThrow(
      'This browser cannot read this file. Try again, or use another browser.'
    );
  });

  it('falls through to Response when FileReader returns the wrong result type or fails', async () => {
    class WrongResultReader {
      result: ArrayBuffer | string | null = 'not-a-buffer';
      error: Error | null = null;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      onabort: (() => void) | null = null;
      readAsArrayBuffer() {
        this.onload?.();
      }
    }
    vi.stubGlobal('FileReader', WrongResultReader);
    vi.stubGlobal('Response', undefined);
    await expect(readBlobAsArrayBuffer({} as Blob)).rejects.toThrow(
      'This browser cannot read this file. Try again, or use another browser.'
    );

    class ErrorReader {
      result: ArrayBuffer | string | null = null;
      error: Error | null = new Error('disk');
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      onabort: (() => void) | null = null;
      readAsArrayBuffer() {
        this.onerror?.();
      }
    }
    vi.stubGlobal('FileReader', ErrorReader);
    class FallbackResponse {
      async arrayBuffer() {
        return new ArrayBuffer(2);
      }
    }
    vi.stubGlobal('Response', FallbackResponse);
    expect((await readBlobAsArrayBuffer({} as Blob)).byteLength).toBe(2);

    class AbortReader {
      result: ArrayBuffer | string | null = null;
      error: Error | null = null;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      onabort: (() => void) | null = null;
      readAsArrayBuffer() {
        this.onabort?.();
      }
    }
    vi.stubGlobal('FileReader', AbortReader);
    expect((await readBlobAsArrayBuffer({} as Blob)).byteLength).toBe(2);
  });

  it('falls back to Response when FileReader is unavailable', async () => {
    vi.stubGlobal('FileReader', undefined);
    class FakeResponse {
      constructor(private readonly body: unknown) {}
      async arrayBuffer() {
        return new TextEncoder().encode(String(this.body)).buffer;
      }
      async text() {
        return String(this.body);
      }
    }
    vi.stubGlobal('Response', FakeResponse);
    expect(new TextDecoder().decode(await readBlobAsArrayBuffer('resp' as unknown as Blob))).toBe(
      'resp'
    );
    expect(await readBlobAsText('resp' as unknown as Blob)).toBe('resp');
  });

  it('decodes bytes through TextDecoder when Response text fails', async () => {
    vi.stubGlobal('FileReader', undefined);
    class TextFailsResponse {
      async arrayBuffer() {
        return new TextEncoder().encode('bytes').buffer;
      }
      async text(): Promise<string> {
        throw new Error('no text');
      }
    }
    vi.stubGlobal('Response', TextFailsResponse);
    expect(await readBlobAsText({} as Blob)).toBe('bytes');
  });

  it('decodes bytes by hand when TextDecoder is missing', async () => {
    vi.stubGlobal('FileReader', undefined);
    vi.stubGlobal('TextDecoder', undefined);
    class BytesResponse {
      async arrayBuffer() {
        return new Uint8Array([104, 105]).buffer;
      }
      async text(): Promise<string> {
        throw new Error('no text');
      }
    }
    vi.stubGlobal('Response', BytesResponse);
    expect(await readBlobAsText({} as Blob)).toBe('hi');
  });

  it('throws when no reader is available at all', async () => {
    vi.stubGlobal('FileReader', undefined);
    vi.stubGlobal('Response', undefined);
    await expect(readBlobAsArrayBuffer({} as Blob)).rejects.toThrow(
      'This browser cannot read this file. Try again, or use another browser.'
    );
  });

  it('reports FileReader as unsupported when its constructor throws', () => {
    vi.stubGlobal(
      'FileReader',
      class {
        constructor() {
          throw new Error('blocked');
        }
      }
    );
    expect(isFileReaderSupported()).toBe(false);
  });
});

/* -------------------------------------------------------------------------------------------- *
 * googleCalendarClient
 * -------------------------------------------------------------------------------------------- */

function jsonResponse(body: unknown, status = 200, date: string | null = null) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (name: string) => (name === 'date' ? date : null) },
    json: async () => body,
  } as unknown as Response;
}

const realLocation = window.location;

function stubLocation(href: string): { assign: ReturnType<typeof vi.fn> } {
  const assign = vi.fn();
  Object.defineProperty(window, 'location', {
    value: {
      href,
      origin: 'https://app.test',
      pathname: '/Pedigree/',
      search: '',
      hash: '',
      assign,
    },
    configurable: true,
    writable: true,
  });
  return { assign };
}

describe('googleCalendarClient', () => {
  beforeEach(() => {
    resetGoogleCalendarClientConfiguration();
    window.sessionStorage.clear();
    Object.defineProperty(window, 'location', {
      value: realLocation,
      configurable: true,
      writable: true,
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    resetGoogleCalendarClientConfiguration();
    Object.defineProperty(window, 'location', {
      value: realLocation,
      configurable: true,
      writable: true,
    });
  });

  it('lists writable calendars, drops entries without an id and names the primary one', async () => {
    const fetchMock = vi.fn(async () =>
      jsonResponse({
        items: [
          { id: 'a', summary: 'Work', primary: false, timeZone: 'UTC' },
          { id: 'b', primary: true },
          { summary: 'no id' },
        ],
      })
    );
    vi.stubGlobal('fetch', fetchMock);
    const options = await listWritableGoogleCalendars('token');
    expect(options).toEqual([
      { id: 'a', summary: 'Work', primary: false, timeZone: 'UTC' },
      { id: 'b', summary: 'Primary Calendar', primary: true, timeZone: undefined },
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('clears the token and reports an expired session on 401 and 403', async () => {
    setGoogleCalendarAccessToken('token');
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({}, 401)));
    await expect(listWritableGoogleCalendars('token')).rejects.toThrow('GOOGLE_AUTH_EXPIRED');
    expect(getGoogleCalendarAccessToken()).toBeNull();

    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({}, 403)));
    await expect(listWritableGoogleCalendars('token')).rejects.toThrow('GOOGLE_AUTH_EXPIRED');
  });

  it('reports a failed calendar list with its status', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({}, 500)));
    await expect(listWritableGoogleCalendars('token')).rejects.toThrow(
      'Could not load Google calendars (500).'
    );
  });

  it('pushes dated tasks, updates a 409 in place and collects html links', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({}, 409))
      .mockResolvedValueOnce(jsonResponse({ htmlLink: 'https://cal/1' }));
    vi.stubGlobal('fetch', fetchMock);
    const result = await pushGenericTasksToGoogleCalendar({
      accessToken: 'token',
      calendarId: 'primary',
      tasks: [{ dueDateIso: '2026-01-02' }, { dueDateIso: 'not-a-date' }],
      config: {},
      calendarLabel: 'Herd',
      buildPayload: (task: { dueDateIso: string }) => ({ id: `evt-${task.dueDateIso}` }),
    });
    expect(result).toEqual({
      createdCount: 1,
      failedCount: 0,
      htmlLinks: ['https://cal/1'],
      authExpired: false,
      errorMessage: undefined,
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect((fetchMock.mock.calls[1] as unknown[])[1]).toMatchObject({ method: 'PUT' });
  });

  it('skips a task whose payload builder returns null', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const result = await pushGenericTasksToGoogleCalendar({
      accessToken: 'token',
      calendarId: 'primary',
      tasks: [{ dueDateIso: '2026-01-02' }],
      config: {},
      calendarLabel: 'Herd',
      buildPayload: () => null,
    });
    expect(result.createdCount).toBe(0);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('stops the push on an expired session and counts the remaining tasks as failed', async () => {
    setGoogleCalendarAccessToken('token');
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({}, 401)));
    const result = await pushGenericTasksToGoogleCalendar({
      accessToken: 'token',
      calendarId: 'primary',
      tasks: [{ dueDateIso: '2026-01-02' }, { dueDateIso: '2026-01-03' }],
      config: {},
      calendarLabel: 'Herd',
      buildPayload: () => ({}),
    });
    expect(result.authExpired).toBe(true);
    expect(result.failedCount).toBe(2);
    expect(result.errorMessage).toBe('Google Calendar session expired. Please sign in again.');
    expect(getGoogleCalendarAccessToken()).toBeNull();
  });

  it('counts a rejected event and keeps going, then stops on a network error', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({}, 500))
      .mockRejectedValueOnce(new Error('offline'));
    vi.stubGlobal('fetch', fetchMock);
    const result = await pushGenericTasksToGoogleCalendar({
      accessToken: 'token',
      calendarId: 'primary',
      tasks: [{ dueDateIso: '2026-01-02' }, { dueDateIso: '2026-01-03' }],
      config: {},
      calendarLabel: 'Herd',
      buildPayload: () => ({}),
    });
    expect(result.createdCount).toBe(0);
    expect(result.failedCount).toBe(2);
    expect(result.errorMessage).toBe('offline');
  });

  it('reads upcoming events, clamps the window and drops entries without an id', async () => {
    const fetchMock = vi.fn(async () =>
      jsonResponse({
        items: [
          {
            id: 'e1',
            summary: 'Shearing',
            start: { date: '2026-01-02' },
            end: { date: '2026-01-03' },
            htmlLink: 'https://cal/e1',
          },
          { id: 'e2', start: { dateTime: '2026-01-02T10:00:00Z' } },
          { summary: 'no id' },
        ],
      })
    );
    vi.stubGlobal('fetch', fetchMock);
    const events = await fetchUpcomingGoogleCalendarEvents({
      accessToken: 'token',
      calendarId: 'primary',
      days: 0,
      maxResults: 999,
      timeMinIso: 'not-a-date',
    });
    expect(events).toHaveLength(2);
    expect(events[0]).toMatchObject({ id: 'e1', allDay: true, summary: 'Shearing' });
    expect(events[1]).toMatchObject({ id: 'e2', allDay: false, summary: '(no title)' });
    const url = String((fetchMock.mock.calls[0] as unknown[])[0]);
    expect(url).toContain('maxResults=250');
  });

  it('reports an expired session and a failed event read', async () => {
    setGoogleCalendarAccessToken('token');
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({}, 403)));
    await expect(
      fetchUpcomingGoogleCalendarEvents({ accessToken: 'token', calendarId: 'primary' })
    ).rejects.toThrow('GOOGLE_AUTH_EXPIRED');
    expect(getGoogleCalendarAccessToken()).toBeNull();

    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({}, 500)));
    await expect(
      fetchUpcomingGoogleCalendarEvents({ accessToken: 'token', calendarId: 'primary' })
    ).rejects.toThrow('Could not read Google Calendar events (500).');
  });

  it('ignores a callback when no redirect is pending', async () => {
    await expect(consumeGoogleCalendarOAuthCallback()).resolves.toEqual({ handled: false });
  });

  it('ignores a callback whose state is missing or foreign', async () => {
    window.sessionStorage.setItem('app.calendarPkcePending.v1', JSON.stringify({ state: 'cpcal_x' }));
    stubLocation('https://app.test/Pedigree/?code=abc');
    await expect(consumeGoogleCalendarOAuthCallback()).resolves.toEqual({ handled: false });

    stubLocation('https://app.test/Pedigree/?state=other&code=abc');
    await expect(consumeGoogleCalendarOAuthCallback()).resolves.toEqual({ handled: false });
  });

  it('turns a refused silent attempt into a needs-interaction answer', async () => {
    window.sessionStorage.setItem(
      'app.calendarPkcePending.v1',
      JSON.stringify({ state: 'cpcal_x', prompt: 'none', clientId: 'c', codeVerifier: 'v' })
    );
    stubLocation('https://app.test/Pedigree/?state=cpcal_x&error=access_denied');
    await expect(consumeGoogleCalendarOAuthCallback()).resolves.toEqual({
      handled: true,
      needsInteraction: true,
    });
    expect(shouldTrySilentGoogleCalendarAuth()).toBe(false);
  });

  it('reports a refused interactive attempt and a mismatched response', async () => {
    window.sessionStorage.setItem(
      'app.calendarPkcePending.v1',
      JSON.stringify({ state: 'cpcal_x', clientId: 'c', codeVerifier: 'v' })
    );
    stubLocation('https://app.test/Pedigree/?state=cpcal_x&error=access_denied');
    await expect(consumeGoogleCalendarOAuthCallback()).resolves.toEqual({
      handled: true,
      error: 'Google sign-in was cancelled. Press Connect to try again.',
    });

    window.sessionStorage.setItem(
      'app.calendarPkcePending.v1',
      JSON.stringify({ state: 'cpcal_other', clientId: 'c', codeVerifier: 'v' })
    );
    stubLocation('https://app.test/Pedigree/?state=cpcal_x&code=abc');
    await expect(consumeGoogleCalendarOAuthCallback()).resolves.toEqual({
      handled: true,
      error: 'The Google sign-in response did not match this device. Press Connect to try again.',
    });
  });

  it('reports an unreadable saved request', async () => {
    window.sessionStorage.setItem('app.calendarPkcePending.v1', '{not json');
    stubLocation('https://app.test/Pedigree/?state=cpcal_x&code=abc');
    await expect(consumeGoogleCalendarOAuthCallback()).resolves.toEqual({
      handled: true,
      error: 'The saved Google sign-in request could not be read. Press Connect to try again.',
    });
  });

  it('exchanges the code and names the account from the id_token', async () => {
    const claims = Buffer.from(
      JSON.stringify({ sub: 'u1', email: 'a@b.test', name: 'Kim' })
    ).toString('base64url');
    window.sessionStorage.setItem(
      'app.calendarPkcePending.v1',
      JSON.stringify({ state: 'cpcal_x', clientId: 'c', codeVerifier: 'v', redirectUri: 'https://app.test/' })
    );
    stubLocation('https://app.test/Pedigree/?state=cpcal_x&code=abc');
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => jsonResponse({ access_token: 'tok', id_token: `h.${claims}.s` }))
    );
    const result = await consumeGoogleCalendarOAuthCallback();
    expect(result.handled).toBe(true);
    expect(result.user).toEqual({ uid: 'u1', email: 'a@b.test', displayName: 'Kim' });
    expect(getGoogleCalendarAccessToken()).toBe('tok');
    expect(getCurrentGoogleCalendarUser()).toEqual(result.user);
    expect(shouldTrySilentGoogleCalendarAuth()).toBe(true);
  });

  it('reports a failed token exchange and a missing access token', async () => {
    window.sessionStorage.setItem(
      'app.calendarPkcePending.v1',
      JSON.stringify({ state: 'cpcal_x', clientId: 'c', codeVerifier: 'v' })
    );
    stubLocation('https://app.test/Pedigree/?state=cpcal_x&code=abc');
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({}, 400)));
    await expect(consumeGoogleCalendarOAuthCallback()).resolves.toEqual({
      handled: true,
      error: 'Google refused the token exchange (400).',
    });

    window.sessionStorage.setItem(
      'app.calendarPkcePending.v1',
      JSON.stringify({ state: 'cpcal_x', clientId: 'c', codeVerifier: 'v' })
    );
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({})));
    await expect(consumeGoogleCalendarOAuthCallback()).resolves.toEqual({
      handled: true,
      error: 'Google returned no access token.',
    });
  });

  it('refuses to start a redirect without a client id, WebCrypto or session storage', async () => {
    await expect(startGoogleCalendarOAuthRedirect('  ')).rejects.toThrow(
      'This build has no Google OAuth Client ID.'
    );

    vi.stubGlobal('crypto', {});
    await expect(startGoogleCalendarOAuthRedirect('client')).rejects.toThrow(
      'WebCrypto PKCE is unavailable here; paste an access token instead.'
    );
    vi.unstubAllGlobals();

    const realStorage = window.sessionStorage;
    Object.defineProperty(window, 'sessionStorage', {
      value: {
        getItem: () => null,
        setItem: () => {
          throw new Error('blocked');
        },
        removeItem: () => {},
      },
      configurable: true,
    });
    await expect(startGoogleCalendarOAuthRedirect('client')).rejects.toThrow(
      'Session storage is blocked here'
    );
    Object.defineProperty(window, 'sessionStorage', { value: realStorage, configurable: true });
  });

  it('opens the consent URL with the calendar scopes and an optional prompt', async () => {
    const { assign } = stubLocation('https://app.test/Pedigree/');
    await startGoogleCalendarOAuthRedirect('client', { prompt: 'none' });
    expect(assign).toHaveBeenCalledTimes(1);
    const url = String(assign.mock.calls[0][0]);
    expect(url).toContain('client_id=client');
    expect(url).toContain('prompt=none');
    expect(url).toContain('code_challenge_method=S256');
    expect(url).toContain(encodeURIComponent('calendar.events'));
  });

  it('resolves the shipped and typed client ids', () => {
    expect(getShippedGoogleCalendarClientId()).toBe('');
    expect(hasShippedGoogleCalendarClientId()).toBe(false);
    expect(resolveGoogleCalendarClientId(' typed ')).toBe('typed');
    expect(resolveGoogleCalendarClientId(null)).toBe('');
    vi.stubEnv('BASE_URL', '/Pedigree/');
    stubLocation('https://app.test/Pedigree/');
    expect(getGoogleCalendarRedirectUri()).toBe('https://app.test/Pedigree/');
  });

  it('accepts a pasted token and refuses a blank one', () => {
    expect(() => setGoogleCalendarAccessToken('  ')).toThrow('Paste a Google OAuth access token first.');
    setGoogleCalendarAccessToken(' pasted ');
    expect(getGoogleCalendarAccessToken()).toBe('pasted');
  });

  it('reports sign-in as unavailable and clears the session on sign-out', async () => {
    const diagnostic = vi.fn();
    configureGoogleCalendarClient({ onDiagnosticEvent: diagnostic });
    await expect(signInGoogleCalendar()).rejects.toThrow('Direct Google Calendar sign-in is disabled');
    expect(diagnostic).toHaveBeenCalledTimes(1);

    setGoogleCalendarAccessToken('tok');
    await signOutGoogleCalendar();
    expect(getGoogleCalendarAccessToken()).toBeNull();
    expect(getCurrentGoogleCalendarUser()).toBeNull();
  });

  it('reports a failed auth init and returns a no-op unsubscribe', () => {
    const onFailure = vi.fn();
    const unsubscribe = initGoogleCalendarAuth(undefined, onFailure);
    expect(onFailure).toHaveBeenCalledWith(null);
    expect(() => unsubscribe()).not.toThrow();
  });

  it('passes the server date header to the configured hook', async () => {
    const onServerDateHeader = vi.fn();
    configureGoogleCalendarClient({ onServerDateHeader });
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({ items: [] }, 200, 'Thu, 01 Jan 2026')));
    await listWritableGoogleCalendars('token');
    expect(onServerDateHeader).toHaveBeenCalledWith('Thu, 01 Jan 2026');
  });

  it('does not pass the Date header for an error response (NETWORK-GAIN-LOSS-1-X)', async () => {
    resetConnectivityStateForTests();
    try {
      configureGoogleCalendarClient({
        onServerDateHeader: (dateHeader) => recordServerDateHeaderSkew(dateHeader),
      });
      const skewed = new Date(Date.now() + 26 * 60_000).toUTCString();
      vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({ error: 'unavailable' }, 503, skewed)));
      await expect(listWritableGoogleCalendars('token')).rejects.toThrow(
        'Could not load Google calendars (503).'
      );
      expect(getRecordedClockSkewMs()).toBeNull();
    } finally {
      resetConnectivityStateForTests();
    }
  });
});

/* -------------------------------------------------------------------------------------------- *
 * csvParser
 * -------------------------------------------------------------------------------------------- */

describe('csvParser', () => {
  it('decodes BOM-prefixed strings and byte arrays', () => {
    expect(decodeCsvInput('\uFEFFa,b')).toBe('a,b');
    expect(decodeCsvInput(new Uint8Array([0xef, 0xbb, 0xbf, 0x61]))).toBe('a');
    expect(decodeCsvInput(new Uint8Array([0x61]))).toBe('a');
  });

  it('normalizes and validates header keys', () => {
    expect(normalizeColumnKey('Ear #Tag')).toBe('earnumbertag');
    expect(isSafeHeaderKey('name')).toBe(true);
    expect(isSafeHeaderKey('__proto__')).toBe(false);
    expect(isSafeHeaderKey('')).toBe(false);
  });

  it('returns empty tables for blank input and reads a forced separator', () => {
    expect(parseCsvTable('   ')).toEqual({
      headers: [],
      rows: [],
      warnings: [],
      blankRowCount: 0,
      truncations: [],
      truncatedCellCount: 0,
      truncatedHeaderCount: 0,
      refusedOverflowRowCount: 0,
      droppedOverflowCellCount: 0,
    });
    const table = parseCsvTable('sep=;\na;b\n1;2');
    expect(table.headers).toEqual(['a', 'b']);
    expect(table.rows).toEqual([{ a: '1', b: '2' }]);
  });

  it('detects tab, pipe and semicolon separators', () => {
    expect(parseCsvTable('a\tb\n1\t2').headers).toEqual(['a', 'b']);
    expect(parseCsvTable('a|b\n1|2').headers).toEqual(['a', 'b']);
    expect(parseCsvTable('a;b\n1;2').headers).toEqual(['a', 'b']);
  });

  it('keeps quoted delimiters, escaped quotes and embedded newlines', () => {
    const table = parseCsvTable('a,b\n"x,y","line\nbreak"\n"say ""hi"""');
    expect(table.rows[0]).toEqual({ a: 'x,y', b: 'line\nbreak' });
    expect(table.rows[1]).toEqual({ a: 'say "hi"', b: '' });
  });

  it('refuses a file that ends inside a quoted field', () => {
    expect(() => parseCsvTable('a,b\n"open,2')).toThrow(
      'CSV ends inside a quoted field opened on row 2'
    );
  });

  it('enforces the byte and row limits', () => {
    expect(() => parseCsvTable(new Uint8Array(20), { maxBytes: 4 })).toThrow(
      'CSV payload exceeds maximum byte limit (4)'
    );
    expect(() => parseCsvTable('abcdefgh', { maxBytes: 4 })).toThrow(
      'CSV text exceeds maximum byte limit (4)'
    );
    expect(() => parseCsvTable('a\n1\n2', { maxRows: 1 })).toThrow(
      'CSV table exceeds maximum row limit (1)'
    );
  });

  it('renames duplicate and dangerous headers and drops blank rows', () => {
    const table = parseCsvTable('name,name,__proto__\nA,B,C\n,,\nD,E,F');
    expect(table.headers).toEqual(['name', 'name (2)', 'column_3']);
    expect(table.rows).toHaveLength(2);
    expect(table.rows[1]).toEqual({ name: 'D', 'name (2)': 'E', column_3: 'F' });
  });

  it('strips NUL characters from cells', () => {
    const table = parseCsvTable('a\nx\u0000y');
    expect(table.rows[0].a).toBe('xy');
  });

  it('parses numbers without rescaling them', () => {
    expect(parseCsvNumber('')).toBeNaN();
    expect(parseCsvNumber('1,234')).toBe(1234);
    expect(parseCsvNumber('1.234,56')).toBe(1234.56);
    expect(parseCsvNumber('1.234.567')).toBe(1234567);
    expect(parseCsvNumber('12,5')).toBe(12.5);
    expect(parseCsvNumber(' 42 ')).toBe(42);
  });

  it('normalizes ISO, serial and numeric dates and rejects impossible ones', () => {
    expect(normalizeDateStringIso('')).toBe('');
    expect(normalizeDateStringIso('2026-1-2')).toBe('2026-01-02');
    expect(normalizeDateStringIso('45000')).toBe('2023-03-15');
    expect(normalizeDateStringIso('02/01/2026')).toBe('2026-02-01');
    expect(normalizeDateStringIso('13/01/26')).toBe('2026-01-13');
    expect(normalizeDateStringIso('31/02/2026')).toBe('');
    expect(normalizeDateStringIso('2026-13-01')).toBe('');
    expect(normalizeDateStringIso('not a date')).toBe('');
  });
});

/* -------------------------------------------------------------------------------------------- *
 * printStagePresenters
 * -------------------------------------------------------------------------------------------- */

describe('printStagePresenters', () => {
  it('clamps the preview zoom', () => {
    expect(clampPreviewZoom(0)).toBe(0.2);
    expect(clampPreviewZoom(9)).toBe(2.5);
    expect(clampPreviewZoom(1)).toBe(1);
  });

  it('scopes selectors, mapping html and body onto the stage', () => {
    expect(scopePrintSelectorList('html, body, .a', '#stage')).toBe(
      '#stage, #stage, #stage .a'
    );
    expect(scopePrintSelectorList('html .a, body > .b', '#stage')).toBe(
      '#stage .a, #stage > .b'
    );
    expect(scopePrintSelectorList(' , ', '#stage')).toBe('');
  });

  it('collects page, style and media rules from a CSSRuleList', () => {
    const styleRule = {
      type: 1,
      cssText: '.a { color: red }',
      selectorText: '.a',
      style: { cssText: 'color: red' },
    } as unknown as CSSRule;
    const pageRule = { type: 6, cssText: '@page { size: A4 }' } as unknown as CSSRule;
    const screenRule = {
      type: 4,
      cssText: '@media screen { .b { color: blue } }',
      media: { mediaText: 'screen' },
      cssRules: [styleRule],
    } as unknown as CSSRule;
    const printRule = {
      type: 4,
      cssText: '@media print { .c { color: green } }',
      media: { mediaText: 'print' },
      cssRules: [styleRule],
    } as unknown as CSSRule;
    const otherRule = {
      type: 4,
      cssText: '@media (min-width: 10px) { .d { color: black } }',
      media: { mediaText: '(min-width: 10px)' },
      cssRules: [styleRule],
    } as unknown as CSSRule;
    const emptyMedia = {
      type: 4,
      cssText: '@media print { }',
      media: { mediaText: 'print' },
      cssRules: [],
    } as unknown as CSSRule;
    const pageRules: string[] = [];
    const scopedRules: string[] = [];
    extractScopedPrintCssFromRules(
      [null, pageRule, styleRule, screenRule, printRule, otherRule, emptyMedia] as unknown as ArrayLike<CSSRule>,
      pageRules,
      scopedRules,
      '#stage'
    );
    expect(pageRules).toEqual(['@page { size: A4 }']);
    expect(scopedRules[0]).toBe('#stage .a { color: red }');
    expect(scopedRules).toContain('@media (min-width: 10px) {\n#stage .a { color: red }\n}');
    expect(scopedRules.join('\n')).not.toContain('screen');
  });

  it('extracts page and media blocks from raw CSS and rewrites html/body', () => {
    const result = extractScopedPrintCssFromRawCss(
      '@page { size: A4 } body { color: red } @media screen { .x { color: blue } } @media print { .y { color: green } }',
      '#stage'
    );
    expect(result.pageRules).toEqual(['@page { size: A4 }']);
    expect(result.scopedRules.join('\n')).toContain('#stage { color: red }');
    expect(result.scopedRules.join('\n')).toContain('.y { color: green }');
    expect(result.scopedRules.join('\n')).not.toContain('.x');
  });

  it('keeps an unbalanced at-rule as plain text', () => {
    const result = extractScopedPrintCssFromRawCss('@page { size: A4', '#stage');
    expect(result.pageRules).toEqual([]);
    expect(result.scopedRules[0]).toContain('@page { size: A4');
  });

  it('detects landscape orientation from page rules or the body', () => {
    expect(detectDocumentPrintOrientation(['@page { size: landscape }'], '')).toBe('landscape');
    expect(detectDocumentPrintOrientation([], '<style>@page { size: landscape }</style>')).toBe(
      'landscape'
    );
    expect(detectDocumentPrintOrientation(['@page { size: A4 }'], '')).toBe('portrait');
  });

  it('strips executable markup and keeps ordinary markup', () => {
    expect(sanitizePrintStageHtml('')).toBe('');
    expect(sanitizePrintStageHtml('<p>ok</p>')).toBe('<p>ok</p>');
    expect(sanitizePrintStageHtml('<script>alert(1)</script><p>x</p>')).toBe('<p>x</p>');
    expect(sanitizePrintStageHtml('<iframe src="x"></iframe><embed src="y">')).toBe('');
    expect(sanitizePrintStageHtml('<p onclick="x()">a</p>')).toBe('<p>a</p>');
    expect(sanitizePrintStageHtml('<a href="javascript:alert(1)">a</a>')).toBe('<a>a</a>');
  });

  it('strips a spliced tag that a single pass would leave behind', () => {
    expect(sanitizePrintStageHtml('<scr<script>alert(1)</script>ipt>alert(1)</script>')).toBe(
      'alert(1)'
    );
  });

  it('judges URL attributes by scheme and attribute name', () => {
    expect(isUnsafePrintStageUrlAttribute('href', 'javascript:alert(1)')).toBe(true);
    expect(isUnsafePrintStageUrlAttribute('href', 'java\tscript:alert(1)')).toBe(true);
    expect(isUnsafePrintStageUrlAttribute('href', 'vbscript:x')).toBe(true);
    expect(isUnsafePrintStageUrlAttribute('src', 'data:image/png;base64,xx')).toBe(false);
    expect(isUnsafePrintStageUrlAttribute('src', 'data:text/html,x')).toBe(true);
    expect(isUnsafePrintStageUrlAttribute('href', 'data:image/png;base64,xx')).toBe(true);
    expect(isUnsafePrintStageUrlAttribute('href', '   ')).toBe(false);
    expect(isUnsafePrintStageUrlAttribute('href', 'https://x.test')).toBe(false);
  });

  it('recognises an abort error only by name', () => {
    expect(isPrintPreviewAbortError({ name: 'AbortError' })).toBe(true);
    expect(isPrintPreviewAbortError(new Error('x'))).toBe(false);
    expect(isPrintPreviewAbortError(null)).toBe(false);
    expect(isPrintPreviewAbortError('AbortError')).toBe(false);
  });
});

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
    const fresh = makeCompactSampleSnapshot();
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

describe('store residual arms', () => {
  beforeEach(() => {
    calendarMock.storeMode = true;
  });

  afterEach(() => {
    calendarMock.storeMode = false;
    cleanup();
    vi.useRealTimers();
  });

  async function bootStore(snapshot: WorkspaceSnapshot = makeCompactSampleSnapshot()) {
    const adapter = createMemoryStorageAdapter(snapshot);
    const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
    await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
    await waitFor(() => expect(view.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });
    return view;
  }

  it('serves a photo that is already in the snapshot without asking the adapter', async () => {
    const snapshot = makeCompactSampleSnapshot();
    const photo: AnimalPhoto = {
      id: 'photo-1',
      species: 'Rabbit',
      animalId: snapshot.animals[0]?.id ?? 'animal-1',
      isPrimary: true,
      sortOrder: 0,
      caption: '',
      originalFileName: 'rabbit.jpg',
      mimeType: 'image/jpeg',
      width: 10,
      height: 10,
      originalBytes: 10,
      storedBytes: 10,
      thumbnailDataUrl: 'data:image/jpeg;base64,THUMB',
      dataUrl: 'data:image/jpeg;base64,FULL',
      createdAt: '2020-01-01T00:00:00.000Z',
      updatedAt: '2020-01-01T00:00:00.000Z',
    };
    snapshot.animalPhotos = [photo];

    const view = await bootStore(snapshot);
    let urls: Record<string, string> = {};
    await act(async () => {
      urls = await view.result.current.loadAnimalPhotoDataUrlsBatch(['photo-1']);
    });

    expect(urls['photo-1']).toBe('data:image/jpeg;base64,FULL');
  });

  it('lists the writable Google calendars once a token exists', async () => {
    const view = await bootStore();

    await act(async () => {
      await view.result.current.refreshGoogleCalendars();
    });

    expect(view.result.current.googleCalendars).toEqual([{ id: 'cal-1', summary: 'Farm' }]);
  });

  it('records the Google account when the consent screen returns', async () => {
    calendarMock.callback = { handled: true, user: { email: 'kim@example.com' } };
    const snapshot = makeCompactSampleSnapshot();
    snapshot.settings.calendarSync = {
      ...DEFAULT_CALENDAR_SYNC_SETTINGS,
      deliveryMode: 'google_calendar',
    };

    const view = await bootStore(snapshot);
    await waitFor(() => expect(view.result.current.googleUserEmail).toBe('kim@example.com'), {
      timeout: 10_000,
    });
    expect(view.result.current.googleAuthConnected).toBe(true);

    calendarMock.callback = { handled: false };
  });
});
