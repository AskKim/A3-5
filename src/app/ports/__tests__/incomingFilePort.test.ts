// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SHARE_INBOX_NAME_HEADER, shareInboxKey } from '../../../domain/shareTargetInbox';
import { SHARE_INTAKE_MESSAGE_TYPE } from '../../../domain/shareTargetIntake';
import { logDiagnosticEvent } from '../../../storage/crashLogger';
import {
  applyShareIntakeNotice,
  collectSharedTargetFiles,
  defaultIncomingFilePort,
  deliverLaunchedWebFile,
  getIncomingFilePort,
  installWebFileLaunchConsumer,
  nativeIncomingFilePort,
  readNativeIncomingFileBytes,
  resetIncomingFilePort,
  setIncomingFilePort,
  webIncomingFilePort,
  type IncomingFilePort,
} from '../incomingFile';
import { pedigreeBridge } from '../../../native/pedigreeBridge';
import { MAX_JSON_BACKUP_BYTES } from '../../../domain/inputSanitization';

// The notice handler is judged by what it records: the real logger writes to localStorage, and the
// assertion here is the entry it asks for, not where it lands.
vi.mock('../../../storage/crashLogger', () => ({ logDiagnosticEvent: vi.fn() }));

const logDiagnosticEventMock = vi.mocked(logDiagnosticEvent);

afterEach(() => {
  resetIncomingFilePort();
  vi.unstubAllGlobals();
});

describe('incoming file port', () => {
  it('delivers a file envelope to every subscriber', () => {
    const first = vi.fn();
    const second = vi.fn();
    const stopFirst = nativeIncomingFilePort.subscribe(first);
    const stopSecond = nativeIncomingFilePort.subscribe(second);

    pedigreeBridge.handleIncomingNativeMessage({
      type: 'OPEN_EXTERNAL_FILE',
      payload: {
        filename: 'herd.json',
        mimeType: 'application/json',
        source: 'share',
        sizeBytes: 2,
        base64Data: 'aGk=',
      },
    });

    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
    expect(first.mock.calls[0]?.[0]).toMatchObject({
      filename: 'herd.json',
      mimeType: 'application/json',
      source: 'share',
      sizeBytes: 2,
    });

    stopFirst();
    stopSecond();
    pedigreeBridge.handleIncomingNativeMessage({
      type: 'OPEN_EXTERNAL_FILE',
      payload: { filename: 'herd.json', mimeType: 'application/json', source: 'view' },
    });
    expect(first).toHaveBeenCalledTimes(1);
  });

  it('ignores an envelope without a filename', () => {
    const listener = vi.fn();
    const stop = nativeIncomingFilePort.subscribe(listener);
    pedigreeBridge.handleIncomingNativeMessage({
      type: 'OPEN_EXTERNAL_FILE',
      payload: { mimeType: 'application/json' },
    });
    expect(listener).not.toHaveBeenCalled();
    stop();
  });

  it('defaults an unknown source to share and decodes the payload', () => {
    const listener = vi.fn();
    const stop = nativeIncomingFilePort.subscribe(listener);
    pedigreeBridge.handleIncomingNativeMessage({
      type: 'OPEN_EXTERNAL_FILE',
      payload: { filename: 'notes.txt', base64Data: 'aGk=' },
    });

    expect(listener).toHaveBeenCalledTimes(1);
    const file = listener.mock.calls[0]?.[0];
    expect(file.source).toBe('share');
    expect(file.mimeType).toBe('application/octet-stream');
    expect(Array.from(nativeIncomingFilePort.readBytes(file) ?? [])).toEqual([104, 105]);
    stop();
  });

  it('returns null when the shell attached no bytes or the payload is corrupt', () => {
    expect(nativeIncomingFilePort.readBytes({ filename: 'x.json', mimeType: 'text/plain', source: 'view' })).toBeNull();
    expect(
      nativeIncomingFilePort.readBytes({
        filename: 'x.json',
        mimeType: 'text/plain',
        source: 'view',
        base64Data: '!!!not-base64!!!',
      })
    ).toBeNull();
  });

  it('swaps and restores the active incoming file port', () => {
    const fake: IncomingFilePort = {
      isSupported: () => true,
      subscribe: () => () => undefined,
      readBytes: () => null,
      toFile: async () => null,
    };
    expect(setIncomingFilePort(fake)).toBe(defaultIncomingFilePort);
    expect(getIncomingFilePort()).toBe(fake);
    resetIncomingFilePort();
    expect(getIncomingFilePort()).toBe(defaultIncomingFilePort);
  });

  it('materializes a native envelope as a File the importer already understands', async () => {
    const file = await nativeIncomingFilePort.toFile({
      filename: 'herd.json',
      mimeType: 'application/json',
      source: 'view',
      base64Data: 'e30=',
    });
    expect(file?.name).toBe('herd.json');
    expect(file?.type).toBe('application/json');
    expect(await file?.text()).toBe('{}');
    expect(
      await nativeIncomingFilePort.toFile({ filename: 'x.json', mimeType: 'text/plain', source: 'view' })
    ).toBeNull();
  });
});

