/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One shared warning box for the animal editor's save-time alerts.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational only: takes an icon, tone, headline, detail and action buttons; the modal owns every state and handler.
 */

import React, { type RefObject } from 'react';
import type { LucideIcon } from 'lucide-react';
import { INK_BODY_CLASS, INK_SEMIBOLD_CLASS, ROW_END_CLASS } from './animalEditorClasses';

export interface EditorWarningAction {
  label: string;
  onClick: () => void;
  primary?: boolean;
  buttonRef?: RefObject<HTMLButtonElement | null>;
}

/** One shared warning box for the editor's save-time alerts. */
export function EditorWarning({
  icon: Icon,
  tone,
  headline,
  detail,
  actions,
  disabled,
  className = '',
  style,
}: {
  icon: LucideIcon;
  tone?: 'danger';
  headline: string;
  detail: string;
  actions: EditorWarningAction[];
  disabled?: boolean;
  className?: string;
  style?: React.CSSProperties;
}) {
  const danger = tone === 'danger';
  return (
    <div
      role="alert"
      style={style}
      className={`${className} p-4 rounded-xl bg-[var(--workspace-terracotta-tint)] border ${danger ? 'border-[var(--workspace-danger)]' : 'border-[var(--workspace-terracotta)]'} space-y-3 text-xs`}
    >
      <div className="flex items-start gap-2.5">
        <Icon
          className={`w-5 h-5 mt-0.5 shrink-0 ${danger ? 'text-[var(--workspace-danger)]' : 'text-[var(--workspace-terracotta)]'}`}
          aria-hidden="true"
        />
        <div className="space-y-1">
          <div className={INK_SEMIBOLD_CLASS}>{headline}</div>
          <p className={INK_BODY_CLASS}>{detail}</p>
        </div>
      </div>
      <div className={ROW_END_CLASS}>
        {actions.map((action) => (
          <button
            key={`${action.label}-${action.primary ? 'primary' : 'secondary'}`}
            ref={action.buttonRef}
            type="button"
            disabled={disabled}
            onClick={action.onClick}
            className={
              action.primary
                ? 'min-h-[36px] px-3.5 py-1.5 rounded-lg bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)] text-xs font-semibold hover:opacity-95 disabled:opacity-55'
                : 'min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-medium hover:bg-[var(--workspace-subtle)] disabled:opacity-55'
            }
          >
            {action.label}
          </button>
        ))}
      </div>
    </div>
  );
}
