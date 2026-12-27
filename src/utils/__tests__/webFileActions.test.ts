// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tests for the browser download and share actions: OPFS staging failures,
 * native bridge fallbacks, iOS Home Screen refusals, the temp-file cleanup paths and the small
 * capability probes around them.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Complements `webFileActionsRefusals.test.ts` with the remaining arms of
 * `src/utils/webFileActions.ts`. The module stays real; tests switch browser globals, the native
 * bridge and the OPFS/temp hooks through the public configuration calls and restore every stub.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  canShareHtmlDocument,
  configureWebFileBridge,
  configureWebFileRuntime,
  downloadBlobDirect,
  downloadTempOpfsExport,
  downloadTextChunks,
  downloadTextFile,
  isFileShareAbortError,
  isInstalledIosPwa,
  shareBinaryFileOrDownload,
  shareTextFileOrDownload,
} from '../webFileActions';
import {
  buildOpfs,
  installShareApi,
  setupWebFileBrowser,
  teardownWebFileBrowser,
} from './webFileActionsFixture';

type Bridge = Parameters<typeof configureWebFileBridge>[0];

let createObjectURL: ReturnType<typeof vi.fn>;
let revokeObjectURL: ReturnType<typeof vi.fn>;
let anchorClick: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  ({ createObjectURL, revokeObjectURL, anchorClick } = setupWebFileBrowser({
    createObjectUrl: 'blob:test-url',
    platform: 'Linux x86_64',
    maxTouchPoints: 0,
    clearClipboard: true,
  }));
});

afterEach(() => {
  teardownWebFileBrowser(anchorClick, { clearBody: true });
  vi.unstubAllGlobals();
});

function configureNativeBridge(
  exportOrShareBinary: Bridge['exportOrShareBinary']
): Bridge {
  const bridge: Bridge = { isNativeWrapper: () => true, exportOrShareBinary };
  configureWebFileBridge(bridge);
  return bridge;
}

function configureIosPwa(): void {
  configureWebFileRuntime({ isIosBrowser: () => true, isStandalonePwa: () => true });
}

describe('capability probes and small guards', () => {
  it('reports a non-object share error and recognises AbortError only', () => {
    expect(isFileShareAbortError(null)).toBe(false);
    expect(isFileShareAbortError(undefined)).toBe(false);
    expect(isFileShareAbortError('AbortError')).toBe(false);
    expect(isFileShareAbortError({ name: 'AbortError' })).toBe(true);
    expect(isFileShareAbortError(new Error('AbortError'))).toBe(false);
  });

  it('answers iOS Home Screen install state for missing window, navigator and matchMedia', () => {
    Object.defineProperty(navigator, 'userAgent', { value: 'Mozilla/5.0 (iPhone)', configurable: true });
    Object.defineProperty(navigator, 'maxTouchPoints', { value: 0, configurable: true });
    Object.defineProperty(navigator, 'standalone', { value: undefined, configurable: true });

    Object.defineProperty(window, 'matchMedia', {
      value: () => {
        throw new Error('matchMedia blocked');
      },
      configurable: true,
    });
    expect(isInstalledIosPwa()).toBe(false);

    Object.defineProperty(window, 'matchMedia', { value: undefined, configurable: true });
    vi.stubGlobal('window', undefined);
    expect(isInstalledIosPwa()).toBe(false);
    vi.unstubAllGlobals();

    Object.defineProperty(navigator, 'userAgent', { value: 'Mozilla/5.0 (X11; Linux)', configurable: true });
    vi.stubGlobal('navigator', undefined);
    expect(isInstalledIosPwa()).toBe(false);
    vi.unstubAllGlobals();
  });

  it('classifies the HTML share capability from the native bridge, navigator and File', () => {
    expect(canShareHtmlDocument('herd.htm', true)).toBe(true);
    expect(canShareHtmlDocument('herd.htm', false)).toBe(false);

    installShareApi(async () => undefined);
    expect(canShareHtmlDocument('   ', false)).toBe(false);
    expect(canShareHtmlDocument('herd.htm', false)).toBe(true);

    Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true });
    expect(canShareHtmlDocument('herd.htm', false)).toBe(false);

    installShareApi(async () => undefined);
    vi.stubGlobal('File', undefined);
    expect(canShareHtmlDocument('herd.htm', false)).toBe(false);
    vi.unstubAllGlobals();

    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    expect(canShareHtmlDocument('herd.htm', false)).toBe(false);

    vi.stubGlobal('navigator', undefined);
    expect(canShareHtmlDocument('herd.htm', false)).toBe(false);
    vi.unstubAllGlobals();
  });
});

