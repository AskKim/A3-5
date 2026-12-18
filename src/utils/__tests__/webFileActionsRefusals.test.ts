// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: What happens when the host says no — a browser that will not make a download
 * link, a host with no share sheet, a file name with unsafe characters, and the small fallbacks and
 * clean-ups around them. Every test drives the real module with browser globals and its public
 * configuration hooks.
 * PART 2 — FOR AI / DEVELOPERS: Refusal and edge-arm proof for `src/utils/webFileActions.ts`
 * (workorder-coverage-repo-sweep-3 M8 A5). The module under test is never mocked; the switches are
 * `navigator.*`, `URL.createObjectURL`, the anchor click, `document.execCommand`, the `File` global,
 * the native bridge passed to `configureWebFileBridge` and the OPFS hooks passed to
 * `configureWebFileRuntime`.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  SHARE_SHEET_MAX_FILE_BYTES,
  canShareHtmlDocument,
  configureWebFileBridge,
  configureWebFileRuntime,
  copyTextWithFallback,
  downloadBinaryFile,
  downloadBlobDirect,
  downloadTempOpfsExport,
  downloadTextChunks,
  downloadTextFile,
  isInstalledIosPwa,
  resetWebFileConfiguration,
  shareBinaryFileOrDownload,
  shareTextFileOrDownload,
} from '../webFileActions';

type OpfsHooks = NonNullable<Parameters<typeof configureWebFileRuntime>[0]['opfsTemp']>;
type Bridge = Parameters<typeof configureWebFileBridge>[0];

function buildOpfs(overrides: Partial<OpfsHooks> = {}): NonNullable<OpfsHooks> {
  return {
    isSupported: vi.fn(() => true),
    markActive: vi.fn(),
    unmarkActive: vi.fn(),
    readAsBlob: vi.fn(async () => new Blob(['staged'])),
    remove: vi.fn(async () => undefined),
    write: vi.fn(async () => ({ fileName: 'export-staged.bin' })),
    writeStreamed: vi.fn(async (_prefix, _ext, writer) => {
      await writer(async () => undefined);
      return { fileName: 'export-streamed.bin', blob: new Blob(['streamed']) };
    }),
    ...overrides,
  };
}

function installShareApi(shareImpl: (...args: unknown[]) => Promise<void>) {
  const share = vi.fn(shareImpl);
  const canShare = vi.fn(() => true);
  Object.defineProperty(navigator, 'share', { value: share, configurable: true });
  Object.defineProperty(navigator, 'canShare', { value: canShare, configurable: true });
  return { share, canShare };
}

function removeShareApi() {
  Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
  Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true });
}

function configureNativeBridge(
  exportOrShareBinary: Bridge['exportOrShareBinary']
): Bridge {
  const bridge: Bridge = {
    isNativeWrapper: () => true,
    exportOrShareBinary,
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
  createObjectURL = vi.fn(() => 'blob:refusal-url');
  revokeObjectURL = vi.fn();
  Object.defineProperty(URL, 'createObjectURL', { value: createObjectURL, configurable: true });
  Object.defineProperty(URL, 'revokeObjectURL', { value: revokeObjectURL, configurable: true });
  anchorClick = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
  Object.defineProperty(window, 'matchMedia', { value: undefined, configurable: true });
  Object.defineProperty(navigator, 'userAgent', { value: 'Mozilla/5.0 (X11; Linux x86_64)', configurable: true });
  Object.defineProperty(navigator, 'platform', { value: 'Linux x86_64', configurable: true });
  Object.defineProperty(navigator, 'maxTouchPoints', { value: 0, configurable: true });
  Object.defineProperty(navigator, 'standalone', { value: undefined, configurable: true });
  Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  anchorClick.mockRestore();
  resetWebFileConfiguration();
  removeShareApi();
  document.body.innerHTML = '';
});

describe('a download the host refuses', () => {
  it('reports the host refusal when the browser will not create an object URL', async () => {
    createObjectURL.mockImplementation(() => {
      throw new Error('object URLs are blocked');
    });

    await expect(downloadTextFile('herd.csv', 'a,b', 'text/csv')).rejects.toThrow(
      'object URLs are blocked'
    );

    expect(anchorClick).not.toHaveBeenCalled();
    expect(revokeObjectURL).not.toHaveBeenCalled();
    expect(document.querySelector('a')).toBeNull();
  });

  it('reports the host refusal when the anchor click throws, revokes the URL and leaves no anchor', async () => {
    anchorClick.mockImplementation(() => {
      throw new Error('download blocked by host');
    });
    const anchorAppend = vi.spyOn(document.body, 'appendChild');

    await expect(downloadBlobDirect('herd.pdf', new Blob(['pdf']))).rejects.toThrow(
      'download blocked by host'
    );

    expect(revokeObjectURL).toHaveBeenCalledWith('blob:refusal-url');
    expect(anchorAppend).toHaveBeenCalledTimes(1);
    expect(document.querySelector('a')).toBeNull();
  });

  it('finishes cleanly when the host detaches the anchor during the click', async () => {
    anchorClick.mockImplementation(function (this: HTMLAnchorElement) {
      this.remove();
    });

    await expect(downloadBlobDirect('herd.pdf', new Blob(['pdf']))).resolves.toBeUndefined();

    expect(anchorClick).toHaveBeenCalledTimes(1);
    expect(document.querySelector('a')).toBeNull();
  });
});

