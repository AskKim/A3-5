/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Morning Barn Briefing card. It always shows the full readable text
 * first, with optional Read Aloud audio below it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * T5-04b card. The briefing text is always rendered, even when the host has no speech engine;
 * ReadAloudControl is lazy-loaded so the card keeps the host chunk's static edges unchanged.
 */
import { Suspense, lazy, useId, useMemo } from 'react';
import {
  buildMorningBarnBriefing,
  type MorningBarnBriefingInput,
} from '../domain/morningBarnBriefing';

const ReadAloudControl = lazy(() => import('./ReadAloudControl'));

export function MorningBarnBriefingCard(props: MorningBarnBriefingInput) {
  const titleId = useId();
  const { todayIso, nowMs, speciesProfile, animals, tasks, breedings, careLogs, snapshot, lastBackupMeta } =
    props;
  const briefing = useMemo(
    () =>
      buildMorningBarnBriefing({
        todayIso,
        nowMs,
        speciesProfile,
        animals,
        tasks,
        breedings,
        careLogs,
        snapshot,
        lastBackupMeta,
      }),
    [todayIso, nowMs, speciesProfile, animals, tasks, breedings, careLogs, snapshot, lastBackupMeta]
  );

  return (
    <section
      aria-labelledby={titleId}
      className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3 space-y-3 break-words"
    >
      <div className="min-w-0 space-y-0.5">
        <h3 id={titleId} className="font-display text-base font-semibold text-[var(--workspace-ink)]">
          {briefing.title}
        </h3>
        <p className="text-xs text-[var(--workspace-muted)]">{briefing.dateLabel}</p>
      </div>
      <div className="space-y-2 text-sm leading-relaxed text-[var(--workspace-ink)]">
        {briefing.sections.map((section) => (
          <div key={section.heading} className="space-y-0.5">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-[var(--workspace-muted)]">
              {section.heading}
            </h4>
            <ul className="list-disc pl-5 space-y-0.5">
              {section.lines.map((line, index) => (
                <li key={`${section.heading}-${index}`}>{line}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <Suspense fallback={null}>
        <ReadAloudControl text={briefing.text} />
      </Suspense>
    </section>
  );
}
