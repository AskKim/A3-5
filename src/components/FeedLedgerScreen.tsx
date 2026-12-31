/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Feed Ledger screen (inventory, allocations, biosecurity, recall exposure, and manufacturer directory).
 * PART 2 — FOR AI / DEVELOPERS: Thin host wrapper mounting `<PedigreeHostUiBridge>` around
 * `@askkim/pedigree-feed/FeedLedgerScreen` and injecting the host OCR adapter port.
 */

import type { ComponentProps } from 'react';
import { FeedLedgerScreen as PluginFeedLedgerScreen } from '@askkim/pedigree-feed/FeedLedgerScreen';
import { captureFeedTagWithPreCompressionOcr } from '../app/ports/feedTagOcr';
import { PedigreeHostUiBridge } from './PedigreeHostUiBridge';

export type FeedLedgerScreenProps = ComponentProps<typeof PluginFeedLedgerScreen>;

export function FeedLedgerScreen(props: FeedLedgerScreenProps) {
  return (
    <PedigreeHostUiBridge>
      <PluginFeedLedgerScreen
        {...props}
        captureFeedTagWithPreCompressionOcr={
          props.captureFeedTagWithPreCompressionOcr ??
          ((file, onProgress) => captureFeedTagWithPreCompressionOcr(file, onProgress as never))
        }
      />
    </PedigreeHostUiBridge>
  );
}
