/*
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Runs the static Windows print page: shows the document, opens the system
 * print dialog, and closes the print window when the dialog closes.
 * PART 2 — FOR AI / DEVELOPERS: The shell calls window.__pedigreePrint(payload) after the page
 * loads. This file holds no app code, starts no app script, and touches no app storage. It sanitises
 * the document with the same rules as `sanitizePrintStageHtml` in `@askkim/offline-pwa-engine`
 * (`@features/document-export/printStagePresenters`) plus the same DOM scrub as the web print
 * stage. It closes its window only after `afterprint` (or when `window.print()` throws), through
 * plugin:window|close (capability print, core:window:allow-close).
 */
(function () {
  'use strict';

  var PRINT_STAGE_MAX_SANITIZE_PASSES = 8;
  var FORBIDDEN_PAIRED_TAGS_RE =
    /<\s*(script|iframe|object|applet|noscript|animate|set|annotation-xml)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi;
  var FORBIDDEN_SINGLE_TAGS_RE =
    /<\s*\/?\s*(script|iframe|object|embed|applet|base|meta|link|animate|set|annotation-xml)\b[^>]*>/gi;

  var NAMED_ENTITIES = {
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    apos: "'",
    nbsp: '\u00a0',
    Tab: '\t',
    NewLine: '\n',
    colon: ':',
    sol: '/',
    bsol: '\\',
    comma: ',',
    period: '.',
    semi: ';',
    lpar: '(',
    rpar: ')',
    equals: '=',
    quest: '?',
    commat: '@',
    grave: '`',
    vert: '|',
    excl: '!',
    num: '#',
    dollar: '$',
    percnt: '%',
    ast: '*',
    plus: '+',
    minus: '-',
    lowbar: '_',
    lcub: '{',
    rcub: '}',
    lsqb: '[',
    rsqb: ']',
    hat: '^',
    tilde: '~'
  };

  var URL_ATTRIBUTES = [
    'href',
    'action',
    'formaction',
    'xlink:href',
    'src',
    'poster',
    'background',
    'cite',
    'data',
    'dynsrc',
    'lowsrc'
  ];

  var closing = false;

  function decodePrintStageEntities(value) {
    return value.replace(
      /&(#(?:[xX][0-9a-fA-F]+|[0-9]+)|[A-Za-z][A-Za-z0-9]+);?/g,
      function (whole, body) {
        if (body.charAt(0) === '#') {
          var isHex = body.charAt(1) === 'x' || body.charAt(1) === 'X';
          var codePoint = parseInt(body.slice(isHex ? 2 : 1), isHex ? 16 : 10);
          if (
            !isFinite(codePoint) ||
            codePoint <= 0 ||
            codePoint > 0x10ffff ||
            (codePoint >= 0xd800 && codePoint <= 0xdfff)
          ) {
            return '\ufffd';
          }
          return String.fromCodePoint(codePoint);
        }
        if (whole.charAt(whole.length - 1) !== ';' && !/^(amp|lt|gt|quot|nbsp)$/i.test(body)) {
          return whole;
        }
        var named =
          NAMED_ENTITIES[body] !== undefined
            ? NAMED_ENTITIES[body]
            : NAMED_ENTITIES[body.toLowerCase()];
        return named !== undefined ? named : whole;
      }
    );
  }

  function isUnsafePrintStageUrlAttribute(attributeName, rawValue) {
    var name = String(attributeName || '').trim().toLowerCase();
    var value = decodePrintStageEntities(String(rawValue || ''))
      .replace(/[\u0000-\u0020\u00a0\ufeff]+/g, '')
      .toLowerCase();
    if (!value) return false;
    if (value.indexOf('javascript:') === 0 || value.indexOf('vbscript:') === 0) return true;
    if (value.indexOf('data:') !== 0) return false;
    if (name === 'src' || name === 'srcset' || name === 'poster' || name === 'background') {
      return value.indexOf('data:image/') !== 0;
    }
    return true;
  }

  function readPrintCssIdent(css, start) {
    var i = start;
    var value = '';
    while (i < css.length) {
      var ch = css.charAt(i);
      if (ch === '\\') {
        var hex = /^[0-9a-fA-F]{1,6}/.exec(css.slice(i + 1, i + 8));
        if (hex) {
          var codePoint = parseInt(hex[0], 16);
          value +=
            codePoint > 0 && codePoint <= 0x10ffff ? String.fromCodePoint(codePoint) : '\ufffd';
          i += 1 + hex[0].length;
          if (i < css.length && /[ \t\n\r\f]/.test(css.charAt(i))) i += 1;
        } else if (i + 1 < css.length) {
          value += css.charAt(i + 1);
          i += 2;
        } else {
          i += 1;
        }
        continue;
      }
      if (/[A-Za-z0-9_-]/.test(ch) || ch.charCodeAt(0) >= 0x80) {
        value += ch;
        i += 1;
        continue;
      }
      break;
    }
    return value ? { value: value.toLowerCase(), end: i } : null;
  }

  function skipPrintCssStringOrComment(css, start) {
    var ch = css.charAt(start);
    if (ch === '"' || ch === "'") {
      var i = start + 1;
      while (i < css.length) {
        if (css.charAt(i) === '\\') i += 2;
        else if (css.charAt(i) === ch) return i + 1;
        else i += 1;
      }
      return css.length;
    }
    if (ch === '/' && css.charAt(start + 1) === '*') {
      var close = css.indexOf('*/', start + 2);
      return close < 0 ? css.length : close + 2;
    }
    return -1;
  }

  function skipPrintCssParens(css, openIdx) {
    var depth = 0;
    var i = openIdx;
    while (i < css.length) {
      var skipped = skipPrintCssStringOrComment(css, i);
      if (skipped > i) {
        i = skipped;
        continue;
      }
      var ch = css.charAt(i);
      if (ch === '(') depth += 1;
      else if (ch === ')') {
        depth -= 1;
        if (depth === 0) return i + 1;
      }
      i += 1;
    }
    return css.length;
  }

  function isUnsafePrintCssUrlTarget(rawTarget) {
    var target = rawTarget
      .trim()
      .replace(/^['"]|['"]$/g, '')
      .replace(/[\u0000-\u0020]+/g, '')
      .toLowerCase();
    if (target.indexOf('javascript:') === 0 || target.indexOf('vbscript:') === 0) return true;
    return target.indexOf('data:') === 0 && target.indexOf('data:image/') !== 0;
  }

  function sanitizePrintStageCss(rawCss) {
    if (!rawCss) return '';
    var css = rawCss.replace(/<\/\s*style\b[^>]*>?/gi, '');
    var out = '';
    var i = 0;
    while (i < css.length) {
      var skipped = skipPrintCssStringOrComment(css, i);
      if (skipped > i) {
        out += css.slice(i, skipped);
        i = skipped;
        continue;
      }
      var ch = css.charAt(i);
      if (ch === '@') {
        var atIdent = readPrintCssIdent(css, i + 1);
        if (atIdent && atIdent.value === 'import') {
          var j = atIdent.end;
          var depth = 0;
          while (j < css.length) {
            var innerSkipped = skipPrintCssStringOrComment(css, j);
            if (innerSkipped > j) {
              j = innerSkipped;
              continue;
            }
            var inner = css.charAt(j);
            if (inner === '(') depth += 1;
            else if (inner === ')') depth = Math.max(0, depth - 1);
            else if (depth === 0 && inner === ';') {
              j += 1;
              break;
            } else if (depth === 0 && (inner === '{' || inner === '}')) {
              break;
            }
            j += 1;
          }
          i = j;
          continue;
        }
        out += ch;
        i += 1;
        continue;
      }
      if (/[A-Za-z_\\-]/.test(ch)) {
        var ident = readPrintCssIdent(css, i);
        if (ident && (ident.value === 'url' || ident.value === 'expression')) {
          var k = ident.end;
          while (k < css.length && /[ \t\n\r\f]/.test(css.charAt(k))) k += 1;
          if (css.charAt(k) === '(') {
            var blockEnd = skipPrintCssParens(css, k);
            if (ident.value === 'expression') {
              out += 'none';
            } else if (
              isUnsafePrintCssUrlTarget(css.slice(k + 1, Math.max(k + 1, blockEnd - 1)))
            ) {
              out += 'url("data:,")';
            } else {
              out += css.slice(i, blockEnd);
            }
            i = blockEnd;
            continue;
          }
        }
        if (ident) {
          out += css.slice(i, ident.end);
          i = ident.end;
          continue;
        }
      }
      out += ch;
      i += 1;
    }
    return out;
  }

  function isUnsafePrintStageStyleAttribute(rawValue) {
    var decoded = decodePrintStageEntities(rawValue);
    if (/(^|;)\s*(-moz-binding|behavior)\s*:/i.test(decoded)) return true;
    return sanitizePrintStageCss(decoded) !== decoded;
  }

  function printStageSrcsetUrls(rawValue) {
    var decoded = decodePrintStageEntities(rawValue);
    var urls = [];
    var i = 0;
    while (i < decoded.length) {
      while (i < decoded.length && /[\s,]/.test(decoded.charAt(i))) i += 1;
      if (i >= decoded.length) break;
      var start = i;
      while (i < decoded.length && !/\s/.test(decoded.charAt(i))) i += 1;
      var url = decoded.slice(start, i);
      if (url.charAt(url.length - 1) === ',' && !/^data:/i.test(url)) {
        url = url.slice(0, -1);
      }
      if (url) urls.push(url);
      while (i < decoded.length && decoded.charAt(i) !== ',') i += 1;
    }
    return urls;
  }

  function isUnsafePrintStageAttribute(name, rawValue) {
    var lower = name.toLowerCase();
    if (/^on[a-z0-9_-]+$/.test(lower)) return true;
    if (lower === 'ping') return true;
    if (rawValue === null) return false;
    if (lower === 'style') return isUnsafePrintStageStyleAttribute(rawValue);
    if (lower === 'srcset') {
      var urls = printStageSrcsetUrls(rawValue);
      for (var u = 0; u < urls.length; u += 1) {
        if (isUnsafePrintStageUrlAttribute('src', urls[u])) return true;
      }
      return false;
    }
    if (URL_ATTRIBUTES.indexOf(lower) !== -1) {
      return isUnsafePrintStageUrlAttribute(lower, rawValue);
    }
    return false;
  }

  function sanitizePrintStageTag(tagText) {
    var nameMatch = /^<\s*(\/?)\s*([A-Za-z][A-Za-z0-9:-]*)/.exec(tagText);
    if (!nameMatch) return tagText;
    var closingTag = nameMatch[1] === '/';
    var tagName = nameMatch[2];
    if (closingTag) return '</' + tagName + '>';
    var rest = tagText.slice(nameMatch[0].length, -1);
    var selfClosing = /\/\s*$/.test(rest);
    var out = '<' + tagName;
    var attrRe =
      /(\s+)([^\s"'`=<>\\/]+)(\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'`<>]+)))?/g;
    var match;
    while ((match = attrRe.exec(rest)) !== null) {
      var leading = match[1];
      var attrName = match[2];
      var assignment = match[3];
      var doubleQuoted = match[4];
      var singleQuoted = match[5];
      var unquoted = match[6];
      var rawValue =
        assignment === undefined
          ? null
          : doubleQuoted !== undefined
            ? doubleQuoted
            : singleQuoted !== undefined
              ? singleQuoted
              : unquoted !== undefined
                ? unquoted
                : '';
      if (isUnsafePrintStageAttribute(attrName, rawValue)) continue;
      out += leading + attrName + (assignment === undefined ? '' : assignment);
    }
    out += selfClosing ? ' />' : '>';
    return out;
  }

  function stripPrintStageMarkup(html) {
    var withoutForbidden = html
      .replace(FORBIDDEN_PAIRED_TAGS_RE, '')
      .replace(FORBIDDEN_SINGLE_TAGS_RE, '');
    var out = '';
    var i = 0;
    while (i < withoutForbidden.length) {
      var lt = withoutForbidden.indexOf('<', i);
      if (lt < 0) {
        out += withoutForbidden.slice(i);
        break;
      }
      var after = withoutForbidden.charAt(lt + 1);
      var afterSlash = withoutForbidden.charAt(lt + 2);
      var looksLikeTag =
        /[A-Za-z]/.test(after) || (after === '/' && /[A-Za-z]/.test(afterSlash));
      if (!looksLikeTag) {
        out += withoutForbidden.slice(i, lt + 1);
        i = lt + 1;
        continue;
      }
      var j = lt + 1;
      var quote = '';
      while (j < withoutForbidden.length) {
        var c = withoutForbidden.charAt(j);
        if (quote) {
          if (c === quote) quote = '';
        } else if (c === '"' || c === "'") {
          quote = c;
        } else if (c === '>') {
          break;
        }
        j += 1;
      }
      if (j >= withoutForbidden.length) {
        out += withoutForbidden.slice(i);
        break;
      }
      out += withoutForbidden.slice(i, lt);
      var tagText = withoutForbidden.slice(lt, j + 1);
      out += sanitizePrintStageTag(tagText);
      i = j + 1;
      var styleOpen = /^<\s*(style)\b/i.exec(tagText);
      if (styleOpen && !/\/\s*>$/.test(tagText)) {
        var closeRe = /<\/\s*style\s*>/gi;
        closeRe.lastIndex = i;
        var close = closeRe.exec(withoutForbidden);
        var cssEnd = close ? close.index : withoutForbidden.length;
        out += sanitizePrintStageCss(withoutForbidden.slice(i, cssEnd));
        if (close) {
          out += '</style>';
          i = close.index + close[0].length;
        } else {
          i = withoutForbidden.length;
        }
      }
    }
    return out;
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
    root.textContent = '';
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
