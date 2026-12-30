/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The page header and top action bar, the module re-enable banner, the date-overlap warning, the four-metric KPI strip and the segmented workspace tabs.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Region extracted verbatim from `JudgeNotebookScreen.tsx` on 2026-12-02 (IMP-574). The screen owns
 * every handler, submit lock and piece of state; this module renders the same element tree in the
 * same order and keeps the same guards, formatting and copy.
 */
import type { useAsyncKeyedLock } from '@utils/useAsyncSubmitLock';
import { AlertTriangle, ArrowLeft, Building2, Calendar, Download, FileText, Gavel, Printer, Receipt } from 'lucide-react';
import { formatCurrencyCents, JudgeAssignment, JudgeClubContact, JudgeExpense } from '../../domain/models';
import type { JudgeTabId } from './judgeNotebookTypes';
import type { JudgeDateConflict, JudgeNotebookSummary } from '@askkim/pedigree-judge/judgeNotebook';
import type { Dispatch, SetStateAction } from 'react';
import type { SpeciesProfile } from '../../domain/models';

interface JudgeHeaderProps {
  actionLock: ReturnType<typeof useAsyncKeyedLock>;
  activeTab: JudgeTabId;
  availableYears: string[];
  currencyCode: string;
  dateConflicts: JudgeDateConflict[];
  filteredAssignments: JudgeAssignment[];
  filteredExpenses: JudgeExpense[];
  handleDownloadAssignmentsCsv: () => void;
  handleDownloadExpensesCsv: () => void;
  handleEnableNotebook: () => void;
  isEnabled: boolean;
  setActiveTab: Dispatch<SetStateAction<JudgeTabId>>;
  setPrintSummaryOpen: Dispatch<SetStateAction<boolean>>;
  setYearFilter: Dispatch<SetStateAction<string>>;
  summary: JudgeNotebookSummary;
  yearFilter: string;
  judgeAssignments: JudgeAssignment[];
  judgeClubs: JudgeClubContact[];
  judgeExpenses: JudgeExpense[];
  onBackToHub: () => void;
  speciesProfile: SpeciesProfile;
}

