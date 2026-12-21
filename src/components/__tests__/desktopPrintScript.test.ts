// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Pins the static Windows print page: the document it mounts is sanitised with
 * the same rules as the web print stage, and the window closes only after the print dialog finishes.
 * PART 2 — FOR AI / DEVELOPERS: Loads `public/desktop-print.js` into jsdom and drives
 * `window.__pedigreePrint`: sanitizer parity against `sanitizePrintStageHtml`, forbidden markup and
 * attributes absent from `#print-root`, and `plugin:window|close` only after `afterprint` or a
 * throwing `window.print()`.
 */

import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sanitizePrintStageHtml } from '@features/document-export';

const SCRIPT_SOURCE = fs.readFileSync(path.join(process.cwd(), 'public/desktop-print.js'), 'utf8');

type PrintPayload = {
  title?: string;
  html?: string;
  pageSize?: string;
  label?: string;
};

type PedigreePrintWindow = Window & {
  __pedigreePrint?: (payload: PrintPayload) => void;
  __pedigreeSanitizePrintHtml?: (html: string) => string;
  __TAURI_INTERNALS__?: {
    invoke: (cmd: string, args?: Record<string, unknown>) => Promise<unknown>;
  };
};

const DIRTY_HTML = `
  <div class="pedigree-card" onclick="alert(1)">
    <style>.card { color: #234; }</style>
    <h1>Buck #42</h1>
    <img src="data:image/png;base64,iVBORw0KGgo=" onerror="fetch('https://evil.example')" alt="Buck" />
    <a href="javascript:alert(2)">Bad Link</a>
    <a href="&#106;avascript:alert(3)">Entity Link</a>
    <a href="data:text/html,<b>go</b>">Data Link</a>
    <a href="https://example.org/care">Care</a>
    <script>window.__xss = true;</script>
    <iframe src="https://evil.example"></iframe>
    <object data="x.swf"></object>
    <embed src="x.swf" />
    <applet code="x.class"></applet>
    <base href="https://evil.example/" />
    <meta http-equiv="refresh" content="0;url=https://evil.example" />
    <noscript><img src="https://evil.example/track" /></noscript>
  </div>
`;

function loadPrintPage(): PedigreePrintWindow {
  const win = window as unknown as PedigreePrintWindow;
  delete win.__pedigreePrint;
  delete win.__pedigreeSanitizePrintHtml;
  new Function(SCRIPT_SOURCE)();
  return win;
}

let originalRaf: typeof window.requestAnimationFrame;

beforeEach(() => {
  // Capture the real frame function BEFORE fake timers replace it; otherwise afterEach restores a
  // fake-clock requestAnimationFrame into the shared jsdom worker and later tests never get a frame.
  originalRaf = window.requestAnimationFrame;
  vi.useFakeTimers();
  window.requestAnimationFrame = ((cb: FrameRequestCallback) => {
    cb(0);
    return 1;
  }) as typeof window.requestAnimationFrame;
  document.head.innerHTML = '<style id="print-page-size"></style>';
  document.body.innerHTML = '<main id="print-root"></main>';
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  window.requestAnimationFrame = originalRaf;
  const win = window as unknown as PedigreePrintWindow;
  delete win.__pedigreePrint;
  delete win.__pedigreeSanitizePrintHtml;
  delete win.__TAURI_INTERNALS__;
  document.body.innerHTML = '';
  document.head.innerHTML = '';
});

describe('desktop print page sanitizer', () => {
  it('uses the same HTML sanitizer rules as the web print stage', () => {
    const win = loadPrintPage();
    const cases = [
      DIRTY_HTML,
      '<div><scr<script>alert(1)</script>ipt>ok</div>',
      '<p><scr<script>ipt>caption</p>',
      '<div><script>window.__xss = true;</script ><p>Keep this page</p></div>',
      '<a href=" java\tscript:alert(1)">tab</a>',
      `<div>${'<scr'.repeat(12)}<script>${'ipt>'.repeat(12)}</div>`,
    ];
    for (const raw of cases) {
      expect(win.__pedigreeSanitizePrintHtml?.(raw)).toBe(sanitizePrintStageHtml(raw));
    }
  });

  it('mounts only sanitised HTML and attributes in #print-root', () => {
    const win = loadPrintPage();
    win.__pedigreePrint?.({ html: DIRTY_HTML, title: 'Pedigree', label: 'print-1' });

    const root = document.getElementById('print-root') as HTMLElement;
    expect(root.querySelector('script')).toBeNull();
    expect(root.querySelector('iframe')).toBeNull();
    expect(root.querySelector('object')).toBeNull();
    expect(root.querySelector('embed')).toBeNull();
    expect(root.querySelector('applet')).toBeNull();
    expect(root.querySelector('base')).toBeNull();
    expect(root.querySelector('meta')).toBeNull();
    expect(root.querySelector('noscript')).toBeNull();

    const card = root.querySelector('.pedigree-card') as HTMLElement;
    expect(card.hasAttribute('onclick')).toBe(false);
    const links = Array.from(root.querySelectorAll('a'));
    expect(links).toHaveLength(4);
    expect(links.filter((a) => a.hasAttribute('href')).map((a) => a.getAttribute('href'))).toEqual([
      'https://example.org/care',
    ]);
    const img = root.querySelector('img') as HTMLImageElement;
    expect(img.getAttribute('src')).toContain('data:image/png;base64,iVBORw0KGgo=');
    expect(img.hasAttribute('onerror')).toBe(false);
    expect(root.textContent).toContain('Buck #42');
    expect(root.textContent).toContain('Care');
    expect(root.innerHTML).not.toMatch(/<script/i);
    expect(root.innerHTML).not.toMatch(/javascript:/i);
    expect(document.title).toBe('Pedigree');
  });
});

