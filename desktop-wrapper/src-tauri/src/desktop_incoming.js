/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Passes files that Windows opened, dropped or queued to the Import / Export hub.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Windows shell incoming files (`desktop-wrapper/src-tauri/src/desktop_incoming.js`). Embedded in
 * the main window initialization script so the app bundle does not grow. It listens for
 * `app://open-file-ready`, calls `bridge_drain_open_files`, and parks envelopes until the lazy
 * incoming-file port exposes `__pedigreeTakePendingTauriFiles`.
 */
(function () {
  'use strict';

  var root = typeof window !== 'undefined' ? window : null;
  if (!root) return;
  var pending = [];
  var started = false;

  function invoke() {
    if (root.__TAURI_INTERNALS__ && typeof root.__TAURI_INTERNALS__.invoke === 'function') {
      return root.__TAURI_INTERNALS__.invoke.bind(root.__TAURI_INTERNALS__);
    }
    if (root.__TAURI__ && root.__TAURI__.core && typeof root.__TAURI__.core.invoke === 'function') {
      return root.__TAURI__.core.invoke.bind(root.__TAURI__.core);
    }
    return null;
  }

  function flush() {
    if (typeof root.__pedigreeOnTauriFileReady !== 'function' || pending.length === 0) return;
    var items = pending.splice(0);
    items.forEach(function (file) {
      root.__pedigreeOnTauriFileReady(file);
    });
  }

  function drain() {
    var call = invoke();
    if (!call) return;
    Promise.resolve()
      .then(function () {
        return call('bridge_drain_open_files');
      })
      .then(function (entries) {
        if (!Array.isArray(entries)) return;
        entries.forEach(function (entry) {
          if (entry && entry.ok === true && entry.file) pending.push(entry.file);
        });
        flush();
      })
      .catch(function () {});
  }

  root.__pedigreeTakePendingTauriFiles = function () {
    return pending.splice(0);
  };
  root.__pedigreeTauriIncomingReady = flush;

  if (started) return;
  started = true;
  var tauri = root.__TAURI__;
  if (tauri && tauri.event && typeof tauri.event.listen === 'function') {
    tauri.event.listen('app://open-file-ready', function () {
      drain();
    });
  }
  drain();
})();
