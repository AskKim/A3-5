/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The "Print task list" button on the Tasks screen. It opens the print preview
 * of the tasks the screen is showing right now — the same filter and order — ready to carry to the
 * barn.
 * PART 2 — FOR AI / DEVELOPERS: Builds the sheet with `domain/tasksScreenPrint.ts`;
 * `PrintPreviewButton` owns the preview's open state and the static-imported modal. The Tasks
 * screen is itself a lazy route, so boot pays none of it. The paper does not come back into the
 * app: there is no import, scan or tick-back path here.
 */

import { useMemo } from 'react';
import type { Animal, WorkspaceSettings, WorkspaceTask } from '../../domain/models';
import { buildTasksScreenPrintHtml } from '../../domain/tasksScreenPrint';
import { PrintPreviewButton } from '../PrintPreviewButton';

interface TasksPrintButtonProps {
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
  const workspaceName = settings.workspaceName;

  const document = useMemo(
    () =>
      buildTasksScreenPrintHtml({
        tasks,
        speciesName,
        workspaceName,
        filterLabel,
        herdById,
      }),
    [tasks, speciesName, workspaceName, filterLabel, herdById]
  );

  return (
    <PrintPreviewButton
      label="Print task list"
      title="Print the tasks shown on this screen: title, due date, category, priority and linked animal"
      document={document}
    />
  );
}
