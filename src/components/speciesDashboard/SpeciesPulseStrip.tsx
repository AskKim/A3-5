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
 * names, ids, route gates and the hide-strip control included — is the same markup the screen rendered
 * inline. Keep it that way when editing: a new decision belongs in the screen, a new tile belongs here.
 */
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  DollarSign,
  Gavel,
  HeartPulse,
  Package,
  StickyNote,
  Users,
} from 'lucide-react';
import { isAppRouteEnabled } from '@app/ModuleHider';
import type {
  Animal,
  BreedingRecord,
  CageLocation,
  ShowEvent,
  SpeciesProfile,
  WorkspaceSettings,
} from '../../domain/models';
import type { ActiveSpeciesData, WorkspaceRoute } from '../../hooks/workspaceStore/storeFacades';
import type { evaluateCrmFollowUpReminders } from '../../domain/clientCrm';
import type { evaluateFeedInventorySummary } from '../../domain/feedInventory';

interface SpeciesPulseStripProps {
  /** Whether the strip is shown at all (`settings.showHomeSummaryGrid !== false`). */
  showSummaryGrid: boolean;
  onNavigate: (route: WorkspaceRoute) => void;
  onHideSummaryGrid?: (() => void) | undefined;
  onOpenHealthReference?: ((section?: 'all' | 'wikis' | 'pdfs') => void) | undefined;
  openBinder?: (() => void) | undefined;
  speciesProfile: SpeciesProfile;
  animals: Animal[];
  activeHerdCount: number;
  activeGestations: BreedingRecord[];
  openTasksCount: number;
  cages: CageLocation[];
  upcomingShows: ShowEvent[];
  feedSummary: ReturnType<typeof evaluateFeedInventorySummary>;
  crmSummary: ReturnType<typeof evaluateCrmFollowUpReminders>;
  activeData: ActiveSpeciesData;
  settings: WorkspaceSettings;
}

