/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The four-number pulse strip and the row of shortcut cards at the top of the
 * species hub. It moved out of the screen so the screen reads as sections instead of 500 lines of
 * tiles, and it looks and behaves exactly as it did.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational section of `SpeciesDashboardScreen`, lifted out verbatim. It reads no store and makes
 * no decisions: every number, route gate input and callback arrives as a prop, and the markup — class
 * names, ids, route gates included — is the same markup the screen rendered
 * inline. Keep it that way when editing: a new decision belongs in the screen, a new tile belongs here.
 */
import type { ReactNode } from 'react';
import {
  ArrowRight,
  BookOpen,
  DollarSign,
  Gavel,
  HeartPulse,
  Package,
  Users,
} from 'lucide-react';
import { isAppRouteEnabled } from '@app/ModuleHider';
import type { BreedingRecord } from '../../domain/models';
import type { ActiveSpeciesData, WorkspaceRoute } from '../../hooks/workspaceStore/storeFacades';
import type { evaluateCrmFollowUpReminders } from '@askkim/pedigree-crm/clientCrm';
import type { evaluateFeedInventorySummary } from '@askkim/pedigree-feed/feedInventory';

const SHARED_CLASS_1 = 'text-left min-h-[44px] min-w-0 px-3 py-1.5 rounded-lg hover:bg-[var(--workspace-subtle)] transition-colors flex items-center justify-between gap-2';
const SHARED_CLASS_2 = 'text-left min-h-[44px] min-w-0 px-3 py-1.5 rounded-lg hover:bg-[var(--workspace-subtle)] transition-colors flex items-center justify-between gap-2';
const SHARED_CLASS_3 = 'text-xs text-[var(--workspace-muted)] break-words leading-snug';
const SHARED_CLASS_4 = 'font-mono text-xs font-semibold tabular-nums whitespace-nowrap';
const SHARED_CLASS_5 = 'w-4 h-4 text-[var(--workspace-sage)] shrink-0';
const SHARED_CLASS_6 = 'font-mono text-xs font-semibold tabular-nums';

const SPECIES_PULSE_ACTION_CLASS =
  'bg-[var(--workspace-surface)] border border-[var(--workspace-border)] hover:border-[var(--workspace-sage)] hover:bg-[var(--workspace-subtle)] rounded-xl px-4 py-2.5 min-h-[44px] text-left inline-flex items-center justify-between gap-3 max-w-full transition-colors';
const SPECIES_PULSE_ICON_CLASS =
  'w-7 h-7 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-[var(--workspace-sage)] inline-flex items-center justify-center shrink-0';
const SPECIES_PULSE_TITLE_CLASS =
  'block text-xs font-bold text-[var(--workspace-ink)] leading-tight';
const SPECIES_PULSE_TEXT_GROUP_CLASS =
  'inline-flex items-center gap-2.5 min-w-0';
const SPECIES_PULSE_LABEL_CLASS =
  'block text-[11px] text-[var(--workspace-muted)] leading-tight';
const SPECIES_PULSE_MONO_LABEL_CLASS =
  'block text-[11px] text-[var(--workspace-muted)] leading-tight font-mono tabular-nums';
const SPECIES_PULSE_ARROW_CLASS =
  'w-4 h-4 text-[var(--workspace-muted)] shrink-0';

interface SpeciesPulseStripProps {
  onNavigate: (route: WorkspaceRoute) => void;
  onOpenHealthReference?: ((section?: 'all' | 'wikis' | 'pdfs') => void) | undefined;
  openBinder?: (() => void) | undefined;
  activeGestations: BreedingRecord[];
  openTasksCount: number;
  healthWatchCount: number;
  healthWatchOpen: boolean;
  onToggleHealthWatch: () => void;
  healthWatchPanel?: ReactNode;
  feedSummary: ReturnType<typeof evaluateFeedInventorySummary>;
  crmSummary: ReturnType<typeof evaluateCrmFollowUpReminders>;
  activeData: ActiveSpeciesData;
}

