// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Pins the launch sandbox chooser: rename uses an inline text box, never the
 * browser prompt dialog that WebView2 may hide.
 * PART 2 — FOR AI / DEVELOPERS: Loads `public/desktop-sandbox-chooser.html` markup and
 * `public/desktop-sandbox-chooser.js` into jsdom with a fake Tauri invoke and drives Rename -> Save.
 */

import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const HTML_PATH = path.join(process.cwd(), 'public', 'desktop-sandbox-chooser.html');
const SCRIPT_PATH = path.join(process.cwd(), 'public', 'desktop-sandbox-chooser.js');

const state = {
  ok: true,
  isPortable: true,
  isAdminTest: false,
  productName: 'The Free Pedigree Project',
  recordsFolderLabel: 'Beside the app (portable)',
  activeId: 'default',
  askOnLaunch: false,
  sandboxes: [
    { id: 'default', name: 'Default', createdAt: '100' },
    { id: 'kim', name: 'Kim', createdAt: '200' },
  ],
};

function loadChooser(invoke: (cmd: string, args?: Record<string, unknown>) => Promise<unknown>) {
  const html = fs.readFileSync(HTML_PATH, 'utf8');
  const parsed = new DOMParser().parseFromString(html, 'text/html');
  document.body.innerHTML = parsed.body.innerHTML;
  script = document.createElement('script');
  (window as unknown as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__ = { invoke };
  const source = fs.readFileSync(SCRIPT_PATH, 'utf8');
  new Function(source)();
  return script;
}

let script: HTMLScriptElement | null = null;

beforeEach(() => {
  vi.restoreAllMocks();
});

afterEach(() => {
  document.body.innerHTML = '';
  delete (window as unknown as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__;
  script = null;
});

describe('desktop sandbox chooser', () => {
  it('renames a sandbox with an inline input instead of window.prompt (WIN-CHOOSER-RENAME-1)', async () => {
    const promptSpy = vi.spyOn(window, 'prompt').mockImplementation(() => null);
    const invoke = vi.fn(async (cmd: string, args?: Record<string, unknown>) => {
      if (cmd === 'bridge_sandbox_state') return state;
      if (cmd === 'bridge_sandbox_rename') {
        return {
          ...state,
          sandboxes: state.sandboxes.map((entry) =>
            entry.id === args?.id ? { ...entry, name: String(args?.name) } : entry
          ),
        };
      }
      return state;
    });

    loadChooser(invoke);

    await vi.waitFor(() => {
      expect(document.querySelectorAll('.row')).toHaveLength(2);
    });

    const kimRow = Array.from(document.querySelectorAll('.row')).find((row) =>
      row.textContent?.includes('Kim')
    ) as HTMLElement;
    const renameBtn = Array.from(kimRow.querySelectorAll('button')).find(
      (btn) => btn.textContent === 'Rename'
    ) as HTMLButtonElement;
    renameBtn.click();

    expect(promptSpy).not.toHaveBeenCalled();
    const editingRow = Array.from(document.querySelectorAll('.row')).find((row) =>
      row.querySelector('input[type="text"]')
    ) as HTMLElement;
    const input = editingRow.querySelector('input[type="text"]') as HTMLInputElement | null;
    expect(input).not.toBeNull();
    expect(input?.value).toBe('Kim');

    input!.value = 'Kimberly';
    input!.dispatchEvent(new Event('input', { bubbles: true }));
    const saveBtn = Array.from(editingRow.querySelectorAll('button')).find(
      (btn) => btn.textContent === 'Save'
    ) as HTMLButtonElement;
    saveBtn.click();

    await vi.waitFor(() => {
      expect(invoke).toHaveBeenCalledWith('bridge_sandbox_rename', {
        id: 'kim',
        name: 'Kimberly',
      });
    });
  });
});