describe('OPFS staging failures fall through to a normal download', () => {
  it('downloads directly when OPFS write returns null', async () => {
    const opfs = buildOpfs({ write: vi.fn(async () => null) });
    configureWebFileRuntime({ opfsTemp: opfs });

    await downloadTextFile('herd.csv', 'a,b', 'text/csv');

    expect(opfs.write).toHaveBeenCalledTimes(1);
    expect(opfs.readAsBlob).not.toHaveBeenCalled();
    expect(opfs.remove).not.toHaveBeenCalled();
    expect(anchorClick).toHaveBeenCalledTimes(1);
  });

  it('cleans up when the staged OPFS file cannot be read back', async () => {
    const opfs = buildOpfs({ readAsBlob: vi.fn(async () => null) });
    configureWebFileRuntime({ opfsTemp: opfs });

    await downloadTextFile('herd.csv', 'a,b', 'text/csv');

    expect(opfs.unmarkActive).toHaveBeenCalledWith('export-staged.txt');
    expect(opfs.remove).toHaveBeenCalledWith('export-staged.txt');
    expect(anchorClick).toHaveBeenCalledTimes(1);
  });

  it('cleans up a staged file when reading it back throws', async () => {
    const opfs = buildOpfs({
      readAsBlob: vi.fn(async () => {
        throw new Error('read failed');
      }),
    });
    configureWebFileRuntime({ opfsTemp: opfs });

    await downloadTextFile('herd.csv', 'a,b', 'text/csv');

    expect(opfs.unmarkActive).toHaveBeenCalledWith('export-staged.txt');
    expect(opfs.remove).toHaveBeenCalledWith('export-staged.txt');
    expect(anchorClick).toHaveBeenCalledTimes(1);
  });

  it('does not touch cleanup when OPFS write itself throws before staging', async () => {
    const opfs = buildOpfs({
      write: vi.fn(async () => {
        throw new Error('quota');
      }),
    });
    configureWebFileRuntime({ opfsTemp: opfs });

    await downloadTextFile('herd.csv', 'a,b', 'text/csv');

    expect(opfs.unmarkActive).not.toHaveBeenCalled();
    expect(opfs.remove).not.toHaveBeenCalled();
    expect(anchorClick).toHaveBeenCalledTimes(1);
  });
});