export function SpeciesPulseStrip({
  onNavigate,
  onOpenHealthReference,
  openBinder,
  activeGestations,
  openTasksCount,
  healthWatchCount,
  healthWatchOpen,
  onToggleHealthWatch,
  healthWatchPanel,
  feedSummary,
  crmSummary,
  activeData,
}: SpeciesPulseStripProps) {
  const youth4hBooksEnabled = isAppRouteEnabled('youth-4h-books');
  const youthFfaBooksEnabled = isAppRouteEnabled('youth-ffa-books');
  const youthBooksEnabled = youth4hBooksEnabled || youthFfaBooksEnabled;
  const youthBooksLabel = youth4hBooksEnabled
    ? youthFfaBooksEnabled
      ? '4-H / FFA'
      : '4-H'
    : 'FFA';
  const visibleYouthBookCount = activeData.youthProjectBooks.filter((book) =>
    book.organization === '4-H' ? youth4hBooksEnabled : youthFfaBooksEnabled
  ).length;
  return (
    <div className="space-y-3">
      {/* Single-line Home-style summary strip: Pregnancies / Open Tasks / Health Watch */}
      <section
        aria-label="Species summary"
        className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-xl px-0.5 py-1 flex items-stretch gap-0.5 sm:gap-1 overflow-x-auto"
      >
        {isAppRouteEnabled('breeding') && (
          <button
            type="button"
            onClick={() => onNavigate('breeding')}
            aria-label={`Pregnancies: ${activeGestations.length}, open Breeding Record`}
            className={`min-h-11 ${SHARED_CELL_CLASS} shrink-0`}
          >
            <span className={SHARED_LABEL_CLASS}>Pregnancies</span>
            <span className={SHARED_VALUE_CLASS}>{activeGestations.length}</span>
          </button>
        )}

        {isAppRouteEnabled('tasks') && (
          <button
            type="button"
            onClick={() => onNavigate('tasks')}
            aria-label={`Open Tasks: ${openTasksCount}, open Tasks`}
            className={`min-h-11 ${SHARED_CELL_CLASS} shrink-0`}
          >
            <span className={SHARED_LABEL_CLASS}>Open Tasks</span>
            <span className={SHARED_VALUE_CLASS}>{openTasksCount}</span>
          </button>
        )}

        <button
          type="button"
          aria-pressed={healthWatchOpen}
          onClick={onToggleHealthWatch}
          aria-label={`Health Watch: ${healthWatchCount}, ${healthWatchOpen ? 'hide' : 'show'} Health Watch`}
          className={`min-h-11 ${SHARED_CELL_CLASS} shrink-0 ${
            healthWatchOpen ? 'bg-[var(--workspace-sage-tint)]' : ''
          }`}
        >
          <span className={SHARED_LABEL_CLASS}>Health Watch</span>
          <span className={SHARED_VALUE_CLASS}>{healthWatchCount}</span>
        </button>
      </section>

      {healthWatchPanel}

          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 lg:flex-1 lg:min-w-0 max-w-full">
            {isAppRouteEnabled('bench') && (
            <button
              type="button"
              onClick={() => onNavigate('bench')}
              className="bg-[var(--workspace-surface)] border-2 border-[var(--workspace-sage)] hover:bg-[var(--workspace-sage-tint)] rounded-xl px-4 py-2.5 min-h-[44px] text-left inline-flex items-center justify-between gap-3 max-w-full transition-colors shadow-sm"
            >
              <span className={SPECIES_PULSE_TEXT_GROUP_CLASS}>
                <span className={SPECIES_PULSE_SAGE_BADGE_CLASS}>
                  <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className={SPECIES_PULSE_TITLE_CLASS}>
                    Clipboard
                  </span>
                  <span className={SPECIES_PULSE_LABEL_CLASS}>
                    Fast row weights, body condition scores &amp; trims
                  </span>
                </span>
              </span>
              <ArrowRight className={SHARED_CLASS_5} aria-hidden="true" />
            </button>
            )}

            {isAppRouteEnabled('memo') && (
            <button
              type="button"
              onClick={() => onNavigate('memo')}
              className="bg-[var(--workspace-sage-tint)] border-2 border-[var(--workspace-sage)] hover:brightness-105 rounded-xl px-4 py-2.5 min-h-[44px] text-left inline-flex items-center justify-between gap-3 max-w-full transition-all shadow-sm"
            >
              <span className={SPECIES_PULSE_TEXT_GROUP_CLASS}>
                <span className={SPECIES_PULSE_SAGE_BADGE_CLASS}>
                  <StickyNote className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className={SPECIES_PULSE_TITLE_CLASS}>
                    Memo Pad
                  </span>
                  <span className={SPECIES_PULSE_LABEL_CLASS}>
                    Open the permanent Memo Pad
                  </span>
                </span>
              </span>
              <ArrowRight className={SHARED_CLASS_5} aria-hidden="true" />
            </button>
            )}

            {isAppRouteEnabled('journal') && (
            <button
              type="button"
              onClick={() => onNavigate('journal')}
              className={SPECIES_PULSE_ACTION_CLASS}
            >
              <span className={SPECIES_PULSE_TEXT_GROUP_CLASS}>
                <span className={SPECIES_PULSE_ICON_CLASS}>
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className={SPECIES_PULSE_TITLE_CLASS}>
                    Personal Journal
                  </span>
                  <span className={SPECIES_PULSE_MONO_LABEL_CLASS}>
                    {activeData.journalEntries.length} entr{activeData.journalEntries.length === 1 ? 'y' : 'ies'}
                  </span>
                </span>
              </span>
              <ArrowRight className={SPECIES_PULSE_ARROW_CLASS} aria-hidden="true" />
            </button>
            )}

            {isAppRouteEnabled('feed') && (
            <button
              type="button"
              onClick={() => onNavigate('feed')}
              className={SPECIES_PULSE_ACTION_CLASS}
            >
              <span className={SPECIES_PULSE_TEXT_GROUP_CLASS}>
                <span className={SPECIES_PULSE_ICON_CLASS}>
                  <Package className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className={SPECIES_PULSE_TITLE_CLASS}>
                    Feed &amp; Lot Ledger
                  </span>
                  <span className={SPECIES_PULSE_MONO_LABEL_CLASS}>
                    {feedSummary.activeBatches} active lot{feedSummary.activeBatches === 1 ? '' : 's'}
                    {feedSummary.recallFlaggedBatches.length > 0
                      ? ` · ${feedSummary.recallFlaggedBatches.length} flagged`
                      : ''}
                  </span>
                </span>
              </span>
              <ArrowRight className={SPECIES_PULSE_ARROW_CLASS} aria-hidden="true" />
            </button>
            )}

            {isAppRouteEnabled('economics') && (
            <button
              type="button"
              onClick={() => onNavigate('economics')}
              className={SPECIES_PULSE_ACTION_CLASS}
            >
              <span className={SPECIES_PULSE_TEXT_GROUP_CLASS}>
                <span className={SPECIES_PULSE_ICON_CLASS}>
                  <DollarSign className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className={SPECIES_PULSE_TITLE_CLASS}>
                    {youthBooksEnabled
                      ? `Economics & ${youthBooksLabel} Ledger`
                      : 'Economics & Yields'}
                  </span>
                  <span className={SPECIES_PULSE_MONO_LABEL_CLASS}>
                    {activeData.ledgerEntries.length} ledger · {activeData.processingLogs.length} yield
                    {youthBooksEnabled ? ` · ${visibleYouthBookCount} ${youthBooksLabel}` : ''}
                  </span>
                </span>
              </span>
              <ArrowRight className={SPECIES_PULSE_ARROW_CLASS} aria-hidden="true" />
            </button>
            )}

            {isAppRouteEnabled('crm') && (
            <button
              type="button"
              onClick={() => onNavigate('crm')}
              className={SPECIES_PULSE_ACTION_CLASS}
            >
              <span className={SPECIES_PULSE_TEXT_GROUP_CLASS}>
                <span className={SPECIES_PULSE_ICON_CLASS}>
                  <Users className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className={SPECIES_PULSE_TITLE_CLASS}>
                    Client CRM &amp; Deposits
                  </span>
                  <span className={SPECIES_PULSE_MONO_LABEL_CLASS}>
                    {crmSummary.activeWaitlistCount} waitlist · {crmSummary.activeReservationsCount} holds
                    {crmSummary.overdueReminderCount + crmSummary.dueSoonReminderCount > 0
                      ? ` · ${crmSummary.overdueReminderCount + crmSummary.dueSoonReminderCount} due`
                      : ''}
                  </span>
                </span>
              </span>
              <ArrowRight className={SPECIES_PULSE_ARROW_CLASS} aria-hidden="true" />
            </button>
            )}

            {isAppRouteEnabled('judge') && (
              <button
                type="button"
                onClick={() => onNavigate('judge')}
                className={SPECIES_PULSE_ACTION_CLASS}
              >
                <span className={SPECIES_PULSE_TEXT_GROUP_CLASS}>
                  <span className={SPECIES_PULSE_ICON_CLASS}>
                    <Gavel className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className={SPECIES_PULSE_TITLE_CLASS}>
                      Judge&apos;s Notebook
                    </span>
                    <span className={SPECIES_PULSE_MONO_LABEL_CLASS}>
                      {activeData.judgeAssignments.length} show{activeData.judgeAssignments.length === 1 ? '' : 's'} · {activeData.judgeClubs.length} club{activeData.judgeClubs.length === 1 ? '' : 's'}
                    </span>
                  </span>
                </span>
                <ArrowRight className={SPECIES_PULSE_ARROW_CLASS} aria-hidden="true" />
              </button>
            )}

            {openBinder && (
            <button
              type="button"
              onClick={openBinder}
              className={SPECIES_PULSE_ACTION_CLASS}
            >
              <span className={SPECIES_PULSE_TEXT_GROUP_CLASS}>
                <span className={SPECIES_PULSE_ICON_CLASS}>
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className={SPECIES_PULSE_TITLE_CLASS}>
                    Printable Binder
                  </span>
                  <span className={SPECIES_PULSE_LABEL_CLASS}>
                    Print, PDF or .HTM book
                  </span>
                </span>
              </span>
              <ArrowRight className={SPECIES_PULSE_ARROW_CLASS} aria-hidden="true" />
            </button>
            )}

            {isAppRouteEnabled('healthReference') &&
            onOpenHealthReference && (
              <button
                type="button"
                onClick={() => onOpenHealthReference('all')}
                className={SPECIES_PULSE_ACTION_CLASS}
              >
                <span className={SPECIES_PULSE_TEXT_GROUP_CLASS}>
                  <span className={SPECIES_PULSE_ICON_CLASS}>
                    <HeartPulse className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className={SPECIES_PULSE_TITLE_CLASS}>
                      Health Wikis &amp; Vet PDFs
                    </span>
                    <span className={SPECIES_PULSE_LABEL_CLASS}>
                      Care guides &amp; local PDF folder
                    </span>
                  </span>
                </span>
                <ArrowRight className={SPECIES_PULSE_ARROW_CLASS} aria-hidden="true" />
              </button>
            )}
      </div>
    </div>
  );
}
