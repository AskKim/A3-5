/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A one-page card that tells a friend how to get the app and start. The
 * newest-build check runs only when the keeper presses the Check button.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Mounted inside the Getting Started route chunk, so the card prints and reads offline. The
 * `installerBuilds` module is loaded by dynamic import only inside the Check click handler, never
 * on mount; its build list is grouped into the existing `bk` chunk so no new chunk is emitted.
 */

import { useState } from 'react';

const CARD_BUTTON =
  'min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs font-semibold inline-flex items-center';

export function HelpAFriendCard({ onBack }: { onBack: () => void }) {
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const address =
    typeof window === 'undefined' ? '' : `${window.location.origin}${import.meta.env.BASE_URL}`;

  async function check() {
    setBusy(true);
    setStatus(null);
    try {
      // The dev preview already ships the Admin host and its installer-build reader in one
      // existing chunk, so reuse it there; a keeper build loads the public reader on its own.
      const adminActive =
        typeof __PEDIGREE_ADMIN_STATUS__ === 'string' && __PEDIGREE_ADMIN_STATUS__ === 'active';
      const snap = adminActive
        ? await (await import('../app/adminViewHost')).buildAdminInstallerBuildsPageServices().fetchBuilds()
        : await (await import('../app/installerBuilds')).fetchInstallerBuilds();
      if (!snap.ok) {
        setStatus(snap.message);
      } else {
        setStatus(
          snap.builds
            .map((build) =>
              build.state === 'fresh'
                ? `${build.workflow.label}: newest build is ready.`
                : `${build.workflow.label}: no fresh build yet.`
            )
            .join(' ')
        );
      }
    } catch {
      // Offline or a failed chunk load keeps the card readable with this plain note.
      setStatus('Could not check now. The card still works offline.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <p className="text-sm font-semibold">Help a Friend Get Started</p>
        <ol className="list-decimal pl-5 space-y-1 text-xs leading-relaxed">
          <li>
            Open this address on the friend&apos;s phone or computer:{' '}
            <span className="font-mono break-all">{address}</span>
          </li>
          <li>
            In the browser menu, choose <strong>Add to Home Screen</strong> or{' '}
            <strong>Install app</strong>. On Android you can also install the APK, and on Windows
            the installer.
          </li>
          <li>
            Follow Getting Started: choose Rabbit, then a sample herd or an empty workspace, then
            name the farm.
          </li>
          <li>Everything stays on that device. No upload and no account.</li>
          <li>To move records later, save a backup file and open it on the new device.</li>
        </ol>
      </div>
      <div className="flex flex-wrap items-center gap-2 print:hidden">
        <button type="button" onClick={() => window.print()} className={`min-h-[44px] ${CARD_BUTTON}`}>
          Print this card
        </button>
        <button
          type="button"
          onClick={() => void check()}
          disabled={busy}
          className={`min-h-[44px] ${CARD_BUTTON} disabled:opacity-50`}
        >
          {busy ? 'Checking…' : 'Check newest builds'}
        </button>
        <button type="button" onClick={onBack} className={`min-h-[44px] ${CARD_BUTTON}`}>
          Back
        </button>
      </div>
      {status && (
        <p role="status" className="text-xs text-[var(--workspace-muted)] print:hidden">
          {status}
        </p>
      )}
    </div>
  );
}