describe('iOS Home Screen download and share refusals', () => {
  it('refuses a download when the share sheet is unavailable', async () => {
    configureIosPwa();

    await expect(downloadTextFile('herd.csv', 'a,b', 'text/csv')).rejects.toThrow(
      'because iOS Home Screen file sharing is unavailable here'
    );
    expect(anchorClick).not.toHaveBeenCalled();
  });

  it('reports a share-sheet failure with its message and falls back when it is blank', async () => {
    configureIosPwa();
    const onDiagnosticEvent = vi.fn();
    configureWebFileRuntime({ onDiagnosticEvent });
    installShareApi(async () => {
      throw new Error('share denied');
    });

    await expect(downloadTextFile('herd.csv', 'a,b', 'text/csv')).rejects.toThrow(
      'Could not export "herd.csv" from the iOS Home Screen app'
    );
    expect(onDiagnosticEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'error',
        message: expect.stringContaining('share denied'),
      })
    );

    installShareApi(async () => {
      throw new Error('');
    });
    await expect(downloadTextFile('herd.csv', 'a,b', 'text/csv')).rejects.toThrow(
      'Could not export "herd.csv" from the iOS Home Screen app'
    );
    expect(onDiagnosticEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        message: expect.stringContaining('Share sheet failed.'),
      })
    );
  });

  it('refuses an iOS share when no Share API exists and when File is missing for the share attempt', async () => {
    configureIosPwa();

    await expect(
      shareTextFileOrDownload({
        filename: 'herd.csv',
        content: 'a,b',
        mimeType: 'text/csv',
        title: 'Herd',
      })
    ).rejects.toThrow('Native file sharing is unavailable in this iOS Home Screen context');

    installShareApi(async () => undefined);
    vi.stubGlobal('File', undefined);
    await expect(
      shareTextFileOrDownload({
        filename: 'herd.csv',
        content: 'a,b',
        mimeType: 'text/csv',
        title: 'Herd',
      })
    ).rejects.toThrow('This iOS Home Screen app context cannot share "herd.csv" directly');
    vi.unstubAllGlobals();
  });

  it('refuses an iOS share when the share request itself fails', async () => {
    configureIosPwa();
    const onDiagnosticEvent = vi.fn();
    configureWebFileRuntime({ onDiagnosticEvent });
    installShareApi(async () => {
      throw new Error('not allowed');
    });

    await expect(
      shareBinaryFileOrDownload({
        filename: 'herd.zip',
        bytes: new Uint8Array([1]),
        mimeType: 'application/zip',
        title: 'Herd',
      })
    ).rejects.toThrow('Could not share "herd.zip" from the iOS Home Screen app');
    expect(onDiagnosticEvent).toHaveBeenCalledWith(
      expect.objectContaining({ level: 'warn' })
    );
  });
});

describe('native bridge and share fallbacks', () => {
  it('uses a save fallback when native share fails and reports the failed fallback', async () => {
    const onFallbackDownload = vi.fn();
    const modes: string[] = [];
    configureNativeBridge(async (req) => {
      modes.push(req.mode);
      return req.mode === 'share' ? { ok: false, error: 'no share' } : { ok: true };
    });

    await expect(
      shareTextFileOrDownload({
        filename: 'herd.csv',
        content: 'a,b',
        mimeType: 'text/csv',
        title: 'Herd',
        onFallbackDownload,
      })
    ).resolves.toBe('downloaded');

    expect(modes).toEqual(['share', 'save']);
    expect(onFallbackDownload).toHaveBeenCalledWith('failed');
  });

  it('encodes string payloads without TextEncoder', async () => {
    const received: Uint8Array[] = [];
    configureNativeBridge(async (req) => {
      received.push(req.bytes);
      return { ok: true };
    });
    vi.stubGlobal('TextEncoder', undefined);

    await downloadTextFile('herd.csv', 'hi', 'text/plain');

    expect(received).toHaveLength(1);
    expect(Array.from(received[0])).toEqual([104, 105]);
    vi.unstubAllGlobals();
  });

  it('cleans up a staged file after a native save', async () => {
    const received: Uint8Array[] = [];
    configureNativeBridge(async (req) => {
      received.push(req.bytes);
      return { ok: true };
    });
    const opfs = buildOpfs();
    configureWebFileRuntime({ opfsTemp: opfs });

    await downloadTempOpfsExport(
      'staged.txt',
      { opfsTempFileName: 'tmp-staged.txt', blob: new Blob(['hi']) },
      'text/plain'
    );

    expect(received).toHaveLength(1);
    expect(Array.from(received[0])).toEqual([104, 105]);
    expect(opfs.unmarkActive).toHaveBeenCalledWith('tmp-staged.txt');
    expect(opfs.remove).toHaveBeenCalledWith('tmp-staged.txt');
  });

  it('downloads when the Share API exists but File is missing, and when share throws a string', async () => {
    const onFallbackDownload = vi.fn();
    installShareApi(async () => undefined);
    vi.stubGlobal('File', undefined);
    await expect(
      shareTextFileOrDownload({
        filename: 'herd.csv',
        content: 'a,b',
        mimeType: 'text/csv',
        title: 'Herd',
        onFallbackDownload,
      })
    ).resolves.toBe('downloaded');
    expect(onFallbackDownload).toHaveBeenCalledWith('unavailable');
    vi.unstubAllGlobals();

    const onDiagnosticEvent = vi.fn();
    configureWebFileRuntime({ onDiagnosticEvent });
    const stringFailure = { code: 7 };
    installShareApi(async () => {
      throw stringFailure;
    });
    const fallback = vi.fn();
    await expect(
      shareTextFileOrDownload({
        filename: 'herd.csv',
        content: 'a,b',
        mimeType: 'text/csv',
        title: 'Herd',
        onFallbackDownload: fallback,
      })
    ).resolves.toBe('downloaded');
    expect(fallback).toHaveBeenCalledWith('failed');
    expect(onDiagnosticEvent).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringContaining('Web Share request failed.') })
    );
  });
});

