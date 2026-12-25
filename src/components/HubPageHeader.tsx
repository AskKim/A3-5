/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The heading row shared by the species module hubs: back control on the
 * right, icon and title on the left, and one line of description under the title.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `HubPageHeader` renders the repeated `<header>` used by the Genetics, Calendar and E-Legs
 * module hubs. It keeps the same element tree, class names and `#page-title` heading id, and
 * accepts the text-size classes as props where a hub differed (Calendar uses `text-base`).
 */
import { ArrowLeft, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export interface HubPageHeaderProps {
  /** Icon shown inline before the title. */
  icon: LucideIcon;
  /** The screen title, usually `<Name> — <species>`. */
  title: ReactNode;
  /** The one-line description under the title. */
  description: ReactNode;
  /** Returns to the species hub. */
  onBack: () => void;
  /** Classes for the description paragraph; defaults to the small muted line. */
  descriptionClassName?: string;
  /** Text size class for the back button; defaults to `text-xs`. */
  backTextClassName?: string;
  /** Back button label; defaults to `Back to Home`. */
  backLabel?: string;
}

export function HubPageHeader({
  icon: Icon,
  title,
  description,
  onBack,
  descriptionClassName = 'text-xs text-[var(--workspace-muted)]',
  backTextClassName = 'text-xs',
  backLabel = 'Back to Home',
}: HubPageHeaderProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <h1
          id="page-title"
          className="font-display text-2xl font-semibold text-[var(--workspace-ink)] inline-flex items-center gap-2"
        >
          <Icon className="w-5 h-5 text-[var(--workspace-sage)]" aria-hidden="true" />
          {title}
        </h1>
        <p className={descriptionClassName}>{description}</p>
      </div>
      <button
        type="button"
        onClick={onBack}
        className={`min-h-[40px] px-3.5 py-1.5 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] ${backTextClassName} font-semibold inline-flex items-center gap-1.5`}
      >
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
        {backLabel}
      </button>
    </header>
  );
}
