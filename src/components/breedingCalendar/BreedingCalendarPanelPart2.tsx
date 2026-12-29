/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The breeding calendar summary strip: weather prompt, month event counts and legend.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Renders the pending weather ask, counts and legend from `BreedingCalendarPanelState`.
 */
import { SHARED_CLASS_1, SHARED_CLASS_10, SHARED_CLASS_11 } from './shared';
import type { BreedingCalendarPanelState } from './useBreedingCalendarPanel';

export function BreedingCalendarPanelPart2({ state }: { state: BreedingCalendarPanelState }) {
  return (
    <>
      {state.weatherPromptPending && (
        <p
          role="note"
          className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--workspace-muted)]"
        >
          Add a 7-day forecast? Optional, asked once; the Weather button turns it on.{' '}
          <button
            type="button"
            onClick={() => void state.answerWeatherPrompt()}
            className="min-h-[32px] px-2.5 rounded-lg border border-[var(--workspace-border)] text-[11px] font-semibold text-[var(--workspace-ink)]"
          >
            No thanks
          </button>
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums">
        <span className={SHARED_CLASS_1}>
          Month Events: <strong>{state.counts.eventCount}</strong>
        </span>
        <span className="px-2.5 py-1 rounded-lg bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)]/40 text-[var(--workspace-terracotta)]">
          Due: <strong>{state.counts.dueCount}</strong>
        </span>
        <span className="px-2.5 py-1 rounded-lg bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)]/40 text-[var(--workspace-sage)]">
          {state.speciesProfile.birthEventLabel}s: <strong>{state.counts.birthCount}</strong>
        </span>
        <span className={SHARED_CLASS_1}>
          Tasks: <strong>{state.counts.taskCount}</strong>
        </span>
        <span className={SHARED_CLASS_1}>
          Wean targets: <strong>{state.counts.weanCount}</strong>
        </span>
        <span className={SHARED_CLASS_1}>
          Bred: <strong>{state.counts.bredCount}</strong>
        </span>
        {state.showsOnCalendar && (
          <span className={SHARED_CLASS_1}>
            Shows: <strong>{state.counts.showCount}</strong>
          </span>
        )}
        {state.showsOnCalendar && (
          <span className="px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-[var(--workspace-muted)]">
            Entry deadlines: <strong>{state.counts.deadlineCount}</strong>
          </span>
        )}
      </div>
    </>
  );
}
