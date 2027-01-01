/**
 * PART 1 — FOR HUMANS: Shared header button for the Runtime & Sync panels.
 * PART 2 — FOR AI / DEVELOPERS: Shared header button for the Runtime & Sync panels.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Shared header button for the Runtime & Sync panels.
 */

import type { ReactNode } from 'react';
import { CLASSES } from './developmentClasses';
import { RUNTIME_CLS } from './runtimeSyncShared';
import type { RuntimeSyncWorkspaceProps } from './runtimeSyncShared';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface RuntimeSyncPanelHeaderProps {
  baseId: string;
  subunitId: keyof RuntimeSyncWorkspaceProps['subunitOpen'];
  panelId: string;
  headingId: string;
  title: ReactNode;
  statusClassName: string;
  status: ReactNode;
  description: ReactNode;
  icons: ReactNode;
  subunitOpen: RuntimeSyncWorkspaceProps['subunitOpen'];
  toggleSubunit: RuntimeSyncWorkspaceProps['toggleSubunit'];
}

export const RuntimeSyncPanelHeader = ({
  baseId,
  subunitId,
  panelId,
  headingId,
  title,
  statusClassName,
  status,
  description,
  icons,
  subunitOpen,
  toggleSubunit,
}: RuntimeSyncPanelHeaderProps) => (
  <button
    type="button"
    aria-expanded={subunitOpen[subunitId]}
    aria-controls={`${baseId}-${panelId}`}
    onClick={() => toggleSubunit(subunitId)}
    className={CLASSES.D}
  >
    <div className="min-w-0 flex-1">
      <div className={RUNTIME_CLS.i}>
        <h2 id={`${baseId}-${headingId}`} className={RUNTIME_CLS.f}>
          {title}
        </h2>
        <span className={statusClassName}>{status}</span>
      </div>
      <p className={RUNTIME_CLS.k}>{description}</p>
    </div>
    <span className={RUNTIME_CLS.b}>
      {icons}
      {subunitOpen[subunitId] ? (
        <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
      ) : (
        <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
      )}
    </span>
  </button>
);
