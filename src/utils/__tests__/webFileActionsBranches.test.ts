// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: How exports and copies behave in a browser — a share sheet that is accepted,
 * cancelled or refused, the anchor download that takes its place, the clipboard fallback, and the
 * object URLs and staged temp files that must be released afterwards.
 * PART 2 — FOR AI / DEVELOPERS: Drives the exported `webFileActions` functions against browser
 * globals only (`navigator.share`/`canShare`/`clipboard`, `URL.createObjectURL`, the anchor click,
 * `document.execCommand`) plus the module's own public configuration hooks; no module mocking.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  OPFS_SCRATCHPAD_THRESHOLD_BYTES,
  canShareHtmlDocument,
  configureWebFileBridge,
  configureWebFileRuntime,
  copyTextWithFallback,
  downloadBinaryFile,
  downloadBlobDirect,
  downloadTempOpfsExport,
  downloadTextChunks,
  downloadTextFile,
  isFileShareAbortError,
  isInstalledIosPwa,
  resetWebFileConfiguration,
  SHARE_SHEET_MAX_FILE_BYTES,
  shareBinaryFileOrDownload,
  shareTextFileOrDownload,
  shouldBypassOpfsForIosGesture,
} from '../webFileActions';

type OpfsHooks = Parameters<typeof configureWebFileRuntime>[0]['opfsTemp'];

function installShareApi(options: { canShare?: boolean | (() => never); share?: () => Promise<void> } = {}) {
  const share = vi.fn(async (..._args: unknown[]) => {
    await options.share?.();
  });
  const canShare = vi.fn(() => {
    if (typeof options.canShare === 'function') return options.canShare();
    return options.canShare ?? true;
  });
  Object.defineProperty(navigator, 'share', { value: share, configurable: true });
  Object.defineProperty(navigator, 'canShare', { value: canShare, configurable: true });
  return { share, canShare };
}

function removeShareApi() {
  Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
  Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true });
}

function buildOpfs(): NonNullable<OpfsHooks> {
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
  };
}

function createBridge(overrides: Partial<Parameters<typeof configureWebFileBridge>[0]> = {}) {
  const bridge = {
    isNativeWrapper: vi.fn(() => true),
    exportOrShareBinary: vi.fn(async (..._args: unknown[]) => ({ ok: true })),
    ...overrides,
  };
  configureWebFileBridge(bridge);
  return bridge;
}

let createObjectURL: ReturnType<typeof vi.fn>;
let revokeObjectURL: ReturnType<typeof vi.fn>;
let anchorClick: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  resetWebFileConfiguration();
  removeShareApi();
  createObjectURL = vi.fn(() => 'blob:mock-url');
  revokeObjectURL = vi.fn();
  Object.defineProperty(URL, 'createObjectURL', { value: createObjectURL, configurable: true });
  Object.defineProperty(URL, 'revokeObjectURL', { value: revokeObjectURL, configurable: true });
  anchorClick = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
  Object.defineProperty(window, 'matchMedia', { value: undefined, configurable: true });
  Object.defineProperty(navigator, 'userAgent', { value: 'Mozilla/5.0 (X11; Linux x86_64)', configurable: true });
  Object.defineProperty(navigator, 'standalone', { value: undefined, configurable: true });
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  anchorClick.mockRestore();
  resetWebFileConfiguration();
  removeShareApi();
});

