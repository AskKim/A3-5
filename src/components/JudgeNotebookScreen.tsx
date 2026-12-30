/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: An optional workspace for show judges to record placements and remarks on the day.
 * PART 2 — FOR AI / DEVELOPERS: Host; parts live in `./judgeNotebook/` (state hook, editor hooks, gate, form adapters).
 */
import { ArrowLeft, CheckCircle2, Gavel } from 'lucide-react';
import { buildJudgeCsvFileName, exportJudgeAssignmentsCsv, exportJudgeExpensesCsv } from '@askkim/pedigree-judge/judgeNotebook';
import { WorkspaceSettings, JudgeAssignment, JudgeClubContact, JudgeExpense } from '../domain/models';
import type { ActiveSpeciesData } from '../hooks/workspaceStore/storeFacades';
import { downloadTextFile } from '@utils/webFileActions';
import { JudgeHeader } from './judge/JudgeHeader';
import { JudgeShowsTab } from './judge/JudgeShowsTab';
import { JudgeContractsTab } from './judge/JudgeContractsTab';
import { JudgeExpensesTab } from './judge/JudgeExpensesTab';
import { JudgeClubsTab } from './judge/JudgeClubsTab';
import { JudgePrintPreviews } from './judge/JudgePrintPreviews';
import { getBidStatusToneClass } from './judge/judgeStatusTone';
import { useJudgeNotebookState } from './judgeNotebook/useJudgeNotebookState';
import { useJudgeAssignmentPanel, useJudgeClubPanel, useJudgeExpensePanel } from './judgeNotebook/useJudgeNotebookPanels';
import { JudgeNotebookDisabledGate } from './judgeNotebook/JudgeNotebookDisabledGate';
interface JudgeNotebookScreenProps {
  activeData: ActiveSpeciesData;
  settings: WorkspaceSettings;
  onBackToHub: () => void;
  onUpdateSettings: (
    patch: Partial<WorkspaceSettings>,
    options?: { silent?: boolean }
  ) => Promise<void> | void;
  onOpenEconomics?: () => void;
  onSaveJudgeClub: (draft: Omit<JudgeClubContact, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<string | null> | Promise<boolean> | void;
  onDeleteJudgeClub: (id: string) => Promise<void> | void;
  onSaveJudgeAssignment: (draft: Omit<JudgeAssignment, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<string | null> | Promise<boolean> | void;
  onDeleteJudgeAssignment: (id: string) => Promise<void> | void;
  onSaveJudgeExpense: (draft: Omit<JudgeExpense, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<string | null> | Promise<boolean> | void;
  onDeleteJudgeExpense: (id: string) => Promise<void> | void;
}
export function JudgeNotebookScreen({
  activeData, settings, onBackToHub, onUpdateSettings, onOpenEconomics, onSaveJudgeClub, onDeleteJudgeClub, onSaveJudgeAssignment, onDeleteJudgeAssignment, onSaveJudgeExpense, onDeleteJudgeExpense,
}: JudgeNotebookScreenProps) {
  const stateRef = useJudgeNotebookState(activeData, settings);
  const {
    speciesProfile, judgeClubs, judgeAssignments, judgeExpenses, mileageLogs, currencyCode, baseId, isEnabled, hasAnyJudgeRecords, availableYears, yearFilter, setYearFilter, activeTab, setActiveTab, searchQuery, setSearchQuery, bidStatusFilter, setBidStatusFilter, contractStatusFilter, setContractStatusFilter, timeframeFilter, setTimeframeFilter, quickFilterMode, setQuickFilterMode, clubSearch, setClubSearch, expenseSearch, setExpenseSearch, expenseCategoryFilter, setExpenseCategoryFilter, confirmDeleteAssignmentId, setConfirmDeleteAssignmentId, confirmDeleteClubId, setConfirmDeleteClubId, confirmDeleteExpenseId, setConfirmDeleteExpenseId, previewContractAssignmentId, setPreviewContractAssignmentId, printSummaryOpen, setPrintSummaryOpen, submitLock, actionLock, dateConflicts, summary, filteredAssignments, scopedAssignmentsForReport, quickFilterCounts, quickFilteredAssignments, assignmentById, clubById, mileageLogById, filteredExpenses, filteredClubs, previewContractAssignment, previewContractClub, contractHtml, annualSummaryHtml,
  } = stateRef;
  const { assignmentModal, handleOpenNewAssignment, handleOpenEditAssignment, handleQuickAssignmentPatch } = useJudgeAssignmentPanel(stateRef, onSaveJudgeAssignment);
  const { clubModal, handleOpenNewClub, handleOpenEditClub } = useJudgeClubPanel(stateRef, onSaveJudgeClub);
  const { expenseModal, handleOpenNewExpense, handleOpenEditExpense, handleQuickMarkExpenseReimbursed } = useJudgeExpensePanel(stateRef, onSaveJudgeExpense);
  const handleEnableNotebook = () => { void actionLock.runKeyLocked('enable-notebook', () => onUpdateSettings({ enableJudgeNotebook: true })); };
  const handleDownloadAssignmentsCsv = () => {
    const csv = exportJudgeAssignmentsCsv(filteredAssignments, judgeExpenses, mileageLogs, currencyCode);
    downloadTextFile(buildJudgeCsvFileName('assignments', speciesProfile.name), csv, 'text/csv;charset=utf-8');
  };
  const handleDownloadExpensesCsv = () => {
    const csv = exportJudgeExpensesCsv(filteredExpenses, judgeAssignments, currencyCode);
    downloadTextFile(buildJudgeCsvFileName('expenses', speciesProfile.name), csv, 'text/csv;charset=utf-8');
  };
  if (!isEnabled && !hasAnyJudgeRecords) {
    return <JudgeNotebookDisabledGate speciesProfile={speciesProfile} onBackToHub={onBackToHub} enableBusy={actionLock.isKeyLocked('enable-notebook')} onEnableNotebook={handleEnableNotebook} />;
  }
  return (
    <div className="space-y-6">
      <JudgeHeader
{...{
          actionLock, activeTab, availableYears, currencyCode, dateConflicts, filteredAssignments, filteredExpenses, handleDownloadAssignmentsCsv, handleDownloadExpensesCsv, handleEnableNotebook, isEnabled, setActiveTab, setPrintSummaryOpen, setYearFilter, summary, yearFilter, judgeAssignments, judgeClubs, judgeExpenses, onBackToHub, speciesProfile,
        }}
      />
      <JudgeShowsTab
{...{
          actionLock, activeTab, bidStatusFilter, confirmDeleteAssignmentId, contractStatusFilter, currencyCode, filteredAssignments: quickFilteredAssignments, handleOpenEditAssignment, handleOpenNewAssignment, handleOpenNewExpense, handleQuickAssignmentPatch, mileageLogById, onOpenEconomics, quickFilterCounts, quickFilterMode, searchQuery, setActiveTab, setBidStatusFilter, setConfirmDeleteAssignmentId, setContractStatusFilter, setPreviewContractAssignmentId, setQuickFilterMode, setSearchQuery, setTimeframeFilter, summary, timeframeFilter, getBidStatusToneClass, judgeExpenses, mileageLogs, onDeleteJudgeAssignment,
        }}
      />
      <JudgeContractsTab
{...{
          activeTab, currencyCode, handleOpenEditAssignment, handleOpenNewAssignment, scopedAssignmentsForReport, setPreviewContractAssignmentId,
        }}
      />
      <JudgeExpensesTab
{...{
          actionLock, activeTab, assignmentById, confirmDeleteExpenseId, currencyCode, expenseCategoryFilter, expenseSearch, filteredExpenses, handleOpenEditExpense, handleOpenNewExpense, handleQuickMarkExpenseReimbursed, setConfirmDeleteExpenseId, setExpenseCategoryFilter, setExpenseSearch, summary, mileageLogs, onDeleteJudgeExpense, onOpenEconomics,
        }}
      />
      <JudgeClubsTab
{...{
          actionLock, activeTab, clubSearch, confirmDeleteClubId, filteredClubs, handleOpenEditClub, handleOpenNewAssignment, handleOpenNewClub, setActiveTab, setClubSearch, setConfirmDeleteClubId, judgeAssignments, onDeleteJudgeClub,
        }}
      />
      {assignmentModal}
      {clubModal}
      {expenseModal}
      <JudgePrintPreviews
{...{
          annualSummaryHtml, contractHtml, previewContractAssignment, printSummaryOpen, setPreviewContractAssignmentId, setPrintSummaryOpen, summary, speciesProfile,
        }}
      />
    </div>
  );
}