describe('a file name that must be sanitised', () => {
  it('reduces an unsafe extension to its lower-case letters and digits before OPFS staging', async () => {
    const opfs = buildOpfs();
    configureWebFileRuntime({ opfsTemp: opfs });

    await downloadTextFile('herd.REPORT!*', 'x', 'text/plain');
    expect(opfs.write).toHaveBeenLastCalledWith('export', 'x', 'report', { keepActiveAfterWrite: true });

    await downloadTextFile('archive.tar.GZ', 'x', 'application/gzip');
    expect(opfs.write).toHaveBeenLastCalledWith('export', 'x', 'gz', { keepActiveAfterWrite: true });

    await downloadTextFile('no-extension', 'x', 'text/plain');
    expect(opfs.write).toHaveBeenLastCalledWith('export', 'x', 'tmp', { keepActiveAfterWrite: true });

    await downloadTextFile('trailing.', 'x', 'text/plain');
    expect(opfs.write).toHaveBeenLastCalledWith('export', 'x', 'tmp', { keepActiveAfterWrite: true });
  });

  it('copies a bytes subarray into a plain blob on a browser download', async () => {
    const saved: Blob[] = [];
    createObjectURL.mockImplementation((blob: Blob) => {
      saved.push(blob);
      return 'blob:subarray';
    });
    const backing = new Uint8Array([9, 1, 2, 9]);

    await downloadBinaryFile('herd.bin', backing.subarray(1, 3), 'application/x-test');

    expect(saved).toHaveLength(1);
    expect(saved[0].type).toBe('application/x-test');
    expect(saved[0].size).toBe(2);
    expect(Array.from(new Uint8Array(await saved[0].arrayBuffer()))).toEqual([1, 2]);
  });
});

describe('a share sheet the host does not have', () => {
  it('downloads the file and reports the unavailable fallback reason when there is no Share API', async () => {
    const onFallbackDownload = vi.fn();
    const onDiagnosticEvent = vi.fn();
    configureWebFileRuntime({ onDiagnosticEvent });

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
    expect(onDiagnosticEvent).not.toHaveBeenCalled();
    expect(anchorClick).toHaveBeenCalledTimes(1);
    expect(canShareHtmlDocument('herd.htm', false)).toBe(false);
  });

  it('downloads the file when only navigator.share exists without navigator.canShare', async () => {
    installShareApi(async () => undefined);
    Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true });
    const onFallbackDownload = vi.fn();

    await expect(
      shareBinaryFileOrDownload({
        filename: 'herd.zip',
        bytes: new Uint8Array([1]),
        mimeType: 'application/zip',
        title: 'Herd',
        onFallbackDownload,
      })
    ).resolves.toBe('downloaded');

    expect(onFallbackDownload).toHaveBeenCalledWith('unavailable');
    expect(anchorClick).toHaveBeenCalledTimes(1);
  });

  it('refuses a download of the octet-stream fallback when a shared blob has an empty type', async () => {
    configureWebFileRuntime({ isIosBrowser: () => true, isStandalonePwa: () => true });
    const { share } = installShareApi(async () => undefined);

    await downloadBlobDirect('raw.bin', new Blob([new Uint8Array([7])]));

    const first = (share.mock.calls[0][0] as unknown as { files: File[] }).files[0];
    expect(first.type).toBe('application/octet-stream');

    const opfs = buildOpfs();
    configureWebFileRuntime({ opfsTemp: opfs });
    await downloadTempOpfsExport(
      'report.pdf',
      { opfsTempFileName: 'tmp-report.pdf', blob: new Blob(['%PDF']) },
      'application/pdf'
    );

    const second = (share.mock.calls[1][0] as unknown as { files: File[] }).files[0];
    expect(second.type).toBe('application/pdf');
    expect(opfs.unmarkActive).toHaveBeenCalledWith('tmp-report.pdf');
    expect(opfs.remove).toHaveBeenCalledWith('tmp-report.pdf');
  });

  it('shares an existing File object unchanged when it already carries the requested name', async () => {
    configureWebFileRuntime({ isIosBrowser: () => true, isStandalonePwa: () => true });
    const { share } = installShareApi(async () => undefined);
    const file = new File(['a,b'], 'herd.csv', { type: 'text/csv' });

    await downloadBlobDirect('herd.csv', file);

    const shared = (share.mock.calls[0][0] as unknown as { files: File[] }).files[0];
    expect(shared).toBe(file);
  });
});

