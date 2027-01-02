/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The 2C calendar file import card with its review button.
 * PART 2 — FOR AI / DEVELOPERS: Extracted verbatim from HubImportsPanel.tsx (spaghetti audit HIGH).
 */
import { CalendarDays } from 'lucide-react';
import { CLASSES } from './hubClasses';
import { HUB_SAGE_ICON_CLASS } from './HubHeader';
import { HUB_CLASS_10, HUB_CLASS_11, HUB_CLASS_7 } from './hubImportsClasses';

export interface HubCalendarImportSectionProps {
  onOpenCalendarImport: () => void;
}

export function HubCalendarImportSection({ onOpenCalendarImport }: HubCalendarImportSectionProps) {
  return (
    <>
    {/* Part 2C: Calendar File Import */}
    <div className={`bg-[var(--workspace-surface)] ${CLASSES.a} rounded-2xl p-5 sm:p-6 space-y-3`}>
      <div className="space-y-1">
        <div className={HUB_CLASS_7}>
          2C · Calendar File Import
        </div>
        <h3 className={HUB_CLASS_11}>
          Match tasks from your breeding calendar
        </h3>
        <p className={HUB_CLASS_10}>
          Read an <span className="font-mono">.ICS</span> file, see which entries became pairings the
          app recognized, and fix the ones it could not place. The review writes nothing on its own.
        </p>
      </div>
      <button
        type="button"
        onClick={onOpenCalendarImport}
        className={`${CLASSES.H} border ${CLASSES.g} ${CLASSES.o} ${CLASSES.y} justify-center gap-1.5`}
      >
        <CalendarDays className={HUB_SAGE_ICON_CLASS} aria-hidden="true" />
        <span>Review a Calendar (.ICS) File</span>
      </button>
    </div>
    </>
  );
}
