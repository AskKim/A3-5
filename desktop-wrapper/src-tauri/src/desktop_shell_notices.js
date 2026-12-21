/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shows one notice on launch when the last local backup failed.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Windows shell notices (`desktop-wrapper/src-tauri/src/desktop_shell_notices.js`). Embedded in
 * the main window initialization script so the app bundle does not grow. It calls
 * `bridge_take_shell_notices` once after the page loads and shows a dismissible banner when a
 * failed exit or scheduled local backup was recorded.
 */
(function () {
  'use strict';

  var root = typeof window !== 'undefined' ? window : null;
  if (!root) return;
  var doc = root.document;
  if (!doc) return;

  function invoke() {
    if (root.__TAURI_INTERNALS__ && typeof root.__TAURI_INTERNALS__.invoke === 'function') {
      return root.__TAURI_INTERNALS__.invoke.bind(root.__TAURI_INTERNALS__);
    }
    if (root.__TAURI__ && root.__TAURI__.core && typeof root.__TAURI__.core.invoke === 'function') {
      return root.__TAURI__.core.invoke.bind(root.__TAURI__.core);
    }
    return null;
  }

  function show(text) {
    if (!text || doc.getElementById('pedigree-desktop-backup-notice')) return;
    var box = doc.createElement('div');
    box.id = 'pedigree-desktop-backup-notice';
    box.setAttribute('role', 'alert');
    box.style.cssText =
      'position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:2147483647;' +
      'max-width:min(92vw,560px);padding:10px 14px;border-radius:12px;font:13px/1.4 sans-serif;' +
      'background:#7f1d1d;color:#fff;box-shadow:0 4px 16px rgba(0,0,0,.35);display:flex;gap:12px;align-items:start';
    var span = doc.createElement('span');
    span.textContent = text;
    var button = doc.createElement('button');
    button.type = 'button';
    button.textContent = 'Dismiss';
    button.style.cssText =
      'flex:0 0 auto;border:1px solid rgba(255,255,255,.6);border-radius:8px;' +
      'background:transparent;color:#fff;padding:2px 8px;cursor:pointer;font:inherit';
    button.onclick = function () {
      if (box.parentNode) box.parentNode.removeChild(box);
    };
    box.appendChild(span);
    box.appendChild(button);
    (doc.body || doc.documentElement).appendChild(box);
  }

  function take() {
    var call = invoke();
    if (!call) return;
    Promise.resolve()
      .then(function () {
        return call('bridge_take_shell_notices');
      })
      .then(function (result) {
        if (result && typeof result.backupError === 'string') show(result.backupError);
      })
      .catch(function () {});
  }

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', take);
  } else {
    take();
  }
})();
