/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The optional "What were you doing?" box on crash and recovery screens, and the reader that collects its text for the report.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Shared crash/recovery keeper-action field (`CRASH-REPORT-6`). Uncontrolled so typing never
 * re-renders a broken screen; only one crash/recovery screen shows at a time, so the id is fixed.
 */

export function KeeperActionField() {
  return (
    <label className="block space-y-1.5 text-xs text-(--workspace-ink,#241e18)">
      <span className="block font-semibold">What were you doing?</span>
      <textarea
        id="keeper-action"
        rows={2}
        placeholder="Optional — e.g. opened Rabbit breeding page"
        className="block w-full min-h-16 px-3 py-2 rounded-lg bg-(--workspace-canvas,#f2e9da) border border-(--workspace-border,#cfc0a8) text-sm text-(--workspace-ink,#241e18) placeholder:text-(--workspace-muted,#63584a)"
      />
      <span className="block text-xs text-(--workspace-muted,#63584a)">
        Optional. Added to your crash report if you send or download one.
      </span>
    </label>
  );
}

export function readKeeperAction(): string {
  const el = typeof document !== 'undefined' ? document.getElementById('keeper-action') : null;
  return el instanceof HTMLTextAreaElement ? el.value : '';
}
