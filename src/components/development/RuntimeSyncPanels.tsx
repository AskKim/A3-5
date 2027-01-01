/**
 * PART 1 — FOR HUMANS: Runtime & Sync workspace entry; the panel bodies live in sibling files.
 * PART 2 — FOR AI / DEVELOPERS: Runtime & Sync workspace entry; the panel bodies live in sibling files.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Runtime & Sync workspace entry; the panel bodies live in sibling files.
 */

import { RUNTIME_CLS } from './runtimeSyncShared';
import type { RuntimeSyncWorkspaceProps } from './runtimeSyncShared';
import { ConnectivityClockPanel } from './RuntimeSyncConnectivityPanel';
import { UpdatePolicyPanel } from './RuntimeSyncUpdatePolicyPanel';
import { BrowserMatrixPanel } from './RuntimeSyncBrowserMatrixPanel';
import { HandlesFreezePanel } from './RuntimeSyncHandlesFreezePanel';
import { OutboxPanel } from './RuntimeSyncOutboxPanel';

export function RuntimeSyncWorkspace(props: RuntimeSyncWorkspaceProps) {
  return (
    <div
      role="tabpanel"
      id={`${props.baseId}-panel-runtime`}
      aria-labelledby={`${props.baseId}-tab-runtime`}
      className="space-y-5"
    >
      <div className={RUNTIME_CLS.y}>
        {ConnectivityClockPanel(props)}
        {UpdatePolicyPanel(props)}
      </div>
      {BrowserMatrixPanel(props)}
      <div className={RUNTIME_CLS.y}>
        {HandlesFreezePanel(props)}
        {OutboxPanel(props)}
      </div>
    </div>
  );
}
