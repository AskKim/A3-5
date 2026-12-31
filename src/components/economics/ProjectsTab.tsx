/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The 4-H / FFA section — project book cards with their financial strip and inline feed-log drawer.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Section extracted verbatim from `EconomicsLedgerScreen.tsx` on 2026-12-02 (IMP-568). The screen
 * owns every handler, lock and piece of state; this module renders the same element tree in the
 * same order and keeps the same guards and formatting.
 */
import type { useAsyncKeyedLock, useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { ConfirmDeletePrompt } from '../ConfirmDeletePrompt';
import {
  Award,
  Edit3,
  Plus,
  Printer,
  Trash2,
} from 'lucide-react';
import { FormEvent } from 'react';
import {
  evaluateYouthProjectSummary,
  generateYouthProjectReportHtml,
} from '@askkim/pedigree-economics/economicsLedger';

import {
  formatCurrencyCents,
  formatReadableDate,
  todayDateIso,
  YouthProjectBook,
  AnimalPhoto,
  CareLog,
} from '../../domain/models';
import { evaluateProjectReadiness } from '../../domain/projectReadiness';
import type {
  EconomicsTab,
  YouthProjectFormDraft,
} from './ledgerDrafts';
import {
  makeEmptyProjectDraft,
  projectToDraft,
} from './ledgerDrafts';

import type { Dispatch, SetStateAction } from 'react';
type YouthProjectSummary = ReturnType<typeof evaluateYouthProjectSummary>;
import type { SpeciesProfile } from '../../domain/models';
import {
  formatYouthBooksLabel,
  type Youth4hBooksProps,
  type YouthFfaBooksProps,
} from './EconomicsHeaderBar';

interface ProjectsTabProps extends Youth4hBooksProps, YouthFfaBooksProps {
  activeTab: EconomicsTab;
  confirmDeleteProjectId: string | null;
  currencyCode: string;
  deleteLock: ReturnType<typeof useAsyncKeyedLock>;
  expandedFeedProjectId: string | null;
  feedLogCost: string;
  feedLogDateIso: string;
  feedLogQty: string;
  feedLogSubmitLock: ReturnType<typeof useAsyncSubmitLock>;
  feedLogType: string;
  feedLogUnit: string;
  handleAddProjectFeedLog: (project: YouthProjectBook, e: FormEvent<Element>) => Promise<void>;
  handleRemoveProjectFeedLog: (project: YouthProjectBook, entryId: string) => Promise<void>;
  projectSummaries: YouthProjectSummary[];
  setConfirmDeleteProjectId: Dispatch<SetStateAction<string | null>>;
  setExpandedFeedProjectId: Dispatch<SetStateAction<string | null>>;
  setFeedLogCost: Dispatch<SetStateAction<string>>;
  setFeedLogDateIso: Dispatch<SetStateAction<string | null>>;
  setFeedLogQty: Dispatch<SetStateAction<string>>;
  setFeedLogType: Dispatch<SetStateAction<string>>;
  setFeedLogUnit: Dispatch<SetStateAction<string>>;
  setProjectDraft: Dispatch<SetStateAction<YouthProjectFormDraft>>;
  setProjectError: Dispatch<SetStateAction<string | null>>;
  setProjectModalOpen: Dispatch<SetStateAction<boolean>>;
  setReportPreview: Dispatch<SetStateAction<{ title: string; filename: string; htmlContent: string; } | null>>;
  speciesProfile: SpeciesProfile;
  settings: import('../../domain/models').WorkspaceSettings;
  animalPhotos?: readonly AnimalPhoto[];
  careLogs?: readonly CareLog[];
  onDeleteYouthProjectBook: (id: string) => Promise<void> | void;
}

export function ProjectsTab({
  settings,
  onDeleteYouthProjectBook,
  activeTab,
  confirmDeleteProjectId,
  currencyCode,
  deleteLock,
  expandedFeedProjectId,
  feedLogCost,
  feedLogDateIso,
  feedLogQty,
  feedLogSubmitLock,
  feedLogType,
  feedLogUnit,
  handleAddProjectFeedLog,
  handleRemoveProjectFeedLog,
  projectSummaries,
  setConfirmDeleteProjectId,
  setExpandedFeedProjectId,
  setFeedLogCost,
  setFeedLogDateIso,
  setFeedLogQty,
  setFeedLogType,
  setFeedLogUnit,
  setProjectDraft,
  setProjectError,
  setProjectModalOpen,
  setReportPreview,
  speciesProfile,
  animalPhotos,
  careLogs,
  youth4hBooksEnabled,
  youthFfaBooksEnabled,
}: ProjectsTabProps) {
  // Each book organization has its own switch; hiding one drops its cards from the list.
  const youth4hEnabled = youth4hBooksEnabled;
  const youthFfaEnabled = youthFfaBooksEnabled;
  const visibleProjectSummaries = projectSummaries.filter((summary) =>
    summary.project.organization === '4-H' ? youth4hEnabled : youthFfaEnabled
  );
  const youthBooksLabel = formatYouthBooksLabel(youth4hEnabled, youthFfaEnabled);
  const newBookOrganization = youth4hEnabled ? '4-H' : 'FFA';

  return (
    <>
{/* TAB 3: 4-H / FFA YOUTH PROJECT RECORD BOOKS */}
{activeTab === 'youth' && (
  <div className="space-y-4">
    {visibleProjectSummaries.length === 0 ? (
      <section className="bg-[var(--workspace-surface)] border border-dashed border-[var(--workspace-border)] rounded-2xl p-8 text-center space-y-3">
        <Award className="w-8 h-8 mx-auto text-[var(--workspace-sage)]" aria-hidden="true" />
        <h2 className="text-sm font-bold text-[var(--workspace-ink)]">
          No {youthBooksLabel} Project Record Books Yet
        </h2>
        <p className="text-xs text-[var(--workspace-muted)] max-w-lg mx-auto">
          Create a {youthBooksLabel} youth livestock project book to track enrolled {speciesProfile.name} stock,
          ration &amp; feed logs, project-linked income/expenses, inventory changes, and print
          an official completion report for county fair or SAE advisor sign-off.
        </p>
        <button
          type="button"
          onClick={() => {
            setProjectDraft(
              makeEmptyProjectDraft(settings.breederName || '', newBookOrganization)
            );
            setProjectError(null);
            setProjectModalOpen(true);
          }}
          className="min-h-[40px] px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Create {youthBooksLabel} Project Book
        </button>
      </section>
    ) : (
      visibleProjectSummaries.map((sum) => {
        const { project } = sum;
        const feedDrawerOpen = expandedFeedProjectId === project.id;
        const deleting = deleteLock.isKeyLocked(`project:${project.id}`);

        return (
          <section
            key={project.id}
            className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 sm:p-5 space-y-4"
          >
            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[10px] font-bold">
                    {project.organization} · {project.projectYear}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-[10px] font-semibold">
                    {project.status}
                  </span>
                  <h2 className="text-base font-bold text-[var(--workspace-ink)]">
                    {project.projectTitle}
                  </h2>
                </div>
                <div className="text-xs text-[var(--workspace-muted)] flex flex-wrap gap-x-3 gap-y-0.5">
                  {project.memberName && <span className="privacy-sensitive">Member: {project.memberName}</span>}
                  {project.clubOrChapter && <span className="privacy-sensitive">Club/Chapter: {project.clubOrChapter}</span>}
                  {project.leaderOrAdvisor && <span className="privacy-sensitive">Advisor: {project.leaderOrAdvisor}</span>}
                  <span>
                    {sum.enrolledAnimals.length} animal
                    {sum.enrolledAnimals.length === 1 ? '' : 's'} · {sum.enrolledBreedings.length}{' '}
                    litter{sum.enrolledBreedings.length === 1 ? '' : 's'}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setReportPreview({
                      title: `${project.organization} Project Book — ${project.projectTitle}`,
                      filename: `${project.organization.toLowerCase()}-project-${project.projectYear}-${todayDateIso()}.htm`,
                      htmlContent: generateYouthProjectReportHtml({
                        summary: sum,
                        settings,
                        speciesProfile,
                      }),
                    });
                  }}
                  className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                  Print / PDF Report
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setExpandedFeedProjectId(feedDrawerOpen ? null : project.id)
                  }
                  className="min-h-[36px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs font-medium"
                >
                  Feed Log ({sum.feedLogCount})
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setProjectDraft(projectToDraft(project));
                    setProjectError(null);
                    setProjectModalOpen(true);
                  }}
                  className="min-h-[36px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs inline-flex items-center gap-1"
                >
                  <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                  Edit
                </button>

                {confirmDeleteProjectId === project.id ? (
                  <ConfirmDeletePrompt
                    message={`Delete the ${project.organization} project book “${project.projectTitle}” (${project.projectYear})? Its feed log entries stay. This cannot be undone.`}
                    busy={deleting}
                    onConfirm={() =>
                      void deleteLock.runKeyLocked(`project:${project.id}`, async () => {
                        await onDeleteYouthProjectBook(project.id);
                        setConfirmDeleteProjectId(null);
                      })
                    }
                    onCancel={() => setConfirmDeleteProjectId(null)}
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteProjectId(project.id)}
                    aria-label={`Delete ${project.projectTitle}`}
                    className="min-h-[36px] min-w-[36px] rounded-lg border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-[var(--workspace-terracotta)] flex items-center justify-center"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            {/* Project Readiness Checklist */}
            {(() => {
              const readiness = evaluateProjectReadiness(sum, {
                careLogs: careLogs ?? [],
                animalPhotos: animalPhotos ?? [],
              });
              return (
                <div className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3 space-y-2">
                  <p
                    role="status"
                    aria-live="polite"
                    className="text-xs font-bold text-[var(--workspace-ink)]"
                  >
                    Project readiness: {readiness.completedCount} of {readiness.totalCount} complete
                  </p>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-xs">
                    {readiness.steps.map((step) => (
                      <li
                        key={step.id}
                        className="flex items-center gap-2 min-h-[24px]"
                      >
                        <span
                          className={
                            step.complete
                              ? 'text-[var(--workspace-sage)] font-semibold'
                              : 'text-[var(--workspace-muted)]'
                          }
                          aria-hidden="true"
                        >
                          {step.complete ? '✓' : '○'}
                        </span>
                        <span className="text-[var(--workspace-ink)]">
                          {step.label}: {step.complete ? 'Complete' : 'Incomplete'}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })()}

            {/* Project Financial Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] p-3">
                <div className="text-[10px] uppercase text-[var(--workspace-muted)] font-semibold">
                  Project Income
                </div>
                <div className="font-mono font-bold text-sm mt-0.5 text-[var(--workspace-sage)]">
                  <span className="privacy-sensitive">{formatCurrencyCents(sum.totalIncomeCents, currencyCode)}</span>
                </div>
              </div>
              <div className="rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] p-3">
                <div className="text-[10px] uppercase text-[var(--workspace-muted)] font-semibold">
                  Feed &amp; Expenses
                </div>
                <div className="font-mono font-bold text-sm mt-0.5">
                  <span className="privacy-sensitive">{formatCurrencyCents(sum.totalExpenseCents, currencyCode)}</span>
                </div>
              </div>
              <div className="rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] p-3">
                <div className="text-[10px] uppercase text-[var(--workspace-muted)] font-semibold">
                  Inventory Change
                </div>
                <div className="font-mono font-bold text-sm mt-0.5">
                  <span className="privacy-sensitive">{formatCurrencyCents(sum.inventoryDeltaCents, currencyCode)}</span>
                </div>
              </div>
              <div className="rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] p-3">
                <div className="text-[10px] uppercase text-[var(--workspace-muted)] font-semibold">
                  Net Project Return
                </div>
                <div
                  className={`font-mono font-bold text-sm mt-0.5 ${
                    sum.netProjectProfitCents >= 0
                      ? 'text-[var(--workspace-sage)]'
                      : 'text-[var(--workspace-terracotta)]'
                  }`}
                >
                  <span className="privacy-sensitive">{formatCurrencyCents(sum.netProjectProfitCents, currencyCode)}</span>
                </div>
              </div>
            </div>

            {/* Inline Project Feed Log Drawer */}
            {feedDrawerOpen && (
              <div className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-[var(--workspace-ink)]">
                    Project Ration &amp; Feed Record Log ({sum.feedLogCount} · Total{' '}
                    {sum.totalFeedQuantity} units ·{' '}
                    <span className="privacy-sensitive">{formatCurrencyCents(sum.totalFeedLogCostCents, currencyCode)}</span>)
                  </h3>
                </div>

                <form
                  onSubmit={(e) => void handleAddProjectFeedLog(project, e)}
                  className="grid grid-cols-1 sm:grid-cols-6 gap-2 items-end"
                >
                  <label className="block space-y-1 text-[11px]">
                    <span className="font-medium text-[var(--workspace-muted)]">Date</span>
                    <input
                      type="date"
                      value={feedLogDateIso}
                      onChange={(e) => setFeedLogDateIso(e.target.value)}
                      className="w-full min-h-[34px] px-2 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                    />
                  </label>
                  <label className="block space-y-1 text-[11px] sm:col-span-2">
                    <span className="font-medium text-[var(--workspace-muted)]">
                      Feed / Ration *
                    </span>
                    <input
                      type="text"
                      value={feedLogType}
                      onChange={(e) => setFeedLogType(e.target.value)}
                      placeholder="e.g. 18% Show Pellet + Timothy"
                      className="w-full min-h-[34px] px-2 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                    />
                  </label>
                  <label className="block space-y-1 text-[11px]">
                    <span className="font-medium text-[var(--workspace-muted)]">Qty &amp; Unit</span>
                    <div className="flex gap-1">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={feedLogQty}
                        onChange={(e) => setFeedLogQty(e.target.value)}
                        placeholder="50"
                        className="w-full min-h-[34px] px-2 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                      />
                      <input
                        type="text"
                        value={feedLogUnit}
                        onChange={(e) => setFeedLogUnit(e.target.value)}
                        aria-label="Feed unit"
                        className="w-16 min-h-[34px] px-2 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                      />
                    </div>
                  </label>
                  <label className="block space-y-1 text-[11px]">
                    <span className="font-medium text-[var(--workspace-muted)]">
                      Cost ({currencyCode})
                    </span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={feedLogCost}
                      onChange={(e) => setFeedLogCost(e.target.value)}
                      placeholder="24.50"
                      className="w-full min-h-[34px] px-2 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={feedLogSubmitLock.isSubmitting}
                    className="min-h-[34px] px-3 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold disabled:opacity-60"
                  >
                    {feedLogSubmitLock.isSubmitting ? 'Adding...' : '+ Log Feed'}
                  </button>
                </form>

                {(project.feedLogs ?? []).length === 0 ? (
                  <p className="text-xs text-[var(--workspace-muted)]">
                    No feed logs recorded for this project yet. Use the form above to add the first
                    one.
                  </p>
                ) : (
                  <div className="divide-y divide-[var(--workspace-border)] border border-[var(--workspace-border)] rounded-lg bg-[var(--workspace-surface)]">
                    {project.feedLogs.map((fl) => (
                      <div
                        key={fl.id}
                        className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold">{fl.feedType}</span> ·{' '}
                          <span className="text-[var(--workspace-muted)]">
                            {formatReadableDate(fl.dateIso)} · {fl.quantity} {fl.unit}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="privacy-sensitive font-mono tabular-nums font-semibold">
                            {formatCurrencyCents(fl.costCents, currencyCode)}
                          </span>
                          <button
                            type="button"
                            disabled={deleteLock.isKeyLocked(`yfl:${fl.id}`)}
                            onClick={() => void handleRemoveProjectFeedLog(project, fl.id)}
                            aria-label={`Remove ${fl.feedType} log`}
                            className="p-1 text-[var(--workspace-terracotta)] hover:bg-[var(--workspace-subtle)] rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        );
      })
    )}
  </div>
)}
    </>
  );
}