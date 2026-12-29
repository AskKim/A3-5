/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The 2B external-platform importers and the paper/PDF OCR scanner, with the own-export notice.
 * PART 2 — FOR AI / DEVELOPERS: Extracted verbatim from HubImportsPanel.tsx (spaghetti audit HIGH).
 * Owns the ownExportStaged flag and the OCR scroll timer; everything else stays in the screen.
 */
import { useEffect, useRef, useState } from 'react';
import { ExternalImporterPanel } from '../ExternalImporterPanel';
import { PedigreeOcrScannerPanel } from '../PedigreeOcrScannerPanel';
import { CLASSES } from './hubClasses';
import type { HubImportsPanelProps } from './hubImportsTypes';

export type HubExternalImportsSectionProps = Pick<
  HubImportsPanelProps,
  | 'ocrScannerEnabled'
  | 'importerPanelEnabled'
  | 'snapshot'
  | 'activeSpeciesName'
  | 'activeDeviceTier'
  | 'deviceCapability'
  | 'nativeCsvSeed'
  | 'platformImporterIds'
  | 'onApplyPlatformImport'
  | 'onRollbackImportBatch'
  | 'onExternalImportAttempted'
  | 'onExternalImportCommitted'
  | 'setStagedOcrPreview'
  | 'stagedOcrPreview'
>;

export function HubExternalImportsSection({
  ocrScannerEnabled,
  importerPanelEnabled,
  snapshot,
  activeSpeciesName,
  activeDeviceTier,
  deviceCapability,
  nativeCsvSeed,
  platformImporterIds,
  onApplyPlatformImport,
  onRollbackImportBatch,
  onExternalImportAttempted,
  onExternalImportCommitted,
  setStagedOcrPreview,
  stagedOcrPreview,
}: HubExternalImportsSectionProps) {
  const [ownExportStaged, setOwnExportStaged] = useState(false);
  const ocrScrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (ocrScrollTimerRef.current !== null) clearTimeout(ocrScrollTimerRef.current);
    },
    []
  );
  return (
    <>
    {/* Part 2B: External Format Importers & Paper OCR Scanner */}
    {(ocrScannerEnabled || importerPanelEnabled) && (
    <div className="space-y-4">
      {!ownExportStaged && (
        <div className="px-1">
          <div className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[var(--workspace-terracotta)]">
            {ocrScannerEnabled
              ? '2B · Other Platform Spreadsheets, JSON & Paper / PDF Scanner'
              : '2B · Other Platform Spreadsheets & JSON'}
          </div>
          <p className={`${CLASSES.b} mt-1`}>
            Other programs’ spreadsheets and JSON pedigrees. The app’s own Herd
            (<span className="font-mono">.CSV</span>) is imported in <strong>2A</strong> above.
          </p>
        </div>
      )}
      {ocrScannerEnabled && (
      <PedigreeOcrScannerPanel
        snapshot={snapshot}
        activeSpeciesName={activeSpeciesName}
        constrainedDevice={activeDeviceTier <= 2}
        onStagePreviewToImportQueue={(staged) => {
          setStagedOcrPreview(staged);
          if (typeof document !== 'undefined') {
            if (ocrScrollTimerRef.current !== null) clearTimeout(ocrScrollTimerRef.current);
            ocrScrollTimerRef.current = setTimeout(() => {
              ocrScrollTimerRef.current = null;
              document
                .getElementById('external-platform-importer')
                ?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
            }, 60);
          }
        }}
      />
      )}
      {importerPanelEnabled && (
      <ExternalImporterPanel
        snapshot={snapshot}
        activeSpeciesName={activeSpeciesName}
        deviceCapabilityAssessment={deviceCapability?.assessment}
        externalOcrPreview={stagedOcrPreview}
        onClearExternalOcrPreview={() => setStagedOcrPreview(null)}
        nativeCsvSeed={nativeCsvSeed}
        availablePlatformIds={platformImporterIds}
        onCommitImport={onApplyPlatformImport}
        onRollbackImportBatch={onRollbackImportBatch}
        onImportAttempted={onExternalImportAttempted}
        onImportCommitted={onExternalImportCommitted}
        onOwnExportChange={setOwnExportStaged}
      />
      )}
    </div>
    )}
    </>
  );
}