export function SpeciesPulseStrip({
  showSummaryGrid,
  onNavigate,
  onHideSummaryGrid,
  onOpenHealthReference,
  openBinder,
  speciesProfile,
  animals,
  activeHerdCount,
  activeGestations,
  openTasksCount,
  cages,
  upcomingShows,
  feedSummary,
  crmSummary,
  activeData,
  settings,
}: SpeciesPulseStripProps) {
  return (
    <>
      {/* Compact 4-Metric Species Pulse Strip + Memo Pad Link */}
      {showSummaryGrid ? (
        <div className="flex flex-col lg:flex-row lg:flex-wrap lg:items-stretch gap-2">
          <div className="flex-1 min-w-0 lg:min-w-[20rem] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <section className="flex-1 min-w-0 bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-xl p-1.5 grid grid-cols-2 sm:grid-cols-4 gap-1">
              {isAppRouteEnabled('herd') && (
              <button
                type="button"
                onClick={() => onNavigate('herd')}
                className="text-left min-w-0 px-3 py-1.5 rounded-lg hover:bg-[var(--workspace-subtle)] transition-colors flex items-center justify-between gap-2"
              >
                <span className="text-xs text-[var(--workspace-muted)] sm:truncate leading-snug">
                  {speciesProfile.name} Herd
                </span>
                <span className="font-mono text-xs font-semibold tabular-nums whitespace-nowrap">
                  {animals.length} ({activeHerdCount} active)
                </span>
              </button>
              )}

              {isAppRouteEnabled('breeding') && (
              <button
                type="button"
                onClick={() => onNavigate('breeding')}
                className="text-left min-w-0 px-3 py-1.5 rounded-lg hover:bg-[var(--workspace-subtle)] transition-colors flex items-center justify-between gap-2"
              >
                <span className="text-xs text-[var(--workspace-muted)] sm:truncate leading-snug">
                  {speciesProfile.birthEventLabel}s
                </span>
                <span className="font-mono text-xs font-semibold tabular-nums whitespace-nowrap">
                  {activeGestations.length} active
                </span>
              </button>
              )}

              {isAppRouteEnabled('tasks') && (
              <button
                type="button"
                onClick={() => onNavigate('tasks')}
                className="text-left min-h-[44px] min-w-0 px-3 py-1.5 rounded-lg hover:bg-[var(--workspace-subtle)] transition-colors flex items-center justify-between gap-2"
              >
                <span className="text-xs text-[var(--workspace-muted)] sm:truncate leading-snug">Open Chores</span>
                <span className="font-mono text-xs font-semibold tabular-nums">
                  {openTasksCount}
                </span>
              </button>
              )}

              {isAppRouteEnabled('shows') && (
              <button
                type="button"
                onClick={() => onNavigate('shows')}
                className="text-left min-h-[44px] min-w-0 px-3 py-1.5 rounded-lg hover:bg-[var(--workspace-subtle)] transition-colors flex items-center justify-between gap-2"
              >
                <span className="text-xs text-[var(--workspace-muted)] sm:truncate leading-snug">Cages / Shows</span>
                <span className="font-mono text-xs font-semibold tabular-nums">
                  {cages.length} / {upcomingShows.length}
                </span>
              </button>
              )}
            </section>

            {onHideSummaryGrid && (
              <button
                type="button"
                onClick={onHideSummaryGrid}
                className="self-end sm:self-center inline-flex items-center justify-center min-h-[32px] min-w-fit px-2.5 py-1 rounded-lg text-[11px] text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] underline whitespace-nowrap shrink-0"
              >
                Hide strip
              </button>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap lg:flex-col xl:flex-row lg:flex-1 lg:min-w-0 items-stretch gap-2 max-w-full">
            {isAppRouteEnabled('bench') && (
            <button
              type="button"
              onClick={() => onNavigate('bench')}
              className="bg-[var(--workspace-surface)] border-2 border-[var(--workspace-sage)] hover:bg-[var(--workspace-sage-tint)] rounded-xl px-4 py-2.5 text-left inline-flex items-center justify-between gap-3 max-w-full transition-colors shadow-sm"
            >
              <span className="inline-flex items-center gap-2.5 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] inline-flex items-center justify-center shrink-0">
                  <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-bold text-[var(--workspace-ink)] leading-tight">
                    Bench Mode
                  </span>
                  <span className="block text-[11px] text-[var(--workspace-muted)] leading-tight">
                    Fast row weights, BCS &amp; trims
                  </span>
                </span>
              </span>
              <ArrowRight className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
            </button>
            )}

            {isAppRouteEnabled('memo') && (
            <button
              type="button"
              onClick={() => onNavigate('memo')}
              className="bg-[var(--workspace-sage-tint)] border-2 border-[var(--workspace-sage)] hover:brightness-105 rounded-xl px-4 py-2.5 text-left inline-flex items-center justify-between gap-3 max-w-full transition-all shadow-sm"
            >
              <span className="inline-flex items-center gap-2.5 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] inline-flex items-center justify-center shrink-0">
                  <StickyNote className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-bold text-[var(--workspace-ink)] leading-tight">
                    {speciesProfile.name} Memo Pad
                  </span>
                  <span className="block text-[11px] text-[var(--workspace-muted)] leading-tight">
                    Open the permanent Memo Pad
                  </span>
                </span>
              </span>
              <ArrowRight className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
            </button>
            )}

            {isAppRouteEnabled('journal') && (
            <button
              type="button"
              onClick={() => onNavigate('journal')}
              className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] hover:border-[var(--workspace-sage)] hover:bg-[var(--workspace-subtle)] rounded-xl px-4 py-2.5 text-left inline-flex items-center justify-between gap-3 max-w-full transition-colors"
            >
              <span className="inline-flex items-center gap-2.5 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-[var(--workspace-sage)] inline-flex items-center justify-center shrink-0">
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-bold text-[var(--workspace-ink)] leading-tight">
                    Personal Journal
                  </span>
                  <span className="block text-[11px] text-[var(--workspace-muted)] leading-tight font-mono tabular-nums">
                    {activeData.journalEntries.length} entr{activeData.journalEntries.length === 1 ? 'y' : 'ies'}
                  </span>
                </span>
              </span>
              <ArrowRight className="w-4 h-4 text-[var(--workspace-muted)] shrink-0" aria-hidden="true" />
            </button>
            )}

            {isAppRouteEnabled('feed') && (
            <button
              type="button"
              onClick={() => onNavigate('feed')}
              className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] hover:border-[var(--workspace-sage)] hover:bg-[var(--workspace-subtle)] rounded-xl px-4 py-2.5 text-left inline-flex items-center justify-between gap-3 max-w-full transition-colors"
            >
              <span className="inline-flex items-center gap-2.5 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-[var(--workspace-sage)] inline-flex items-center justify-center shrink-0">
                  <Package className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-bold text-[var(--workspace-ink)] leading-tight">
                    Feed &amp; Lot Ledger
                  </span>
                  <span className="block text-[11px] text-[var(--workspace-muted)] leading-tight font-mono tabular-nums">
                    {feedSummary.activeBatches} active lot{feedSummary.activeBatches === 1 ? '' : 's'}
                    {feedSummary.recallFlaggedBatches.length > 0
                      ? ` · ${feedSummary.recallFlaggedBatches.length} flagged`
                      : ''}
                  </span>
                </span>
              </span>
              <ArrowRight className="w-4 h-4 text-[var(--workspace-muted)] shrink-0" aria-hidden="true" />
            </button>
            )}

            {isAppRouteEnabled('economics') && (
            <button
              type="button"
              onClick={() => onNavigate('economics')}
              className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] hover:border-[var(--workspace-sage)] hover:bg-[var(--workspace-subtle)] rounded-xl px-4 py-2.5 text-left inline-flex items-center justify-between gap-3 max-w-full transition-colors"
            >
              <span className="inline-flex items-center gap-2.5 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-[var(--workspace-sage)] inline-flex items-center justify-center shrink-0">
                  <DollarSign className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-bold text-[var(--workspace-ink)] leading-tight">
                    Economics &amp; 4-H Ledger
                  </span>
                  <span className="block text-[11px] text-[var(--workspace-muted)] leading-tight font-mono tabular-nums">
                    {activeData.ledgerEntries.length} ledger · {activeData.processingLogs.length} yield · {activeData.youthProjectBooks.length} 4-H
                  </span>
                </span>
              </span>
              <ArrowRight className="w-4 h-4 text-[var(--workspace-muted)] shrink-0" aria-hidden="true" />
            </button>
            )}

            {isAppRouteEnabled('crm') && (
            <button
              type="button"
              onClick={() => onNavigate('crm')}
              className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] hover:border-[var(--workspace-sage)] hover:bg-[var(--workspace-subtle)] rounded-xl px-4 py-2.5 text-left inline-flex items-center justify-between gap-3 max-w-full transition-colors"
            >
              <span className="inline-flex items-center gap-2.5 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-[var(--workspace-sage)] inline-flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-bold text-[var(--workspace-ink)] leading-tight">
                    Client CRM &amp; Deposits
                  </span>
                  <span className="block text-[11px] text-[var(--workspace-muted)] leading-tight font-mono tabular-nums">
                    {crmSummary.activeWaitlistCount} waitlist · {crmSummary.activeReservationsCount} holds
                    {crmSummary.overdueReminderCount + crmSummary.dueSoonReminderCount > 0
                      ? ` · ${crmSummary.overdueReminderCount + crmSummary.dueSoonReminderCount} due`
                      : ''}
                  </span>
                </span>
              </span>
              <ArrowRight className="w-4 h-4 text-[var(--workspace-muted)] shrink-0" aria-hidden="true" />
            </button>
            )}

            {isAppRouteEnabled('judge') && (settings.enableJudgeNotebook ||
              activeData.judgeAssignments.length +
                activeData.judgeClubs.length +
                activeData.judgeExpenses.length >
                0) && (
              <button
                type="button"
                onClick={() => onNavigate('judge')}
                className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] hover:border-[var(--workspace-sage)] hover:bg-[var(--workspace-subtle)] rounded-xl px-4 py-2.5 text-left inline-flex items-center justify-between gap-3 max-w-full transition-colors"
              >
                <span className="inline-flex items-center gap-2.5 min-w-0">
                  <span className="w-7 h-7 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-[var(--workspace-sage)] inline-flex items-center justify-center shrink-0">
                    <Gavel className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-bold text-[var(--workspace-ink)] leading-tight">
                      Judge&apos;s Notebook
                    </span>
                    <span className="block text-[11px] text-[var(--workspace-muted)] leading-tight font-mono tabular-nums">
                      {activeData.judgeAssignments.length} show{activeData.judgeAssignments.length === 1 ? '' : 's'} · {activeData.judgeClubs.length} club{activeData.judgeClubs.length === 1 ? '' : 's'}
                    </span>
                  </span>
                </span>
                <ArrowRight className="w-4 h-4 text-[var(--workspace-muted)] shrink-0" aria-hidden="true" />
              </button>
            )}

            {openBinder && (
            <button
              type="button"
              onClick={openBinder}
              className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] hover:border-[var(--workspace-sage)] hover:bg-[var(--workspace-subtle)] rounded-xl px-4 py-2.5 text-left inline-flex items-center justify-between gap-3 max-w-full transition-colors"
            >
              <span className="inline-flex items-center gap-2.5 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-[var(--workspace-sage)] inline-flex items-center justify-center shrink-0">
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-bold text-[var(--workspace-ink)] leading-tight">
                    Printable Binder
                  </span>
                  <span className="block text-[11px] text-[var(--workspace-muted)] leading-tight">
                    Print, PDF or .HTM book
                  </span>
                </span>
              </span>
              <ArrowRight className="w-4 h-4 text-[var(--workspace-muted)] shrink-0" aria-hidden="true" />
            </button>
            )}

            {isAppRouteEnabled('healthReference') &&
            onOpenHealthReference && (
              <button
                type="button"
                onClick={() => onOpenHealthReference('all')}
                className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] hover:border-[var(--workspace-sage)] hover:bg-[var(--workspace-subtle)] rounded-xl px-4 py-2.5 text-left inline-flex items-center justify-between gap-3 max-w-full transition-colors"
              >
                <span className="inline-flex items-center gap-2.5 min-w-0">
                  <span className="w-7 h-7 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-[var(--workspace-sage)] inline-flex items-center justify-center shrink-0">
                    <HeartPulse className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-bold text-[var(--workspace-ink)] leading-tight">
                      Health Wikis &amp; Vet PDFs
                    </span>
                    <span className="block text-[11px] text-[var(--workspace-muted)] leading-tight">
                      Care guides &amp; local PDF folder
                    </span>
                  </span>
                </span>
                <ArrowRight className="w-4 h-4 text-[var(--workspace-muted)] shrink-0" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap justify-end gap-2">
          {isAppRouteEnabled('bench') && (
          <button
            type="button"
            onClick={() => onNavigate('bench')}
            className="w-full sm:w-auto max-w-full bg-[var(--workspace-surface)] border-2 border-[var(--workspace-sage)] hover:bg-[var(--workspace-sage-tint)] rounded-xl px-4 py-2.5 text-left inline-flex items-center justify-between gap-3 transition-colors shadow-sm"
          >
            <span className="inline-flex items-center gap-2.5 min-w-0">
              <span className="w-7 h-7 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] inline-flex items-center justify-center shrink-0">
                <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-bold text-[var(--workspace-ink)] leading-tight">
                  Bench Mode
                </span>
                <span className="block text-[11px] text-[var(--workspace-muted)] leading-tight">
                  Fast row weights, BCS &amp; trims
                </span>
              </span>
            </span>
            <ArrowRight className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
          </button>
          )}

          {isAppRouteEnabled('feed') && (
          <button
            type="button"
            onClick={() => onNavigate('feed')}
            className="w-full sm:w-auto max-w-full bg-[var(--workspace-surface)] border border-[var(--workspace-border)] hover:border-[var(--workspace-sage)] hover:bg-[var(--workspace-subtle)] rounded-xl px-4 py-2.5 text-left inline-flex items-center justify-between gap-3 transition-colors"
          >
            <span className="inline-flex items-center gap-2.5 min-w-0">
              <span className="w-7 h-7 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-[var(--workspace-sage)] inline-flex items-center justify-center shrink-0">
                <Package className="w-4 h-4" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-bold text-[var(--workspace-ink)] leading-tight">
                  Feed &amp; Lot Ledger
                </span>
                <span className="block text-[11px] text-[var(--workspace-muted)] leading-tight font-mono tabular-nums">
                  {feedSummary.activeBatches} active lot{feedSummary.activeBatches === 1 ? '' : 's'}
                </span>
              </span>
            </span>
            <ArrowRight className="w-4 h-4 text-[var(--workspace-muted)] shrink-0" aria-hidden="true" />
          </button>
          )}

          {isAppRouteEnabled('economics') && (
          <button
            type="button"
            onClick={() => onNavigate('economics')}
            className="w-full sm:w-auto max-w-full bg-[var(--workspace-surface)] border border-[var(--workspace-border)] hover:border-[var(--workspace-sage)] hover:bg-[var(--workspace-subtle)] rounded-xl px-4 py-2.5 text-left inline-flex items-center justify-between gap-3 transition-colors"
          >
            <span className="inline-flex items-center gap-2.5 min-w-0">
              <span className="w-7 h-7 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-[var(--workspace-sage)] inline-flex items-center justify-center shrink-0">
                <DollarSign className="w-4 h-4" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-bold text-[var(--workspace-ink)] leading-tight">
                  Economics &amp; 4-H Ledger
                </span>
                <span className="block text-[11px] text-[var(--workspace-muted)] leading-tight font-mono tabular-nums">
                  {activeData.ledgerEntries.length} ledger · {activeData.youthProjectBooks.length} 4-H
                </span>
              </span>
            </span>
            <ArrowRight className="w-4 h-4 text-[var(--workspace-muted)] shrink-0" aria-hidden="true" />
          </button>
          )}

          {isAppRouteEnabled('crm') && (
          <button
            type="button"
            onClick={() => onNavigate('crm')}
            className="w-full sm:w-auto max-w-full bg-[var(--workspace-surface)] border border-[var(--workspace-border)] hover:border-[var(--workspace-sage)] hover:bg-[var(--workspace-subtle)] rounded-xl px-4 py-2.5 text-left inline-flex items-center justify-between gap-3 transition-colors"
          >
            <span className="inline-flex items-center gap-2.5 min-w-0">
              <span className="w-7 h-7 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-[var(--workspace-sage)] inline-flex items-center justify-center shrink-0">
                <Users className="w-4 h-4" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-bold text-[var(--workspace-ink)] leading-tight">
                  Client CRM &amp; Deposits
                </span>
                <span className="block text-[11px] text-[var(--workspace-muted)] leading-tight font-mono tabular-nums">
                  {crmSummary.activeWaitlistCount} waitlist · {crmSummary.activeReservationsCount} holds
                  {crmSummary.overdueReminderCount + crmSummary.dueSoonReminderCount > 0
                    ? ` · ${crmSummary.overdueReminderCount + crmSummary.dueSoonReminderCount} due`
                    : ''}
                </span>
              </span>
            </span>
            <ArrowRight className="w-4 h-4 text-[var(--workspace-muted)] shrink-0" aria-hidden="true" />
          </button>
          )}

          {openBinder && (
          <button
            type="button"
            onClick={openBinder}
            className="w-full sm:w-auto max-w-full bg-[var(--workspace-surface)] border border-[var(--workspace-border)] hover:border-[var(--workspace-sage)] hover:bg-[var(--workspace-subtle)] rounded-xl px-4 py-2.5 text-left inline-flex items-center justify-between gap-3 transition-colors"
          >
            <span className="inline-flex items-center gap-2.5 min-w-0">
              <span className="w-7 h-7 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-[var(--workspace-sage)] inline-flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-bold text-[var(--workspace-ink)] leading-tight">
                  Printable Binder
                </span>
                <span className="block text-[11px] text-[var(--workspace-muted)] leading-tight">
                  Print, PDF or .HTM book
                </span>
              </span>
            </span>
            <ArrowRight className="w-4 h-4 text-[var(--workspace-muted)] shrink-0" aria-hidden="true" />
          </button>
          )}

          {isAppRouteEnabled('memo') && (
          <button
            type="button"
            onClick={() => onNavigate('memo')}
            className="w-full sm:w-auto max-w-full bg-[var(--workspace-sage-tint)] border-2 border-[var(--workspace-sage)] hover:brightness-105 rounded-xl px-4 py-2.5 text-left inline-flex items-center justify-between gap-3 transition-all shadow-sm"
          >
            <span className="inline-flex items-center gap-2.5 min-w-0">
              <span className="w-7 h-7 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] inline-flex items-center justify-center shrink-0">
                <StickyNote className="w-4 h-4" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-bold text-[var(--workspace-ink)] leading-tight">
                  {speciesProfile.name} Memo Pad
                </span>
                <span className="block text-[11px] text-[var(--workspace-muted)] leading-tight">
                  Open the permanent Memo Pad
                </span>
              </span>
            </span>
            <ArrowRight className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
          </button>
          )}

          {isAppRouteEnabled('journal') && (
          <button
            type="button"
            onClick={() => onNavigate('journal')}
            className="w-full sm:w-auto max-w-full bg-[var(--workspace-surface)] border border-[var(--workspace-border)] hover:border-[var(--workspace-sage)] hover:bg-[var(--workspace-subtle)] rounded-xl px-4 py-2.5 text-left inline-flex items-center justify-between gap-3 transition-colors"
          >
            <span className="inline-flex items-center gap-2.5 min-w-0">
              <span className="w-7 h-7 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-[var(--workspace-sage)] inline-flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-bold text-[var(--workspace-ink)] leading-tight">
                  Personal Journal
                </span>
                <span className="block text-[11px] text-[var(--workspace-muted)] leading-tight font-mono tabular-nums">
                  {activeData.journalEntries.length} entr{activeData.journalEntries.length === 1 ? 'y' : 'ies'}
                </span>
              </span>
            </span>
            <ArrowRight className="w-4 h-4 text-[var(--workspace-muted)] shrink-0" aria-hidden="true" />
          </button>
          )}

          {isAppRouteEnabled('judge') && (settings.enableJudgeNotebook ||
            activeData.judgeAssignments.length +
              activeData.judgeClubs.length +
              activeData.judgeExpenses.length >
              0) && (
            <button
              type="button"
              onClick={() => onNavigate('judge')}
              className="w-full sm:w-auto max-w-full bg-[var(--workspace-surface)] border border-[var(--workspace-border)] hover:border-[var(--workspace-sage)] hover:bg-[var(--workspace-subtle)] rounded-xl px-4 py-2.5 text-left inline-flex items-center justify-between gap-3 transition-colors"
            >
              <span className="inline-flex items-center gap-2.5 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-[var(--workspace-sage)] inline-flex items-center justify-center shrink-0">
                  <Gavel className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-bold text-[var(--workspace-ink)] leading-tight">
                    Judge&apos;s Notebook
                  </span>
                  <span className="block text-[11px] text-[var(--workspace-muted)] leading-tight font-mono tabular-nums">
                    {activeData.judgeAssignments.length} show{activeData.judgeAssignments.length === 1 ? '' : 's'}
                  </span>
                </span>
              </span>
              <ArrowRight className="w-4 h-4 text-[var(--workspace-muted)] shrink-0" aria-hidden="true" />
            </button>
          )}

          {isAppRouteEnabled('healthReference') &&
            onOpenHealthReference && (
            <button
              type="button"
              onClick={() => onOpenHealthReference('all')}
              className="w-full sm:w-auto max-w-full bg-[var(--workspace-surface)] border border-[var(--workspace-border)] hover:border-[var(--workspace-sage)] hover:bg-[var(--workspace-subtle)] rounded-xl px-4 py-2.5 text-left inline-flex items-center justify-between gap-3 transition-colors"
            >
              <span className="inline-flex items-center gap-2.5 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-[var(--workspace-sage)] inline-flex items-center justify-center shrink-0">
                  <HeartPulse className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-bold text-[var(--workspace-ink)] leading-tight">
                    Health Wikis &amp; Vet PDFs
                  </span>
                  <span className="block text-[11px] text-[var(--workspace-muted)] leading-tight">
                    Care guides &amp; local PDF folder
                  </span>
                </span>
              </span>
              <ArrowRight className="w-4 h-4 text-[var(--workspace-muted)] shrink-0" aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </>
  );
}