describe('share intake notices from the service worker', () => {
  const emptyCache = () => ({
    keys: async () => [],
    match: async () => undefined,
    put: async () => undefined,
    delete: async () => false,
  });

  beforeEach(() => {
    vi.mocked(logDiagnosticEvent).mockClear();
    vi.stubGlobal('caches', { open: async () => emptyCache() });
  });

  it('records a parked share so the import hub has an entry to explain it', async () => {
    const handled = applyShareIntakeNotice({
      type: SHARE_INTAKE_MESSAGE_TYPE,
      result: { status: 'accepted', fileCount: 2, totalBytes: 10, skippedCount: 0 },
    });

    expect(handled).toBe(true);
    expect(vi.mocked(logDiagnosticEvent)).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'info',
        category: 'storage',
        message: 'Share intake: 2 shared files parked for import',
      })
    );
  });

  it('records a refused share as a warning instead of dropping it', () => {
    const handled = applyShareIntakeNotice({
      type: SHARE_INTAKE_MESSAGE_TYPE,
      result: { status: 'rejected', reason: 'text-only' },
    });

    expect(handled).toBe(true);
    expect(vi.mocked(logDiagnosticEvent)).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'warn',
        message: 'Share intake: A shared link or text arrived; only files can be imported',
      })
    );
  });

  it('records a refused foreign-origin share without collecting the inbox', () => {
    const open = vi.fn(async () => emptyCache());
    vi.stubGlobal('caches', { open });

    const handled = applyShareIntakeNotice({
      type: SHARE_INTAKE_MESSAGE_TYPE,
      result: { status: 'rejected', reason: 'foreign-origin' },
    });

    expect(handled).toBe(true);
    expect(vi.mocked(logDiagnosticEvent)).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'warn',
        message:
          'Share intake: A share from another site was refused; only this device and app can share files',
      })
    );
    // Nothing was parked for this notice, and a refusal must never start the delivery pass.
    expect(open).not.toHaveBeenCalled();
  });

  it('ignores a message it did not build itself', () => {
    expect(applyShareIntakeNotice({ type: 'SKIP_WAITING' })).toBe(false);
    expect(
      applyShareIntakeNotice({
        type: SHARE_INTAKE_MESSAGE_TYPE,
        result: { status: 'rejected', reason: 'invented' },
      })
    ).toBe(false);
    expect(vi.mocked(logDiagnosticEvent)).not.toHaveBeenCalled();
  });
});

