/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The shared collapsible Settings section frame: heading, summary badge and open state.
 * PART 2 — FOR AI / DEVELOPERS: Shared markup for the Settings accordion sections; each section passes its own panel body as children.
 */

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
      className="scroll-mt-4 bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-3xl p-5 sm:p-6 space-y-5 shadow-xs"
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={`${baseId}-panel-${id}`}
        onClick={onToggle}
        className="w-full text-left flex items-start justify-between gap-3 group"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id={`${baseId}-heading-${id}`}
              className="font-display text-lg font-bold text-[var(--workspace-ink)] flex items-center gap-2"
            >
              <Icon className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
              <span>{title}</span>
            </h2>
            {meta !== undefined && (
              <span
                className={`font-mono text-[11px] text-[var(--workspace-muted)]${metaClass ? ` ${metaClass}` : ''}`}
              >
                {meta}
              </span>
            )}
          </div>
          {note !== undefined && (
            <p className="text-[11px] text-[var(--workspace-muted)] mt-0.5">{note}</p>
          )}
          <p className="text-xs text-[var(--workspace-muted)] mt-0.5">{description}</p>
        </div>
        <span className="inline-flex items-center shrink-0 text-[var(--workspace-muted)] group-hover:text-[var(--workspace-ink)] pt-1">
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
          className="space-y-5 pt-4 border-t border-[var(--workspace-border)]"
        >
          {children}
        </div>
      )}
    </section>
  );
}
