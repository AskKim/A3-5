/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tests for the old-browser compatibility patches: each shim installs only
 * when the feature is missing, does the same work as the real method, and falls back through
 * FileReader, Response and TextDecoder for Blob reads.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Covers `src/utils/es2018Shims.ts`. The shim installer is driven with a throwaway host object so
 * no real global prototype changes; readBlobAsArrayBuffer/readBlobAsText fallbacks stub and restore
 * FileReader, Response and TextDecoder with vi.stubGlobal.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ensureEs2018Globals,
  isFileReaderSupported,
  readBlobAsArrayBuffer,
  readBlobAsText,
} from '../es2018Shims';

interface ShimHost {
  [key: string]: unknown;
}

function makeShimHost() {
  const fakePromise = {
    resolve: (value: unknown) => Promise.resolve(value),
    all: (values: Iterable<unknown>) => Promise.all(values),
  };
  const fakeObject: Record<string, unknown> = {};
  const blobProto: Record<string, unknown> = {};
  const stringProto: Record<string, unknown> = {};
  const arrayProto: Record<string, unknown> = {};
  const host: ShimHost = {
    Promise: fakePromise,
    Object: fakeObject,
    Blob: { prototype: blobProto },
    String: { prototype: stringProto },
    Array: { prototype: arrayProto },
  };
  ensureEs2018Globals(host);
  return { host, fakePromise, fakeObject, blobProto, stringProto, arrayProto };
}

function invoke(fn: unknown, thisArg: unknown, ...args: unknown[]): unknown {
  return (fn as (this: unknown, ...rest: unknown[]) => unknown).call(thisArg, ...args);
}

function asFn<T extends (...args: never[]) => unknown>(value: unknown): T {
  return value as T;
}

