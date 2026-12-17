# Windows shell Phase 1 defect rows — state page

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

Four Phase 1 defect rows of the Windows shell work order were fixed that need no Windows machine:
the print window no longer starts the app a second time, cancelling the Save dialog is a quiet
no-op, file names and storage keys are checked for Windows rules, and the shell has a real
security policy and one version source. Nothing was opened on Windows. The Rust shell was not
built here (no Tauri crates or WebView2), so the Windows measurements are still open and are
written in the work order and the state pages.

## PART 2 — FOR AI / DEVELOPERS

- Chat: `freebuff/6c6a615deddaddb0885e9297` (branch `freebuff/6c6a615deddaddb0885e9297`)
- Plan: `docs/plans/workorder-windows-installer.yaml` — Phase 1 only; Phase 2 and Phase 3 not started.
- Defect id: `WIN-PRINT-BOOTS-APP-1`

### Row 1 — WIN-PRINT-BOOTS-APP-1: the print window boots the whole app

**Done (code + tests):**

- `bridge_print_document` in `desktop-wrapper/src-tauri/src/lib.rs` now loads the static page
  `WebviewUrl::App("desktop-print.html")` from `dist/` (source `public/desktop-print.html`), never
  `index.html`, so the print webview does not start the PWA or open its storage.
- The static page (`public/desktop-print.html` + `public/desktop-print.js`) shows the document at
  A4 portrait or landscape, calls `window.print()`, and closes its own window after the print
  dialog closes through `plugin:window|close` (new capability `capabilities/print.json`, window
  `print-*`, permission `core:window:allow-close`). The main window keeps `core:default` and
  `notification:default` in `capabilities/default.json`.
- Honest result: `bridge_print_document` returns `{ ok: true, status: "opened", label }` when the
  window opens and `{ ok: false, status: "failed", error }` when the window cannot be created.
  `status: "opened"` does not claim the keeper pressed Print. Named in `BRIDGE_CONTRACT.md` §2.
- Adapter: `desktopBridgeAdapter.ts` `printDocument` now reads `ok` from the object result (it
  used to do `Boolean(object)`, which is always true) and keeps the older boolean shape.
- Print window label collision: label is now `print-<millis>-<sequence>` with a monotonic counter
  (`shell_naming::next_print_window_label`), so two prints in the same millisecond do not close
  each other. Window-state plugin: read the plugin v2 source; it tracks, restores and saves every
  window unless filtered or denylisted, so `print-*` labels were being recorded. Added
  `.with_filter(|label| !shell_naming::is_print_window_label(label))`.

**Tests:**

- `src/domain/__tests__/windowsShellPhase1.test.ts`: adapter maps the opened result to true and
  the failed result to false; `lib.rs` uses `PRINT_WINDOW_PAGE` and never `index.html`; the static
  page never imports app code and closes through `plugin:window|close`; window-state filter and
  capabilities are pinned; contract names the result shape.
- Rust unit tests in `desktop-wrapper/src-tauri/src/shell_naming.rs` for label uniqueness and the
  `print-` skip rule; run with a host `rustc --test` (see verification below).

**Proved here vs not proved:**

- Proved on Linux: adapter mapping via Vitest; label generator and skip predicate via
  `rustc --test`; shell file contracts via Vitest source reads.
- Not proved: the Tauri crate was not compiled here (no Tauri crates/WebView2) and no Windows
  run opened a print window. The real A4 print preview, the window closing after the dialog, and
  the window-state file contents remain for the Windows run row.

- Defect id: `WIN-SAVE-CANCEL-1`

### Row 2 — WIN-SAVE-CANCEL-1: Save dialog cancel reads as a failed save

**Done (code + tests):**

- `bridge_export_binary` in `lib.rs` now returns shaped JSON: `{ ok: true, status: "saved" }`
  after a write, `{ ok: true, status: "canceled" }` when the keeper closes the Save dialog, and
  `{ ok: false, status: "failed", error }` for decode, byte-length, path or write failures. The
  old `{ ok: false, error: "Save dialog canceled" }` shape is gone.
- `desktopBridgeAdapter.ts` maps `status: "canceled"` to
  `{ ok: true, handledBy: "native-desktop", canceled: true }`, so callers treat cancel as a quiet
  no-op and show no failed-save error. `PlatformExportResult` gains the optional `canceled` field.
  A failed result maps to `{ ok: false, handledBy: "error", error }`.
- `BRIDGE_CONTRACT.md` §2 names the `bridge_export_binary` result shape and the cancel mapping.

**Tests:** `src/domain/__tests__/windowsShellPhase1.test.ts` — adapter mapping for canceled,
real error and saved results, plus a source guard that the shell no longer returns a failed cancel.

**Proved here vs not proved:** proved on Linux by Vitest and `tsc --noEmit`; not proved on Windows
(no Tauri/WebView2 build here, no real Save dialog run).
