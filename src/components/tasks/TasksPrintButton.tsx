/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The "Print task list" button on the Tasks screen. It opens the print preview
 * of the tasks the screen is showing right now — the same filter and order — ready to carry to the
 * barn.
 * PART 2 — FOR AI / DEVELOPERS: Owns the preview's open state so the Tasks screen keeps none of it;
 * the sheet itself is built by `domain/tasksScreenPrint.ts`. The preview modal is imported statically
 * here for the same reason as the Breeding Tick Sheet button: a second lazy import site for it split
 * shared chunks out of the audit build. The Tasks screen is itself a lazy route, so boot pays none of
 * it. The paper does not come back into the app: there is no import, scan or tick-back path here.
 */

import { Printer } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import type { Animal, WorkspaceSettings, WorkspaceTask } from '../../domain/models';
import { buildTasksScreenPrintHtml } from '../../domain/tasksScreenPrint';
import { PrintPreviewModal } from '../PrintPreviewModal';

export interface TasksPrintButtonProps {
  /** The tasks the screen is showing, already filtered and sorted. */
  tasks: readonly WorkspaceTask[];
  speciesName: string;
  settings: WorkspaceSettings;
  /** The filter the screen is on, shown in the sheet subject. */
  filterLabel?: string;
  /** The herd, so a linked task with a blank stored name still prints the animal's name. */
  herdById?: ReadonlyMap<string, Animal>;
}

export function TasksPrintButton({
  tasks,
  speciesName,
  settings,
  filterLabel,
  herdById,
}: TasksPrintButtonProps) {
  const [previewOpen, setPreviewOpen] = useState(false);
  const workspaceName = settings.workspaceName;

  const document = useMemo(
    () =>
      previewOpen
        ? buildTasksScreenPrintHtml({
            tasks,
            speciesName,
            workspaceName,
            filterLabel,
            herdById,
          })
        : null,
    [previewOpen, tasks, speciesName, workspaceName, filterLabel, herdById]
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setPreviewOpen(true)}
        aria-haspopup="dialog"
        title="Print the tasks shown on this screen: title, due date, category, priority and linked animal"
        className="min-h-[36px] px-3 py-1 rounded-xl border border-[var(--workspace-border)] text-[var(--workspace-ink)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap hover:bg-[var(--workspace-subtle)]"
      >
        <Printer className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Print task list</span>
      </button>
      {document && (
        <PrintPreviewModal
          title={document.title}
          filename={document.filename}
          htmlContent={document.html}
          onClose={() => setPreviewOpen(false)}
        />
      )}
    </>
  );
}
