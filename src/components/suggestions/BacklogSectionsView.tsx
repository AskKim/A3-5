/** @license SPDX-License-Identifier: AGPL-3.0-or-later */
/**
 *
 * PART 1 — FOR HUMANS: The Suggestions Backlog list view: section cards, severity descriptions and links to the backlog file.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational component module; state and handlers stay in its host or hook.
 */

import { memo } from 'react';
import { type BacklogSection, SUGGESTIONS_BACKLOG_PATH } from '../../domain/suggestionsBacklog';
import { CLASSES } from './shared';

export interface BacklogSectionsViewProps {
  sections: readonly BacklogSection[];
  isEmptyBacklog: boolean;
  searchQuery: string;
  onClearSearch: () => void;
}

export const BacklogSectionsView = memo(function BacklogSectionsView({
  sections,
  isEmptyBacklog,
  searchQuery,
  onClearSearch,
}: BacklogSectionsViewProps) {
  if (isEmptyBacklog) {
    return (
      <div className="p-5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs text-[var(--workspace-muted)] space-y-1">
        <div className="font-semibold text-[var(--workspace-ink)]">
          No Backlog Items Found in {SUGGESTIONS_BACKLOG_PATH}
        </div>
        <p>
          The bundled suggestion backlog file is currently empty or has no remaining items. Use the{' '}
          <strong className={CLASSES.f}>New Idea</strong> button above to capture new
          ideas offline.
        </p>
      </div>
    );
  }

  if (sections.length === 0) {
    return (
      <div className="p-5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs text-[var(--workspace-muted)] flex flex-wrap items-center justify-between gap-2">
        <span>No backlog items match &ldquo;{searchQuery.trim()}&rdquo;.</span>
        <button type="button" onClick={onClearSearch} className={CLASSES.a}>
          Clear search
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {sections.map((section) => (
        <section key={section.id} aria-label={section.title} className={CLASSES.b} >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className={CLASSES.m}>
              <h2 className="font-display text-xl font-semibold text-[var(--workspace-ink)]">
                {section.title}
              </h2>
              {section.subtitle && (
                <p className={CLASSES.h}>
                  {section.subtitle}
                </p>
              )}
            </div>
            <span className="font-mono text-xs tabular-nums text-[var(--workspace-sage)] font-semibold shrink-0">
              {section.items.length} {section.items.length === 1 ? 'item' : 'items'}
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {section.items.map((item) => (
              <article key={`${section.id}-${item.number}`} className="p-4 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2.5 flex flex-col">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[11px] font-mono text-[var(--workspace-muted)] tabular-nums">
                    <span className="text-[var(--workspace-sage)] font-semibold">
                      #{String(item.number).padStart(2, '0')}
                    </span>
                    {item.codeTag && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[var(--workspace-ink)] font-medium">{item.codeTag}</span>
                      </>
                    )}
                  </div>
                  <h3 className="font-display text-base font-semibold text-[var(--workspace-ink)] leading-snug">
                    {item.title}
                  </h3>
                </div>

                {item.details.length > 0 && (
                  <ul className="space-y-1.5 text-xs text-[var(--workspace-muted)] leading-relaxed list-disc pl-4">
                    {item.details.map((detail) => (
                      <li key={`${detail.lead ?? ''}:${detail.text}`}>
                        {detail.lead && (
                          <strong className={CLASSES.f}>{detail.lead}: </strong>
                        )}
                        <span>{detail.text}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
});