describe('web file launch port', () => {
  afterEach(() => {
    delete window.launchQueue;
    vi.unstubAllGlobals();
  });

  it('installs nothing when the browser has no launchQueue but still collects shared files', () => {
    expect(installWebFileLaunchConsumer()).toBe(false);
    // `share_target` (service worker) works without `file_handlers` (launchQueue), so the port stays
    // supported in any browser and only the launch consumer is skipped.
    expect(webIncomingFilePort.isSupported()).toBe(true);
  });

  it('buffers a cold-launch file until the hub subscribes, then hands it over once', async () => {
    const handoff = deliverLaunchedWebFile(
      new File(['{"herd":[]}'], 'herd.json', { type: 'application/json' })
    );
    expect(handoff).toMatchObject({ filename: 'herd.json', source: 'view' });
    expect(handoff.sizeBytes).toBe(11);

    const listener = vi.fn();
    const stop = webIncomingFilePort.subscribe(listener);
    expect(listener).toHaveBeenCalledTimes(1);

    const file = await webIncomingFilePort.toFile(listener.mock.calls[0]?.[0]);
    expect(file?.name).toBe('herd.json');
    // One-shot: a second read cannot resurrect the released File.
    expect(await webIncomingFilePort.toFile(listener.mock.calls[0]?.[0])).toBeNull();
    stop();
  });

  it('guesses a mime type for a launched database and dispatches it live', async () => {
    const listener = vi.fn();
    const stop = webIncomingFilePort.subscribe(listener);
    const handoff = deliverLaunchedWebFile(new File(['x'], 'workspace.db'));
    expect(handoff.mimeType).toBe('application/vnd.sqlite3');
    expect(listener).toHaveBeenCalledTimes(1);
    stop();
    deliverLaunchedWebFile(new File(['x'], 'workspace.db'));
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('collects a shared file from the inbox and clears it so a reload cannot re-import', async () => {
    const entries = new Map<string, Response>();
    const fakeCache = {
      keys: async () => [...entries.keys()].map((url) => new Request(url)),
      match: async (request: Request) => entries.get(request.url),
      put: async (request: Request, response: Response) => {
        entries.set(request.url, response);
      },
      delete: async (request: Request) => entries.delete(request.url),
    };
    vi.stubGlobal('caches', { open: async () => fakeCache });
    const key = shareInboxKey(0, document.baseURI);
    await fakeCache.put(
      new Request(key),
      // A string body keeps jsdom honest: its Blob body handling stringifies instead of reading.
      new Response('{}', {
        headers: {
          'content-type': 'application/json',
          [SHARE_INBOX_NAME_HEADER]: encodeURIComponent('shared herd.json'),
        },
      })
    );

    const files = await collectSharedTargetFiles();
    expect(files).toHaveLength(1);
    expect(files[0]?.name).toBe('shared herd.json');
    expect(await files[0]?.text()).toBe('{}');
    expect(entries.size).toBe(0);
    expect(await collectSharedTargetFiles()).toEqual([]);
  });

  it('keeps earlier shared files when a later key read throws (NETWORK-GAIN-LOSS-1-M)', async () => {
    const firstKey = shareInboxKey(0, document.baseURI);
    const secondKey = shareInboxKey(1, document.baseURI);
    const deleted: string[] = [];
    const fakeCache = {
      keys: async () => [new Request(firstKey), new Request(secondKey)],
      match: async (request: Request) =>
        request.url === firstKey
          ? new Response('{}', {
              headers: {
                'content-type': 'application/json',
                [SHARE_INBOX_NAME_HEADER]: encodeURIComponent('a.json'),
              },
            })
          : {
              arrayBuffer: async () => {
                throw new Error('inbox read failed');
              },
              headers: { get: () => null },
            },
      delete: async (request: Request) => {
        deleted.push(request.url);
        return true;
      },
    };
    vi.stubGlobal('caches', { open: async () => fakeCache });

    const files = await collectSharedTargetFiles();

    expect(files.map((file) => file.name)).toEqual(['a.json']);
    expect(deleted).toEqual([firstKey]);
  });

  it('keeps earlier shared files when a later key name cannot be decoded (NETWORK-GAIN-LOSS-1-M)', async () => {
    const firstKey = shareInboxKey(0, document.baseURI);
    const secondKey = shareInboxKey(1, document.baseURI);
    const deleted: string[] = [];
    const fakeCache = {
      keys: async () => [new Request(firstKey), new Request(secondKey)],
      match: async (request: Request) =>
        request.url === firstKey
          ? new Response('{}', {
              headers: {
                'content-type': 'application/json',
                [SHARE_INBOX_NAME_HEADER]: encodeURIComponent('a.json'),
              },
            })
          : new Response('{}', {
              headers: {
                'content-type': 'application/json',
                [SHARE_INBOX_NAME_HEADER]: '%E0%A4%A',
              },
            }),
      delete: async (request: Request) => {
        deleted.push(request.url);
        return true;
      },
    };
    vi.stubGlobal('caches', { open: async () => fakeCache });

    const files = await collectSharedTargetFiles();

    expect(files.map((file) => file.name)).toEqual(['a.json']);
    expect(deleted).toEqual([firstKey, secondKey]);
  });

  it('refuses an unsupported, wrong-type, oversized or unsafe-name launched file in the port', async () => {
    logDiagnosticEventMock.mockClear();
    const listener = vi.fn();
    const stop = webIncomingFilePort.subscribe(listener);
    const weird = deliverLaunchedWebFile(
      new File(['{}'], 'C:\\temp/bad\u0007.json', { type: 'application/json' })
    );
    expect(weird.filename).toBe('C:tempbad.json');
    const weirdFile = await webIncomingFilePort.toFile(weird);
    expect(weirdFile?.name).toBe('C:tempbad.json');
    const wrongType = deliverLaunchedWebFile(
      new File(['<html>'], 'not-a-backup.txt', { type: 'text/plain' })
    );
    expect(await webIncomingFilePort.toFile(wrongType)).toBeNull();
    const wrongMagic = deliverLaunchedWebFile(
      new File(['<html>'], 'fake.json', { type: 'application/json' })
    );
    expect(await webIncomingFilePort.toFile(wrongMagic)).toBeNull();
    const huge = new File(['{}'], 'huge.json', { type: 'application/json' });
    Object.defineProperty(huge, 'size', { value: MAX_JSON_BACKUP_BYTES + 1 });
    const hugeHandoff = deliverLaunchedWebFile(huge);
    expect(await webIncomingFilePort.toFile(hugeHandoff)).toBeNull();
    expect(
      await nativeIncomingFilePort.toFile({
        filename: 'fake.json',
        mimeType: 'application/json',
        source: 'view',
        base64Data: 'aGVsbG8=',
      })
    ).toBeNull();
    expect(logDiagnosticEventMock).toHaveBeenCalledWith(expect.objectContaining({ level: 'warn' }));
    stop();
  });

  it('takes a spreadsheet, an XML pedigree, a GEDCOM file and a real calendar file by content', async () => {
    logDiagnosticEventMock.mockClear();
    const listener = vi.fn();
    const stop = webIncomingFilePort.subscribe(listener);
    const csv = deliverLaunchedWebFile(
      new File(['Name,Ear_ID\r\nClover,OR-102\r\n'], 'herd.csv', { type: 'text/csv' })
    );
    expect((await webIncomingFilePort.toFile(csv))?.name).toBe('herd.csv');
    const xml = deliverLaunchedWebFile(
      new File(['<?xml version="1.0"?><Pedigree/>'], 'Evans.XML', { type: 'application/xml' })
    );
    expect((await webIncomingFilePort.toFile(xml))?.name).toBe('Evans.XML');
    const ged = deliverLaunchedWebFile(
      new File(['0 HEAD\n1 CHAR UTF-8\n0 TRLR\n'], 'herd.ged', { type: 'text/plain' })
    );
    expect((await webIncomingFilePort.toFile(ged))?.name).toBe('herd.ged');
    const ics = deliverLaunchedWebFile(
      new File(['BEGIN:VCALENDAR\nVERSION:2.0\nEND:VCALENDAR\n'], 'shows.ics', {
        type: 'text/calendar',
      })
    );
    expect((await webIncomingFilePort.toFile(ics))?.name).toBe('shows.ics');
    // A table renamed .ics is refused by its bytes, and the file name keeps its capital letters
    // because an ear tag in a name is case-sensitive.
    const fakeCalendar = deliverLaunchedWebFile(
      new File(['Name,Ear_ID\r\n'], 'fake.ics', { type: 'text/calendar' })
    );
    expect(await webIncomingFilePort.toFile(fakeCalendar)).toBeNull();
    const upper = deliverLaunchedWebFile(
      new File(['Name,Ear_ID\r\n'], 'Herd-OR102.CSV', { type: 'text/csv' })
    );
    expect((await webIncomingFilePort.toFile(upper))?.name).toBe('Herd-OR102.CSV');
    stop();
  });

  it('reads a launchQueue handle into the hub channel', async () => {
    const getFile = vi.fn(
      async () => new File([new Uint8Array([0x50, 0x4b, 0x03, 0x04])], 'bundle.zip', { type: 'application/zip' })
    );
    const setConsumer = vi.fn((consumer: (params: { files?: FileSystemFileHandle[] }) => void) => {
      consumer({ files: [{ getFile } as unknown as FileSystemFileHandle] });
    });
    window.launchQueue = { setConsumer };
    expect(webIncomingFilePort.isSupported()).toBe(true);

    // Drain the cold-launch backlog earlier cases deliberately left behind.
    webIncomingFilePort.subscribe(() => undefined)();
    const listener = vi.fn();
    webIncomingFilePort.subscribe(listener);
    expect(installWebFileLaunchConsumer()).toBe(true);
    expect(setConsumer).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => expect(listener).toHaveBeenCalledTimes(1));
    const file = await webIncomingFilePort.toFile(listener.mock.calls[0]?.[0]);
    expect(file?.name).toBe('bundle.zip');
  });

  it('records a native handoff that arrived without readable bytes', async () => {
    logDiagnosticEventMock.mockClear();

    const file = await nativeIncomingFilePort.toFile({
      filename: 'herd.json',
      mimeType: 'application/json',
      source: 'share',
    });

    expect(file).toBeNull();
    expect(logDiagnosticEventMock).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'warn',
        message: 'The native shell delivered a file with no readable bytes',
      })
    );
  });

  it('refuses a native payload when the host has no atob', () => {
    vi.stubGlobal('atob', undefined);

    expect(
      readNativeIncomingFileBytes({
        filename: 'herd.json',
        mimeType: 'application/json',
        source: 'share',
        base64Data: 'aGk=',
      })
    ).toBeNull();
  });

  it('records a payload that cannot be decoded instead of dropping it silently', async () => {
    logDiagnosticEventMock.mockClear();

    const file = await nativeIncomingFilePort.toFile({
      filename: 'herd.json',
      mimeType: 'application/json',
      source: 'share',
      base64Data: '!!!not-base64!!!',
    });

    expect(file).toBeNull();
    expect(logDiagnosticEventMock).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'warn',
        message: 'An incoming file could not be decoded and was dropped',
      })
    );
  });
});