describe('native bridge refusals and fallback names', () => {
  it('names the file when a native save refuses without its own error message', async () => {
    configureNativeBridge(async () => ({ ok: false }));

    await expect(downloadBlobDirect('herd.json', new Blob(['{}']))).rejects.toThrow(
      'Native export failed for "herd.json".'
    );
    await expect(downloadTextFile('herd.csv', 'a,b', 'text/csv')).rejects.toThrow(
      'Native export failed for "herd.csv".'
    );

    configureNativeBridge(async () => ({ ok: false, error: 'vault locked' }));
    await expect(downloadTextFile('herd.csv', 'a,b', 'text/csv')).rejects.toThrow('vault locked');
  });

  it('uses the octet-stream mime for a native share with no mime and names a blank save refusal', async () => {
    const calls: Array<{ filename: string; mimeType: string; mode: 'save' | 'share' }> = [];
    configureNativeBridge(async (req) => {
      calls.push({ filename: req.filename, mimeType: req.mimeType, mode: req.mode });
      if (req.mode === 'share') return { ok: true };
      return { ok: false };
    });

    await expect(
      shareTextFileOrDownload({ filename: 'herd.csv', content: 'a,b', mimeType: '', title: 'Herd' })
    ).resolves.toBe('shared');

    expect(calls).toHaveLength(1);
    expect(calls[0]).toMatchObject({ filename: 'herd.csv', mimeType: 'application/octet-stream', mode: 'share' });

    configureNativeBridge(async (req) => {
      if (req.mode === 'share') return { ok: false };
      return { ok: false };
    });

    await expect(
      shareTextFileOrDownload({ filename: 'herd.csv', content: 'a,b', mimeType: 'text/csv', title: 'Herd' })
    ).rejects.toThrow('Native export failed for "herd.csv".');

    configureNativeBridge(async (req) => {
      if (req.mode === 'share') return { ok: false };
      return { ok: false, error: 'disk full' };
    });

    await expect(
      shareTextFileOrDownload({ filename: 'herd.csv', content: 'a,b', mimeType: 'text/csv', title: 'Herd' })
    ).rejects.toThrow('disk full');
  });
});

describe('remaining branch arms', () => {
  it('downloads text chunks with an explicit charset when OPFS streaming is unavailable', async () => {
    const opfs = buildOpfs({ isSupported: vi.fn(() => false) });
    configureWebFileRuntime({ opfsTemp: opfs });
    const saved: Blob[] = [];
    createObjectURL.mockImplementation((blob: Blob) => {
      saved.push(blob);
      return 'blob:chunks';
    });

    await downloadTextChunks('herd.csv', ['a,', 'b'], 'text/csv;charset=utf-16');

    expect(opfs.writeStreamed).not.toHaveBeenCalled();
    expect(saved).toHaveLength(1);
    expect(saved[0].type).toBe('text/csv;charset=utf-16');
    expect(saved[0].size).toBe(3);
    await expect(saved[0].text()).resolves.toBe('a,b');
  });

  it('classifies an oversized share refusal by the error object name even when it is not an Error', async () => {
    const onFallbackDownload = vi.fn();
    installShareApi(async () => {
      throw { name: 'NotAllowedError', message: 'blocked' };
    });

    await expect(
      shareBinaryFileOrDownload({
        filename: 'giant.zip',
        bytes: new Uint8Array(SHARE_SHEET_MAX_FILE_BYTES + 1),
        mimeType: 'application/zip',
        title: 'Herd',
        onFallbackDownload,
      })
    ).resolves.toBe('downloaded');

    expect(onFallbackDownload).toHaveBeenCalledWith('too_large');
  });

  it('reads a Mac with no touch points as a desktop, not an iOS Home Screen app', () => {
    Object.defineProperty(navigator, 'userAgent', { value: 'Mozilla/5.0 (Macintosh)' });
    Object.defineProperty(navigator, 'platform', { value: 'MacIntel' });
    Object.defineProperty(navigator, 'maxTouchPoints', { value: 0 });

    expect(isInstalledIosPwa()).toBe(false);
  });

  it('reports a hook-configured iOS host with no navigator object as not installed', () => {
    configureWebFileRuntime({ isIosBrowser: () => true, isStandalonePwa: () => false });
    vi.stubGlobal('navigator', undefined);
    try {
      expect(isInstalledIosPwa()).toBe(false);
    } finally {
      vi.unstubAllGlobals();
    }
    expect(isInstalledIosPwa()).toBe(false);
  });

  it('ignores a throwing execCommand and reports unsupported', async () => {
    Object.defineProperty(document, 'execCommand', {
      value: () => {
        throw new Error('copy blocked');
      },
      configurable: true,
    });

    await expect(copyTextWithFallback('hello')).resolves.toBe('unsupported');
    Reflect.deleteProperty(document, 'execCommand');
  });
});
