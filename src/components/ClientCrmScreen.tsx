/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Client CRM, waitlist, reservations, sales ledger, and breeder contacts screen.
 * PART 2 — FOR AI / DEVELOPERS: Thin host wrapper mounting `<PedigreeHostUiBridge>` around
 * `@askkim/pedigree-crm/ClientCrmScreen`.
 */

import type { ComponentProps } from 'react';
import { ClientCrmScreen as PluginClientCrmScreen } from '@askkim/pedigree-crm/ClientCrmScreen';
import { PedigreeHostUiBridge } from './PedigreeHostUiBridge';

export type ClientCrmScreenProps = ComponentProps<typeof PluginClientCrmScreen>;

export function ClientCrmScreen(props: ClientCrmScreenProps) {
  return (
    <PedigreeHostUiBridge>
      <PluginClientCrmScreen {...props} />
    </PedigreeHostUiBridge>
  );
}
