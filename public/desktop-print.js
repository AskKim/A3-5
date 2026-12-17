/*
 * Static print page script for the Windows Tauri shell.
 * The shell calls window.__pedigreePrint(payload) after the page loads.
 * This page holds no app code, starts no app script, and touches no app storage.
 */
(function () {
  'use strict';

  var closing = false;

  function closeWindow(label) {
    if (closing) return;
    closing = true;
    // Give the print dialog a moment to settle after it closes.
    window.setTimeout(function () {
      try {
        if (
          window.__TAURI_INTERNALS__ &&
          typeof window.__TAURI_INTERNALS__.invoke === 'function' &&
          typeof label === 'string' &&
          label.length > 0
        ) {
          window.__TAURI_INTERNALS__.invoke('plugin:window|close', { label: label });
          return;
        }
      } catch (error) {
        // Fall through to window.close() below.
      }
      try {
        window.close();
      } catch (error) {
        // Closing is best effort from this page; the shell owns the window.
      }
    }, 150);
  }

  window.__pedigreePrint = function (payload) {
    var data = payload || {};
    var label = typeof data.label === 'string' ? data.label : '';
    var root = document.getElementById('print-root');
    var pageSize = document.getElementById('print-page-size');
    if (pageSize) {
      var size = data.pageSize === 'A4 landscape' ? 'A4 landscape' : 'A4 portrait';
      pageSize.textContent = '@page { size: ' + size + '; margin: 12mm; }';
    }
    if (typeof data.title === 'string' && data.title.length > 0) {
      document.title = data.title;
    }
    if (root) {
      root.innerHTML = typeof data.html === 'string' ? data.html : '';
    }
    var printAndClose = function () {
      try {
        window.focus();
      } catch (error) {
        // Focus is best effort.
      }
      window.addEventListener('afterprint', function () {
        closeWindow(label);
      }, { once: true });
      try {
        window.print();
      } finally {
        closeWindow(label);
      }
    };
    // Wait for the content and fonts to lay out before the print dialog opens.
    window.requestAnimationFrame(function () {
      window.setTimeout(printAndClose, 150);
    });
  };
})();
