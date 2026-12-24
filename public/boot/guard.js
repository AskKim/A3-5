/*
 * SPDX-FileCopyrightText: 2024-2026 AskKim
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Runs before the app and decides what to do when it did not start — offer a
 * reload when an update is waiting, explain a crash instead of showing a blank page, and clear a
 * stale "starting" marker. Without it a failed boot looks like an empty white screen.
 * PART 2 — FOR AI / DEVELOPERS: Classic, synchronous preflight guard extracted from index.html so
 * the boot-locked file stays small. It is deliberately not a module and not deferred: it must
 * register its error handlers and inspect the boot markers before /src/main.tsx executes. CSP
 * allows it by 'self'; the two inline JSON-LD blocks keep the hash source present. Load order is
 * still the load order index.html had — do not move it above #root or add defer/async.
 */
(function () {
  var CRASH_TS_KEY = 'pedigree_boot_crash_ts';
  var PENDING_BOOT_KEY = 'pedigree_pending_boot_ts';
  var PREBOOT_RELOAD_KEY = 'pedigree_preboot_reload_ts';
  var CRASH_WINDOW_MS = 60000;
  var PREBOOT_RELOAD_COOLDOWN_MS = 15000;
  var MAX_CRASHES = 3;
  var bootStartedAt = Date.now();

  function parseTsList(raw) {
    if (!raw) return [];
    try {
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(function (ts) {
        return typeof ts === 'number' && isFinite(ts);
      });
    } catch (e) {
      return [];
    }
  }

  function filterRecentTs(list, now) {
    return list.filter(function (ts) {
      var age = now - ts;
      return age >= 0 && age <= CRASH_WINDOW_MS;
    });
  }

  function readSessionValue(key) {
    try {
      return window.sessionStorage ? window.sessionStorage.getItem(key) : null;
    } catch (e) {
      return null;
    }
  }

  function writeSessionValue(key, val) {
    try {
      if (!window.sessionStorage) return;
      if (val === null) {
        window.sessionStorage.removeItem(key);
      } else {
        window.sessionStorage.setItem(key, val);
      }
    } catch (e) {
      // Ignore private/restricted sessionStorage
    }
  }

  function purgeSwAndCachesPreservingDb(onDone) {
    var tasks = [];
    try {
      if ('serviceWorker' in navigator && navigator.serviceWorker.getRegistrations) {
        tasks.push(
          navigator.serviceWorker.getRegistrations().then(function (regs) {
            return Promise.all(
              regs.map(function (reg) {
                return reg.unregister();
              })
            );
          })
        );
      }
    } catch (e) {
      // Ignore SW error
    }
    try {
      if ('caches' in window && window.caches && window.caches.keys) {
        tasks.push(
          window.caches.keys().then(function (keys) {
            return Promise.all(
              keys.map(function (key) {
                return window.caches.delete(key);
              })
            );
          })
        );
      }
    } catch (e) {
      // Ignore CacheStorage error
    }
    if (typeof Promise === 'function' && Promise.all && tasks.length > 0) {
      Promise.all(tasks).then(onDone, onDone);
    } else if (onDone) {
      onDone();
    }
  }

  window.__PEDIGREE_RECORD_BOOT_CRASH__ = function () {
    var now = Date.now();
    if (now - bootStartedAt > CRASH_WINDOW_MS) return;
    var list = filterRecentTs(parseTsList(readSessionValue(CRASH_TS_KEY)), now);
    list.push(now);
    writeSessionValue(CRASH_TS_KEY, JSON.stringify(list));
  };

  function clearBootMarkers() {
    writeSessionValue(CRASH_TS_KEY, null);
    writeSessionValue(PENDING_BOOT_KEY, null);
    writeSessionValue(PREBOOT_RELOAD_KEY, null);
  }

  // crashLogger.ts installs its own mark-stable callback later; wrap assignments so the guard's
  // marker cleanup still runs and clean boots do not accumulate as false crash-loop counts.
  var markBootStable = clearBootMarkers;
  try {
    Object.defineProperty(window, '__PEDIGREE_MARK_BOOT_STABLE__', {
      configurable: true,
      get: function () {
        return markBootStable;
      },
      set: function (fn) {
        markBootStable = function () {
          clearBootMarkers();
          if (typeof fn === 'function') fn.call(window);
        };
      }
    });
  } catch (e) {
    window.__PEDIGREE_MARK_BOOT_STABLE__ = markBootStable;
  }

  function appendFooterPart(parent, part) {
    if (typeof part === 'string') {
      parent.appendChild(document.createTextNode(part));
      return;
    }
    var el = document.createElement(part.tag);
    if (part.tag === 'a' && part.href) el.setAttribute('href', part.href);
    el.textContent = part.text;
    parent.appendChild(el);
  }

  function renderNoticeCard(opts) {
    window.__PEDIGREE_PREFLIGHT_BLOCKED__ = true;
    var rootEl = document.getElementById('root');
    if (rootEl) {
      rootEl.style.display = 'none';
    }
    var guardEl = document.getElementById('pedigree-preflight-guard');
    if (!guardEl) return;
    guardEl.style.display = 'block';

    while (guardEl.firstChild) guardEl.removeChild(guardEl.firstChild);

    var wrap = document.createElement('div');
    wrap.className = 'pedigree-preflight-wrap';
    wrap.setAttribute('role', 'alert');
    var card = document.createElement('div');
    card.className = 'pedigree-preflight-card';

    var badge = document.createElement('div');
    badge.className = 'pedigree-preflight-badge';
    badge.textContent = String(opts.badge);
    card.appendChild(badge);

    var title = document.createElement('h1');
    title.className = 'pedigree-preflight-title';
    title.textContent = String(opts.title);
    card.appendChild(title);

    var intro = document.createElement('p');
    intro.className = 'pedigree-preflight-text';
    intro.textContent = String(opts.intro);
    card.appendChild(intro);

    if (opts.bullets && opts.bullets.length > 0) {
      var list = document.createElement('ul');
      list.className = 'pedigree-preflight-list';
      opts.bullets.forEach(function (bullet) {
        var item = document.createElement('li');
        item.textContent = String(bullet);
        list.appendChild(item);
      });
      card.appendChild(list);
    }

    var footer = document.createElement('p');
    footer.className = 'pedigree-preflight-text';
    (Array.isArray(opts.footer) ? opts.footer : [String(opts.footer || '')]).forEach(function (part) {
      appendFooterPart(footer, part);
    });
    card.appendChild(footer);

    var actionBtn = document.createElement('button');
    actionBtn.type = 'button';
    actionBtn.className = 'pedigree-preflight-btn';
    actionBtn.id = 'pedigree-preflight-action-btn';
    actionBtn.textContent = String(opts.buttonLabel);
    actionBtn.onclick = opts.onAction;
    card.appendChild(actionBtn);

    wrap.appendChild(card);
    guardEl.appendChild(wrap);
  }

  var searchStr = window.location && window.location.search ? String(window.location.search) : '';
  var isEmergencyReset = /(?:^|[?&])emergency_reset=true(?:&|$)/i.test(searchStr);

  if (isEmergencyReset) {
    writeSessionValue(CRASH_TS_KEY, null);
    writeSessionValue(PENDING_BOOT_KEY, null);
    purgeSwAndCachesPreservingDb(function () {
      try {
        if (window.history && window.history.replaceState) {
          var cleanSearch = searchStr
            .replace(/([?&])emergency_reset=true(&|$)/i, function (_m, p1, p2) {
              return p2 ? p1 : '';
            })
            .replace(/[?&]$/, '');
          var cleanUrl =
            window.location.pathname + cleanSearch + (window.location.hash || '');
          window.history.replaceState(null, '', cleanUrl);
        }
      } catch (e) {
        // Ignore history rewrite error
      }
    });
    renderNoticeCard({
      badge: 'Emergency Cache Reset',
      title: 'Offline App Cache & Service Workers Cleared',
      intro:
        'The Free Pedigree Project detected ?emergency_reset=true and unregistered cached app workers so fresh scripts can load.',
      bullets: [
        'Your IndexedDB / SQLite herd records and animal photos were NOT deleted.',
        'If an incomplete cached update was looping, launching fresh below will restore clean startup.'
      ],
      footer: [
        { tag: 'strong', text: 'Ready when you are:' },
        ' Click below to launch The Free Pedigree Project with clean browser caches.'
      ],
      buttonLabel: 'Launch Fresh App',
      onAction: function () {
        window.location.href = window.location.pathname + (window.location.hash || '');
      }
    });
    window.__PEDIGREE_PREFLIGHT__ = {
      passed: false,
      wasmSupported: false,
      blockedReasons: ['Emergency cache reset requested via ?emergency_reset=true']
    };
    return;
  }

  var recentCrashes = filterRecentTs(parseTsList(readSessionValue(CRASH_TS_KEY)), bootStartedAt);
  var pendingBootRaw = readSessionValue(PENDING_BOOT_KEY);
  if (pendingBootRaw) {
    var pendingTs = Number(pendingBootRaw);
    if (isFinite(pendingTs) && bootStartedAt - pendingTs >= 0 && bootStartedAt - pendingTs <= CRASH_WINDOW_MS) {
      recentCrashes.push(pendingTs);
      writeSessionValue(CRASH_TS_KEY, JSON.stringify(recentCrashes));
    }
  }

  if (recentCrashes.length >= MAX_CRASHES) {
    writeSessionValue(CRASH_TS_KEY, null);
    writeSessionValue(PENDING_BOOT_KEY, null);
    purgeSwAndCachesPreservingDb();
    var isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
    renderNoticeCard({
      badge: 'Startup Recovery Guard',
      title: 'Crash-Loop Protection Activated',
      intro:
        'The Free Pedigree Project detected 3 interrupted startups within 60 seconds and cleared cached Service Worker scripts automatically to break any reload loop.',
      bullets: [
        'Your offline IndexedDB herd records and photos remain safely intact.',
        'Cached offline bundles were purged so the app can fetch clean files.'
      ],
      footer: isOffline
        ? 'You are offline. Clean files need the network. Reconnect, then press Reload Clean App.'
        : [
            { tag: 'strong', text: 'Next step:' },
            ' Reload now, or open ',
            { tag: 'strong', text: '?emergency_reset=true' },
            ' anytime you need a clean cache reset.'
          ],
      buttonLabel: 'Reload Clean App',
      onAction: function () {
        window.location.reload();
      }
    });
    window.__PEDIGREE_PREFLIGHT__ = {
      passed: false,
      wasmSupported: false,
      blockedReasons: ['Startup crash-loop circuit breaker tripped (3 crashes in 60s)']
    };
    return;
  }

  var missingCritical = [];
  var wasmSupported = false;

  try {
    if (typeof Promise !== 'function') {
      missingCritical.push('Standard JavaScript Promises (ES2018)');
    }
  } catch (e) {
    missingCritical.push('Standard JavaScript Promises (ES2018)');
  }

  try {
    if (typeof fetch !== 'function') {
      missingCritical.push('Standard Web Fetch API');
    }
  } catch (e) {
    missingCritical.push('Standard Web Fetch API');
  }

  try {
    if (
      typeof Map !== 'function' ||
      typeof Set !== 'function' ||
      typeof Array.prototype.find !== 'function' ||
      typeof Object.assign !== 'function' ||
      typeof TextEncoder !== 'function'
    ) {
      missingCritical.push('ES2018 standard JavaScript collections & text encoding');
    }
  } catch (e) {
    missingCritical.push('ES2018 standard JavaScript features');
  }

  try {
    var testScript = document.createElement('script');
    if (!('noModule' in testScript)) {
      missingCritical.push('ES Module script support');
    }
  } catch (e) {
    missingCritical.push('ES Module script support');
  }

  var indexedDbAvailable = false;
  try {
    indexedDbAvailable = Boolean(
      typeof window !== 'undefined' && 'indexedDB' in window && window.indexedDB
    );
  } catch (e) {
    indexedDbAvailable = false;
  }

  try {
    wasmSupported =
      typeof WebAssembly === 'object' &&
      WebAssembly !== null &&
      typeof WebAssembly.instantiate === 'function';
  } catch (e) {
    wasmSupported = false;
  }

  function renderBlockedNotice(reasons, isWatchdogFallback) {
    var heading = isWatchdogFallback
      ? 'This Browser Could Not Finish Loading The Free Pedigree Project'
      : 'Older or Restricted Browser Detected';
    var intro = isWatchdogFallback
      ? 'Your browser appears to be an older version or interrupted loading before the app could start safely.'
      : 'To protect your herd records from silent data loss, The Free Pedigree Project requires ES2018 browser features that are unavailable right now:';
    renderNoticeCard({
      badge: 'Browser Compatibility Check',
      title: heading,
      intro: intro,
      bullets: reasons,
      footer: [
        { tag: 'strong', text: 'How to fix this:' },
        ' Use ',
        { tag: 'strong', text: 'Chrome 68+' },
        ', ',
        { tag: 'strong', text: 'Safari 12+' },
        ', ',
        { tag: 'strong', text: 'Firefox 63+' },
        ', or ',
        { tag: 'strong', text: 'Edge 79+' },
        ' (2018+ browsers). If you are already on a supported browser, trigger ',
        { tag: 'a', href: '?emergency_reset=true', text: '?emergency_reset=true' },
        ' to clear stale caches.'
      ],
      buttonLabel: 'Try Reloading Page',
      onAction: function () {
        window.location.reload();
      }
    });
  }

  window.__PEDIGREE_PREFLIGHT__ = {
    passed: missingCritical.length === 0,
    wasmSupported: wasmSupported,
    indexedDbAvailable: indexedDbAvailable,
    blockedReasons: missingCritical
  };

  if (missingCritical.length > 0) {
    renderBlockedNotice(missingCritical, false);
    return;
  }

  writeSessionValue(PENDING_BOOT_KEY, String(bootStartedAt));
  window.__PEDIGREE_BOOT_OK__ = false;

  var preBootSyntaxHandled = false;
  function attemptOneShotPreBootReload() {
    try {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        return false;
      }
      var now = Date.now();
      var prevRaw = readSessionValue(PREBOOT_RELOAD_KEY);
      var prevTs = prevRaw ? Number(prevRaw) : 0;
      if (isFinite(prevTs) && prevTs > 0 && now - prevTs < PREBOOT_RELOAD_COOLDOWN_MS) {
        return false;
      }
      writeSessionValue(PREBOOT_RELOAD_KEY, String(now));
      writeSessionValue(PENDING_BOOT_KEY, null);
      window.location.reload();
      return true;
    } catch (e) {
      return false;
    }
  }

  function handlePreBootTransientFetchFailure(detailMsg) {
    if (window.__PEDIGREE_BOOT_OK__ || preBootSyntaxHandled) return;
    if (attemptOneShotPreBootReload()) {
      preBootSyntaxHandled = true;
      return;
    }
    preBootSyntaxHandled = true;
    renderNoticeCard({
      badge: 'App Script Reload Needed',
      title: 'App Modules Could Not Finish Loading',
      intro:
        'A script module or updated asset could not finish downloading (often caused by a fresh update or momentary connection drop).',
      bullets: [
        detailMsg || 'One of the startup JavaScript modules failed to load cleanly.',
        'Your saved offline herd database and photos remain safely intact.'
      ],
      footer: [
        { tag: 'strong', text: 'Next step:' },
        ' Reload now, or open ',
        { tag: 'a', href: '?emergency_reset=true', text: '?emergency_reset=true' },
        ' to clear stale browser caches.'
      ],
      buttonLabel: 'Reload App',
      onAction: function () {
        writeSessionValue(PENDING_BOOT_KEY, null);
        window.location.reload();
      }
    });
  }

  window.addEventListener('error', function (ev) {
    if (window.__PEDIGREE_BOOT_OK__ || preBootSyntaxHandled) return;
    var targetEl = ev && ev.target;
    if (targetEl && targetEl.tagName === 'SCRIPT') {
      var scriptSrc = targetEl.getAttribute ? targetEl.getAttribute('src') : '';
      if (scriptSrc && /main\.tsx|\/src\/|\/assets\//i.test(scriptSrc)) {
        handlePreBootTransientFetchFailure('Failed to load startup module: ' + scriptSrc);
      }
      return;
    }
    var msg = ev && ev.message ? String(ev.message) : '';
    if (
      /failed to fetch dynamically imported module|importing a module script failed|error loading dynamically imported module|loading module from|outdated optimize dep|\b504\b/i.test(
        msg
      )
    ) {
      handlePreBootTransientFetchFailure(msg);
      return;
    }
    if (
      /\bsyntaxerror\b|unexpected token|cannot use import|import\.meta|does not provide an export/i.test(
        msg
      )
    ) {
      preBootSyntaxHandled = true;
      renderBlockedNotice(
        ['This browser could not parse modern app scripts (' + msg + ').'],
        true
      );
    }
  }, true);

  window.addEventListener('unhandledrejection', function (ev) {
    if (window.__PEDIGREE_BOOT_OK__ || preBootSyntaxHandled) return;
    var reason = ev && ev.reason;
    var msg =
      reason && reason.message
        ? String(reason.message)
        : reason
          ? String(reason)
          : '';
    if (
      /failed to fetch dynamically imported module|importing a module script failed|error loading dynamically imported module|loading chunk|outdated optimize dep|\b504\b/i.test(
        msg
      )
    ) {
      if (typeof ev.preventDefault === 'function') {
        ev.preventDefault();
      }
      handlePreBootTransientFetchFailure(msg);
    }
  });

  window.setTimeout(function () {
    if (!window.__PEDIGREE_BOOT_OK__ && !window.__PEDIGREE_PREFLIGHT_BLOCKED__) {
      handlePreBootTransientFetchFailure(
        'Modern ES module startup did not finish within 30 seconds on this browser or connection.'
      );
    }
  }, 30000);

  // The static introduction is the crawlable first paint, and it is also the only thing on screen
  // while the app boots, so it must outlive the `load` event: `load` fires when the scripts have
  // arrived, which is usually before React has committed anything, and removing the block there
  // left a blank page for the rest of the boot. It stays until the app's own content appears in
  // #root — React replaces the children on its first commit, and this observer removes the block
  // only once something else is there, so the reverse order (React appending beside it) cannot
  // leave both on screen. A guard notice hides #root outright, so a failed boot shows its card
  // rather than this panel. No MutationObserver means the block stays until React clears it.
  //
  // React's first commit empties the container even when it renders nothing for that commit (a
  // suspending tree, a component returning null, an empty fragment), which deletes the panel and
  // would bring the blank page right back. So the panel is restored while #root is empty, and only
  // a non-panel child ends the wait: the page is never blank between commits.
  (function keepIntroUntilAppPaints() {
    var root = document.getElementById('root');
    if (!root || typeof MutationObserver !== 'function') return;
    var block = root.querySelector('.pedigree-static-intro');
    if (!block) return;
    var observer = new MutationObserver(function () {
      var appPainted = false;
      for (var i = 0; i < root.children.length; i += 1) {
        if (root.children[i] !== block) {
          appPainted = true;
          break;
        }
      }
      if (appPainted) {
        if (block.parentNode) block.parentNode.removeChild(block);
        observer.disconnect();
        return;
      }
      if (!block.parentNode) {
        root.appendChild(block);
      }
    });
    observer.observe(root, { childList: true });
  })();
})();

(function(){var s="%OFF_SCREEN_NAMES%",o=s.charAt(0)==="["?JSON.parse(s):[],r=new URLSearchParams(location.search).get("route");r&&o.indexOf(r)>-1&&location.replace(location.pathname.replace(/[^/]*$/,"")+r+"/")})();
