/** @license SPDX-License-Identifier: AGPL-3.0-or-later */
/**
 *
 * PART 1 — FOR HUMANS: Suggestions Backlog screen: composes the backlog sections view and idea capture composer with the screen state hook.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational component module; state and handlers stay in its host or hook.
 */

import { ArrowLeft, Copy, Download, Lightbulb, Plus, Search, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { AdminSuggestionsServices } from '../domain/adminPluginTypes';
import { formatSanitizedIdeaForDisplay, getBacklogSectionSeverityDescription, MAX_CAPTURED_IDEAS_COUNT, SUGGESTIONS_BACKLOG_PATH } from '../domain/suggestionsBacklog';
import { formatReadableDate } from '../domain/models';
import { BacklogSectionsView } from './suggestions/BacklogSectionsView';
import { IdeaCaptureComposer } from './suggestions/IdeaCaptureComposer';
import { CLASSES } from './suggestions/shared';
import { useSuggestionsBacklogScreen } from './suggestions/useSuggestionsBacklogScreen';

interface SuggestionsBacklogScreenProps extends AdminSuggestionsServices {
  onBackToAdmin: () => void;
  onOpenRecoveryBackups?: () => void;
}

export function SuggestionsBacklogScreen(props: SuggestionsBacklogScreenProps) {
  const { onBackToAdmin, onOpenRecoveryBackups, ideasBacklog, backlogMarkdown, storageFullBannerMessage, isQuotaExceededError, reportStorageWriteFailure } = props;
  const state = useSuggestionsBacklogScreen(props);
  const [searchId, exportLock, isCaptureOpen, setIsCaptureOpen, capturedIdeas, ideasLoaded, ideasLoadFailed, ideasError, actionFeedback, confirmClear, setConfirmClear, searchQuery, setSearchQuery, selectedSectionId, setSelectedSectionId, parsedBacklog, loadIdeas, handleIdeaSaved, handleDeleteIdea, handleClearIdeas, handleCopyIdeas, handleExportMarkdown, handleExportJson, filteredSections, visibleItemCount, clearBacklogFilters] = state;
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const cancelClearRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (confirmClear) cancelClearRef.current?.focus();
  }, [confirmClear]);

  return (
    <div className="space-y-6 min-w-0 max-w-full">
      {/* Top Header, Breadcrumb & Primary Actions */}
      <header className={CLASSES.b}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0 flex-1">
            <nav aria-label="Suggestion Backlog breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono text-[var(--workspace-muted)]">
              <Lightbulb className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
              <span>Admin</span>
              <span aria-hidden="true">/</span>
              <span className="text-[var(--workspace-ink)] font-semibold">Suggestion Backlog</span>
              <span aria-hidden="true">·</span>
              <code className={CLASSES.f}>{SUGGESTIONS_BACKLOG_PATH}</code>
            </nav>

            <h1 id="page-title" className="font-display text-2xl font-semibold text-[var(--workspace-ink)]">
              Suggestion Backlog &amp; Idea Capture
            </h1>
            <p className="text-xs text-[var(--workspace-muted)] max-w-3xl leading-relaxed">
              Offline-ready viewer for Pedigree&apos;s saved suggestions backlog, paired
              with a sanitized local idea capture inbox for recording new roadmap notes in the workspace.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto max-w-full">
            <button type="button" onClick={onBackToAdmin} className="min-h-[44px] sm:min-h-[44px] max-w-full px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center justify-center gap-1.5" >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Back to Admin</span>
            </button>

            <button type="button" aria-expanded={isCaptureOpen} onClick={() => setIsCaptureOpen((prev) => !prev)} className="min-h-[44px] sm:min-h-[44px] max-w-full px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center justify-center gap-1.5" >
              <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>New Idea</span>
            </button>
          </div>
        </div>

        {/* Summary Telemetry Strip & Search / Section Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--workspace-border)]/70">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--workspace-muted)] tabular-nums">
            <span>
              <strong className={CLASSES.f}>{parsedBacklog.totalItems}</strong> backlog
              items
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="text-[var(--workspace-sage)]">{capturedIdeas.length}</strong> pending
              captured {capturedIdeas.length === 1 ? 'idea' : 'ideas'}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Showing <strong className={CLASSES.f}>{visibleItemCount}</strong>
            </span>
          </div>

          <div className="relative w-full sm:w-72">
            <label htmlFor={searchId} className="sr-only">
              Filter backlog suggestions
            </label>
            <Search className="w-3.5 h-3.5 text-[var(--workspace-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              id={searchId}
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter backlog items..."
              className="w-full min-h-[40px] sm:min-h-[44px] pl-8 pr-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs text-[var(--workspace-ink)]"
            />
          </div>
        </div>

        {parsedBacklog.sections.length > 1 && (
          <div role="tablist" aria-label="Filter backlog by priority section" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            <button type="button" role="tab" aria-selected={selectedSectionId === 'all'} onClick={() => setSelectedSectionId('all')} className={`min-h-[48px] px-3.5 py-2.5 rounded-xl text-left transition-colors flex flex-col justify-center gap-0.5 ${ selectedSectionId === 'all' ? CLASSES.g : CLASSES.d }`} >
              <span className={CLASSES.n}>
                All Sections ({parsedBacklog.totalItems})
              </span>
              <span className={`text-[11px] leading-snug ${ selectedSectionId === 'all' ? CLASSES.o : CLASSES.l }`} >
                Show every remaining severity and priority level
              </span>
            </button>
            {parsedBacklog.sections.map((section) => {
              const active = selectedSectionId === section.id;
              const severityDesc = getBacklogSectionSeverityDescription(section);
              return (
                <button key={section.id} type="button" role="tab" aria-selected={active} onClick={() => setSelectedSectionId(section.id)} className={`min-h-[48px] px-3.5 py-2.5 rounded-xl text-left transition-colors flex flex-col justify-center gap-0.5 ${ active ? CLASSES.g : CLASSES.d }`} >
                  <span className={CLASSES.n}>
                    {section.title.split(':')[0]} ({section.items.length})
                  </span>
                  <span className={`text-[11px] leading-snug ${ active ? CLASSES.o : CLASSES.l }`} >
                    {severityDesc}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {actionFeedback && (
          <div role="status" aria-live="polite" className="p-3 rounded-xl bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] text-xs text-[var(--workspace-ink)]">
            {actionFeedback}
          </div>
        )}

        {ideasError && (
          <div role="alert" className={`${CLASSES.c} space-y-2`}>
            <p>{ideasError}</p>
            {ideasLoadFailed && (
              <button type="button" onClick={loadIdeas} className={CLASSES.a}>
                Retry
              </button>
            )}
          </div>
        )}
      </header>

      {/* Isolated New Idea Capture Composer */}
      <IdeaCaptureComposer isOpen={isCaptureOpen} onClose={() => setIsCaptureOpen(false)} onOpenRecoveryBackups={onOpenRecoveryBackups} services={{ ideasBacklog, backlogMarkdown, storageFullBannerMessage, isQuotaExceededError, reportStorageWriteFailure, }} onIdeaSaved={handleIdeaSaved} />

      {/* Pending / Captured Ideas Section */}
      <section aria-label="Pending and Captured Ideas" className={CLASSES.b} >
        <div className={CLASSES.j}>
          <div className={CLASSES.m}>
            <h2 className="font-display text-xl font-semibold text-[var(--workspace-ink)] flex items-center gap-2">
              <Lightbulb className={CLASSES.k} aria-hidden="true" />
              <span>Pending / Captured Ideas</span>
            </h2>
            <p className={CLASSES.h}>
              Ongoing offline list stored locally (up to {MAX_CAPTURED_IDEAS_COUNT} entries). Copy
              or export when ready to merge into{' '}
              <code className="font-mono text-[var(--workspace-ink)]">{SUGGESTIONS_BACKLOG_PATH}</code>.
            </p>
          </div>

          <div className={CLASSES.i}>
            <button
              type="button"
              disabled={capturedIdeas.length === 0 || exportLock.isSubmitting}
              onClick={() => void handleCopyIdeas()}
              className="min-h-[44px] sm:min-h-[44px] px-3 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-45"
            >
              <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Copy / Export Ideas</span>
            </button>

            <button type="button" disabled={capturedIdeas.length === 0 || exportLock.isSubmitting} onClick={() => void handleExportMarkdown()} className={CLASSES.a}>
              <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Export .md</span>
            </button>

            <button type="button" disabled={capturedIdeas.length === 0 || exportLock.isSubmitting} onClick={() => void handleExportJson()} className={CLASSES.a}>
              <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Export .json</span>
            </button>

            {capturedIdeas.length > 0 && (
              <button
                type="button"
                disabled={exportLock.isSubmitting}
                onClick={() => setConfirmClear(true)}
                className="min-h-[44px] sm:min-h-[44px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold text-[var(--workspace-terracotta)] inline-flex items-center justify-center gap-1.5 disabled:opacity-45"
              >
                <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Clear All</span>
              </button>
            )}
          </div>
        </div>

        {confirmClear && (
          <div
            role="group"
            aria-label="Confirm clearing captured ideas"
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.stopPropagation();
                setConfirmClear(false);
              }
            }}
            className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] space-y-2 text-xs"
          >
            <p className={CLASSES.f}>
              Clear all {capturedIdeas.length} pending captured idea
              {capturedIdeas.length === 1 ? '' : 's'}? This cannot be undone.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" disabled={exportLock.isSubmitting} onClick={() => { setConfirmClear(false); void handleClearIdeas(); }} className="min-h-[44px] sm:min-h-[44px] px-3 py-1.5 rounded-xl bg-[var(--workspace-danger)] text-[var(--workspace-on-danger)] text-xs font-semibold disabled:opacity-45" >
                Confirm Clear All
              </button>
              <button
                ref={cancelClearRef}
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[44px] sm:min-h-[44px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs font-semibold"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {!ideasLoaded ? (
          <div className={CLASSES.e}>
            Loading offline captured ideas...
          </div>
        ) : ideasLoadFailed ? null : capturedIdeas.length === 0 ? (
          <div className={CLASSES.e}>
            No pending ideas captured yet. Tap <strong className={CLASSES.f}>New Idea</strong>{' '}
            above to record a suggestion offline.
          </div>
        ) : (
          <ul className="space-y-2.5">
            {capturedIdeas.map((idea) => (
              <li key={idea.id} className="p-3.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="font-mono text-[11px] text-[var(--workspace-muted)] tabular-nums">
                    Captured {formatReadableDate(idea.createdAtIso.slice(0, 10))}
                  </div>
                  <p className="text-xs sm:text-sm text-[var(--workspace-ink)] leading-relaxed break-words">
                    {formatSanitizedIdeaForDisplay(idea.text)}
                  </p>
                </div>

                {pendingDeleteId === idea.id ? (
                  <div role="group" aria-label="Confirm removing captured idea" className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setPendingDeleteId(null);
                        void handleDeleteIdea(idea.id);
                      }}
                      className="min-h-[44px] px-3 py-1.5 rounded-lg bg-[var(--workspace-danger)] text-[var(--workspace-on-danger)] text-[11px] font-medium inline-flex items-center justify-center"
                    >
                      Confirm Remove
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDeleteId(null)}
                      className="min-h-[44px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[11px] font-medium"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setPendingDeleteId(idea.id)}
                    aria-label="Remove captured idea"
                    className="min-h-[44px] min-w-[44px] sm:min-h-[44px] sm:min-w-[44px] px-2.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-[11px] font-medium text-[var(--workspace-muted)] hover:text-[var(--workspace-terracotta)] inline-flex items-center justify-center gap-1 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="sm:hidden">Remove</span>
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Master Suggestion Backlog Sections */}
      <BacklogSectionsView sections={filteredSections} isEmptyBacklog={parsedBacklog.isEmpty} searchQuery={searchQuery} onClearSearch={clearBacklogFilters} />

      {/* The history note runs to hundreds of words, so it is folded shut: one line says what it
          is, and the raw text waits behind it instead of pushing the page down. */}
      {parsedBacklog.auditNote && (
        <details role="region" aria-label="Backlog Audit History Note" className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 sm:p-5 text-xs">
          <summary className="cursor-pointer min-h-[44px] flex items-center font-semibold text-[var(--workspace-ink)]">
            Backlog audit note — this file&apos;s history
          </summary>
          <p className="mt-2 max-w-3xl break-words leading-relaxed text-[var(--workspace-muted)]">
            {parsedBacklog.auditNote}
          </p>
        </details>
      )}
    </div>
  );
}
