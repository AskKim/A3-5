/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Lets Windows desktop users create, switch, rename, back up, or delete
 * named record sandboxes right from Settings, and choose whether to pick on launch.
 * PART 2 — FOR AI / DEVELOPERS: Renders only inside the Tauri desktop shell (`isDesktopTauriShell()`).
 */

import { Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';

import {
  createDesktopSandboxClient,
  type DesktopSandboxEntry,
  type DesktopSandboxState,
} from '@engine/bridge/desktopSandboxClient';

export function DesktopSandboxSection() {
  const [client] = useState(() => createDesktopSandboxClient());
  const [state, setState] = useState<DesktopSandboxState | null>(null);
  const [newName, setNewName] = useState('');
  const [notice, setNotice] = useState<{ text: string; isError: boolean } | null>(null);
  const [pendingDelete, setPendingDelete] = useState<DesktopSandboxEntry | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!client) return;
    let active = true;
    void client
      .getState()
      .then((res) => {
        if (!active) return;
        if (res.ok) setState(res);
        else setNotice({ text: res.error ?? 'Could not load sandboxes.', isError: true });
      })
      .catch((err: unknown) => {
        if (!active) return;
        showError(err);
      });
    return () => {
      active = false;
    };
  }, [client]);

  if (!client) return null;

  const showError = (err: unknown) =>
    setNotice({ text: err instanceof Error ? err.message : String(err), isError: true });

  const applyResponse = (res: DesktopSandboxState, okMessage?: string) => {
    if (!res.ok) {
      setNotice({ text: res.error ?? 'Sandbox action failed.', isError: true });
      return;
    }
    setState(res);
    setNotice(okMessage ? { text: okMessage, isError: false } : null);
  };

  const handleCreate = async (switchTo: boolean) => {
    const trimmed = newName.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    try {
      const res = await client.create(trimmed, switchTo);
      if (res.ok) setNewName('');
      applyResponse(res, switchTo ? 'Switching to new sandbox…' : 'Sandbox created.');
    } catch (err: unknown) {
      // Surfaced in the sandbox notice banner for the user.
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleSwitch = async (id: string) => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await client.switchTo(id);
      applyResponse(res, 'Switching sandbox…');
    } catch (err: unknown) {
      // Surfaced in the sandbox notice banner for the user.
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleRenameSubmit = async (id: string) => {
    const trimmed = editingName.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    try {
      const res = await client.rename(id, trimmed);
      if (res.ok) {
        setEditingId(null);
        setEditingName('');
      }
      applyResponse(res, 'Sandbox renamed.');
    } catch (err: unknown) {
      // Surfaced in the sandbox notice banner for the user.
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleBackup = async (id: string) => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await client.backup(id);
      if (res.status === 'saved') {
        setNotice({
          text: 'Backup saved. You can now delete the sandbox if you are ready.',
          isError: false,
        });
      } else if (res.status === 'failed') {
        setNotice({ text: res.error ?? 'Backup failed.', isError: true });
      }
    } catch (err: unknown) {
      // Surfaced in the sandbox notice banner for the user.
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete || busy) return;
    setBusy(true);
    try {
      const res = await client.remove(pendingDelete.id);
      setPendingDelete(null);
      applyResponse(res, 'Sandbox deleted.');
    } catch (err: unknown) {
      // Surfaced in the sandbox notice banner for the user.
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleToggleAskOnLaunch = async (checked: boolean) => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await client.setAskOnLaunch(checked);
      applyResponse(res);
    } catch (err: unknown) {
      // Surfaced in the sandbox notice banner for the user.
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleToggleStartMinimized = async (checked: boolean) => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await client.setStartMinimized(checked);
      applyResponse(res);
    } catch (err: unknown) {
      // Surfaced in the sandbox notice banner for the user.
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleBackupSetting = async (setting: 'onExit' | 'schedule', checked: boolean) => {
    if (busy) return;
    setBusy(true);
    try {
      applyResponse(
        setting === 'onExit'
          ? await client.setBackupOnExit(checked)
          : await client.setBackupSchedule(checked ? 'daily' : 'off')
      );
    } catch (err: unknown) {
      // Surfaced in the sandbox notice banner for the user.
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleOpenFolder = async (kind: 'backups' | 'logs') => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await client.openFolder(kind);
      if (!res.ok) setNotice({ text: res.error ?? 'Could not open folder.', isError: true });
    } catch (err: unknown) {
      // Surfaced in the sandbox notice banner for the user.
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  const sandboxes = state?.sandboxes ?? [];

  return (
    <div className="pt-4 border-t border-[var(--workspace-border)] space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--workspace-muted)] flex items-center gap-1.5">
          <span>Desktop Sandboxes</span>
        </h3>
        {state && (
          <span className="text-[11px] text-[var(--workspace-muted)]">
            {state.isPortable ? 'Portable (beside exe)' : 'Installed'}
            {state.isAdminTest ? ' · Admin Test (isolated)' : ''}
          </span>
        )}
      </div>

      {state && (
        <p className="text-[11px] text-[var(--workspace-muted)] break-all">
          Records folder: <code className="font-mono">{state.recordsFolderLabel}</code>
        </p>
      )}

      {notice && (
        <div
          role="status"
          className={`p-2.5 rounded-xl border text-[11px] ${
            notice.isError
              ? 'bg-red-50 border-red-200 text-red-800 dark:bg-red-950/40 dark:border-red-900 dark:text-red-200'
              : 'bg-[var(--workspace-surface)] border-[var(--workspace-border)] text-[var(--workspace-ink)]'
          }`}
        >
          {notice.text}
        </div>
      )}

      {pendingDelete && (
        <div
          role="alertdialog"
          aria-label={`Confirm delete ${pendingDelete.name}`}
          className="p-3 rounded-xl border border-red-300 bg-red-50 dark:bg-red-950/40 dark:border-red-900 space-y-2"
        >
          <div className="flex items-center gap-1.5 font-semibold text-red-800 dark:text-red-200">
            <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Delete sandbox &ldquo;{pendingDelete.name}&rdquo;?</span>
          </div>
          <p className="text-[11px] text-red-700 dark:text-red-300">
            This permanently deletes its local folder ({pendingDelete.id}). Back up first if you
            want to keep a copy.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleBackup(pendingDelete.id)}
              className="min-h-[34px] px-3 py-1 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] font-semibold text-[11px]"
            >
              Back up first (.zip)
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleConfirmDelete()}
              className="min-h-[34px] px-3 py-1 rounded-xl bg-red-700 text-white font-semibold text-[11px]"
            >
              Delete permanently
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setPendingDelete(null)}
              className="min-h-[34px] px-3 py-1 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px]"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {sandboxes.map((entry) => {
          const isActive = entry.id === state?.activeId;
          const isEditing = editingId === entry.id;
          return (
            <div
              key={entry.id}
              className={`p-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${
                isActive
                  ? 'border-[var(--workspace-sage)] bg-[var(--workspace-surface)]'
                  : 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)]'
              }`}
            >
              <div className="min-w-[140px] flex-1">
                {isEditing ? (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <input
                      type="text"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      maxLength={60}
                      aria-label={`Rename ${entry.name}`}
                      className="px-2 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs"
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleRenameSubmit(entry.id)}
                      className="px-2.5 py-1 rounded-lg bg-[var(--workspace-sage)] text-white font-semibold text-[11px]"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="px-2 py-1 rounded-lg border border-[var(--workspace-border)] text-[11px]"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="font-semibold text-[var(--workspace-ink)]">
                      {entry.name} {isActive && <span className="text-[10px]">(Active)</span>}
                    </div>
                    <div className="text-[10px] text-[var(--workspace-muted)]">
                      Folder: {entry.id}
                    </div>
                  </>
                )}
              </div>
              {!isEditing && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {!isActive && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleSwitch(entry.id)}
                      className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[var(--workspace-sage)] text-white font-semibold text-[11px]"
                    >
                      Switch
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setEditingId(entry.id);
                      setEditingName(entry.name);
                    }}
                    className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] text-[11px]"
                  >
                    Rename
                  </button>
                  <button
                    type="button"
                    disabled={busy || sandboxes.length <= 1 || isActive}
                    title={
                      isActive
                        ? 'Switch to another sandbox first before deleting the active sandbox'
                        : 'Delete sandbox'
                    }
                    onClick={() => setPendingDelete(entry)}
                    className="min-h-[32px] px-2.5 py-1 rounded-lg border border-red-200 text-red-700 dark:text-red-300 text-[11px] inline-flex items-center gap-1 disabled:opacity-40"
                  >
                    <Trash2 className="w-3 h-3" aria-hidden="true" />
                    <span>Delete</span>
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="New sandbox name (e.g. Kim)"
          maxLength={60}
          aria-label="New sandbox name"
          className="flex-1 min-w-[160px] px-2.5 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs"
        />
        <button
          type="button"
          disabled={busy || !newName.trim()}
          onClick={() => void handleCreate(false)}
          className="min-h-[34px] px-3 py-1 rounded-xl border border-[var(--workspace-border)] font-semibold text-[11px] inline-flex items-center gap-1 disabled:opacity-50"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Create</span>
        </button>
        <button
          type="button"
          disabled={busy || !newName.trim()}
          onClick={() => void handleCreate(true)}
          className="min-h-[34px] px-3 py-1 rounded-xl bg-[var(--workspace-sage)] text-white font-semibold text-[11px] disabled:opacity-50"
        >
          Create &amp; Switch
        </button>
      </div>

      <label className="flex items-center gap-2 text-[11px] text-[var(--workspace-ink)] cursor-pointer">
        <input
          type="checkbox"
          checked={Boolean(state?.askOnLaunch)}
          disabled={busy || !state}
          onChange={(e) => void handleToggleAskOnLaunch(e.target.checked)}
        />
        <span>Ask which sandbox to open on launch</span>
      </label>

      <label className="flex items-center gap-2 text-[11px] text-[var(--workspace-ink)] cursor-pointer">
        <input
          type="checkbox"
          checked={Boolean(state?.startMinimized)}
          disabled={busy || !state}
          onChange={(e) => void handleToggleStartMinimized(e.target.checked)}
        />
        <span>Start minimized (tray icon stays; opening a file still shows the window)</span>
      </label>

      <label className="flex items-center gap-2 text-[11px] text-[var(--workspace-ink)] cursor-pointer">
        <input
          type="checkbox"
          checked={Boolean(state?.backupOnExit)}
          disabled={busy || !state}
          onChange={(e) => void handleBackupSetting('onExit', e.target.checked)}
        />
        <span>Back up on exit (never blocks close; a failure shows next launch)</span>
      </label>

      <label className="flex items-center gap-2 text-[11px] text-[var(--workspace-ink)] cursor-pointer">
        <input
          type="checkbox"
          checked={state?.backupSchedule === 'daily'}
          disabled={busy || !state}
          onChange={(e) => void handleBackupSetting('schedule', e.target.checked)}
        />
        <span>Daily local backup</span>
      </label>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={busy || !state}
          onClick={() => void handleOpenFolder('backups')}
          className="min-h-[34px] px-2 py-1 rounded-lg border text-[11px] disabled:opacity-50"
        >
          Open Backups Folder
        </button>
        <button
          type="button"
          disabled={busy || !state}
          onClick={() => void handleOpenFolder('logs')}
          className="min-h-[34px] px-2 py-1 rounded-lg border text-[11px] disabled:opacity-50"
        >
          Open Logs Folder
        </button>
      </div>
    </div>
  );
}
