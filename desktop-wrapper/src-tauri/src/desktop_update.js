/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Checks for a signed Windows app update on launch, shows one line when an
 * update is waiting, and installs only when the keeper presses Install and nothing is being saved,
 * imported, printed or edited in a dialog.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Windows shell update line (`desktop-wrapper/src-tauri/src/desktop_update.js`). The shell embeds
 * this plain script with `include_str!` in the main window's initialization script
 * (`desktop-wrapper/src-tauri/src/lib.rs`). It is not part of the Vite bundle on purpose: the
 * boot/precache ceilings have no room for a new chunk or precache entry. The shell owns the Tauri
 * updater plugin, the embedded minisign public key and the signature check; this script refuses
 * any answer that is not marked signed and carries a version.
 *
 * Idle signals: Web Locks `pedigree_db_write_v1` (save or migration in flight; fail-closed when the
 * Locks API is unavailable), an open `[role="dialog"]`, the importer's
 * `data-pedigree-importing="1"` marker, and the shell's `bridge_update_busy` report (print window,
 * native Save dialog, install running). Result shapes: `desktop-wrapper/BRIDGE_CONTRACT.md`.
 */

(function () {
  'use strict';

  var root = typeof window !== 'undefined' ? window : null;
  if (!root) return;
  var doc = root.document;

  var EVENT = 'pedigree:desktop-update-state';
  var BANNER_ID = 'pedigree-desktop-update-line';
  var POLL_MS = 1000;
  var MANUAL_OFFLINE_KEY_SUFFIX = 'pedigree_manual_offline_v1';
  var OFFLINE_UPDATE_SENTENCE = 'Update check waits until Manual Offline Mode is off.';
  var BUSY_TEXT = {
    saving: 'the save in progress',
    dialog: 'an open dialog',
    print: 'the print job',
    import: 'the running import',
    applying: 'the update install',
  };

  function idleState() {
    return {
      phase: 'idle',
      version: null,
      notes: null,
      date: null,
      busyReason: null,
      applyError: null,
    };
  }

  function copy(target, patch) {
    var next = {};
    var key;
    for (key in target) {
      if (Object.prototype.hasOwnProperty.call(target, key)) next[key] = target[key];
    }
    if (patch) {
      for (key in patch) {
        if (Object.prototype.hasOwnProperty.call(patch, key)) next[key] = patch[key];
      }
    }
    return next;
  }

  var state = idleState();
  var launchStarted = false;
  var shellBusy = null;
  var pollTimer = null;
  var watcher = null;
  var banner = null;
  var titleEl = null;
  var detailEl = null;
  var buttonEl = null;

  function currentInvoke() {
    if (root.__TAURI_INTERNALS__ && typeof root.__TAURI_INTERNALS__.invoke === 'function') {
      return root.__TAURI_INTERNALS__.invoke.bind(root.__TAURI_INTERNALS__);
    }
    if (root.__TAURI__ && root.__TAURI__.core && typeof root.__TAURI__.core.invoke === 'function') {
      return root.__TAURI__.core.invoke.bind(root.__TAURI__.core);
    }
    if (root.__TAURI__ && typeof root.__TAURI__.invoke === 'function') {
      return root.__TAURI__.invoke.bind(root.__TAURI__);
    }
    return null;
  }

  function isDesktopHost() {
    return Boolean(root.__TAURI_INTERNALS__ || root.__TAURI__);
  }

  function isManualOffline() {
    var storage = root.localStorage;
    if (!storage) return false;
    try {
      if (storage.getItem(MANUAL_OFFLINE_KEY_SUFFIX) === 'true') return true;
      for (var i = 0; i < storage.length; i += 1) {
        var key = storage.key(i);
        if (
          key &&
          key !== MANUAL_OFFLINE_KEY_SUFFIX &&
          key.slice(-MANUAL_OFFLINE_KEY_SUFFIX.length) === MANUAL_OFFLINE_KEY_SUFFIX &&
          storage.getItem(key) === 'true'
        ) {
          return true;
        }
      }
    } catch (err) {
      // Blocked storage: keep the browser-online answer.
    }
    return false;
  }

  function isOffline() {
    return Boolean(root.navigator && root.navigator.onLine === false) || isManualOffline();
  }

  function offlineResult() {
    if (isManualOffline()) return { status: 'offline', manualOffline: true };
    if (root.navigator && root.navigator.onLine === false) return { status: 'offline' };
    return null;
  }

  function parseCheck(raw) {
    if (!raw || typeof raw !== 'object') {
      return { status: 'failed', error: 'The update check returned no answer.' };
    }
    var status = typeof raw.status === 'string' ? raw.status : '';
    if (status === 'available') {
      if (raw.ok !== true) {
        return {
          status: 'failed',
          error: typeof raw.error === 'string' ? raw.error : 'The update metadata was refused.',
        };
      }
      var version = typeof raw.version === 'string' ? raw.version.trim() : '';
      if (!version) return { status: 'failed', error: 'The update metadata has no version.' };
      if (raw.signed !== true) return { status: 'failed', error: 'The update metadata is not signed.' };
      return {
        status: 'available',
        version: version,
        notes: typeof raw.notes === 'string' ? raw.notes : null,
        date: typeof raw.date === 'string' ? raw.date : null,
      };
    }
    if (status === 'none' || status === 'portable') return { status: status };
    return {
      status: 'failed',
      error: typeof raw.error === 'string' ? raw.error : 'Could not check for updates.',
    };
  }

  function parseApply(raw) {
    if (!raw || typeof raw !== 'object') {
      return { status: 'failed', error: 'The update installer returned no answer.' };
    }
    var status = typeof raw.status === 'string' ? raw.status : '';
    if (status === 'installed' && raw.ok === true) return { status: 'installed' };
    if (status === 'busy') {
      if (raw.reason === 'print' || raw.reason === 'dialog' || raw.reason === 'applying') {
        return { status: 'busy', reason: raw.reason };
      }
      return { status: 'failed', error: 'The update installer reported an unknown busy state.' };
    }
    if (status === 'none' || status === 'portable') return { status: status };
    return {
      status: 'failed',
      error: typeof raw.error === 'string' ? raw.error : 'Could not install the update.',
    };
  }

  function parseShellBusy(raw) {
    if (!raw || typeof raw !== 'object') return null;
    if (raw.busy === 'print' || raw.busy === 'dialog' || raw.busy === 'applying') return raw.busy;
    return null;
  }

  function checkUpdate() {
    var offline = offlineResult();
    if (offline) return Promise.resolve(offline);
    var invoke = currentInvoke();
    if (!invoke) {
      return Promise.resolve({ status: 'failed', error: 'The desktop update bridge is unavailable.' });
    }
    return Promise.resolve()
      .then(function () {
        return invoke('bridge_update_check');
      })
      .then(
        function (raw) {
          var parsed = parseCheck(raw);
          if (parsed.status === 'failed') {
            var offlineAfterCheck = offlineResult();
            if (offlineAfterCheck) return offlineAfterCheck;
          }
          return parsed;
        },
        function (err) {
          var offlineAfterError = offlineResult();
          if (offlineAfterError) return offlineAfterError;
          return {
            status: 'failed',
            error: err && err.message ? err.message : 'Could not check for updates.',
          };
        }
      );
  }

  function readWriteLockBusy() {
    var locks = root.navigator && root.navigator.locks;
    if (!locks || typeof locks.query !== 'function') return Promise.resolve(true);
    return Promise.resolve()
      .then(function () {
        return locks.query();
      })
      .then(
        function (snapshot) {
          var held = (snapshot && snapshot.held) || [];
          var pending = (snapshot && snapshot.pending) || [];
          var all = held.concat(pending);
          for (var i = 0; i < all.length; i += 1) {
            var name = all[i] && typeof all[i].name === 'string' ? all[i].name : '';
            if (/pedigree_db_write_v1$/.test(name)) return true;
          }
          return false;
        },
        function () {
          return true;
        }
      );
  }

  function computeBusyReason() {
    if (state.phase === 'applying') return Promise.resolve('applying');
    return readWriteLockBusy().then(function (saving) {
      if (saving) return 'saving';
      if (doc && doc.querySelector('[role="dialog"]')) return 'dialog';
      var dataset = doc && doc.documentElement && doc.documentElement.dataset;
      if (dataset && dataset.pedigreeImporting === '1') return 'import';
      if (shellBusy === 'print') return 'print';
      if (shellBusy === 'dialog') return 'dialog';
      if (shellBusy === 'applying') return 'applying';
      return null;
    });
  }

  function publishDomState() {
    var docEl = doc && doc.documentElement;
    if (docEl && docEl.dataset) {
      if (state.phase !== 'idle' && state.version) docEl.dataset.desktopUpdateVersion = state.version;
      else delete docEl.dataset.desktopUpdateVersion;
    }
    if (typeof root.dispatchEvent === 'function' && typeof root.CustomEvent === 'function') {
      try {
        root.dispatchEvent(
          new root.CustomEvent(EVENT, {
            detail: { waiting: state.phase !== 'idle', version: state.version },
          })
        );
      } catch (err) {
        // The build stamp also reads the dataset on mount; a failed event must not hide the line.
      }
    }
  }

  function ensureBanner() {
    if (banner || !doc || !doc.body) return banner;
    banner = doc.createElement('div');
    banner.id = BANNER_ID;
    banner.setAttribute('role', 'status');
    banner.setAttribute('aria-live', 'polite');
    banner.setAttribute('aria-label', 'Windows app update');
    banner.style.cssText =
      'position:sticky;top:0;z-index:9999;display:flex;flex-wrap:wrap;align-items:center;' +
      'justify-content:space-between;gap:10px;padding:10px 16px;font:12px/1.4 system-ui,sans-serif;' +
      'background:var(--workspace-sage-tint,#eef6ef);color:var(--workspace-ink,#1f2a24);' +
      'border-bottom:1px solid var(--workspace-sage,#5c8a6c);';
    var textWrap = doc.createElement('div');
    textWrap.style.cssText = 'min-width:0;flex:1 1 240px;';
    titleEl = doc.createElement('div');
    titleEl.style.cssText = 'font-weight:600;';
    detailEl = doc.createElement('div');
    detailEl.style.cssText = 'font-size:11px;color:var(--workspace-muted,#5b6861);';
    textWrap.appendChild(titleEl);
    textWrap.appendChild(detailEl);
    buttonEl = doc.createElement('button');
    buttonEl.type = 'button';
    buttonEl.style.cssText =
      'min-height:32px;padding:4px 12px;border:0;border-radius:8px;cursor:pointer;' +
      'font:600 11px/1.2 system-ui,sans-serif;background:var(--workspace-sage,#5c8a6c);' +
      'color:var(--workspace-on-sage,#ffffff);'
    buttonEl.addEventListener('click', function () {
      void applyNow();
    });
    banner.appendChild(textWrap);
    banner.appendChild(buttonEl);
    doc.body.insertBefore(banner, doc.body.firstChild);
    return banner;
  }

  function removeBanner() {
    if (banner && banner.parentNode) banner.parentNode.removeChild(banner);
    banner = null;
    titleEl = null;
    detailEl = null;
    buttonEl = null;
  }

  function render() {
    if (state.phase === 'idle') {
      removeBanner();
      return;
    }
    if (!doc || !doc.body) return;
    ensureBanner();
    if (!banner || !titleEl || !detailEl || !buttonEl) return;
    if (state.phase === 'offline') {
      titleEl.textContent = OFFLINE_UPDATE_SENTENCE;
      detailEl.textContent = '';
      buttonEl.style.display = 'none';
      return;
    }
    buttonEl.style.display = '';
    var version = state.version || '';
    var applying = state.phase === 'applying';
    var busy = applying ? 'applying' : state.busyReason;
    var waiting = !applying && busy !== null;
    titleEl.textContent = applying
      ? 'Installing update ' + version + '...'
      : 'Update ' + version + ' is ready';
    detailEl.textContent = applying
      ? 'The app will restart when the installer finishes.'
      : waiting
        ? 'Waiting for ' + (BUSY_TEXT[busy] || 'the app') + ' to finish before the update can install.'
        : state.applyError ||
          'Save your work, then install. The app restarts when the installer finishes.';
    buttonEl.disabled = Boolean(applying || waiting);
    buttonEl.style.opacity = buttonEl.disabled ? '0.5' : '1';
    buttonEl.style.cursor = buttonEl.disabled ? 'not-allowed' : 'pointer';
    buttonEl.textContent = applying
      ? 'Installing...'
      : waiting
        ? 'Install when idle'
        : 'Install Update & Restart';
  }

  function refreshBusy() {
    if (state.phase === 'idle') {
      render();
      return Promise.resolve();
    }
    return computeBusyReason().then(function (reason) {
      if (reason !== state.busyReason) {
        state = copy(state, { busyReason: reason });
        render();
        publishDomState();
      }
    });
  }

  function refreshShellBusy() {
    var invoke = currentInvoke();
    if (!invoke) return Promise.resolve();
    return Promise.resolve()
      .then(function () {
        return invoke('bridge_update_busy');
      })
      .then(
        function (raw) {
          var next = parseShellBusy(raw);
          if (next !== shellBusy) {
            shellBusy = next;
            return refreshBusy();
          }
        },
        function () {
          // Keep the last shell answer; the next poll tries again.
        }
      );
  }

  function stopPolling() {
    if (pollTimer !== null) {
      root.clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  function startPolling() {
    stopPolling();
    pollTimer = root.setInterval(function () {
      void refreshShellBusy();
      void refreshBusy();
    }, POLL_MS);
  }

  function stopWatchers() {
    if (watcher && typeof watcher.disconnect === 'function') watcher.disconnect();
    watcher = null;
  }

  function startWatchers() {
    if (watcher || !doc || typeof root.MutationObserver !== 'function') return;
    watcher = new root.MutationObserver(function () {
      void refreshBusy();
    });
    watcher.observe(doc.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['role', 'aria-modal', 'data-pedigree-importing'],
    });
  }

  function checkOnLaunch() {
    if (!isDesktopHost()) return Promise.resolve('skipped');
    if (launchStarted) return Promise.resolve(state.phase === 'idle' ? 'none' : 'available');
    launchStarted = true;
    return checkUpdate().then(function (result) {
      if (result.status === 'available') {
        state = {
          phase: 'available',
          version: result.version,
          notes: result.notes,
          date: result.date,
          busyReason: null,
          applyError: null,
        };
        publishDomState();
        render();
        startWatchers();
        startPolling();
        void refreshShellBusy();
        void refreshBusy();
        return 'available';
      }
      if (result.status === 'offline' && result.manualOffline) {
        state = {
          phase: 'offline',
          version: null,
          notes: null,
          date: null,
          busyReason: null,
          applyError: null,
        };
        stopPolling();
        stopWatchers();
        publishDomState();
        render();
        return 'offline';
      }
      state = idleState();
      stopPolling();
      stopWatchers();
      removeBanner();
      publishDomState();
      return result.status;
    });
  }

  function applyNow() {
    if (state.phase !== 'available') return Promise.resolve({ status: 'not_ready' });
    return computeBusyReason().then(function (blocked) {
      if (blocked) {
        if (blocked !== state.busyReason) {
          state = copy(state, { busyReason: blocked });
          render();
          publishDomState();
        }
        return { status: 'busy', reason: blocked };
      }
      state = copy(state, { phase: 'applying', busyReason: 'applying', applyError: null });
      render();
      publishDomState();
      var invoke = currentInvoke();
      if (!invoke) {
        state = copy(state, {
          phase: 'available',
          busyReason: null,
          applyError: 'The desktop update bridge is unavailable.',
        });
        render();
        publishDomState();
        return { status: 'failed' };
      }
      return Promise.resolve()
        .then(function () {
          return invoke('bridge_update_apply');
        })
        .then(
          function (raw) {
            var result = parseApply(raw);
            if (result.status === 'installed') {
              state = copy(state, { phase: 'applying', busyReason: 'applying', applyError: null });
              render();
              publishDomState();
              return { status: 'installed' };
            }
            if (result.status === 'busy') {
              shellBusy = result.reason;
              state = copy(state, {
                phase: 'available',
                busyReason: result.reason,
                applyError: null,
              });
              render();
              publishDomState();
              return { status: 'busy', reason: result.reason };
            }
            if (result.status === 'none' || result.status === 'portable') {
              state = idleState();
              stopPolling();
              stopWatchers();
              removeBanner();
              publishDomState();
              return { status: result.status };
            }
            state = copy(state, {
              phase: 'available',
              busyReason: null,
              applyError: result.error || 'The update did not install. Try again later.',
            });
            render();
            publishDomState();
            return { status: 'failed' };
          },
          function (err) {
            state = copy(state, {
              phase: 'available',
              busyReason: null,
              applyError:
                (err && err.message) || 'The update did not install. Try again later.',
            });
            render();
            publishDomState();
            return { status: 'failed' };
          }
        );
    });
  }

  function resetForTests() {
    stopPolling();
    stopWatchers();
    removeBanner();
    launchStarted = false;
    shellBusy = null;
    state = idleState();
    if (doc && doc.documentElement && doc.documentElement.dataset) {
      delete doc.documentElement.dataset.desktopUpdateVersion;
      delete doc.documentElement.dataset.pedigreeImporting;
    }
  }

  root.__pedigreeDesktopUpdate = {
    parseCheck: parseCheck,
    parseApply: parseApply,
    parseShellBusy: parseShellBusy,
    checkOnLaunch: checkOnLaunch,
    applyNow: applyNow,
    refreshBusy: refreshBusy,
    refreshShellBusy: refreshShellBusy,
    getState: function () {
      return copy(state);
    },
    reset: resetForTests,
    isDesktopHost: isDesktopHost,
  };

  if (root.__pedigreeDesktopUpdateAutoStart) {
    if (doc.readyState === 'loading') {
      doc.addEventListener('DOMContentLoaded', function () {
        void checkOnLaunch();
      });
    } else {
      void checkOnLaunch();
    }
  }
})();
