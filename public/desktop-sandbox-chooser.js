/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Runs the launch sandbox chooser window so you can pick, create, rename,
 * back up, or delete a sandbox before opening the app.
 * PART 2 — FOR AI / DEVELOPERS: Plain-JS controller for `public/desktop-sandbox-chooser.html`.
 * Invokes `bridge_sandbox_*` Tauri commands; imports no app code and touches no PWA storage.
 */
(function () {
  function getInvoke() {
    var w = window;
    if (w.__TAURI_INTERNALS__ && typeof w.__TAURI_INTERNALS__.invoke === 'function') {
      return w.__TAURI_INTERNALS__.invoke.bind(w.__TAURI_INTERNALS__);
    }
    if (w.__TAURI__ && w.__TAURI__.core && typeof w.__TAURI__.core.invoke === 'function') {
      return w.__TAURI__.core.invoke.bind(w.__TAURI__.core);
    }
    return null;
  }

  var state = null;
  var pendingDelete = null;
  var editingId = null;
  var editingName = '';

  var appTitle = document.getElementById('app-title');
  var modeLine = document.getElementById('mode-line');
  var listEl = document.getElementById('sandbox-list');
  var noticeEl = document.getElementById('status-notice');
  var confirmPanel = document.getElementById('confirm-panel');
  var confirmTitle = document.getElementById('confirm-title');
  var confirmBody = document.getElementById('confirm-body');
  var confirmBackupBtn = document.getElementById('confirm-backup-btn');
  var confirmDeleteBtn = document.getElementById('confirm-delete-btn');
  var confirmCancelBtn = document.getElementById('confirm-cancel-btn');
  var createForm = document.getElementById('create-form');
  var newNameInput = document.getElementById('new-name');
  var askCheckbox = document.getElementById('ask-on-launch');

  function showNotice(msg, isError) {
    if (!noticeEl) return;
    if (!msg) {
      noticeEl.className = 'notice hidden';
      noticeEl.textContent = '';
      return;
    }
    noticeEl.className = isError ? 'notice error' : 'notice';
    noticeEl.textContent = msg;
  }

  function hideConfirm() {
    pendingDelete = null;
    if (confirmPanel) confirmPanel.className = 'confirm-box hidden';
  }

  function showConfirm(entry) {
    pendingDelete = entry;
    if (!confirmPanel || !confirmTitle || !confirmBody) return;
    confirmTitle.textContent = 'Delete "' + entry.name + '"?';
    confirmBody.textContent =
      'This permanently removes its local folder (' +
      entry.id +
      '). You can save a .zip backup before deleting.';
    confirmPanel.className = 'confirm-box';
  }

  function render() {
    if (!state || !listEl) return;
    if (appTitle) appTitle.textContent = (state.productName || 'App') + ' — Sandboxes';
    if (modeLine) {
      var mode = state.isPortable ? 'Portable (beside exe)' : 'Installed';
      var adminTag = state.isAdminTest ? ' · Admin Test (isolated)' : '';
      modeLine.textContent =
        mode + adminTag + ' · Records: ' + (state.recordsFolderLabel || '');
    }
    if (askCheckbox) askCheckbox.checked = Boolean(state.askOnLaunch);

    while (listEl.firstChild) listEl.removeChild(listEl.firstChild);
    var items = state.sandboxes || [];
    items.forEach(function (entry) {
      var row = document.createElement('div');
      row.className = entry.id === state.activeId ? 'row active' : 'row';

      var info = document.createElement('div');
      info.className = 'row-info';
      var actions = document.createElement('div');
      actions.className = 'actions';
      var idEl = document.createElement('div');
      idEl.className = 'row-id';
      idEl.textContent = 'Folder: ' + entry.id;

      if (editingId === entry.id) {
        var renameInput = document.createElement('input');
        renameInput.type = 'text';
        renameInput.value = editingName;
        renameInput.maxLength = 60;
        renameInput.setAttribute('aria-label', 'Rename ' + entry.name);
        renameInput.addEventListener('input', function () {
          editingName = renameInput.value;
        });
        info.appendChild(renameInput);
        info.appendChild(idEl);

        var saveBtn = document.createElement('button');
        saveBtn.type = 'button';
        saveBtn.className = 'primary';
        saveBtn.textContent = 'Save';
        saveBtn.addEventListener('click', function () {
          var nextName = editingName.trim();
          if (!nextName) return;
          var invoke = getInvoke();
          if (!invoke) return;
          invoke('bridge_sandbox_rename', { id: entry.id, name: nextName })
            .then(applyResult)
            .catch(function (err) {
              showNotice(String(err), true);
            });
        });
        var cancelRenameBtn = document.createElement('button');
        cancelRenameBtn.type = 'button';
        cancelRenameBtn.textContent = 'Cancel';
        cancelRenameBtn.addEventListener('click', function () {
          editingId = null;
          editingName = '';
          render();
        });
        actions.appendChild(saveBtn);
        actions.appendChild(cancelRenameBtn);
      } else {
        var nameEl = document.createElement('div');
        nameEl.className = 'row-name';
        nameEl.textContent = entry.name + (entry.id === state.activeId ? ' (Last opened)' : '');
        info.appendChild(nameEl);
        info.appendChild(idEl);

        var openBtn = document.createElement('button');
        openBtn.type = 'button';
        openBtn.className = 'primary';
        openBtn.textContent = 'Open';
        openBtn.addEventListener('click', function () {
          var invoke = getInvoke();
          if (!invoke) return;
          invoke('bridge_sandbox_launch_main', { id: entry.id }).catch(function (err) {
            showNotice(String(err), true);
          });
        });

        var renameBtn = document.createElement('button');
        renameBtn.type = 'button';
        renameBtn.textContent = 'Rename';
        renameBtn.addEventListener('click', function () {
          editingId = entry.id;
          editingName = entry.name;
          render();
        });

        var delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'danger';
        delBtn.textContent = 'Delete';
        delBtn.disabled = items.length <= 1;
        delBtn.addEventListener('click', function () {
          showConfirm(entry);
        });

        actions.appendChild(openBtn);
        actions.appendChild(renameBtn);
        actions.appendChild(delBtn);
      }
      row.appendChild(info);
      row.appendChild(actions);
      listEl.appendChild(row);
    });
  }

  function applyResult(res) {
    if (!res || res.ok === false) {
      showNotice((res && res.error) || 'Sandbox action failed.', true);
      return;
    }
    state = res;
    editingId = null;
    editingName = '';
    showNotice('', false);
    render();
  }

  if (createForm) {
    createForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = newNameInput ? newNameInput.value.trim() : '';
      if (!name) return;
      var invoke = getInvoke();
      if (!invoke) return;
      invoke('bridge_sandbox_create', { name: name, switchTo: false })
        .then(function (res) {
          if (!res || res.ok === false) {
            showNotice((res && res.error) || 'Could not create sandbox.', true);
            return;
          }
          var createdId = res.createdId;
          state = res;
          if (newNameInput) newNameInput.value = '';
          if (createdId) {
            return invoke('bridge_sandbox_launch_main', { id: createdId });
          }
          render();
        })
        .catch(function (err) {
          showNotice(String(err), true);
        });
    });
  }

  if (askCheckbox) {
    askCheckbox.addEventListener('change', function () {
      var invoke = getInvoke();
      if (!invoke) return;
      invoke('bridge_sandbox_set_ask_on_launch', { askOnLaunch: askCheckbox.checked })
        .then(applyResult)
        .catch(function (err) {
          showNotice(String(err), true);
        });
    });
  }

  if (confirmCancelBtn) {
    confirmCancelBtn.addEventListener('click', hideConfirm);
  }

  if (confirmBackupBtn) {
    confirmBackupBtn.addEventListener('click', function () {
      if (!pendingDelete) return;
      var invoke = getInvoke();
      if (!invoke) return;
      invoke('bridge_sandbox_backup', { id: pendingDelete.id })
        .then(function (res) {
          if (res && res.status === 'saved') {
            showNotice('Backup saved. You can now delete the sandbox if you are ready.', false);
          } else if (res && res.status === 'failed') {
            showNotice(res.error || 'Backup failed.', true);
          }
        })
        .catch(function (err) {
          showNotice(String(err), true);
        });
    });
  }

  if (confirmDeleteBtn) {
    confirmDeleteBtn.addEventListener('click', function () {
      if (!pendingDelete) return;
      var idToDelete = pendingDelete.id;
      var invoke = getInvoke();
      if (!invoke) return;
      invoke('bridge_sandbox_delete', { id: idToDelete })
        .then(function (res) {
          hideConfirm();
          applyResult(res);
        })
        .catch(function (err) {
          showNotice(String(err), true);
        });
    });
  }

  var invoke = getInvoke();
  if (!invoke) {
    showNotice('Desktop shell bridge is unavailable.', true);
    return;
  }
  invoke('bridge_sandbox_state')
    .then(applyResult)
    .catch(function (err) {
      showNotice(String(err), true);
    });
})();
