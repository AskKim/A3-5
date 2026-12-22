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
    <label className="block space-y-1 text-xs text-[var(--workspace-ink)]">
      <span className="block font-semibold">What were you doing?</span>
      <textarea
        id="keeper-action"
        rows={2}
        className="block w-full min-h-16 px-2.5 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
      />
      <span className="block text-[11px] text-[var(--workspace-muted)]">
        Optional. Type what you did. It goes in the report.
      </span>
    </label>
  );
}

export function readKeeperAction(): string {
  const el = typeof document !== 'undefined' ? document.getElementById('keeper-action') : null;
  return el instanceof HTMLTextAreaElement ? el.value : '';
}
