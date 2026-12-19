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
    <label>
      What were you doing?
      <textarea id="keeper-action" />
      Optional. Goes in report.
    </label>
  );
}

export function readKeeperAction(): string {
  return (document.getElementById('keeper-action') as HTMLTextAreaElement).value;
}
