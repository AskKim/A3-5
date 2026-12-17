/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Windows shell Phase 1 defect guards (`src/domain/__tests__/windowsShellPhase1.test.ts`).
 *
 * PART 1 — FOR HUMANS: Pins the adapter mappings and the shell file contracts for the Windows
 * shell rows that need no Windows machine (print window, Save cancel, file names, CSP and version).
 *
 * PART 2 — FOR AI / DEVELOPERS: The adapter tests run the real `desktopBridgeAdapter`; the
 * shell-file tests read `desktop-wrapper/src-tauri/` and `public/desktop-print.*` on the repository
 * tree so a regression in the static print page, capabilities, CSP or version wiring fails here.
 * Rust behaviour itself is pinned by `desktop-wrapper/src-tauri/src/shell_naming.rs` unit tests.
 */

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  createDesktopBridgeDelegates,
  type DesktopHostLike,
} from '../../engine/bridge/desktopBridgeAdapter';

const ROOT = process.cwd();

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function makeTauriHost(
  handler: (cmd: string, args?: Record<string, unknown>) => Promise<unknown>
): DesktopHostLike {
  const invoke = async <T = unknown>(cmd: string, args?: Record<string, unknown>): Promise<T> =>
    (await handler(cmd, args)) as T;
  return { __TAURI_INTERNALS__: { invoke } };
}

function printCommandSource(): string {
  const source = readRepoFile('desktop-wrapper/src-tauri/src/lib.rs');
  const start = source.indexOf('async fn bridge_print_document');
  const end = source.indexOf('/// Native storage bridge', start);
  expect(start).toBeGreaterThan(-1);
  expect(end).toBeGreaterThan(start);
  return source.slice(start, end);
}

describe('WIN-PRINT-BOOTS-APP-1 print window', () => {
  it('WIN-PRINT-BOOTS-APP-1 adapter maps the opened print result to true', async () => {
    const invoke = vi.fn(async (cmd: string, _args?: Record<string, unknown>) =>
      cmd === 'bridge_print_document'
        ? { ok: true, status: 'opened', label: 'print-1700000000000-1' }
        : true
    );
    const host = makeTauriHost((cmd, args) => invoke(cmd, args));
    const delegates = createDesktopBridgeDelegates(host);
    expect(
      await delegates!.printDocument!({
        title: 'Pedigree',
        htmlContent: '<p>Pedigree</p>',
        orientation: 'portrait',
      })
    ).toBe(true);
    expect(invoke).toHaveBeenCalledWith(
      'bridge_print_document',
      expect.objectContaining({ title: 'Pedigree', htmlContent: '<p>Pedigree</p>' })
    );
  });

  it('WIN-PRINT-BOOTS-APP-1 adapter maps a failed print result to false', async () => {
    const host = makeTauriHost(async () => ({
      ok: false,
      status: 'failed',
      error: 'could not create print window',
    }));
    const delegates = createDesktopBridgeDelegates(host);
    expect(await delegates!.printDocument!({ htmlContent: '<p>Pedigree</p>' })).toBe(false);
  });

  it('WIN-PRINT-BOOTS-APP-1 print window loads the static print page, not index.html', () => {
    const source = printCommandSource();
    expect(readRepoFile('desktop-wrapper/src-tauri/src/lib.rs')).toContain(
      'const PRINT_WINDOW_PAGE: &str = "desktop-print.html";'
    );
    expect(source).toContain('WebviewUrl::App(PRINT_WINDOW_PAGE.into())');
    expect(source).not.toContain('index.html');
    expect(source).toContain('"status": "opened"');
    expect(source).toContain('"status": "failed"');
  });

  it('WIN-PRINT-BOOTS-APP-1 print page never starts the app and closes its window', () => {
    const html = readRepoFile('public/desktop-print.html');
    const script = readRepoFile('public/desktop-print.js');
    expect(html).toContain('src="desktop-print.js"');
    expect(html).not.toContain('index.html');
    expect(html).not.toContain('/src/');
    expect(script).toContain('window.__pedigreePrint');
    expect(script).toContain('window.print()');
    expect(script).toContain("'plugin:window|close'");
    expect(script).not.toMatch(/import\s|registerSW|__TAURI__\b/);
  });

  it('WIN-PRINT-BOOTS-APP-1 print window labels are unique and skipped by window-state', () => {
    const lib = readRepoFile('desktop-wrapper/src-tauri/src/lib.rs');
    const naming = readRepoFile('desktop-wrapper/src-tauri/src/shell_naming.rs');
    expect(naming).toContain('format!("print-{now_millis}-{sequence}")');
    expect(lib).toContain('next_print_window_label(now_millis)');
    expect(lib).toContain('with_filter(|label| !shell_naming::is_print_window_label(label))');

    const mainCapability = JSON.parse(
      readRepoFile('desktop-wrapper/src-tauri/capabilities/default.json')
    ) as { windows: string[]; permissions: string[] };
    expect(mainCapability.windows).toEqual(['main']);
    const printCapability = JSON.parse(
      readRepoFile('desktop-wrapper/src-tauri/capabilities/print.json')
    ) as { windows: string[]; permissions: string[] };
    expect(printCapability.windows).toEqual(['print-*']);
    expect(printCapability.permissions).toEqual(['core:window:allow-close']);
  });

  it('WIN-PRINT-BOOTS-APP-1 bridge contract names the print result shape', () => {
    const contract = readRepoFile('desktop-wrapper/BRIDGE_CONTRACT.md');
    expect(contract).toContain('desktop-print.html');
    expect(contract).toContain('"status": "opened"');
    expect(contract).toContain('print-<millis>-<sequence>');
  });
});
