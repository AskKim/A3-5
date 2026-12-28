/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The "Print list" button beside the List / Gantt toggle on the species task
 * list. It opens the print preview of the open chores on one page, ready to carry to the barn.
 * PART 2 — FOR AI / DEVELOPERS: Owns the preview's open state so the dashboard screen keeps none of
 * it; the sheet itself is built by `domain/taskListPrint.ts`. The preview modal is loaded lazily, like
 * the Scheduler Gantt beside it, so the hub's chunk does not grow. The paper does not come back into
 * the app: there is no import, scan or tick-back path here.
 */

import { Printer } from 'lucide-react';
import { ComponentProps, Suspense, useMemo, useState } from 'react';
import type { SpeciesProfile, WorkspaceSettings, WorkspaceTask } from '../../domain/models';
import { buildTaskListPrintHtml } from '../../domain/taskListPrint';
import { InlineChunkBoundary, retryableLazyNamedRoute } from '@utils/lazyRoute';

const PrintPreviewModal = retryableLazyNamedRoute<
  ComponentProps<typeof import('../PrintPreviewModal')['PrintPreviewModal']>
>(() => import('../PrintPreviewModal'), 'PrintPreviewModal', 'Task list print preview');

interface SpeciesTaskListPrintButtonProps {
  /** The species tasks — the builder keeps the open ones, soonest due first. */
  tasks: WorkspaceTask[];
  speciesProfile: SpeciesProfile;
  settings: WorkspaceSettings;
}

export function SpeciesTaskListPrintButton({
  tasks,
  speciesProfile,
  settings,
}: SpeciesTaskListPrintButtonProps) {
  const [previewOpen, setPreviewOpen] = useState(false);
  const speciesName = speciesProfile.name;
  const workspaceName = settings.workspaceName;

  const document = useMemo(
    () =>
      previewOpen
        ? buildTaskListPrintHtml({ speciesName, workspaceName, tasks })
        : null,
    [previewOpen, speciesName, workspaceName, tasks]
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setPreviewOpen(true)}
        aria-haspopup="dialog"
        title="Print this list on one page for the barn"
        className="min-h-[44px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] text-[var(--workspace-ink)] text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap hover:bg-[var(--workspace-subtle)]"
      >
        <Printer className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Print list</span>
      </button>
      {document && (
        <InlineChunkBoundary label="the task list print preview">
          <Suspense fallback={null}>
            <PrintPreviewModal
              title={document.title}
              filename={document.filename}
              htmlContent={document.html}
              onClose={() => setPreviewOpen(false)}
            />
          </Suspense>
        </InlineChunkBoundary>
      )}
    </>
  );
}