export function JudgeHeader({
  actionLock,
  activeTab,
  availableYears,
  currencyCode,
  dateConflicts,
  filteredAssignments,
  filteredExpenses,
  handleDownloadAssignmentsCsv,
  handleDownloadExpensesCsv,
  handleEnableNotebook,
  isEnabled,
  setActiveTab,
  setPrintSummaryOpen,
  setYearFilter,
  summary,
  yearFilter,
  judgeAssignments,
  judgeClubs,
  judgeExpenses,
  onBackToHub,
  speciesProfile,
}: JudgeHeaderProps) {
  return (
    <>
{/* Header & Top Action Bar */}
<div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
  <div className="space-y-1">
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={onBackToHub}
        className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5"
      >
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
        <span>{speciesProfile.name} Hub</span>
      </button>
      <span className="text-xs text-[var(--workspace-muted)]">· Optional Show Judge Module</span>
    </div>
    <h1
      id="page-title"
      className="font-display text-2xl sm:text-3xl font-semibold tracking-tight flex items-center gap-2.5"
    >
      <Gavel className="w-6 h-6 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
      <span>The Judge&apos;s Notebook</span>
    </h1>
    <p className="text-xs sm:text-sm text-[var(--workspace-muted)]">
      Assigned {speciesProfile.name.toLowerCase()} shows, bids, judging contracts, club contacts,
      travel mileage, and judging expense logs.
    </p>
  </div>

  <div className="flex flex-wrap items-center gap-2">
    <label className="inline-flex items-center gap-1.5 text-xs bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-xl px-3 min-h-[40px]">
      <Calendar className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
      <span className="text-[var(--workspace-muted)]">Year:</span>
      <select
        aria-label="Filter by year"
        value={yearFilter}
        onChange={(e) => setYearFilter(e.target.value)}
        className="min-h-[24px] bg-transparent font-mono text-xs font-semibold focus:outline-none"
      >
        <option value="all">All Years</option>
        {availableYears.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </select>
    </label>

    <button
      type="button"
      onClick={handleDownloadAssignmentsCsv}
      disabled={filteredAssignments.length === 0}
      className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-50"
    >
      <Download className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
      <span>Shows CSV</span>
    </button>

    <button
      type="button"
      onClick={handleDownloadExpensesCsv}
      disabled={filteredExpenses.length === 0}
      className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-50"
    >
      <Download className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
      <span>Expenses CSV</span>
    </button>

    <button
      type="button"
      onClick={() => setPrintSummaryOpen(true)}
      className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] hover:brightness-105 text-xs font-semibold inline-flex items-center gap-1.5"
    >
      <Printer className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
      <span>Annual Report</span>
    </button>
  </div>
</div>

{/* Re-enable banner if module disabled while historical records exist */}
{!isEnabled && (
  <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-xl px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-3">
    <span className="text-[var(--workspace-muted)]">
      The Judge&apos;s Notebook dashboard shortcut is currently hidden in App Settings,
      but your existing judging records remain preserved here.
    </span>
    <button
      type="button"
      disabled={actionLock.isKeyLocked('enable-notebook')}
      onClick={handleEnableNotebook}
      className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] font-semibold"
    >
      Pin Shortcut to Hub
    </button>
  </div>
)}

{/* Date-Overlap Conflict Warning Banner */}
{dateConflicts.length > 0 && (
  <div
    role="alert"
    className="bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] rounded-2xl p-4 space-y-2 text-xs"
  >
    <div className="flex items-center gap-2 font-semibold text-[var(--workspace-ink)]">
      <AlertTriangle
        className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0"
        aria-hidden="true"
      />
      <span>
        {dateConflicts.length} Show Date Overlap{dateConflicts.length === 1 ? '' : 's'} Detected
      </span>
    </div>
    <ul className="space-y-1 pl-6 list-disc text-[var(--workspace-muted)]">
      {dateConflicts.map((c) => (
        <li key={`${c.assignmentIdA}:${c.assignmentIdB}`}>
          <strong className="text-[var(--workspace-ink)]">{c.showNameA}</strong> ({c.dateRangeA})
          overlaps <strong className="text-[var(--workspace-ink)]">{c.showNameB}</strong> (
          {c.dateRangeB})
        </li>
      ))}
    </ul>
  </div>
)}

{/* 4-Metric KPI Strip */}
<section
  aria-label="Judging overview metrics"
  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
>
  <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-1">
    <div className="text-[11px] font-medium text-[var(--workspace-muted)] uppercase tracking-wider">
      Shows &amp; Bid Pipeline
    </div>
    <div className="font-mono text-xl font-bold tabular-nums">
      {summary.totalAssignments} show{summary.totalAssignments === 1 ? '' : 's'}
    </div>
    <div className="text-[11px] text-[var(--workspace-muted)] font-mono tabular-nums">
      {summary.upcomingAssignmentsCount} upcoming · {summary.pendingBidsCount} pending bids ·{' '}
      {summary.completedShowsCount} done
    </div>
  </div>

  <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-1">
    <div className="text-[11px] font-medium text-[var(--workspace-muted)] uppercase tracking-wider">
      Contracts &amp; Host Clubs
    </div>
    <div className="font-mono text-xl font-bold tabular-nums">
      {summary.unsignedContractsCount} unsigned
    </div>
    <div className="text-[11px] text-[var(--workspace-muted)] font-mono tabular-nums">
      {summary.totalClubsCount} club contact{summary.totalClubsCount === 1 ? '' : 's'} in directory
    </div>
  </div>

  <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-1">
    <div className="text-[11px] font-medium text-[var(--workspace-muted)] uppercase tracking-wider">
      Travel Mileage ({summary.yearLabel})
    </div>
    <div className="font-mono text-xl font-bold tabular-nums">
      {summary.totalMiles.toFixed(1)} mi
    </div>
    <div className="text-[11px] text-[var(--workspace-muted)] font-mono tabular-nums">
      Allowance est. <span className="privacy-sensitive">{formatCurrencyCents(summary.mileageAllowanceCents, currencyCode)}</span>
    </div>
  </div>

  <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-1">
    <div className="text-[11px] font-medium text-[var(--workspace-muted)] uppercase tracking-wider">
      Net Judging Earnings
    </div>
    <div className="font-mono text-xl font-bold tabular-nums">
      <span className="privacy-sensitive">{formatCurrencyCents(summary.netJudgingEarningsCents, currencyCode)}</span>
    </div>
    <div className="text-[11px] text-[var(--workspace-muted)] font-mono tabular-nums">
      Unpaid fees/reimb:{' '}
      <span className="privacy-sensitive">
        {formatCurrencyCents(
          summary.unpaidFeesCents + summary.pendingReimbursementCents,
          currencyCode
        )}
      </span>
    </div>
  </div>
</section>

{/* Segmented Workspace Tabs */}
<div
  role="tablist"
  aria-label="Judge's Notebook sections"
  className="flex flex-wrap gap-1.5 bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-1.5"
>
  {(
    [
      {
        id: 'assignments',
        label: `Shows & Bids (${judgeAssignments.length})`,
        icon: Calendar,
      },
      {
        id: 'contracts',
        label: `Contracts & Pipeline (${summary.unsignedContractsCount} open)`,
        icon: FileText,
      },
      {
        id: 'expenses',
        label: `Expenses & Mileage (${judgeExpenses.length})`,
        icon: Receipt,
      },
      {
        id: 'clubs',
        label: `Club Contacts (${judgeClubs.length})`,
        icon: Building2,
      },
    ] as const
  ).map((tab) => {
    const Icon = tab.icon;
    const active = activeTab === tab.id;
    return (
      <button
        key={tab.id}
        type="button"
        role="tab"
        aria-selected={active}
        onClick={() => setActiveTab(tab.id)}
        className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors inline-flex items-center gap-2 ${
          active
            ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
            : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)]'
        }`}
      >
        <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{tab.label}</span>
      </button>
    );
  })}
</div>
    </>
  );
}