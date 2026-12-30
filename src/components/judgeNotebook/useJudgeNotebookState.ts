/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Judge Notebook screen state hook: assignments, clubs, expenses, filters, conflict detection and derived counts.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Owns the screen state and returns the model object its parts receive.
 */
import { useDeferredValue, useId, useMemo, useState } from 'react';
import { countJudgeQuickFilters, detectJudgeDateConflicts, filterJudgeAssignments, generateJudgeContractHtml, generateJudgeSummaryReportHtml, getAvailableJudgeYears, matchesJudgeQuickFilter, summarizeJudgeNotebook, type JudgeQuickFilterMode } from '@askkim/pedigree-judge/judgeNotebook';
import { JudgeBidStatus, JudgeContractStatus, JudgeExpenseCategory, WorkspaceSettings, normalizeCurrencyCode, todayDateIso } from '../../domain/models';
import { foldSearchText } from '../../domain/inputSanitization';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import { useAsyncKeyedLock, useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import type { JudgeTabId } from '../judge/judgeNotebookTypes';
export function useJudgeNotebookState(activeData: ActiveSpeciesData, settings: WorkspaceSettings) {
const { speciesProfile, judgeClubs, judgeAssignments, judgeExpenses, mileageLogs } = activeData;
const currencyCode = normalizeCurrencyCode(settings.currencyCode, 'USD');
const baseId = useId();
const isEnabled = Boolean(settings.enableJudgeNotebook);
const hasAnyJudgeRecords = judgeAssignments.length > 0 || judgeClubs.length > 0 || judgeExpenses.length > 0;
const availableYears = useMemo(() => getAvailableJudgeYears(judgeAssignments, judgeExpenses), [judgeAssignments, judgeExpenses] );
const [yearFilter, setYearFilter] = useState<string>('all');
const [activeTab, setActiveTab] = useState<JudgeTabId>('assignments');
const [searchQuery, setSearchQuery] = useState('');
const [bidStatusFilter, setBidStatusFilter] = useState<'all' | JudgeBidStatus>('all');
const [contractStatusFilter, setContractStatusFilter] = useState<'all' | JudgeContractStatus>( 'all' );
const [timeframeFilter, setTimeframeFilter] = useState<'all' | 'upcoming' | 'past' | 'unpaid'>( 'all' );
const [quickFilterMode, setQuickFilterMode] = useState<JudgeQuickFilterMode>('all');
const [clubSearch, setClubSearch] = useState('');
const [expenseSearch, setExpenseSearch] = useState('');
const [expenseCategoryFilter, setExpenseCategoryFilter] = useState<'all' | JudgeExpenseCategory>( 'all' );
const deferredSearchQuery = useDeferredValue(searchQuery);
const deferredClubSearch = useDeferredValue(clubSearch);
const deferredExpenseSearch = useDeferredValue(expenseSearch);
const [confirmDeleteAssignmentId, setConfirmDeleteAssignmentId] = useState<string | null>(null);
const [confirmDeleteClubId, setConfirmDeleteClubId] = useState<string | null>(null);
const [confirmDeleteExpenseId, setConfirmDeleteExpenseId] = useState<string | null>(null);
const [previewContractAssignmentId, setPreviewContractAssignmentId] = useState<string | null>( null );
const [printSummaryOpen, setPrintSummaryOpen] = useState(false);
const submitLock = useAsyncSubmitLock({ postSettleCooldownMs: 200 });
const actionLock = useAsyncKeyedLock();
const dateConflicts = useMemo(() => detectJudgeDateConflicts(judgeAssignments), [judgeAssignments] );
const summary = useMemo(() => summarizeJudgeNotebook( judgeAssignments, judgeExpenses, judgeClubs, mileageLogs, todayDateIso(), yearFilter ), [judgeAssignments, judgeExpenses, judgeClubs, mileageLogs, yearFilter] );
const filteredAssignments = useMemo(() => filterJudgeAssignments(judgeAssignments, { query: deferredSearchQuery, bidStatus: bidStatusFilter, contractStatus: contractStatusFilter, year: yearFilter, timeframe: timeframeFilter, }), [judgeAssignments, deferredSearchQuery, bidStatusFilter, contractStatusFilter, yearFilter, timeframeFilter] );
const scopedAssignmentsForReport = useMemo(() => filterJudgeAssignments(judgeAssignments, { year: yearFilter }), [judgeAssignments, yearFilter] );
const quickFilterCounts = useMemo(() => countJudgeQuickFilters(scopedAssignmentsForReport), [scopedAssignmentsForReport] );
const quickFilteredAssignments = useMemo(() => filteredAssignments.filter((a) => matchesJudgeQuickFilter(a, quickFilterMode)), [filteredAssignments, quickFilterMode] );
const assignmentById = useMemo(() => new Map(judgeAssignments.map((a) => [a.id, a])), [judgeAssignments] );
const clubById = useMemo(() => new Map(judgeClubs.map((c) => [c.id, c])), [judgeClubs]);
const mileageLogById = useMemo(() => new Map(mileageLogs.map((m) => [m.id, m])), [mileageLogs]);
const filteredExpenses = useMemo(() => { const q = foldSearchText(deferredExpenseSearch); return judgeExpenses .filter((e) => { if (yearFilter !== 'all' && !e.dateIso.startsWith(yearFilter)) return false; if (expenseCategoryFilter !== 'all' && e.category !== expenseCategoryFilter) return false; if (!q) return true; const linked = e.assignmentId ? assignmentById.get(e.assignmentId) : undefined; const hay = foldSearchText( [ e.description, e.vendor, e.category, e.notes, linked?.showName || '', linked?.clubName || '', ].join(' ') ); return hay.includes(q); }) .slice() .sort((a, b) => b.dateIso.localeCompare(a.dateIso)); }, [judgeExpenses, yearFilter, expenseCategoryFilter, deferredExpenseSearch, assignmentById]);
const filteredClubs = useMemo(() => { const q = foldSearchText(deferredClubSearch); return judgeClubs .filter((c) => { if (!q) return true; return foldSearchText( [ c.clubName, c.sanctioningBody, c.contactPerson, c.roleTitle, c.email, c.phone, c.cityState, c.venueName, c.notes, ].join(' ') ).includes(q); }) .slice() .sort((a, b) => a.clubName.localeCompare(b.clubName)); }, [judgeClubs, deferredClubSearch]);
const previewContractAssignment = previewContractAssignmentId ? assignmentById.get(previewContractAssignmentId) : undefined;
const previewContractClub = previewContractAssignment?.clubId ? clubById.get(previewContractAssignment.clubId) : undefined;
const contractHtml = useMemo(() => { if (!previewContractAssignment) return ''; return generateJudgeContractHtml(previewContractAssignment, previewContractClub, settings); }, [previewContractAssignment, previewContractClub, settings]);
const annualSummaryHtml = useMemo(() => { if (!printSummaryOpen) return ''; return generateJudgeSummaryReportHtml({ summary, assignments: scopedAssignmentsForReport, expenses: yearFilter === 'all' ? judgeExpenses : judgeExpenses.filter((e) => e.dateIso.startsWith(yearFilter)), mileageLogs, settings, scopeLabel: speciesProfile.name, }); }, [ printSummaryOpen, summary, scopedAssignmentsForReport, yearFilter, judgeExpenses, mileageLogs, settings, speciesProfile.name, ]);
return { speciesProfile, judgeClubs, judgeAssignments, judgeExpenses, mileageLogs, currencyCode, baseId, isEnabled, hasAnyJudgeRecords, availableYears, yearFilter, setYearFilter, activeTab, setActiveTab, searchQuery, setSearchQuery, bidStatusFilter, setBidStatusFilter, contractStatusFilter, setContractStatusFilter, timeframeFilter, setTimeframeFilter, quickFilterMode, setQuickFilterMode, clubSearch, setClubSearch, expenseSearch, setExpenseSearch, expenseCategoryFilter, setExpenseCategoryFilter, confirmDeleteAssignmentId, setConfirmDeleteAssignmentId, confirmDeleteClubId, setConfirmDeleteClubId, confirmDeleteExpenseId, setConfirmDeleteExpenseId, previewContractAssignmentId, setPreviewContractAssignmentId, printSummaryOpen, setPrintSummaryOpen, submitLock, actionLock, dateConflicts, summary, filteredAssignments, scopedAssignmentsForReport, quickFilterCounts, quickFilteredAssignments, assignmentById, clubById, mileageLogById, filteredExpenses, filteredClubs, previewContractAssignment, previewContractClub, contractHtml, annualSummaryHtml, };
}
export type JudgeNotebookState = ReturnType<typeof useJudgeNotebookState>;