describe('the anchor download', () => {
  it('names the file, clicks the anchor and revokes the object URL after the cleanup delay', async () => {
    const anchorAppend = vi.spyOn(document.body, 'appendChild');
    await downloadBlobDirect('herd.xlsx', new Blob(['bytes'], { type: 'text/plain' }));

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(anchorClick).toHaveBeenCalledTimes(1);
    const anchor = anchorAppend.mock.calls[0][0] as HTMLAnchorElement;
    expect(anchor.download).toBe('herd.xlsx');
    expect(anchor.href).toBe('blob:mock-url');
    expect(anchor.isConnected).toBe(false);

    expect(revokeObjectURL).not.toHaveBeenCalled();
    vi.advanceTimersByTime(35000);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-url');
  });

  it('adds a charset to a text download and keeps an explicit one untouched', async () => {
    const blobs: Blob[] = [];
    createObjectURL.mockImplementation((blob: Blob) => {
      blobs.push(blob);
      return 'blob:mock-url';
    });

    await downloadTextFile('backup.json', '{"a":1}', 'application/json');
    expect(blobs[0].type).toBe('application/json;charset=utf-8');

    await downloadTextFile('ledger.csv', 'a,b', 'text/csv;charset=utf-16');
    expect(blobs[1].type).toBe('text/csv;charset=utf-16');
  });

  it('downloads bytes as a blob of the declared type', async () => {
    const blobs: Blob[] = [];
    createObjectURL.mockImplementation((blob: Blob) => {
      blobs.push(blob);
      return 'blob:mock-url';
    });

    await downloadBinaryFile('core.sqlite', new Uint8Array([1, 2, 3]), 'application/x-sqlite3');

    expect(blobs[0].type).toBe('application/x-sqlite3');
    expect(blobs[0].size).toBe(3);
  });

  it('stages a large export in OPFS, downloads the staged blob and removes the temp file after the delay', async () => {
    const opfs = buildOpfs();
    configureWebFileRuntime({ opfsTemp: opfs });

    await downloadTextFile('big.txt', 'x'.repeat(10), 'text/plain');

    expect(opfs.write).toHaveBeenCalledWith('export', 'x'.repeat(10), 'txt', {
      keepActiveAfterWrite: true,
    });
    expect(anchorClick).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(35000);
    await Promise.resolve();
    expect(opfs.unmarkActive).toHaveBeenCalledWith('export-staged.txt');
    expect(opfs.remove).toHaveBeenCalledWith('export-staged.txt');
  });

  it('falls back to an in-memory blob when the OPFS write fails, and cleans up the staged name', async () => {
    const opfs = buildOpfs();
    opfs.write = vi.fn(async () => {
      throw new Error('disk full');
    });
    configureWebFileRuntime({ opfsTemp: opfs });

    await downloadTextFile('big.txt', 'payload', 'text/plain');

    expect(anchorClick).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(35000);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-url');
  });

  it('raises the native bridge’s own error when a save is refused', async () => {
    createBridge({ exportOrShareBinary: vi.fn(async () => ({ ok: false, error: 'No vault.' })) });

    await expect(downloadBlobDirect('herd.json', new Blob(['{}']))).rejects.toThrow('No vault.');
  });
});

describe('downloadTempOpfsExport', () => {
  it('reads a staged blob, marks it active and removes it after the download', async () => {
    const opfs = buildOpfs();
    configureWebFileRuntime({ opfsTemp: opfs });

    await downloadTempOpfsExport('herd.zip', { opfsTempFileName: 'export-a.zip', blob: null }, 'application/zip');

    expect(opfs.markActive).toHaveBeenCalledWith('export-a.zip');
    expect(opfs.readAsBlob).toHaveBeenCalledWith('export-a.zip');
    expect(anchorClick).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(35000);
    await Promise.resolve();
    expect(opfs.remove).toHaveBeenCalledWith('export-a.zip');
  });

  it('drops an unreadable staged file and downloads the fallback bytes instead', async () => {
    const opfs = buildOpfs();
    opfs.readAsBlob = vi.fn(async () => null);
    configureWebFileRuntime({ opfsTemp: opfs });

    await downloadTempOpfsExport('herd.zip', { opfsTempFileName: 'gone.zip', bytes: new Uint8Array([9]) });

    expect(opfs.unmarkActive).toHaveBeenCalledWith('gone.zip');
    expect(opfs.remove).toHaveBeenCalledWith('gone.zip');
    expect(anchorClick).toHaveBeenCalledTimes(1);
  });

  it('refuses when neither a staged file nor fallback bytes exist', async () => {
    await expect(downloadTempOpfsExport('herd.zip', { opfsTempFileName: null })).rejects.toThrow(
      'Could not read staged export file "herd.zip" for download.'
    );
  });
});

