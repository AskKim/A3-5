// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Arms for `src/app/ports/incomingFile.tsx` that the owning suite never reached: a chosen file that
 * is empty, a native payload larger than the guard allows, a shared-inbox reader that rejects, the
 * two-file sort and missing content-type fallback, the service-worker observer, and the web port's
 * synchronous `readBytes` answer.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import { SHARE_INBOX_NAME_HEADER, shareInboxKey } from '../../domain/shareTargetInbox';
import { SHARE_INTAKE_MESSAGE_TYPE } from '../../domain/shareTargetIntake';
import { logDiagnosticEvent } from '../../storage/crashLogger';
import {
  collectSharedTargetFiles,
  readNativeIncomingFileBytes,
  webIncomingFilePort,
} from '../ports/incomingFile';

vi.mock('../../storage/crashLogger', () => ({ logDiagnosticEvent: vi.fn() }));

const logDiagnosticEventMock = vi.mocked(logDiagnosticEvent);

afterEach(() => {
  delete window.launchQueue;
  vi.unstubAllGlobals();
  logDiagnosticEventMock.mockClear();
});

describe('incoming file port arms', () => {
  it('sorts two shared files by name and falls back to a plain byte stream for an empty file with no type', async () => {
    const base = document.baseURI;
    const keyZ = shareInboxKey(0, base);
    const keyA = shareInboxKey(1, base);
    const deleted: string[] = [];
    const responseFor = (name: string, body: string, contentType: string | null) => ({
      arrayBuffer: async () => new TextEncoder().encode(body).buffer,
      headers: {
        get: (header: string) =>
          header === SHARE_INBOX_NAME_HEADER ? encodeURIComponent(name) : contentType,
      },
    });
    const entries = new Map<string, unknown>([
      [
        keyZ,
        responseFor('zebra.json', '{"z":1}', 'application/json'),
      ],
      [keyA, responseFor('alpha.bin', '', null)],
    ]);
    const fakeCache = {
      keys: async () => [new Request(keyZ), new Request(keyA)],
      match: async (request: Request) => entries.get(request.url),
      delete: async (request: Request) => {
        deleted.push(request.url);
        return true;
      },
    };
    vi.stubGlobal('caches', { open: async () => fakeCache });

    const files = await collectSharedTargetFiles();

    expect(files.map((file) => file.name)).toEqual(['alpha.bin', 'zebra.json']);
    expect(files.map((file) => file.type)).toEqual([
      'application/octet-stream',
      'application/json',
    ]);
    expect(files.map((file) => file.size)).toEqual([0, 7]);
    expect(await files[0]?.text()).toBe('');
    expect(await files[1]?.text()).toBe('{"z":1}');
    expect(deleted).toEqual([keyZ, keyA]);
  });

  it('returns an empty list when reading a shared file body rejects', async () => {
    const key = shareInboxKey(0, document.baseURI);
    const deleteSpy = vi.fn(async () => true);
    const fakeCache = {
      keys: async () => [new Request(key)],
      match: async () => ({
        arrayBuffer: async () => {
          throw new Error('inbox read failed');
        },
        headers: { get: () => null },
      }),
      delete: deleteSpy,
    };
    vi.stubGlobal('caches', { open: async () => fakeCache });

    expect(await collectSharedTargetFiles()).toEqual([]);
    expect(deleteSpy).not.toHaveBeenCalled();
  });

  it('refuses a native payload larger than the guard allows without decoding it', () => {
    const atobSpy = vi.fn(() => 'abcd');
    vi.stubGlobal('atob', atobSpy);

    const bytes = readNativeIncomingFileBytes(
      {
        filename: 'big.json',
        mimeType: 'application/json',
        source: 'share',
        base64Data: 'YWJjZA==',
      },
      4
    );

    expect(bytes).toBeNull();
    expect(atobSpy).not.toHaveBeenCalled();
    expect(logDiagnosticEventMock).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'warn',
        message: expect.stringContaining('larger than the import limit'),
      })
    );
  });

  it('returns null for a native envelope with an empty payload and logs nothing', () => {
    expect(
      readNativeIncomingFileBytes({
        filename: 'empty.json',
        mimeType: 'application/json',
        source: 'view',
        base64Data: '',
      })
    ).toBeNull();
    expect(logDiagnosticEventMock).not.toHaveBeenCalled();
  });

  it('delivers a chosen empty file from a launchQueue handle and ignores a launch with no files', async () => {
    vi.resetModules();
    let consumer: ((params: { files?: FileSystemFileHandle[] }) => void) | undefined;
    window.launchQueue = {
      setConsumer: (next) => {
        consumer = next;
      },
    };
    const fresh = await import('../ports/incomingFile');
    expect(fresh.installWebFileLaunchConsumer()).toBe(true);
    expect(consumer).toBeDefined();

    const listener = vi.fn();
    const stop = fresh.webIncomingFilePort.subscribe(listener);
    try {
      consumer?.({});
      expect(listener).not.toHaveBeenCalled();

      consumer?.({
        files: [
          {
            getFile: async () => new File([], 'empty.json', { type: 'application/json' }),
          } as unknown as FileSystemFileHandle,
        ],
      });
      await vi.waitFor(() => expect(listener).toHaveBeenCalledTimes(1));

      const handoff = listener.mock.calls[0]?.[0];
      expect(handoff).toMatchObject({
        filename: 'empty.json',
        mimeType: 'application/json',
        sizeBytes: 0,
      });
      const file = await fresh.webIncomingFilePort.toFile(handoff);
      expect(file?.name).toBe('empty.json');
      expect(file?.size).toBe(0);
      expect(await file?.text()).toBe('');
    } finally {
      stop();
    }
  });

  it('installs the share-intake observer once and applies a worker message', async () => {
    vi.resetModules();
    let messageHandler: ((event: MessageEvent) => void) | undefined;
    const addEventListener = vi.fn((type: string, handler: (event: MessageEvent) => void) => {
      if (type === 'message') messageHandler = handler;
    });
    vi.stubGlobal('navigator', { serviceWorker: { addEventListener } });
    const fresh = await import('../ports/incomingFile');

    expect(fresh.installShareIntakeObserver()).toBe(true);
    expect(fresh.installShareIntakeObserver()).toBe(true);
    expect(addEventListener).toHaveBeenCalledTimes(1);
    expect(addEventListener).toHaveBeenCalledWith('message', expect.any(Function));

    messageHandler?.({
      data: {
        type: SHARE_INTAKE_MESSAGE_TYPE,
        result: { status: 'rejected', reason: 'text-only' },
      },
    } as MessageEvent);

    expect(logDiagnosticEventMock).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'warn',
        message: expect.stringContaining('Share intake:'),
      })
    );
  });

  it('does not install the share-intake observer when the browser has no service worker', async () => {
    vi.resetModules();
    vi.stubGlobal('navigator', {});
    const fresh = await import('../ports/incomingFile');

    expect(fresh.installShareIntakeObserver()).toBe(false);
  });

  it('answers null from the web port readBytes because the browser already holds the File', () => {
    expect(
      webIncomingFilePort.readBytes({
        filename: 'herd.json',
        mimeType: 'application/json',
        source: 'view',
      })
    ).toBeNull();
  });
});