describe('downloadTempOpfsExport and chunk downloads', () => {
  it('reads the staged OPFS file, falls back to bytes, and refuses when nothing is readable', async () => {
    const opfs = buildOpfs({
      readAsBlob: vi.fn(async () => null),
    });
    configureWebFileRuntime({ opfsTemp: opfs });

    await downloadTempOpfsExport(
      'fallback.bin',
      { opfsTempFileName: 'missing.bin', bytes: new Uint8Array([1, 2]) },
      'application/octet-stream'
    );
    expect(opfs.markActive).toHaveBeenCalledWith('missing.bin');
    expect(opfs.readAsBlob).toHaveBeenCalledWith('missing.bin');
    expect(opfs.unmarkActive).toHaveBeenCalledWith('missing.bin');
    expect(opfs.remove).toHaveBeenCalledWith('missing.bin');
    expect(anchorClick).toHaveBeenCalledTimes(1);

    await expect(
      downloadTempOpfsExport('gone.bin', { opfsTempFileName: 'gone.bin' })
    ).rejects.toThrow('Could not read staged export file "gone.bin" for download.');
  });

  it('reads a staged OPFS file with no supplied blob', async () => {
    const opfs = buildOpfs();
    configureWebFileRuntime({ opfsTemp: opfs });

    await downloadTempOpfsExport('staged.bin', { opfsTempFileName: 'staged.bin' });

    expect(opfs.readAsBlob).toHaveBeenCalledWith('staged.bin');
    expect(opfs.markActive).toHaveBeenCalledWith('staged.bin');
    expect(anchorClick).toHaveBeenCalledTimes(1);
  });

  it('streams async chunks with empty strings and byte chunks dropped or copied correctly', async () => {
    const opfs = buildOpfs({ isSupported: vi.fn(() => false) });
    configureWebFileRuntime({ opfsTemp: opfs });
    const saved: Blob[] = [];
    createObjectURL.mockImplementation((blob: Blob) => {
      saved.push(blob);
      return 'blob:chunks';
    });
    const backing = new Uint8Array([0, 1, 2, 3]);
    async function* chunks() {
      yield '';
      yield backing.subarray(1, 3);
      yield new Uint8Array(0);
      yield 'end';
    }

    await downloadTextChunks('mixed.bin', chunks(), 'application/octet-stream');

    expect(saved).toHaveLength(1);
    expect(saved[0].size).toBe(5);
    expect(Array.from(new Uint8Array(await saved[0].arrayBuffer()))).toEqual([1, 2, 101, 110, 100]);
  });
});

describe('download failure cleanup with a staged temp file', () => {
  it('revokes the object URL and removes the staged OPFS file when the anchor click throws', async () => {
    anchorClick.mockImplementation(() => {
      throw new Error('blocked');
    });
    const opfs = buildOpfs();
    configureWebFileRuntime({ opfsTemp: opfs });

    await expect(
      downloadTempOpfsExport(
        'staged.bin',
        { opfsTempFileName: 'staged.bin', blob: new Blob(['x']) }
      )
    ).rejects.toThrow('blocked');

    expect(revokeObjectURL).toHaveBeenCalledWith('blob:test-url');
    expect(opfs.unmarkActive).toHaveBeenCalledWith('staged.bin');
    expect(opfs.remove).toHaveBeenCalledWith('staged.bin');
  });
});
