// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Pins what the static Windows print page does with a print request: it
 * sanitises the document before showing it and keeps its window open until printing has finished.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Loads `public/desktop-print.js` into jsdom and drives `window.__pedigreePrint` with a spy print
 * dialog, a spy window close and fake timers. Guards `WINDOWS-PRINT-STAGE-CLEANUP-1`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const SCRIPT_PATH = path.join(process.cwd(), 'public', 'desktop-print.js');

interface PrintPageWindow extends Window {
  __pedigreePrint?: (payload: Record<string, unknown>) => void;
  __TAURI_INTERNALS__?: { invoke: (command: string, args: Record<string, unknown>) => Promise<unknown> };
}

function loadPrintScript(): void {
  const source = fs.readFileSync(SCRIPT_PATH, 'utf8');
  new Function('window', 'document', source)(window, document);
}

describe('desktop-print.js print page', () => {
  let invoke: ReturnType<typeof vi.fn>;
  let printSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.useFakeTimers();
    document.body.innerHTML =
      '<main id="print-root"></main><style id="print-page-size"></style>';
    invoke = vi.fn(async () => undefined);
    Object.defineProperty(window, '__TAURI_INTERNALS__', {
      value: { invoke },
      configurable: true,
      writable: true,
    });
    printSpy = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    vi.spyOn(window, 'focus').mockImplementation(() => undefined);
    vi.spyOn(window, 'close').mockImplementation(() => undefined);
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      callback(0);
      return 1;
    });
    loadPrintScript();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    delete (window as unknown as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__;
    delete (window as unknown as { __pedigreePrint?: unknown }).__pedigreePrint;
    document.body.innerHTML = '';
    document.head.innerHTML = '';
  });

  it('sanitises the document before putting it in the print root', () => {
    (window as PrintPageWindow).__pedigreePrint!({
      title: 'Willow Docs',
      label: 'print-1',
      html: [
        '<style>h1 { color: #234; }</style>',
        '<script>window.evil = 1;</script>',
        '<iframe src="https://example.test"></iframe>',
        '<base href="https://example.test/">',
        '<meta http-equiv="refresh" content="0" />',
        '<div onclick="window.evil = 2" id="ok"><a href="javascript:alert(1)">open</a></div>',
        '<div><scr<script>alert(2)</script>ipt>nested</div>',
      ].join(''),
      pageSize: 'A4 portrait',
    });

    const root = document.getElementById('print-root') as HTMLElement;
    expect(root.querySelector('script')).toBeNull();
    expect(root.querySelector('iframe')).toBeNull();
    expect(root.querySelector('base')).toBeNull();
    expect(root.querySelector('meta')).toBeNull();
    expect(root.innerHTML).not.toContain('window.evil');
    expect(root.innerHTML).not.toContain('javascript:');
    expect(root.innerHTML).not.toContain('<scr<script>');
    expect(root.querySelector('#ok')?.hasAttribute('onclick')).toBe(false);
    expect(root.textContent).toContain('open');
  });

  it('closes the print window only after afterprint, not right after window.print returns', () => {
    (window as PrintPageWindow).__pedigreePrint!({
      title: 'Willow Docs',
      label: 'print-42',
      html: '<p>Willow</p>',
      pageSize: 'A4 landscape',
    });

    vi.advanceTimersByTime(400);
    expect(printSpy).toHaveBeenCalledTimes(1);
    expect(invoke).not.toHaveBeenCalled();
    expect(window.close).not.toHaveBeenCalled();

    window.dispatchEvent(new Event('afterprint'));
    vi.advanceTimersByTime(400);

    expect(invoke).toHaveBeenCalledWith('plugin:window|close', { label: 'print-42' });
  });
});
