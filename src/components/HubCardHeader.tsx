/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The top row of a species hub card — the drag handle, the title area and
 * the actions on the right.
 * PART 2 — FOR AI / DEVELOPERS: One shared header for the five species hub card blocks. It keeps
 * the original wrapper classes, drag handle markup and action spacing at every site.
 */

import type { ReactNode } from 'react';
import { GripVertical } from 'lucide-react';

interface HubCardHeaderProps {
  children: ReactNode;
  actions: ReactNode;
  actionsGap?: 2 | 1.5;
  reorderControls?: ReactNode;
}

const ACTIONS_CLASS = {
  2: 'flex flex-wrap items-center gap-2 max-w-full',
  1.5: 'flex flex-wrap items-center gap-1.5 max-w-full',
} as const;

export function HubCardHeader({
  children,
  actions,
  actionsGap = 2,
  reorderControls,
}: HubCardHeaderProps) {
  const titleWithHandle = (
    <div className="flex items-start gap-1.5 flex-1 min-w-0">
      <span
        title="Drag block to reorder"
        className="text-[var(--workspace-muted)] cursor-grab active:cursor-grabbing hidden sm:inline-flex mt-1 shrink-0"
        aria-hidden="true"
      >
        <GripVertical className="w-4 h-4" />
      </span>
      <div className="min-w-0">{children}</div>
    </div>
  );

  if (reorderControls) {
    return (
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-2">
          {titleWithHandle}
          <div className="shrink-0">{reorderControls}</div>
        </div>
        {actions ? <div className={ACTIONS_CLASS[actionsGap]}>{actions}</div> : null}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="flex items-start gap-1.5 min-w-0">
        <span
          title="Drag block to reorder"
          className="text-[var(--workspace-muted)] cursor-grab active:cursor-grabbing hidden sm:inline-flex mt-1 shrink-0"
          aria-hidden="true"
        >
          <GripVertical className="w-4 h-4" />
        </span>
        <div className="min-w-0">{children}</div>
      </div>

      <div className={ACTIONS_CLASS[actionsGap]}>{actions}</div>
    </div>
  );
}
