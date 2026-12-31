/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Judge Notebook screen (assignments, bids, contracts, clubs, expenses, and mileage).
 * PART 2 — FOR AI / DEVELOPERS: Thin host wrapper mounting `<PedigreeHostUiBridge>` around
 * `@askkim/pedigree-judge/JudgeNotebookScreen` so the plugin reads `DialogShell`,
 * `PrintPreviewModal`, `downloadTextFile`, and `isAppRouteEnabled` from context without pulling
 * `PedigreeHostUiBridge` into the keeper release bundle.
 */

import type { ComponentProps } from 'react';
import { JudgeNotebookScreen as PluginJudgeNotebookScreen } from '@askkim/pedigree-judge/JudgeNotebookScreen';
import { PedigreeHostUiBridge } from './PedigreeHostUiBridge';

export type JudgeNotebookScreenProps = ComponentProps<typeof PluginJudgeNotebookScreen>;

export function JudgeNotebookScreen(props: JudgeNotebookScreenProps) {
  return (
    <PedigreeHostUiBridge>
      <PluginJudgeNotebookScreen {...props} />
    </PedigreeHostUiBridge>
  );
}