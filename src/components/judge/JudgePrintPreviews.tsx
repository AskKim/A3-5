/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The printable contract preview and the printable annual summary preview, each mounted only while its own dialog is open.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Region extracted verbatim from `JudgeNotebookScreen.tsx` on 2026-12-02 (IMP-574). The screen owns
 * every handler, submit lock and piece of state; this module renders the same element tree in the
 * same order and keeps the same guards, formatting and copy.
 */
import { buildJudgeContractFileName } from '@askkim/pedigree-judge/judgeNotebook';
import { JudgeAssignment } from '../../domain/models';
import { SLUG_NON_ALNUM_PATTERN } from '../../domain/inputSanitization';
import { PrintPreviewModal } from '../PrintPreviewModal';
import type { JudgeNotebookSummary } from '@askkim/pedigree-judge/judgeNotebook';
import type { Dispatch, SetStateAction } from 'react';
import type { SpeciesProfile } from '../../domain/models';

interface JudgePrintPreviewsProps {
  annualSummaryHtml: string;
  contractHtml: string;
  previewContractAssignment: JudgeAssignment | undefined;
  printSummaryOpen: boolean;
  setPreviewContractAssignmentId: Dispatch<SetStateAction<string | null>>;
  setPrintSummaryOpen: Dispatch<SetStateAction<boolean>>;
  summary: JudgeNotebookSummary;
  speciesProfile: SpeciesProfile;
}

export function JudgePrintPreviews({
  annualSummaryHtml,
  contractHtml,
  previewContractAssignment,
  printSummaryOpen,
  setPreviewContractAssignmentId,
  setPrintSummaryOpen,
  summary,
  speciesProfile,
}: JudgePrintPreviewsProps) {
  return (
    <>
{/* PRINTABLE CONTRACT PREVIEW */}
{previewContractAssignment && (
  <PrintPreviewModal
    title={`Judging Agreement — ${previewContractAssignment.showName}`}
    filename={buildJudgeContractFileName(previewContractAssignment)}
    htmlContent={contractHtml}
    onClose={() => setPreviewContractAssignmentId(null)}
  />
)}

{/* PRINTABLE ANNUAL SUMMARY PREVIEW */}
{printSummaryOpen && (
  <PrintPreviewModal
    title={`Judge's Notebook Summary (${summary.yearLabel})`}
    filename={`judge-notebook-summary-${speciesProfile.name.toLowerCase().replace(SLUG_NON_ALNUM_PATTERN, '-')}-${summary.yearLabel.replace(/\s+/g, '-').toLowerCase()}.htm`}
    htmlContent={annualSummaryHtml}
    onClose={() => setPrintSummaryOpen(false)}
  />
)}
    </>
  );
}
