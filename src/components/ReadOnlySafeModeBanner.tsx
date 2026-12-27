/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The high-contrast strip that stays at the top while Read-Only Safe Mode is
 * on. It says why saves are off, offers Export Backup, Open Developer Tools and an inline-confirm
 * Exit Safe Mode.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Mounted once by `AppShellModals` and loaded lazily, so the banner code stays out of the boot
 * closure. It reads the domain safe-mode flag through `useSyncExternalStore`, subscribes to the
 * module override, and syncs a `?safe=1` recovery link into a stored reason plus the hidden
 * `read-only-safe-mode` module switch. Export Backup goes through the app-layer
 * `saveReadOnlySafeModeBackup`, which mirrors the existing local full-backup path; it never needs a data write.
 */
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { WorkspaceSnapshot } from '../domain/models';
import {
  READ_ONLY_SAFE_MODE_MESSAGE,
  isSafeModeActive,
  subscribeSafeMode,
} from '../domain/readOnlySafeMode';
import {
  exitReadOnlySafeMode,
  isReadOnlySafeModeModuleOn,
  syncReadOnlySafeModeModule,
} from '../app/readOnlySafeModeGate';
import { subscribeSandboxModuleOverrides } from '../app/moduleHiderIds';
import { saveReadOnlySafeModeBackup } from '../app/readOnlySafeModeBackup';

interface ReadOnlySafeModeBannerProps {
  snapshot: WorkspaceSnapshot;
  hydrateSnapshotForExport?: (
    targetSnapshot?: WorkspaceSnapshot,
    filterSpecies?: string
  ) => Promise<WorkspaceSnapshot>;
  onOpenDeveloperTools: () => void;
}

const ACTION_BUTTON_CLASS = 'min-h-11 min-w-11 rounded-lg border-2 border-black bg-white px-3 py-1.5';

export function ReadOnlySafeModeBanner({
  snapshot,
  hydrateSnapshotForExport,
  onOpenDeveloperTools,
}: ReadOnlySafeModeBannerProps) {
  const storedActive = useSyncExternalStore(subscribeSafeMode, isSafeModeActive, () => false);
  const moduleOn = useSyncExternalStore(
    subscribeSandboxModuleOverrides,
    isReadOnlySafeModeModuleOn,
    () => false
  );
  // The module override is the runtime truth (it also works when localStorage is blocked); the
  // domain flag adds `?safe=1` on first load until the effect below stores the reason.
  const active = moduleOn || storedActive;
  const [confirming, setConfirming] = useState(false);
  const cancelRef = useRef<HTMLButtonElement | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (active) syncReadOnlySafeModeModule();
  }, [active, moduleOn]);

  useEffect(() => {
    if (!confirming) return;
    cancelRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setConfirming(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [confirming]);

  if (!active || !moduleOn) return null;

  const handleExportBackup = async () => {
    setFeedback(null);
    try {
      const result = await saveReadOnlySafeModeBackup({
        liveSnapshot: snapshot,
        hydrateSnapshotForExport,
      });
      setFeedback(`Saved: ${result.filename}`);
    } catch (err) {
      // Show the backup failure inline so the keeper sees why no file was saved.
      setFeedback(err instanceof Error ? err.message : 'Could not save the backup.');
    }
  };

  const handleExit = () => {
    exitReadOnlySafeMode();
    setConfirming(false);
    setFeedback(null);
  };

  return (
    <div
      role="region"
      aria-label="Read-Only Safe Mode"
      className="fixed top-[calc(3.5rem_+_env(safe-area-inset-top,0px))] inset-x-0 z-(--z-lightbox) mx-auto flex max-w-5xl flex-wrap justify-between gap-2 border-2 border-black bg-yellow-300 px-3 py-2 text-xs font-semibold text-black"
    >
      <div className="min-w-0 flex-1 space-y-1">
        <p className="break-words">{READ_ONLY_SAFE_MODE_MESSAGE}</p>
        {feedback ? (
          <p className="break-words">
            {feedback}
          </p>
        ) : null}
      </div>
      {confirming ? (
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="text-xs font-semibold">Turn off safe mode?</span>
          <button ref={cancelRef} onClick={() => setConfirming(false)} className={ACTION_BUTTON_CLASS}>
            Cancel
          </button>
          <button onClick={handleExit} className={ACTION_BUTTON_CLASS}>
            Yes, allow saves
          </button>
        </div>
      ) : (
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <button onClick={() => void handleExportBackup()} className={ACTION_BUTTON_CLASS}>
            Export Backup
          </button>
          <button onClick={onOpenDeveloperTools} className={ACTION_BUTTON_CLASS}>
            Open Developer Tools
          </button>
          <button onClick={() => setConfirming(true)} className={ACTION_BUTTON_CLASS}>
            Exit Safe Mode
          </button>
        </div>
      )}
    </div>
  );
}
