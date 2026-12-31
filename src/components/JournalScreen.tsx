/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Personal Journal screen.
 * PART 2 — FOR AI / DEVELOPERS: Thin host wrapper mounting `<PedigreeHostUiBridge>` around
 * `@askkim/pedigree-journal/JournalScreen`.
 */

import type { ComponentProps } from 'react';
import { JournalScreen as PluginJournalScreen } from '@askkim/pedigree-journal/JournalScreen';
import { PedigreeHostUiBridge } from './PedigreeHostUiBridge';

export type JournalScreenProps = ComponentProps<typeof PluginJournalScreen>;

export function JournalScreen(props: JournalScreenProps) {
  return (
    <PedigreeHostUiBridge>
      <PluginJournalScreen {...props} />
    </PedigreeHostUiBridge>
  );
}
