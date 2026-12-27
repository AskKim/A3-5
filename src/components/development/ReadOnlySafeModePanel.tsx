/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Developer page switch for Read-Only Safe Mode. It turns the mode on and
 * asks once before turning it off.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * One of the two keeper doors to the hidden `read-only-safe-mode` module (the other is the
 * `?safe=1` recovery link in `DeveloperRescueLink`). It reads and writes the browser-local module
 * override directly, and mirrors the reason key so the state helper outside this lazy chunk sees the
 * same mode; this keeps the Developer route chunk free of a shared safe-mode state chunk.
 */
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  isModulePanelOn,
  setSandboxModuleOverride,
  subscribeSandboxModuleOverrides,
} from '../../app/moduleHiderIds';

const MODULE_ID = 'read-only-safe-mode';
const REASON_KEY = 'pedigree.readOnlySafeMode.reason.v1';
const BUTTON_CLASS = 'min-h-11 min-w-11 border-2 border-black bg-white px-3 py-2';

export function ReadOnlySafeModePanel() {
  const active = useSyncExternalStore(
    subscribeSandboxModuleOverrides,
    () => isModulePanelOn(MODULE_ID),
    () => false
  );
  const [confirming, setConfirming] = useState(false);
  const cancelRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!confirming) return;
    cancelRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setConfirming(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [confirming]);

  const handleEnable = () => {
    setSandboxModuleOverride(MODULE_ID, 'active');
    try {
      localStorage.setItem(REASON_KEY, 'developer-page');
    } catch {
      // Blocked storage: the module override still carries the mode.
    }
    setConfirming(false);
  };

  const handleExit = () => {
    setSandboxModuleOverride(MODULE_ID, null);
    try {
      localStorage.removeItem(REASON_KEY);
    } catch {
      // Blocked storage: the module override still carries the mode.
    }
    try {
      const url = new URL(location.href);
      if (url.searchParams.get('safe') === '1') {
        url.searchParams.delete('safe');
        history.replaceState(history.state, '', `${url.pathname}${url.search}${url.hash}`);
      }
    } catch {
      // Blocked history API: the address keeps its harmless query.
    }
    setConfirming(false);
  };

  return (
    <section className="border-2 border-black bg-white p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2>Read-Only Safe Mode</h2>
        <span className="text-xs font-semibold">{active ? 'Safe Mode on' : 'Safe Mode off'}</span>
      </div>
      {active ? (
        confirming ? (
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <span className="text-xs font-semibold">Turn off safe mode?</span>
            <button ref={cancelRef} onClick={() => setConfirming(false)} className={BUTTON_CLASS}>
              Cancel
            </button>
            <button onClick={handleExit} className={BUTTON_CLASS}>
              Yes, allow saves
            </button>
          </div>
        ) : (
          <button onClick={() => setConfirming(true)} className={BUTTON_CLASS}>
            Exit Safe Mode
          </button>
        )
      ) : (
        <button onClick={handleEnable} className={BUTTON_CLASS}>
          Turn on Safe Mode
        </button>
      )}
    </section>
  );
}