describe('downloadTextChunks', () => {
  it('streams chunks into OPFS when it is available', async () => {
    const opfs = buildOpfs();
    configureWebFileRuntime({ opfsTemp: opfs });

    await downloadTextChunks('animals.csv', ['a,b', new Uint8Array([1])], 'text/csv');

    expect(opfs.writeStreamed).toHaveBeenCalledTimes(1);
    expect(anchorClick).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(35000);
    await Promise.resolve();
    expect(opfs.remove).toHaveBeenCalledWith('export-streamed.txt');
  });

  it('falls back to one blob when OPFS streaming throws, skipping empty chunks', async () => {
    const opfs = buildOpfs();
    opfs.writeStreamed = vi.fn(async () => {
      throw new Error('no stream');
    });
    configureWebFileRuntime({ opfsTemp: opfs });
    const blobs: Blob[] = [];
    createObjectURL.mockImplementation((blob: Blob) => {
      blobs.push(blob);
      return 'blob:mock-url';
    });

    await downloadTextChunks('animals.csv', ['a,b', '', new Uint8Array(), new Uint8Array([2])], 'text/csv');

    expect(blobs[0].type).toBe('text/csv;charset=utf-8');
    expect(blobs[0].size).toBe(4);
  });
});

describe('copyTextWithFallback', () => {
  it('uses the async clipboard when it accepts the write', async () => {
    const writeText = vi.fn(async () => undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

    await expect(copyTextWithFallback('hello')).resolves.toBe('clipboard');
    expect(writeText).toHaveBeenCalledWith('hello');
  });

  it('falls back to the hidden textarea when the clipboard rejects', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: vi.fn(async () => {
          throw new Error('denied');
        }),
      },
      configurable: true,
    });
    Object.defineProperty(document, 'execCommand', { value: vi.fn(() => true), configurable: true });

    await expect(copyTextWithFallback('hello')).resolves.toBe('execCommand');
    expect(document.execCommand).toHaveBeenCalledWith('copy');
    expect(document.querySelector('textarea')).toBeNull();
  });

  it('reports unsupported when both the clipboard and execCommand refuse', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: vi.fn(async () => {
          throw new Error('denied');
        }),
      },
      configurable: true,
    });
    Object.defineProperty(document, 'execCommand', { value: vi.fn(() => false), configurable: true });

    await expect(copyTextWithFallback('hello')).resolves.toBe('unsupported');
  });

  it('reports unsupported when the browser offers neither path', async () => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
    Reflect.deleteProperty(document, 'execCommand');

    await expect(copyTextWithFallback('hello')).resolves.toBe('unsupported');
  });
});

