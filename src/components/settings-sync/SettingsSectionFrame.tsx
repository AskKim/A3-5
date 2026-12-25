/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The shared collapsible Settings section frame: heading, summary badge and open state.
 * PART 2 — FOR AI / DEVELOPERS: Shared markup for the Settings accordion sections; each section passes its own panel body as children.
 */

import { CLASSES } from './settingsClasses';
import { ChevronDown, ChevronUp, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import type { SettingsSectionId } from './settingsSyncTypes';

export function SettingsSectionFrame({
  baseId,
  id,
  icon: Icon,
  title,
  meta,
  metaClass,
  note,
  description,
  open,
  onToggle,
  children,
}: {
  baseId: string;
  id: SettingsSectionId;
  icon: LucideIcon;
  title: ReactNode;
  meta?: ReactNode;
  metaClass?: string;
  note?: ReactNode;
  description: ReactNode;
  open: boolean;
  onToggle: () => void;
  children?: ReactNode;
}) {
  return (
    <section
      id={`${baseId}-section-${id}`}
      aria-labelledby={`${baseId}-heading-${id}`}
      className={`scroll-mt-4 ${CLASSES.t} ${CLASSES.D}`}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={`${baseId}-panel-${id}`}
        onClick={onToggle}
        className={CLASSES.O}
      >
        <div className="min-w-0 flex-1">
          <div className={`flex ${CLASSES.C}`}>
            <h2
              id={`${baseId}-heading-${id}`}
              className={CLASSES.y}
            >
              <Icon className={`w-4 h-4 ${CLASSES.q}`} aria-hidden="true" />
              <span>{title}</span>
            </h2>
            {meta !== undefined && (
              <span
                className={`font-mono ${CLASSES.b}${metaClass ? ` ${metaClass}` : ''}`}
              >
                {meta}
              </span>
            )}
          </div>
          {note !== undefined && (
            <p className={`${CLASSES.b} mt-0.5`}>{note}</p>
          )}
          <p className={`${CLASSES.E} mt-0.5`}>{description}</p>
        </div>
        <span className={`inline-flex ${CLASSES.u}`}>
          {open ? (
            <ChevronUp className="w-4 h-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4" aria-hidden="true" />
          )}
        </span>
      </button>

      {open && (
        <div
          id={`${baseId}-panel-${id}`}
          className={`space-y-5 pt-4 ${CLASSES.f}`}
        >
          {children}
        </div>
      )}
    </section>
  );
}