describe('desktop print window lifetime', () => {
  it('closes the print window only after the afterprint event, not after a fixed delay', () => {
    const win = loadPrintPage();
    const invoke = vi.fn(async () => undefined);
    win.__TAURI_INTERNALS__ = { invoke };
    const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);

    win.__pedigreePrint?.({
      html: '<h1>Pedigree</h1>',
      title: 'Pedigree',
      label: 'print-123-1',
      pageSize: 'A4 landscape',
    });
    vi.advanceTimersByTime(200);

    expect(print).toHaveBeenCalledTimes(1);
    expect(document.getElementById('print-page-size')?.textContent).toContain('A4 landscape');

    vi.advanceTimersByTime(60_000);
    expect(invoke).not.toHaveBeenCalled();

    window.dispatchEvent(new Event('afterprint'));
    expect(invoke).toHaveBeenCalledTimes(1);
    expect(invoke).toHaveBeenCalledWith('plugin:window|close', { label: 'print-123-1' });
  });

  it('closes the print window at once when the print call throws', () => {
    const win = loadPrintPage();
    const invoke = vi.fn(async () => undefined);
    win.__TAURI_INTERNALS__ = { invoke };
    vi.spyOn(window, 'print').mockImplementation(() => {
      throw new Error('print blocked');
    });

    win.__pedigreePrint?.({
      html: '<h1>Pedigree</h1>',
      title: 'Pedigree',
      label: 'print-123-2',
    });
    vi.advanceTimersByTime(200);

    expect(invoke).toHaveBeenCalledTimes(1);
    expect(invoke).toHaveBeenCalledWith('plugin:window|close', { label: 'print-123-2' });

    window.dispatchEvent(new Event('afterprint'));
    vi.advanceTimersByTime(500);
    expect(invoke).toHaveBeenCalledTimes(1);
  });

  it('falls back to window.close() when plugin:window|close rejects (WIN-PRINT-CLOSE-1)', async () => {
    const win = loadPrintPage();
    const invoke = vi.fn(async () => {
      throw new Error('close denied');
    });
    win.__TAURI_INTERNALS__ = { invoke };
    const closeSpy = vi.spyOn(window, 'close').mockImplementation(() => undefined);
    vi.spyOn(window, 'print').mockImplementation(() => undefined);

    win.__pedigreePrint?.({
      html: '<h1>Pedigree</h1>',
      title: 'Pedigree',
      label: 'print-123-4',
    });
    vi.advanceTimersByTime(200);
    window.dispatchEvent(new Event('afterprint'));
    await Promise.resolve();
    await Promise.resolve();

    expect(invoke).toHaveBeenCalledWith('plugin:window|close', { label: 'print-123-4' });
    expect(closeSpy).toHaveBeenCalledTimes(1);
  });

  it('closes the print window once when afterprint fires during the print call', () => {
    const win = loadPrintPage();
    const invoke = vi.fn(async () => undefined);
    win.__TAURI_INTERNALS__ = { invoke };
    vi.spyOn(window, 'print').mockImplementation(() => {
      window.dispatchEvent(new Event('afterprint'));
    });

    win.__pedigreePrint?.({
      html: '<h1>Pedigree</h1>',
      title: 'Pedigree',
      label: 'print-123-3',
    });
    vi.advanceTimersByTime(200);
    window.dispatchEvent(new Event('afterprint'));
    vi.advanceTimersByTime(500);

    expect(invoke).toHaveBeenCalledTimes(1);
    expect(invoke).toHaveBeenCalledWith('plugin:window|close', { label: 'print-123-3' });
  });
});