describe('native incoming file size ceiling', () => {
  const encoded = 'YWJj'; // "abc" — three bytes, four base64 characters
  const envelope = (extra: Record<string, unknown> = {}) => ({
    filename: 'herd.json',
    mimeType: 'application/json',
    source: 'share' as const,
    base64Data: encoded,
    ...extra,
  });

  it('decodes a payload exactly at the ceiling', () => {
    const bytes = readNativeIncomingFileBytes(envelope(), encoded.length);

    expect(bytes && Array.from(bytes)).toEqual([97, 98, 99]);
  });

  it('refuses an over-limit payload before the decoder runs', () => {
    const atobSpy = vi.fn(() => 'abcd');
    vi.stubGlobal('atob', atobSpy);

    const bytes = readNativeIncomingFileBytes(
      envelope({ base64Data: 'YWJjZA==' }),
      encoded.length
    );

    expect(bytes).toBeNull();
    expect(atobSpy).not.toHaveBeenCalled();
    expect(logDiagnosticEventMock).toHaveBeenCalledWith(
      expect.objectContaining({ level: 'warn', message: expect.stringContaining('larger than the import limit') })
    );
  });

  it('refuses an oversized declared payload without decoding anything', () => {
    const atobSpy = vi.fn(() => 'abcd');
    vi.stubGlobal('atob', atobSpy);

    const bytes = readNativeIncomingFileBytes(
      envelope({ base64Data: 'YWJjZA==', sizeBytes: 1_000_000_000_000 }),
      encoded.length
    );

    expect(bytes).toBeNull();
    expect(atobSpy).not.toHaveBeenCalled();
  });

  it('uses the bridge ceiling by default for the real port', () => {
    const atobSpy = vi.fn(() => 'abc');
    vi.stubGlobal('atob', atobSpy);

    expect(nativeIncomingFilePort.readBytes(envelope())).toEqual(new Uint8Array([97, 98, 99]));
    expect(atobSpy).toHaveBeenCalledTimes(1);
  });

  it('keeps only the last two cold-launch handoffs and drops the older file', async () => {
    // A fresh module instance is the only honest way to observe the cold-launch backlog: every
    // file in this suite that subscribes before delivering would otherwise drain it first.
    vi.resetModules();
    const fresh = await import('../incomingFile');
    const first = fresh.deliverLaunchedWebFile(
      new File(['{}'], 'drop-first.json', { type: 'application/json' })
    );
    const second = fresh.deliverLaunchedWebFile(new File(['{}'], 'keep-second.json', { type: '' }));
    const third = fresh.deliverLaunchedWebFile(
      new File([new Uint8Array([0x50, 0x4b, 0x03, 0x04])], 'keep-third.zip', { type: '' })
    );

    const seen: string[] = [];
    const stop = fresh.webIncomingFilePort.subscribe((handoff) => seen.push(handoff.filename));

    // The limit is two, so the oldest handoff is dropped rather than replayed on a cold start.
    expect(seen).toEqual(['keep-second.json', 'keep-third.zip']);
    expect(await fresh.webIncomingFilePort.toFile(first)).toBeNull();
    expect((await fresh.webIncomingFilePort.toFile(second))?.name).toBe('keep-second.json');
    expect((await fresh.webIncomingFilePort.toFile(third))?.name).toBe('keep-third.zip');
    stop();
  });

  it('guesses the type of a launched database and falls back to a plain byte stream', () => {
    expect(
      deliverLaunchedWebFile(new File(['db'], 'herd.db', { type: '' })).mimeType
    ).toBe('application/vnd.sqlite3');
    expect(
      deliverLaunchedWebFile(new File(['zip'], 'vault.zip', { type: '' })).mimeType
    ).toBe('application/zip');
    expect(
      deliverLaunchedWebFile(new File(['raw'], 'notes.unknown', { type: '' })).mimeType
    ).toBe('application/octet-stream');
  });

  it('names an unnamed inbox entry, skips a foreign key and skips a missing response', async () => {
    const base = document.baseURI;
    const unnamedKey = shareInboxKey(0, base);
    const missingKey = shareInboxKey(1, base);
    const foreignKey = 'https://example.test/not-a-share';
    const deleted: string[] = [];
    const fakeCache = {
      keys: async () => [new Request(unnamedKey), new Request(foreignKey), new Request(missingKey)],
      match: async (request: Request) =>
        request.url === unnamedKey
          ? new Response('{}', { headers: { 'content-type': 'application/json; charset=utf-8' } })
          : undefined,
      delete: async (request: Request) => {
        deleted.push(request.url);
        return true;
      },
    };
    vi.stubGlobal('caches', { open: async () => fakeCache });

    const files = await collectSharedTargetFiles();

    expect(files).toHaveLength(1);
    expect(files[0]?.name).toBe('shared-0');
    expect(files[0]?.type).toBe('application/json');
    expect(deleted).toEqual([unnamedKey]);
  });

  it('returns an empty list when the share inbox cannot open and when no caches exist', async () => {
    vi.stubGlobal('caches', undefined);
    expect(await collectSharedTargetFiles()).toEqual([]);

    vi.stubGlobal('caches', {
      open: async () => {
        throw new Error('cache refused');
      },
    });
    expect(await collectSharedTargetFiles()).toEqual([]);
  });

  it('installs a fresh launch consumer and logs a launched handle that cannot be read', async () => {
    vi.resetModules();
    logDiagnosticEventMock.mockClear();
    const fresh = await import('../incomingFile');
    window.launchQueue = {
      setConsumer: (consumer: (params: { files?: FileSystemFileHandle[] }) => void) => {
        consumer({
          files: [
            {
              getFile: async () => {
                throw new Error('handle revoked');
              },
            } as unknown as FileSystemFileHandle,
          ],
        });
      },
    };

    expect(fresh.installWebFileLaunchConsumer()).toBe(true);
    await vi.waitFor(() =>
      expect(logDiagnosticEventMock).toHaveBeenCalledWith(
        expect.objectContaining({
          level: 'warn',
          message: 'A launched file handle could not be read and was dropped',
        })
      )
    );
  });

  it('hands an accepted notice\'s parked share to subscribers of the web channel', async () => {
    const base = document.baseURI;
    const key = shareInboxKey(0, base);
    const fakeCache = {
      keys: async () => [new Request(key)],
      match: async () =>
        new Response('{}', {
          headers: {
            'content-type': 'application/json',
            [SHARE_INBOX_NAME_HEADER]: encodeURIComponent('parked herd.json'),
          },
        }),
      delete: async () => true,
    };
    vi.stubGlobal('caches', { open: async () => fakeCache });
    const listener = vi.fn();
    const stop = webIncomingFilePort.subscribe(listener);
    try {
      expect(
        applyShareIntakeNotice({
          type: SHARE_INTAKE_MESSAGE_TYPE,
          result: { status: 'accepted', fileCount: 1, totalBytes: 2, skippedCount: 0 },
        })
      ).toBe(true);
      await vi.waitFor(() =>
        expect(listener).toHaveBeenCalledWith(
          expect.objectContaining({ filename: 'parked herd.json' })
        )
      );
    } finally {
      stop();
    }
  });

  it('composes web and native channels in the default port and falls back to native bytes', async () => {
    const listener = vi.fn();
    const stop = defaultIncomingFilePort.subscribe(listener);
    const envelope = {
      filename: 'herd.json',
      mimeType: 'application/json',
      source: 'view' as const,
      base64Data: 'e30=',
    };
    expect(defaultIncomingFilePort.isSupported()).toBe(true);
    expect(Array.from(defaultIncomingFilePort.readBytes(envelope) ?? [])).toEqual([123, 125]);

    const nativeFile = await defaultIncomingFilePort.toFile(envelope);
    expect(nativeFile?.name).toBe('herd.json');
    expect(await nativeFile?.text()).toBe('{}');

    const handoff = deliverLaunchedWebFile(new File(['{}'], 'launched.json', { type: 'application/json' }));
    const launchedFile = await defaultIncomingFilePort.toFile(handoff);
    expect(launchedFile?.name).toBe('launched.json');
    expect(listener).toHaveBeenCalledWith(expect.objectContaining({ filename: 'launched.json' }));
    stop();
  });

  it('returns the injected port and restores the default one on reset', () => {
    const fake: IncomingFilePort = {
      isSupported: () => false,
      subscribe: () => () => undefined,
      readBytes: () => null,
      toFile: async () => null,
    };

    const previous = setIncomingFilePort(fake);

    expect(previous).toBe(defaultIncomingFilePort);
    expect(getIncomingFilePort()).toBe(fake);

    resetIncomingFilePort();
    expect(getIncomingFilePort()).toBe(defaultIncomingFilePort);
  });
});