function blobWithoutNativeReaders(text: string): Blob {
  const blob = new Blob([text]);
  Object.defineProperty(blob, 'arrayBuffer', { value: undefined, configurable: true });
  Object.defineProperty(blob, 'text', { value: undefined, configurable: true });
  return blob;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('ensureEs2018Globals installs each missing shim', () => {
  it('installs globalThis, Promise.allSettled, Object.fromEntries and Object.hasOwn', async () => {
    const { host, fakePromise, fakeObject } = makeShimHost();
    expect(host.globalThis).toBe(host);

    const allSettled = fakePromise as unknown as {
      allSettled: (values: Iterable<unknown>) => Promise<unknown[]>;
    };
    expect(typeof allSettled.allSettled).toBe('function');
    const settled = await allSettled.allSettled([
      Promise.resolve('ok'),
      Promise.reject(new Error('nope')),
    ]);
    expect(settled).toEqual([
      { status: 'fulfilled', value: 'ok' },
      { status: 'rejected', reason: expect.any(Error) },
    ]);

    const fromEntries = asFn<(entries?: Iterable<readonly [PropertyKey, unknown]>) => Record<string, unknown>>(
      fakeObject['fromEntries']
    );
    expect(fromEntries([['a', 1], ['b', 2]])).toEqual({ a: 1, b: 2 });
    expect(fromEntries(undefined)).toEqual({});
    expect(
      fromEntries([null, ['c', 3]] as unknown as Iterable<readonly [PropertyKey, unknown]>)
    ).toEqual({ c: 3 });

    const hasOwn = asFn<(obj: unknown, prop: unknown) => boolean>(fakeObject['hasOwn']);
    expect(hasOwn({ a: 1 }, 'a')).toBe(true);
    expect(hasOwn({ a: 1 }, 'b')).toBe(false);
    expect(() => hasOwn(null, 'a')).toThrow(TypeError);
    expect(() => hasOwn(undefined, 'a')).toThrow(TypeError);
  });

  it('installs Blob arrayBuffer/text shims marked as fallbacks', async () => {
    const { blobProto } = makeShimHost();
    const arrayBufferShim = blobProto['arrayBuffer'] as { __coreEs2018Shim?: boolean };
    const textShim = blobProto['text'] as { __coreEs2018Shim?: boolean };
    expect(arrayBufferShim.__coreEs2018Shim).toBe(true);
    expect(textShim.__coreEs2018Shim).toBe(true);

    const bytes = (await (arrayBufferShim as unknown as (this: Blob) => Promise<ArrayBuffer>).call(
      new Blob(['hi'])
    )) as ArrayBuffer;
    expect(Array.from(new Uint8Array(bytes))).toEqual([104, 105]);
    await expect(
      (textShim as unknown as (this: Blob) => Promise<string>).call(new Blob(['hi']))
    ).resolves.toBe('hi');
  });

  it('installs String trimStart, trimEnd, replaceAll and at shims with both old-alias arms', () => {
    const { stringProto } = makeShimHost();
    expect(invoke(stringProto['trimStart'], '  x  ')).toBe('x  ');
    expect(invoke(stringProto['trimStart'], { trimLeft: undefined, toString: () => '  x  ' })).toBe(
      'x  '
    );
    expect(invoke(stringProto['trimEnd'], '  x  ')).toBe('  x');
    expect(invoke(stringProto['trimEnd'], { trimRight: undefined, toString: () => '  x  ' })).toBe(
      '  x'
    );

    const replaceAll = stringProto['replaceAll'];
    expect(invoke(replaceAll, 'a-b-a', 'a', 'x')).toBe('x-b-x');
    expect(invoke(replaceAll, 'abc', '', '-')).toBe('-a-b-c-');
    expect(invoke(replaceAll, 'a-b-a', /a/g, 'x')).toBe('x-b-x');
    expect(() => invoke(replaceAll, 'a-b-a', /a/, 'x')).toThrow(TypeError);
    expect(
      invoke(replaceAll, 'abc', '', (_match: string, offset: number, full: string) => `${offset}/${full.length}`)
    ).toBe('0/3a1/3b2/3c3/3');
    expect(
      invoke(replaceAll, 'a-b-a', 'a', (_match: string, offset: number) => String(offset))
    ).toBe('0-b-4');

    const stringAt = stringProto['at'];
    expect(invoke(stringAt, 'abc', 1)).toBe('b');
    expect(invoke(stringAt, 'abc', -1)).toBe('c');
    expect(invoke(stringAt, 'abc', 5)).toBeUndefined();
    expect(invoke(stringAt, 'abc', Number.NaN)).toBe('a');
  });

  it('installs Array flat, flatMap and at shims with sparse, depth and callback guards', () => {
    const { arrayProto } = makeShimHost();
    const flat = arrayProto['flat'];
    expect(invoke(flat, [1, [2, [3]]])).toEqual([1, 2, [3]]);
    expect(invoke(flat, [1, [2, [3]]], 2)).toEqual([1, 2, 3]);
    expect(invoke(flat, [1, [2]], Number.NaN)).toEqual([1, 2]);
    const sparse = new Array(3);
    sparse[0] = 'a';
    sparse[2] = 'c';
    expect(invoke(flat, sparse)).toEqual(['a', 'c']);

    const flatMap = arrayProto['flatMap'];
    expect(invoke(flatMap, [1, 2, 3], (n: number) => (n % 2 ? [n, n * 10] : n))).toEqual([
      1, 10, 2, 3, 30,
    ]);
    expect(() => invoke(flatMap, [1], 'not a function')).toThrow(TypeError);
    expect(
      invoke(
        flatMap,
        [1],
        function (this: { factor: number }, value: number) {
          return value * this.factor;
        },
        { factor: 7 }
      )
    ).toEqual([7]);
    const sparseMap = new Array(2);
    sparseMap[0] = 2;
    expect(invoke(flatMap, sparseMap, (n: number) => n * 2)).toEqual([4]);

    const arrayAt = arrayProto['at'];
    expect(invoke(arrayAt, ['a', 'b', 'c'], 0)).toBe('a');
    expect(invoke(arrayAt, ['a', 'b', 'c'], -1)).toBe('c');
    expect(invoke(arrayAt, ['a', 'b', 'c'], 9)).toBeUndefined();
    expect(invoke(arrayAt, ['a', 'b', 'c'], Number.NaN)).toBe('a');
  });

  it('installs queueMicrotask, rejects a non-function, runs callbacks and reports rejections', async () => {
    const { host } = makeShimHost();
    const queueMicrotask = asFn<(cb: unknown) => void>(host['queueMicrotask']);
    expect(() => queueMicrotask('nope')).toThrow(TypeError);

    let ran = false;
    queueMicrotask(() => {
      ran = true;
    });
    await Promise.resolve();
    await Promise.resolve();
    expect(ran).toBe(true);

    // A host whose Promise.resolve gives a rejected promise: the rejection handler schedules the
    // throw in a timer; capture it instead of letting it escape the test run.
    const scheduled: Array<() => void> = [];
    const setTimeoutSpy = vi.spyOn(globalThis, 'setTimeout').mockImplementation(((fn: () => void) => {
      scheduled.push(fn);
      return 0;
    }) as unknown as typeof setTimeout);
    const rejectingHost: ShimHost = {
      Promise: {
        resolve: () => Promise.reject(new Error('shim rejection')),
        all: (values: Iterable<unknown>) => Promise.all(values),
      },
    };
    ensureEs2018Globals(rejectingHost);
    const rejectionShim = asFn<(cb: unknown) => void>(rejectingHost['queueMicrotask']);
    rejectionShim(() => undefined);
    await Promise.resolve();
    await Promise.resolve();
    expect(scheduled).toHaveLength(1);
    expect(() => scheduled[0]()).toThrow('shim rejection');
    setTimeoutSpy.mockRestore();

    // A host with no Promise.resolve falls back to setTimeout for the callback.
    const fallbackHost: ShimHost = { Promise: { all: async () => [] } };
    ensureEs2018Globals(fallbackHost);
    const fallbackShim = asFn<(cb: () => void) => void>(fallbackHost['queueMicrotask']);
    let fallbackRan = false;
    await new Promise<void>((resolve) => {
      fallbackShim(() => {
        fallbackRan = true;
        resolve();
      });
    });
    expect(fallbackRan).toBe(true);
  });

  it('tries the assignment fallback when a prototype refuses defineProperty', () => {
    const target: Record<string, unknown> = {};
    const quirkyProto = new Proxy(target, {
      defineProperty() {
        throw new Error('defineProperty refused');
      },
      set(obj, prop, value) {
        obj[String(prop)] = value;
        return true;
      },
    });
    ensureEs2018Globals({ Blob: { prototype: quirkyProto } });
    expect(typeof target['arrayBuffer']).toBe('function');
    expect(typeof target['text']).toBe('function');

    const frozen = Object.freeze({});
    expect(() => ensureEs2018Globals({ Blob: { prototype: frozen } })).not.toThrow();
  });
});

describe('Blob reader fallbacks', () => {
  it('uses a native blob.arrayBuffer/text and falls through a rejected native reader', async () => {
    const blob = new Blob(['{"a":1}']);
    await expect(readBlobAsText(blob)).resolves.toBe('{"a":1}');
    expect(new TextDecoder().decode(await readBlobAsArrayBuffer(blob))).toBe('{"a":1}');

    const rejecting = blobWithoutNativeReaders('{"b":2}');
    Object.defineProperty(rejecting, 'arrayBuffer', {
      value: async () => {
        throw new Error('native blocked');
      },
      configurable: true,
    });
    Object.defineProperty(rejecting, 'text', {
      value: async () => {
        throw new Error('native text blocked');
      },
      configurable: true,
    });
    expect(new TextDecoder().decode(await readBlobAsArrayBuffer(rejecting))).toBe('{"b":2}');
    await expect(readBlobAsText(rejecting)).resolves.toBe('{"b":2}');
  });

  it('uses FileReader for arrayBuffer, including error, abort and wrong-result rejections', async () => {
    class FakeReader {
      result: unknown = null;
      error: unknown = null;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      onabort: (() => void) | null = null;
      readAsArrayBuffer(): void {
        const reader = FakeReader.next;
        reader.onload?.();
      }
      readAsText(): void {
        FakeReader.next = this;
        const reader = this;
        reader.result = 'text from reader';
        reader.onload?.();
      }
      static next: FakeReader;
    }
    const blob = blobWithoutNativeReaders('hello');
    FakeReader.next = new FakeReader();
    vi.stubGlobal(
      'FileReader',
      class extends FakeReader {
        readAsArrayBuffer(): void {
          this.result = new TextEncoder().encode('hello').buffer;
          this.onload?.();
        }
      }
    );
    expect(isFileReaderSupported()).toBe(true);
    expect(new TextDecoder().decode(await readBlobAsArrayBuffer(blob))).toBe('hello');
    await expect(readBlobAsText(blob)).resolves.toBe('text from reader');

    vi.stubGlobal('Response', undefined);
    vi.stubGlobal(
      'FileReader',
      class extends FakeReader {
        readAsArrayBuffer(): void {
          this.result = 'not a buffer';
          this.onload?.();
        }
      }
    );
    await expect(readBlobAsArrayBuffer(blob)).rejects.toThrow(
      'This browser cannot read this file. Try again, or use another browser.'
    );

    vi.stubGlobal(
      'FileReader',
      class extends FakeReader {
        readAsArrayBuffer(): void {
          this.onerror?.();
        }
        readAsText(): void {
          this.onerror?.();
        }
      }
    );
    await expect(readBlobAsArrayBuffer(blob)).rejects.toThrow(
      'This browser cannot read this file. Try again, or use another browser.'
    );
    await expect(readBlobAsText(blob)).rejects.toThrow(
      'This browser cannot read this file. Try again, or use another browser.'
    );

    vi.stubGlobal(
      'FileReader',
      class extends FakeReader {
        readAsArrayBuffer(): void {
          this.onabort?.();
        }
        readAsText(): void {
          this.onabort?.();
        }
      }
    );
    await expect(readBlobAsArrayBuffer(blob)).rejects.toThrow(
      'This browser cannot read this file. Try again, or use another browser.'
    );
    await expect(readBlobAsText(blob)).rejects.toThrow(
      'This browser cannot read this file. Try again, or use another browser.'
    );
  });

  it('falls back to readBlobAsArrayBuffer, TextDecoder and the byte loop for text', async () => {
    const blob = new Blob(['hi']);
    Object.defineProperty(blob, 'text', { value: undefined, configurable: true });
    vi.stubGlobal('FileReader', undefined);
    vi.stubGlobal('Response', undefined);
    await expect(readBlobAsText(blob)).resolves.toBe('hi');

    vi.stubGlobal('TextDecoder', undefined);
    await expect(readBlobAsText(blob)).resolves.toBe('hi');
  });

  it('reports a missing FileReader capability clearly', () => {
    vi.stubGlobal('FileReader', undefined);
    expect(isFileReaderSupported()).toBe(false);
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