describe('sharing a file', () => {
  it('hands the file to the share sheet and reports it shared', async () => {
    const { share } = installShareApi();

    await expect(
      shareTextFileOrDownload({ filename: 'herd.csv', content: 'a,b', mimeType: 'text/csv', title: 'Herd' })
    ).resolves.toBe('shared');

    expect(share).toHaveBeenCalledTimes(1);
    const payload = share.mock.calls[0][0] as unknown as { files: File[]; title?: string };
    expect(payload.files).toHaveLength(1);
    expect(payload.files[0].name).toBe('herd.csv');
    expect(payload.title).toBeUndefined();
    expect(anchorClick).not.toHaveBeenCalled();
  });

  it('shares the same non-empty bytes that Save Web Page writes after OPFS temp cleanup', async () => {
    const filename = 'pedigree-NZR-104-6gen.htm';
    const content =
      '<!doctype html><html><body><table><tr><td>NZR-104</td></tr></table></body></html>';

    const entries = new Map<string, { bytes: Uint8Array; deleted: boolean }>();
    let nextId = 0;
    const makeBackedFile = (name: string, bytes: Uint8Array, entry: { deleted: boolean }) => {
      const copy = new Uint8Array(new ArrayBuffer(bytes.byteLength));
      copy.set(bytes);
      const base = new File([copy], name, { type: 'text/html' });
      return new Proxy(base, {
        get(target, prop) {
          if (prop === 'size') return entry.deleted ? 0 : target.size;
          if (prop === 'text') return async () => (entry.deleted ? '' : target.text());
          if (prop === 'arrayBuffer') {
            return async () => (entry.deleted ? new ArrayBuffer(0) : target.arrayBuffer());
          }
          const value = Reflect.get(target, prop, target);
          return typeof value === 'function' ? value.bind(target) : value;
        },
      });
    };
    const opfs: NonNullable<OpfsHooks> = {
      isSupported: () => true,
      markActive: vi.fn(),
      unmarkActive: vi.fn(),
      remove: vi.fn(async (fileName: string) => {
        const entry = entries.get(fileName);
        if (entry) entry.deleted = true;
      }),
      write: vi.fn(async (_prefix, payload, ext) => {
        const fileName = `tmp-${++nextId}.${ext}`;
        const bytes =
          typeof payload === 'string' ? new TextEncoder().encode(payload) : payload;
        entries.set(fileName, { bytes: new Uint8Array(bytes), deleted: false });
        return { fileName };
      }),
      readAsBlob: vi.fn(async (fileName: string) => {
        const entry = entries.get(fileName);
        if (!entry) return null;
        return makeBackedFile(filename, entry.bytes, entry);
      }),
      writeStreamed: vi.fn(async () => null),
    };
    configureWebFileRuntime({ opfsTemp: opfs });

    const savedBlobs: Blob[] = [];
    createObjectURL.mockImplementation((blob: Blob) => {
      savedBlobs.push(blob);
      return 'blob:saved';
    });

    await downloadTextFile(filename, content, 'text/html');
    const savedBlob = savedBlobs[0];
    expect(savedBlob).toBeDefined();
    expect(savedBlob.size).toBeGreaterThan(0);
    expect(await savedBlob.text()).toBe(content);

    const { share } = installShareApi();
    await expect(
      shareTextFileOrDownload({ filename, content, mimeType: 'text/html', title: 'Pedigree' })
    ).resolves.toBe('shared');

    const sharedFile = (share.mock.calls[0][0] as unknown as { files: File[] }).files[0];
    expect(sharedFile.name).toBe(filename);
    expect(sharedFile.size).toBeGreaterThan(0);
    expect(sharedFile.size).toBe(savedBlob.size);
    expect(await sharedFile.text()).toBe(content);
    expect(await savedBlob.text()).toBe(content);
    expect(opfs.write).toHaveBeenCalledTimes(1);
  });

  it('reports a cancelled share without downloading', async () => {
    const abort = new Error('cancelled');
    abort.name = 'AbortError';
    installShareApi({
      share: async () => {
        throw abort;
      },
    });

    await expect(
      shareBinaryFileOrDownload({
        filename: 'herd.zip',
        bytes: new Uint8Array([1]),
        mimeType: 'application/zip',
        title: 'Herd',
      })
    ).resolves.toBe('cancelled');
    expect(anchorClick).not.toHaveBeenCalled();
  });

  it('falls back to a download and warns when the share sheet fails', async () => {
    const onDiagnosticEvent = vi.fn();
    configureWebFileRuntime({ onDiagnosticEvent });
    installShareApi({
      share: async () => {
        throw new Error('share crashed');
      },
    });

    await expect(
      shareTextFileOrDownload({ filename: 'herd.csv', content: 'a,b', mimeType: 'text/csv', title: 'Herd' })
    ).resolves.toBe('downloaded');

    expect(onDiagnosticEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'warn',
        message: 'Web Share failed for "herd.csv": share crashed',
      })
    );
    expect(anchorClick).toHaveBeenCalledTimes(1);
  });

  it('downloads and reports too_large when the share sheet rejects a file over its size limit', async () => {
    const onFallbackDownload = vi.fn();
    installShareApi({
      share: async () => {
        const err = new Error('Permission denied');
        err.name = 'NotAllowedError';
        throw err;
      },
    });

    await expect(
      shareBinaryFileOrDownload({
        filename: 'giant-pedigree.htm',
        bytes: new Uint8Array(SHARE_SHEET_MAX_FILE_BYTES + 1),
        mimeType: 'text/html',
        title: 'Pedigree',
        onFallbackDownload,
      })
    ).resolves.toBe('downloaded');

    expect(anchorClick).toHaveBeenCalledTimes(1);
    expect(onFallbackDownload).toHaveBeenCalledWith('too_large');
  });

  it('still calls navigator.share when canShare answers false', async () => {
    const { share, canShare } = installShareApi({ canShare: false });

    await expect(
      shareTextFileOrDownload({
        filename: 'herd.htm',
        content: '<html></html>',
        mimeType: 'text/html',
        title: 'Herd',
      })
    ).resolves.toBe('shared');

    expect(canShare).not.toHaveBeenCalled();
    expect(share).toHaveBeenCalledTimes(1);
    const payload = share.mock.calls[0][0] as unknown as { files: File[] };
    expect(payload.files).toHaveLength(1);
    expect(payload.files[0].name).toBe('herd.htm');
    expect(payload.files[0].type).toContain('text/html');
    expect(anchorClick).not.toHaveBeenCalled();
  });

  it('downloads when there is no share API at all', async () => {
    await expect(
      shareTextFileOrDownload({ filename: 'herd.csv', content: 'a,b', mimeType: 'text/csv', title: 'Herd' })
    ).resolves.toBe('downloaded');
    expect(anchorClick).toHaveBeenCalledTimes(1);
  });

  it('refuses on an iOS Home Screen app with no share API instead of silently downloading', async () => {
    configureWebFileRuntime({ isIosBrowser: () => true, isStandalonePwa: () => true });

    await expect(
      shareTextFileOrDownload({ filename: 'herd.pdf', content: 'x', mimeType: 'application/pdf', title: 'Herd' })
    ).rejects.toThrow('Native file sharing is unavailable in this iOS Home Screen context for "herd.pdf".');
  });

  it('refuses on an iOS Home Screen app when the share sheet errors', async () => {
    configureWebFileRuntime({ isIosBrowser: () => true, isStandalonePwa: () => true });
    installShareApi({
      share: async () => {
        throw new Error('denied by OS');
      },
    });

    await expect(
      shareTextFileOrDownload({ filename: 'herd.pdf', content: 'x', mimeType: 'application/pdf', title: 'Herd' })
    ).rejects.toThrow('Could not share "herd.pdf" from the iOS Home Screen app (denied by OS).');
  });

  it('shares through the native bridge, then saves when sharing is refused', async () => {
    const exportOrShareBinary = vi
      .fn(async (..._args: unknown[]) => ({ ok: true, error: undefined as string | undefined }))
      .mockResolvedValueOnce({ ok: false, error: 'no share sheet' })
      .mockResolvedValueOnce({ ok: true, error: undefined });
    createBridge({ exportOrShareBinary });

    await expect(
      shareTextFileOrDownload({ filename: 'herd.csv', content: 'a,b', mimeType: 'text/csv', title: 'Herd' })
    ).resolves.toBe('downloaded');

    expect(exportOrShareBinary.mock.calls[0][0]).toMatchObject({ mode: 'share', filename: 'herd.csv' });
    expect(exportOrShareBinary.mock.calls[1][0]).toMatchObject({ mode: 'save' });
  });

  it('raises the native save error when both native paths refuse', async () => {
    createBridge({ exportOrShareBinary: vi.fn(async () => ({ ok: false, error: 'vault locked' })) });

    await expect(
      shareTextFileOrDownload({ filename: 'herd.csv', content: 'a,b', mimeType: 'text/csv', title: 'Herd' })
    ).rejects.toThrow('vault locked');
  });

  it('shares through the native bridge without touching the browser APIs', async () => {
    const exportOrShareBinary = vi.fn(async (..._args: unknown[]) => ({ ok: true }));
    createBridge({ exportOrShareBinary });

    await expect(
      shareBinaryFileOrDownload({
        filename: 'herd.zip',
        bytes: new Uint8Array([1, 2]),
        mimeType: 'application/zip',
        title: 'Herd',
      })
    ).resolves.toBe('shared');

    expect(exportOrShareBinary).toHaveBeenCalledTimes(1);
    expect(exportOrShareBinary.mock.calls[0][0]).toMatchObject({
      filename: 'herd.zip',
      mode: 'share',
      mimeType: 'application/zip',
    });
    expect(anchorClick).not.toHaveBeenCalled();
  });
});

