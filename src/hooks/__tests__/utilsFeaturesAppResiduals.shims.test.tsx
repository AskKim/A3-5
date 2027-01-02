// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Old-browser shim, blob reader and workspace store residual arms.
 */
import 'fake-indexeddb/auto';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AnimalPhoto, WorkspaceSnapshot } from '../../domain/models';
import { DEFAULT_CALENDAR_SYNC_SETTINGS } from '../../domain/models/settingsAndSpecies';
import { createMemoryStorageAdapter } from './support/memoryStorageAdapter';
import { useWorkspaceStore } from '../useWorkspaceStore';
import {
  ensureEs2018Globals,
  isFileReaderSupported,
  readBlobAsArrayBuffer,
  readBlobAsText,
} from '@utils/es2018Shims';
import {
  asFn,
  calendarMock,
  freshSampleSnapshot,
  jsonResponse,
  makeLegacyHost,
  realLocation,
  stubLocation,
} from './utilsFeaturesAppResiduals.helper';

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
    await vi.waitFor(() => expect(ran).toBe(true));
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
    await vi.waitFor(() => expect(ran).toBe(true));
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

describe('store residual arms', () => {
  beforeEach(() => {
    calendarMock.storeMode = true;
  });

  afterEach(() => {
    calendarMock.storeMode = false;
    cleanup();
    vi.useRealTimers();
  });

  async function bootStore(snapshot: WorkspaceSnapshot = freshSampleSnapshot()) {
    const adapter = createMemoryStorageAdapter(snapshot);
    const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
    await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
    await waitFor(() => expect(view.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });
    return view;
  }

  it('serves a photo that is already in the snapshot without asking the adapter', async () => {
    const snapshot = freshSampleSnapshot();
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
    const snapshot = freshSampleSnapshot();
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
