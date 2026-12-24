/*
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Runs the static Windows print page: shows the document, opens the system
 * print dialog, and closes the print window when the dialog closes.
 * PART 2 — FOR AI / DEVELOPERS: The shell calls window.__pedigreePrint(payload) after the page
 * loads. This file holds no app code, starts no app script, and touches no app storage. It sanitises
 * the document with the same rules as `sanitizePrintStageHtml` in
 * `src/features/document-export/printStagePresenters.ts` plus the same DOM scrub as the web print
 * stage. It closes its window only after `afterprint` (or when `window.print()` throws), through
 * plugin:window|close (capability print, core:window:allow-close).
 */
(function () {
  'use strict';

  var PRINT_STAGE_MAX_SANITIZE_PASSES = 8;
  var FORBIDDEN_PAIRED_TAGS_RE =
    /<\s*(script|iframe|object|applet|noscript)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi;
  var FORBIDDEN_SINGLE_TAGS_RE =
    /<\s*\/?\s*(script|iframe|object|embed|applet|base|meta)\b[^>]*>/gi;
  var INLINE_HANDLER_RE =
    /\s+on[a-z0-9_-]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi;
  var DANGEROUS_NAVIGATION_ATTR_RE =
    /\s+(?:href|action|formaction|xlink:href)\s*=\s*(?:"\s*(?:javascript|vbscript|data)\s*:[^"]*"|'\s*(?:javascript|vbscript|data)\s*:[^']*'|(?:javascript|vbscript)\s*:[^\s>]+)/gi;
  var DANGEROUS_SRC_ATTR_RE =
    /\s+(?:src|srcset)\s*=\s*(?:"\s*(?:javascript|vbscript)\s*:[^"]*"|'\s*(?:javascript|vbscript)\s*:[^']*'|(?:javascript|vbscript)\s*:[^\s>]+)/gi;

  var closing = false;

  function stripPrintStageMarkup(html) {
    return html
      .replace(FORBIDDEN_PAIRED_TAGS_RE, '')
      .replace(FORBIDDEN_SINGLE_TAGS_RE, '')
      .replace(INLINE_HANDLER_RE, '')
      .replace(DANGEROUS_NAVIGATION_ATTR_RE, '')
      .replace(DANGEROUS_SRC_ATTR_RE, '');
  }

  function sanitizePrintHtml(rawHtml) {
    if (!rawHtml) return '';
    var cleaned = rawHtml;
    for (var pass = 0; pass < PRINT_STAGE_MAX_SANITIZE_PASSES; pass += 1) {
      var next = stripPrintStageMarkup(cleaned);
      if (next === cleaned) return next;
      cleaned = next;
    }
    return '';
  }

  function isUnsafePrintStageUrlAttribute(attributeName, rawValue) {
    var name = String(attributeName || '').trim().toLowerCase();
    var value = String(rawValue || '')
      .replace(/[\u0000-\u0020]+/g, '')
      .toLowerCase();
    if (!value) return false;
    if (value.indexOf('javascript:') === 0 || value.indexOf('vbscript:') === 0) return true;
    if (value.indexOf('data:') !== 0) return false;
    if (name === 'src' || name === 'srcset') return value.indexOf('data:image/') !== 0;
    return true;
  }

  function mountSanitizedHtml(root, rawHtml) {
    var template = document.createElement('template');
    template.innerHTML = sanitizePrintHtml(typeof rawHtml === 'string' ? rawHtml : '');
    var fragment = template.content;
    var blocked = fragment.querySelectorAll('script, iframe, object, embed, applet, base, meta');
    for (var i = 0; i < blocked.length; i += 1) {
      blocked[i].remove();
    }
    // The string stripper cannot see entity-encoded schemes, so the parsed DOM is scrubbed too and
    // both halves use one predicate: `data:` is refused wherever it navigates, kept for raster images.
    var elements = fragment.querySelectorAll('*');
    for (var j = 0; j < elements.length; j += 1) {
      var el = elements[j];
      var attrs = Array.prototype.slice.call(el.attributes);
      for (var k = 0; k < attrs.length; k += 1) {
        var attr = attrs[k];
        if (
          attr.name.toLowerCase().indexOf('on') === 0 ||
          isUnsafePrintStageUrlAttribute(attr.name, attr.value)
        ) {
          el.removeAttribute(attr.name);
        }
      }
    }
    while (root.firstChild) root.removeChild(root.firstChild);
    root.appendChild(fragment);
  }

  function fallbackCloseWindow() {
    try {
      window.close();
    } catch (error) {
      // Closing is best effort from this page; the shell owns the window.
    }
  }

  function closeWindow(label) {
    if (closing) return;
    closing = true;
    try {
      if (
        window.__TAURI_INTERNALS__ &&
        typeof window.__TAURI_INTERNALS__.invoke === 'function' &&
        typeof label === 'string' &&
        label.length > 0
      ) {
        var pending = window.__TAURI_INTERNALS__.invoke('plugin:window|close', { label: label });
        if (pending && typeof pending.then === 'function') {
          pending.then(function () {}, fallbackCloseWindow);
        }
        return;
      }
    } catch (error) {
      // Fall through to window.close() below.
    }
    fallbackCloseWindow();
  }

  // Exposed so tests can compare the exact string pass with the web print stage's sanitizer.
  window.__pedigreeSanitizePrintHtml = sanitizePrintHtml;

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
      mountSanitizedHtml(root, data.html);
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
      } catch (error) {
        // No dialog was opened, so nothing is left to wait for.
        closeWindow(label);
      }
    };
    // Wait for the content and fonts to lay out before the print dialog opens. The window itself
    // stays open until `afterprint` says the dialog has finished (or print() throws).
    window.requestAnimationFrame(function () {
      window.setTimeout(printAndClose, 150);
    });
  };
})();