describe('host detection', () => {
  it('treats an iPhone user agent as iOS and otherwise not', () => {
    Object.defineProperty(navigator, 'userAgent', {
      value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)',
      configurable: true,
    });
    Object.defineProperty(window, 'matchMedia', {
      value: vi.fn(() => ({ matches: true })),
      configurable: true,
    });
    expect(isInstalledIosPwa()).toBe(true);

    Object.defineProperty(navigator, 'userAgent', { value: 'Mozilla/5.0 (Linux; Android 14)', configurable: true });
    expect(isInstalledIosPwa()).toBe(false);
  });

  it('accepts the legacy navigator.standalone flag', () => {
    Object.defineProperty(navigator, 'userAgent', { value: 'Mozilla/5.0 (iPad; CPU OS 16_0)', configurable: true });
    Object.defineProperty(navigator, 'standalone', { value: true, configurable: true });
    Object.defineProperty(window, 'matchMedia', {
      value: vi.fn(() => ({ matches: false })),
      configurable: true,
    });
    expect(isInstalledIosPwa()).toBe(true);
  });

  it('bypasses OPFS only for a small iOS Home Screen export', () => {
    expect(shouldBypassOpfsForIosGesture('small')).toBe(false);

    configureWebFileRuntime({ isIosBrowser: () => true, isStandalonePwa: () => true });
    expect(shouldBypassOpfsForIosGesture('small')).toBe(true);
    expect(shouldBypassOpfsForIosGesture('x'.repeat(OPFS_SCRATCHPAD_THRESHOLD_BYTES))).toBe(false);
  });

  it('recognises only an AbortError as a cancelled share', () => {
    const abort = Object.assign(new Error('stop'), { name: 'AbortError' });
    expect(isFileShareAbortError(abort)).toBe(true);
    expect(isFileShareAbortError(new Error('stop'))).toBe(false);
    expect(isFileShareAbortError(null)).toBe(false);
    expect(isFileShareAbortError('AbortError')).toBe(false);
  });

  it('offers an .HTM share whenever the Share API exists, ignoring a false probe', () => {
    expect(canShareHtmlDocument('herd.htm', true)).toBe(true);

    expect(canShareHtmlDocument('herd.htm', false)).toBe(false);

    const { canShare } = installShareApi({ canShare: false });
    expect(canShareHtmlDocument('herd.htm', false)).toBe(true);
    expect(canShare).not.toHaveBeenCalled();

    installShareApi({
      canShare: () => {
        throw new Error('probe refused');
      },
    });
    expect(canShareHtmlDocument('herd.htm', false)).toBe(true);
  });

  it('treats only an AbortError as a cancelled share', () => {
    expect(isFileShareAbortError(new DOMException('cancelled', 'AbortError'))).toBe(true);
    expect(isFileShareAbortError(new Error('AbortError'))).toBe(false);
    expect(isFileShareAbortError('AbortError')).toBe(false);
    expect(isFileShareAbortError(null)).toBe(false);
  });

  it('bypasses OPFS only for a small export on an installed iOS app', () => {
    configureWebFileRuntime({ isIosBrowser: () => true, isStandalonePwa: () => true });
    expect(isInstalledIosPwa()).toBe(true);
    expect(shouldBypassOpfsForIosGesture('small')).toBe(true);

    const large = 'x'.repeat(Math.ceil(OPFS_SCRATCHPAD_THRESHOLD_BYTES / 2) + 1);
    expect(shouldBypassOpfsForIosGesture(large)).toBe(false);
    expect(
      shouldBypassOpfsForIosGesture(new Uint8Array(OPFS_SCRATCHPAD_THRESHOLD_BYTES))
    ).toBe(false);

    // A browser that is not iOS never takes the gesture bypass, however small the payload.
    configureWebFileRuntime({ isIosBrowser: () => false, isStandalonePwa: () => true });
    expect(isInstalledIosPwa()).toBe(false);
    expect(shouldBypassOpfsForIosGesture('small')).toBe(false);

    // An iOS browser tab, not the installed app, keeps the normal staged path.
    configureWebFileRuntime({ isIosBrowser: () => true, isStandalonePwa: () => false });
    expect(isInstalledIosPwa()).toBe(false);
  });

  it('refuses a staged temp export that has no file and no bytes', async () => {
    await expect(
      downloadTempOpfsExport('herd.json', { opfsTempFileName: null })
    ).rejects.toThrow('Could not read staged export file "herd.json" for download.');

    // A staged name the OPFS reader cannot answer also falls through to the byte path.
    await expect(
      downloadTempOpfsExport(
        'herd.json',
        { opfsTempFileName: 'tmp-1' },
        'application/json'
      )
    ).rejects.toThrow('Could not read staged export file');
  });
});
