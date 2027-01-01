/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Diagnostic copy and starter-template download actions for the external importer.
 * PART 2 — FOR AI / DEVELOPERS: Extracted module; see parent panel/hook for wiring.
 */

import { useEffect, useRef, useState } from 'react';
import { COPY_CONFIRMATION_MS } from '@utils/timingConstants';
import { copyTextWithFallback } from '@utils/webFileActions';
import type { WorkspaceSnapshot } from '../../domain/models';
import type { PlatformImportPreview } from '../../domain/importers/importerTypes';
import {
  buildStarterCsvTemplate,
  STARTER_CSV_REAL_ANIMALS_SENTENCE,
} from '../../domain/importers/csvStarterTemplate';
import { downloadTextFile } from '@utils/webFileActions';
import { describeExternalImportFailure } from './externalImporterMessages';

async function downloadStarterCsvTemplateFile(
  fallbackSpecies: string,
  activeSpeciesName: string,
  snapshot: WorkspaceSnapshot
): Promise<string> {
  const targetSpecies =
    fallbackSpecies.trim() || activeSpeciesName || snapshot.settings.defaultSpecies || 'Species';
  const template = buildStarterCsvTemplate(targetSpecies, snapshot.speciesProfiles);
  await downloadTextFile(template.filename, template.content, 'text/csv;charset=utf-8');
  return `Downloaded ${template.filename} with all 15 columns and 3 example animals. Your browser saved it in your Downloads folder. ${STARTER_CSV_REAL_ANIMALS_SENTENCE} Fill it out in Excel or Google Sheets, then upload it from this screen.`;
}

export function useExternalImporterDiagnostics(
  preview: PlatformImportPreview | null,
  fallbackSpecies: string,
  activeSpeciesName: string,
  snapshot: WorkspaceSnapshot,
  setParseError: (message: string | null) => void
) {
  const [templateNotice, setTemplateNotice] = useState<string | null>(null);
  const [copiedReport, setCopiedReport] = useState<boolean>(false);
  const [manualCopyDiagnostic, setManualCopyDiagnostic] = useState<boolean>(false);
  const copiedReportTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copiedReportTimerRef.current !== null) {
        clearTimeout(copiedReportTimerRef.current);
      }
    };
  }, []);

  const handleCopyDiagnostic = async () => {
    if (!preview) return;
    const mode = await copyTextWithFallback(preview.schemaDiagnosticReport);
    if (mode !== 'unsupported') {
      setManualCopyDiagnostic(false);
      setCopiedReport(true);
      if (copiedReportTimerRef.current !== null) {
        clearTimeout(copiedReportTimerRef.current);
      }
      copiedReportTimerRef.current = setTimeout(() => {
        copiedReportTimerRef.current = null;
        setCopiedReport(false);
      }, COPY_CONFIRMATION_MS);
      return;
    }
    setCopiedReport(false);
    setManualCopyDiagnostic(true);
  };

  const handleDownloadStarterCsvTemplate = async () => {
    setParseError(null);
    setTemplateNotice(null);
    try {
      setTemplateNotice(
        await downloadStarterCsvTemplateFile(fallbackSpecies, activeSpeciesName, snapshot)
      );
    } catch (err: unknown) {
      // The template notice under the staging controls carries the failure to the owner.
      setParseError(describeExternalImportFailure('template', '', err));
    }
  };

  return [
    templateNotice,
    setTemplateNotice,
    copiedReport,
    setCopiedReport,
    manualCopyDiagnostic,
    setManualCopyDiagnostic,
    copiedReportTimerRef,
    handleCopyDiagnostic,
    handleDownloadStarterCsvTemplate,
  ] as const;
}
