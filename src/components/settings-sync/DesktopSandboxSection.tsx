/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Lets Windows desktop users create, switch, rename, back up, or delete
 * separate record folders right from Settings, and choose whether to pick on launch.
 * PART 2 — FOR AI / DEVELOPERS: Renders only inside the Tauri desktop shell (`isDesktopTauriShell()`).
 */

import { CLASSES } from './settingsClasses';
import { Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';

import {
  createDesktopSandboxClient,
  type DesktopSandboxEntry,
  type DesktopSandboxState,
} from '@engine/bridge/desktopSandboxClient';

function fieldLengthHint(value: string, max: number): string {
  const remaining = Math.max(0, max - value.length);
  const maxLabel = max.toLocaleString('en-US');
  return remaining === 0
    ? `Field is full (${maxLabel} characters max). Extra text is not added.`
    : `${remaining.toLocaleString('en-US')} character${remaining === 1 ? '' : 's'} left (${maxLabel} max).`;
}

const LABEL_CLASS = 'flex items-center gap-2 min-h-[44px] text-xs text-[var(--workspace-ink)] cursor-pointer';
const FIELD_CLASS = 'min-h-[44px] px-2.5 py-2 rounded-xl border text-xs';
const BUTTON_CLASS = 'min-h-[44px] px-3 py-2 rounded-xl text-xs';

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
        else setNotice({ text: res.error ?? 'Could not load record folders.', isError: true });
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
      setNotice({ text: res.error ?? 'Record folder action failed.', isError: true });
      return;
    }
    setState(res);
    setNotice(okMessage ? { text: okMessage, isError: false } : null);
  };

  const runBusy = async (action: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    try {
      await action();
    } catch (err: unknown) {
      // Surfaced in the record folder notice banner for the user.
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleCreate = async (switchTo: boolean) => {
    const trimmed = newName.trim();
    if (!trimmed || busy) return;
    await runBusy(async () => {
      const res = await client.create(trimmed, switchTo);
      if (res.ok) setNewName('');
      applyResponse(res, switchTo ? 'Switching to new record folder…' : 'Record folder created.');
    });
  };

  const handleSwitch = (id: string) =>
    runBusy(async () => applyResponse(await client.switchTo(id), 'Switching record folder…'));

  const handleRenameSubmit = async (id: string) => {
    const trimmed = editingName.trim();
    if (!trimmed || busy) return;
    await runBusy(async () => {
      const res = await client.rename(id, trimmed);
      if (res.ok) {
        setEditingId(null);
        setEditingName('');
      }
      applyResponse(res, 'Record folder renamed.');
    });
  };

  const handleBackup = (id: string) =>
    runBusy(async () => {
      const res = await client.backup(id);
      if (res.status === 'saved') {
        setNotice({
          text: 'Backup saved. You can now delete this record folder if you are ready.',
          isError: false,
        });
      } else if (res.status === 'failed') {
        setNotice({ text: res.error ?? 'Backup failed.', isError: true });
      }
    });

  const handleConfirmDelete = async () => {
    if (!pendingDelete || busy) return;
    await runBusy(async () => {
      const res = await client.remove(pendingDelete.id);
      setPendingDelete(null);
      applyResponse(res, 'Record folder deleted.');
    });
  };

  const runSettingToggle = (apply: () => Promise<DesktopSandboxState>) =>
    runBusy(async () => applyResponse(await apply()));

  const handleToggleAskOnLaunch = (checked: boolean) =>
    runSettingToggle(() => client.setAskOnLaunch(checked));

  const handleToggleStartMinimized = (checked: boolean) =>
    runSettingToggle(() => client.setStartMinimized(checked));

  const handleBackupSetting = (setting: 'onExit' | 'schedule', checked: boolean) =>
    runBusy(async () => {
      applyResponse(
        setting === 'onExit'
          ? await client.setBackupOnExit(checked)
          : await client.setBackupSchedule(checked ? 'daily' : 'off')
      );
    });

  const handleOpenFolder = (kind: 'backups' | 'logs') =>
    runBusy(async () => {
      const res = await client.openFolder(kind);
      if (!res.ok) setNotice({ text: res.error ?? 'Could not open folder.', isError: true });
    });

  const sandboxes = state?.sandboxes ?? [];

  return (
    <div className={`pt-4 border-t ${CLASSES.S} text-xs`}>
      <div className={`flex flex-wrap ${CLASSES.m} gap-2`}>
        <h3 className={`text-xs ${CLASSES.l} flex ${CLASSES.v}`}>
          <span>Separate Record Folders</span>
        </h3>
        {state && (
          <span className="text-xs text-[var(--workspace-muted)]">
            {state.isPortable ? 'Portable (beside exe)' : 'Installed'}
            {state.isAdminTest ? ' · Admin Test (isolated)' : ''}
          </span>
        )}
      </div>

      {state && (
        <p className="text-xs text-[var(--workspace-muted)] break-all">
          Record folder: <code className="font-mono">{state.recordsFolderLabel}</code>
        </p>
      )}

      {notice && (
        <div
          role="alert"
          className={`p-2.5 rounded-xl border text-xs ${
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
          aria-label={`Warning: confirm delete record folder ${pendingDelete.name}`}
          className="p-3 rounded-xl border border-red-300 bg-red-50 dark:bg-red-950/40 dark:border-red-900 space-y-2"
        >
          <div className={`flex ${CLASSES.v} font-semibold text-red-800 dark:text-red-200`}>
            <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Warning: delete record folder &ldquo;{pendingDelete.name}&rdquo;?</span>
          </div>
          <p className="text-xs text-red-700 dark:text-red-300">
            This permanently deletes its record folder. Back up first if you want to keep a copy.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleBackup(pendingDelete.id)}
              className={`${BUTTON_CLASS} border ${CLASSES.k} font-semibold`}
            >
              Back up first (.zip)
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleConfirmDelete()}
              title="Warning"
              className={`${BUTTON_CLASS} bg-red-700 text-white font-semibold`}
            >
              Delete permanently
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setPendingDelete(null)}
              className={`${BUTTON_CLASS} border ${CLASSES.k}`}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {state && sandboxes.length === 0 && (
          <p className="text-xs text-[var(--workspace-muted)]">
            No separate record folders yet. Create one below to start.
          </p>
        )}
        {sandboxes.map((entry) => {
          const isActive = entry.id === state?.activeId;
          const isEditing = editingId === entry.id;
          return (
            <div
              key={entry.id}
              className={`p-2.5 rounded-xl border flex flex-wrap ${CLASSES.m} gap-2 ${
                isActive
                  ? 'border-[var(--workspace-sage)] bg-[var(--workspace-surface)]'
                  : 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)]'
              }`}
            >
              <div className="min-w-[140px] flex-1">
                {isEditing ? (
                  <div className={`${CLASSES.i} gap-1.5`}>
                    <div className="min-w-[140px] flex-1 space-y-1">
                      <input
                        type="text"
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        maxLength={60}
                        aria-label={`Rename ${entry.name}`}
                        className={`w-full ${FIELD_CLASS} ${CLASSES.k}`}
                      />
                      <p className="text-xs text-[var(--workspace-muted)] tabular-nums">
                        {fieldLengthHint(editingName, 60)}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleRenameSubmit(entry.id)}
                      className={`${BUTTON_CLASS} bg-[var(--workspace-sage)] text-white font-semibold`}
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className={`${BUTTON_CLASS} border border-[var(--workspace-border)]`}
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <>
                    <div className={CLASSES.c}>
                      {entry.name} {isActive && <span className="text-xs">(Active)</span>}
                    </div>
                    <div className="text-xs text-[var(--workspace-muted)]">
                      Record folder: {entry.id}
                    </div>
                  </>
                )}
              </div>
              {!isEditing && (
                <div className={`${CLASSES.i} gap-1.5`}>
                  {!isActive && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleSwitch(entry.id)}
                      className={`${BUTTON_CLASS} bg-[var(--workspace-sage)] text-white font-semibold`}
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
                    className={`${BUTTON_CLASS} border border-[var(--workspace-border)]`}
                  >
                    Rename
                  </button>
                  <button
                    type="button"
                    disabled={busy || sandboxes.length <= 1 || isActive}
                    title={`Warning: ${
                      isActive
                        ? 'Switch to another record folder first before deleting the active record folder'
                        : 'Delete record folder'
                    }`}
                    onClick={() => setPendingDelete(entry)}
                    className={`${BUTTON_CLASS} border border-red-200 text-red-700 dark:text-red-300 ${CLASSES.g} gap-1 disabled:opacity-40`}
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

      <div className={`flex ${CLASSES.C}`}>
        <div className="flex-1 min-w-[160px] space-y-1">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New record folder name (e.g. Kim)"
            maxLength={60}
            aria-label="New record folder name"
            className={`w-full ${FIELD_CLASS} ${CLASSES.k}`}
          />
          <p className="text-xs text-[var(--workspace-muted)] tabular-nums">
            {fieldLengthHint(newName, 60)}
          </p>
        </div>
        <button
          type="button"
          disabled={busy || !newName.trim()}
          onClick={() => void handleCreate(false)}
          className={`${BUTTON_CLASS} ${CLASSES.a} font-semibold ${CLASSES.g} gap-1 disabled:opacity-50`}
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Create</span>
        </button>
        <button
          type="button"
          disabled={busy || !newName.trim()}
          onClick={() => void handleCreate(true)}
          className={`${BUTTON_CLASS} bg-[var(--workspace-sage)] text-white font-semibold disabled:opacity-50`}
        >
          Create &amp; Switch
        </button>
      </div>

      <label className={LABEL_CLASS}>
        <input
          type="checkbox"
          checked={Boolean(state?.askOnLaunch)}
          disabled={busy || !state}
          onChange={(e) => void handleToggleAskOnLaunch(e.target.checked)}
        />
        <span>Ask which record folder to open on launch</span>
      </label>

      <label className={LABEL_CLASS}>
        <input
          type="checkbox"
          checked={Boolean(state?.startMinimized)}
          disabled={busy || !state}
          onChange={(e) => void handleToggleStartMinimized(e.target.checked)}
        />
        <span>Start minimized</span>
      </label>

      <label className={LABEL_CLASS}>
        <input
          type="checkbox"
          checked={Boolean(state?.backupOnExit)}
          disabled={busy || !state}
          onChange={(e) => void handleBackupSetting('onExit', e.target.checked)}
        />
        <span>Back up on exit</span>
      </label>

      <label className={LABEL_CLASS}>
        <input
          type="checkbox"
          checked={state?.backupSchedule === 'daily'}
          disabled={busy || !state}
          onChange={(e) => void handleBackupSetting('schedule', e.target.checked)}
        />
        <span>Daily backup</span>
      </label>

      <div className={`flex ${CLASSES.C}`}>
        {(['backups', 'logs'] as const).map((kind) => (
          <button
            key={kind}
            type="button"
            disabled={busy || !state}
            onClick={() => void handleOpenFolder(kind)}
            className={`${BUTTON_CLASS} border disabled:opacity-50`}
          >
            Open {kind === 'backups' ? 'Backups' : 'Logs'} Folder
          </button>
        ))}
      </div>
    </div>
  );
}
