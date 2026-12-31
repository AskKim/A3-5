/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Links to health reading, points at a folder of vet PDFs on your device, and reminds you to back those documents up separately.
 * PART 2 — FOR AI / DEVELOPERS: Thin host wrapper delegating `HealthReferencePanel` to
 * `@askkim/health-reference/HealthReferencePanel` while keeping the host modal boundary
 * (`HealthReferenceModal`) wired to `PlatformBridgeContext`, `vetDocsFolder`, and `DialogShell`.
 */

import { X } from 'lucide-react';
import { HealthReferencePanel as PluginHealthReferencePanel } from '@askkim/health-reference/HealthReferencePanel';
import { usePlatformBridge } from '@app/PlatformBridgeContext';
import * as vetDocsPort from '../app/ports/vetDocsFolder';
import {
  MANUAL_OFFLINE_LINK_MESSAGE,
  useConnectivityStatus,
} from '../app/ports/storageProtection';
import { downloadBlobDirect } from '@utils/webFileActions';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { DialogShell } from './DialogShell';
import { ModuleBadge } from './ModuleBadgeInspectorHost';
import type {
  HealthReferenceModalProps,
  HealthReferencePanelProps,
} from './HealthReferencePanelPluginProps';

export type {
  HealthReferenceModalProps,
  HealthReferencePanelProps,
  HealthReferenceVetDocsPermissionState,
  HealthReferenceVetDocsPort,
  HealthReferenceVetDocsScan,
  HealthReferenceVetDocsStatus,
  HealthReferenceVetFileHandle,
} from './HealthReferencePanelPluginProps';

export function HealthReferencePanel(props: HealthReferencePanelProps) {
  return (
    <PluginHealthReferencePanel
      {...props}
      renderModuleBadge={() => <ModuleBadge moduleId="healthReference" />}
    />
  );
}

export function HealthReferenceModal({
  speciesName,
  initialSection = 'all',
  onStatusNotice,
  onClose,
}: HealthReferenceModalProps) {
  const connectivity = useConnectivityStatus();
  const platformBridge = usePlatformBridge();
  const dialogRef = useAccessibleDialog<HTMLDivElement>({
    isOpen: true,
    onClose,
  });

  return (
    <div
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      className="fixed inset-0 kb-overlay z-(--z-modal) bg-black/55 backdrop-blur-[1px] flex items-center justify-center overflow-y-auto scrollbar-themed"
    >
      <DialogShell
        dialogRef={dialogRef}
        ariaLabel={`Health Reference Wikis & Veterinary PDFs for ${speciesName}`}
        className="w-full max-w-3xl kb-sheet-90vh overflow-y-auto rounded-2xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] shadow-xl p-5 sm:p-6 space-y-4 focus:outline-none scrollbar-themed"
      >
        <div className="flex items-center justify-between gap-2 pb-1">
          <span className="text-xs font-mono text-[var(--workspace-muted)]">
            {speciesName} Health Library
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close health reference modal"
            className="min-h-[40px] min-w-[40px] rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <HealthReferencePanel
          speciesName={speciesName}
          initialSection={initialSection}
          onStatusNotice={onStatusNotice}
          isOnline={connectivity.navigatorOnline}
          offlineLinkMessage={MANUAL_OFFLINE_LINK_MESSAGE}
          vetDocs={vetDocsPort}
          openExternalUrl={(url, purpose) =>
            Boolean(platformBridge.openExternalUrl?.(url, purpose))
          }
          downloadPdf={(fileName, blob) => downloadBlobDirect(fileName, blob)}
        />
      </DialogShell>
    </div>
  );
}
