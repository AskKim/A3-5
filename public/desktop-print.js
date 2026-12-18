/*
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Runs the static Windows print page: shows the document, opens the system
 * print dialog, and closes the print window when the dialog closes.
 * PART 2 — FOR AI / DEVELOPERS: The shell calls window.__pedigreePrint(payload) after the page
 * loads. This file holds no app code, starts no app script, and touches no app storage. It closes
 * its window through plugin:window|close (capability print, core:window:allow-close).
 * The HTML is sanitised with the same rules as `sanitizePrintStageHtml` in
 * `src/features/document-export/printStagePresenters.ts` before it enters `#print-root`.
 */
(function () {
  'use strict';

  var closing = false;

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
  var MAX_SANITIZE_PASSES = 8;

  function stripPrintMarkupOnce(html) {
    return html
      .replace(FORBIDDEN_PAIRED_TAGS_RE, '')
      .replace(FORBIDDEN_SINGLE_TAGS_RE, '')
      .replace(INLINE_HANDLER_RE, '')
      .replace(DANGEROUS_NAVIGATION_ATTR_RE, '')
      .replace(DANGEROUS_SRC_ATTR_RE, '');
  }

  function sanitizePrintHtml(rawHtml) {
    if (!rawHtml) return '';
    var cleaned = String(rawHtml);
    for (var pass = 0; pass < MAX_SANITIZE_PASSES; pass += 1) {
      var next = stripPrintMarkupOnce(cleaned);
      if (next === cleaned) return next;
      cleaned = next;
    }
    return '';
  }

  function isUnsafeUrlAttribute(attributeName, rawValue) {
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

  function scrubPrintRoot(root) {
    var forbidden = root.querySelectorAll('script, iframe, object, embed, applet, base, meta');
    for (var i = 0; i < forbidden.length; i += 1) {
      if (forbidden[i].parentNode) forbidden[i].parentNode.removeChild(forbidden[i]);
    }
    var all = root.querySelectorAll('*');
    for (var j = 0; j < all.length; j += 1) {
      var el = all[j];
      for (var k = el.attributes.length - 1; k >= 0; k -= 1) {
        var attr = el.attributes[k];
        if (
          attr.name.toLowerCase().indexOf('on') === 0 ||
          isUnsafeUrlAttribute(attr.name, attr.value)
        ) {
          el.removeAttribute(attr.name);
        }
      }
    }
  }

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
      root.innerHTML = sanitizePrintHtml(typeof data.html === 'string' ? data.html : '');
      scrubPrintRoot(root);
    }
    var printAndClose = function () {
      try {
        window.focus();
      } catch (error) {
        // Focus is best effort.
      }
      var closed = false;
      var closeOnce = function () {
        if (closed) return;
        closed = true;
        closeWindow(label);
      };
      // Close only after WebView2 reports the print dialog finished; a blind timer can close a
      // window while a slow dialog is still open.
      window.addEventListener('afterprint', closeOnce, { once: true });
      try {
        window.print();
      } catch (error) {
        closeOnce();
      }
    };
    // Wait for the content and fonts to lay out before the print dialog opens.
    window.requestAnimationFrame(function () {
      window.setTimeout(printAndClose, 150);
    });
  };
})();
